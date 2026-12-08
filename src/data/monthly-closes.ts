import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { requireActiveAccounts } from "@/data/account-access";
import { recordAudit } from "@/data/audit-events";
import {
  completeIdempotency,
  recoverCompletedIdempotency,
  reserveIdempotency,
  withSerializableRetry,
} from "@/data/idempotency";
import { autoClassifyPurchase } from "@/lib/auto-classifier";
import { civilDateAtNoon, civilDateToDatabase } from "@/lib/dates";
import { db } from "@/lib/db";
import { buildBasicOperation, type BasicOperationType } from "@/lib/financial-operation";
import { hashCanonicalRequest } from "@/lib/idempotency";
import { formatMxn, minorFromJson } from "@/lib/money";
import { buildMonthlyCloseSnapshot, operationFingerprint } from "@/lib/monthly-close";

export type MonthlyCloseDto = {
  id: string;
  periodKey: string;
  version: number;
  status: string;
  closedAt: string;
  operationCount: number;
  incomeFormatted: string;
  netConsumptionFormatted: string;
  cardPaymentFormatted: string;
};

export async function listUserMonthlyCloses(userId: string): Promise<MonthlyCloseDto[]> {
  const closes = await db.monthlyClose.findMany({
    where: { userId },
    orderBy: [{ periodKey: "desc" }, { version: "desc" }],
    take: 18,
  });

  return closes.map((close) => {
    const snap = (close.snapshot && typeof close.snapshot === "object" && !Array.isArray(close.snapshot)
      ? close.snapshot
      : {}) as Record<string, unknown>;

    const readMinor = (field: string) =>
      typeof snap[field] === "string" ? minorFromJson(snap[field] as string) : 0n;

    return {
      id: close.id,
      periodKey: close.periodKey,
      version: close.version,
      status: close.status,
      closedAt: close.closedAt.toISOString().slice(0, 10),
      operationCount: typeof snap.operationCount === "number" ? snap.operationCount : 0,
      incomeFormatted: formatMxn(readMinor("incomeMinor")),
      netConsumptionFormatted: formatMxn(readMinor("netConsumptionMinor")),
      cardPaymentFormatted: formatMxn(readMinor("cardPaymentMinor")),
    };
  });
}

export async function createUserMonthlyClose(
  userId: string,
  requestId: string,
  periodKey: string,
): Promise<string> {
  const scope = "monthly-close:create";
  const idempotencyKey = { userId, scope, key: requestId };
  const requestHash = hashCanonicalRequest({ periodKey });

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedId(reservation.response, "closeId");

      const operations = await tx.financialOperation.findMany({
        where: { userId, status: "POSTED" },
        select: { id: true, type: true, status: true, concept: true, civilDate: true, amountMinor: true },
      });

      const built = buildMonthlyCloseSnapshot(
        periodKey,
        operations.map((op) => ({
          ...op,
          civilDate: op.civilDate.toISOString().slice(0, 10),
        })),
      );

      const previous = await tx.monthlyClose.findFirst({
        where: { userId, periodKey },
        orderBy: { version: "desc" },
        select: { id: true, version: true },
      });

      if (previous) {
        await tx.monthlyClose.updateMany({
          where: { userId, periodKey, status: "CLOSED" },
          data: { status: "SUPERSEDED" },
        });
      }

      const nextVersion = (previous?.version ?? 0) + 1;
      const created = await tx.monthlyClose.create({
        data: {
          userId,
          closedByUserId: userId,
          periodKey: built.periodKey,
          version: nextVersion,
          status: "CLOSED",
          rulesVersion: built.rulesVersion,
          snapshot: built.snapshot,
          operations: {
            create: built.operationSnapshots.map((item) => ({
              operationId: item.operationId,
              snapshot: item.snapshot,
            })),
          },
        },
      });

      await recordAudit(tx, {
        userId,
        entityType: "MonthlyClose",
        entityId: created.id,
        action: "CREATE",
        after: {
          periodKey: created.periodKey,
          version: created.version,
          operationCount: built.snapshot.operationCount,
        },
      });

      await completeIdempotency(tx, idempotencyKey, { closeId: created.id });
      return created.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedId(response, "closeId");
  }
}

export async function listUserOperationFingerprints(userId: string): Promise<string[]> {
  const recent = await db.financialOperation.findMany({
    where: { userId, status: { in: ["PENDING", "POSTED"] } },
    select: { civilDate: true, amountMinor: true, concept: true },
    orderBy: { civilDate: "desc" },
    take: 300,
  });

  return recent.map((op) =>
    operationFingerprint(op.civilDate.toISOString().slice(0, 10), op.amountMinor, op.concept),
  );
}

export type CsvImportRowInput = {
  type: BasicOperationType;
  concept: string;
  amount: string;
  civilDate: string;
};

export async function importCsvOperationsBatch(
  userId: string,
  requestId: string,
  accountId: string,
  rows: readonly CsvImportRowInput[],
): Promise<number> {
  if (rows.length === 0 || rows.length > 100) {
    throw new Error("Puedes importar entre 1 y 100 movimientos por lote.");
  }

  const scope = "financial-operation:csv-import";
  const idempotencyKey = { userId, scope, key: requestId };
  const requestHash = hashCanonicalRequest({ accountId, rowCount: rows.length, rows });

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedCount(reservation.response);

      const [account] = await requireActiveAccounts(tx, userId, [accountId]);
      const settings = await tx.userSettings.findUnique({
        where: { userId },
        select: { antExpenseThresholdMinor: true },
      });
      const threshold = settings?.antExpenseThresholdMinor ?? 15000n;

      let createdCount = 0;
      for (const row of rows) {
        const built = buildBasicOperation({
          type: row.type,
          concept: row.concept,
          amount: row.amount,
          civilDate: row.civilDate,
          accountId: account.id,
          accountType: account.type,
        });

        let purchaseDetailData:
          | {
              create: {
                financingMode: "CASH" | "DEBIT" | "CREDIT_SINGLE_PAYMENT";
                categoryId: string;
                merchantId: string;
                necessity: "NEED" | "WANT" | "SAVING_INVESTMENT";
                recurrence: "ONE_TIME" | "RECURRING";
                isAntExpenseCandidate: boolean;
                antExpenseReason: string | null;
                classificationPending: boolean;
              };
            }
          | undefined;

        if (built.purchase) {
          const classified = autoClassifyPurchase(built.concept, built.amountMinor, threshold);
          const [category, merchant] = await Promise.all([
            tx.category.upsert({
              where: { userId_slug: { userId, slug: classified.categorySlug } },
              create: { userId, name: classified.categoryName, slug: classified.categorySlug, isSystem: true },
              update: {},
              select: { id: true },
            }),
            tx.merchant.upsert({
              where: { userId_normalizedName: { userId, normalizedName: classified.merchantNormalized } },
              create: { userId, name: classified.merchantName, normalizedName: classified.merchantNormalized },
              update: {},
              select: { id: true },
            }),
          ]);

          purchaseDetailData = {
            create: {
              financingMode: built.purchase.financingMode,
              categoryId: category.id,
              merchantId: merchant.id,
              necessity: classified.necessity,
              recurrence: classified.recurrence,
              isAntExpenseCandidate: classified.isAntExpenseCandidate,
              antExpenseReason: classified.antExpenseReason,
              classificationPending: false,
            },
          };
        }

        const occurredAt = civilDateAtNoon(built.civilDate);
        const created = await tx.financialOperation.create({
          data: {
            userId,
            createdByUserId: userId,
            type: built.type,
            concept: built.concept,
            amountMinor: built.amountMinor,
            occurredAt,
            postedAt: occurredAt,
            civilDate: civilDateToDatabase(built.civilDate),
            movements: {
              create: [{
                accountId: built.accountId,
                kind: built.movement.kind,
                amountMinor: built.movement.amountMinor,
              }],
            },
            purchaseDetail: purchaseDetailData,
          },
        });

        await recordAudit(tx, {
          userId,
          operationId: created.id,
          entityType: "FinancialOperation",
          entityId: created.id,
          action: "CREATE",
          after: { operationType: created.type, importedFromCsv: true },
        });
        createdCount += 1;
      }

      await completeIdempotency(tx, idempotencyKey, { importedCount: createdCount });
      return createdCount;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedCount(response);
  }
}

function completedId(response: Prisma.JsonValue | null, field: string): string {
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new Error("La solicitud idempotente todavía no está completa.");
  }
  const value = (response as Prisma.JsonObject)[field];
  if (typeof value !== "string") throw new Error("La respuesta idempotente es inválida.");
  return value;
}

function completedCount(response: Prisma.JsonValue | null): number {
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new Error("La solicitud idempotente todavía no está completa.");
  }
  const value = (response as Prisma.JsonObject).importedCount;
  if (typeof value !== "number") throw new Error("La respuesta idempotente es inválida.");
  return value;
}
