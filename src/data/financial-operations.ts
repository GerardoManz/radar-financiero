import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { recordAudit } from "@/data/audit-events";
import { requireActiveAccounts } from "@/data/account-access";
import {
  completeIdempotency,
  recoverCompletedIdempotency,
  reserveIdempotency,
  withSerializableRetry,
} from "@/data/idempotency";
import { civilDateAtNoon, civilDateToDatabase } from "@/lib/dates";
import { FinancialAccountAccessError } from "@/lib/financial-account";
import {
  buildBasicOperation,
  buildCardPayment,
  buildTransfer,
  type BasicOperationType,
} from "@/lib/financial-operation";
import { db } from "@/lib/db";
import { hashCanonicalRequest } from "@/lib/idempotency";
import { formatMxn } from "@/lib/money";

export type BasicOperationRequest = {
  type: BasicOperationType;
  concept: string;
  amount: string;
  civilDate: string;
  accountId: string;
};

export type TransferRequest = {
  concept: string;
  amount: string;
  civilDate: string;
  sourceAccountId: string;
  destinationAccountId: string;
};

export type CardPaymentRequest = {
  concept: string;
  amount: string;
  civilDate: string;
  sourceAccountId: string;
  creditAccountId: string;
};

export type FinancialOperationDto = {
  id: string;
  type: string;
  concept: string;
  amount: string;
  civilDate: string;
  accountName: string;
};

export async function listRecentOperations(userId: string): Promise<FinancialOperationDto[]> {
  const operations = await db.financialOperation.findMany({
    where: { userId, status: { in: ["PENDING", "POSTED"] } },
    include: { movements: { include: { account: { select: { name: true } } } } },
    orderBy: [{ civilDate: "desc" }, { createdAt: "desc" }],
    take: 30,
  });

  return operations.map((operation) => ({
    id: operation.id,
    type: operation.type,
    concept: operation.concept,
    amount: formatMxn(operation.amountMinor),
    civilDate: operation.civilDate.toISOString().slice(0, 10),
    accountName: operation.movements.map((movement) => movement.account.name).join(" → "),
  }));
}

export async function createBasicFinancialOperation(
  userId: string,
  requestId: string,
  request: BasicOperationRequest,
): Promise<string> {
  const scope = "financial-operation:create";
  const idempotencyKey = { userId, scope, key: requestId };
  let requestHash: string | undefined;

  try {
    return await withSerializableRetry(async (tx) => {
      const [account] = await requireActiveAccounts(tx, userId, [request.accountId]);

      const operation = buildBasicOperation({ ...request, accountType: account.type });
      requestHash = hashCanonicalRequest({
        type: operation.type,
        concept: operation.concept,
        amountMinor: operation.amountMinor,
        civilDate: operation.civilDate,
        accountId: operation.accountId,
        accountType: account.type,
      });
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedOperationId(reservation.response);

      const created = await tx.financialOperation.create({
        data: {
          userId,
          createdByUserId: userId,
          type: operation.type,
          concept: operation.concept,
          amountMinor: operation.amountMinor,
          occurredAt: civilDateAtNoon(operation.civilDate),
          postedAt: civilDateAtNoon(operation.civilDate),
          civilDate: civilDateToDatabase(operation.civilDate),
          movements: {
            create: {
              accountId: operation.accountId,
              kind: operation.movement.kind,
              amountMinor: operation.movement.amountMinor,
            },
          },
          purchaseDetail: operation.purchase
            ? { create: { financingMode: operation.purchase.financingMode } }
            : undefined,
        },
      });
      await recordAudit(tx, {
        userId,
        operationId: created.id,
        entityType: "FinancialOperation",
        entityId: created.id,
        action: "CREATE",
        after: {
          operationType: operation.type,
          status: created.status,
          movementKinds: [operation.movement.kind],
          hasPurchaseDetail: operation.purchase !== null,
        },
      });
      await completeIdempotency(tx, idempotencyKey, { operationId: created.id });
      return created.id;
    });
  } catch (error) {
    if (
      !requestHash ||
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== "P2002"
    ) throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedOperationId(response);
  }
}

export async function createTransferOperation(
  userId: string,
  requestId: string,
  request: TransferRequest,
): Promise<string> {
  const scope = "financial-transfer:create";
  const idempotencyKey = { userId, scope, key: requestId };
  let requestHash: string | undefined;

  try {
    return await withSerializableRetry(async (tx) => {
      const accounts = await requireActiveAccounts(tx, userId, [
        request.sourceAccountId,
        request.destinationAccountId,
      ]);
      const source = accounts.find((account) => account.id === request.sourceAccountId);
      const destination = accounts.find((account) => account.id === request.destinationAccountId);
      if (!source || !destination) throw new FinancialAccountAccessError("NOT_FOUND");

      const transfer = buildTransfer({
        ...request,
        sourceAccountType: source.type,
        destinationAccountType: destination.type,
      });
      requestHash = hashCanonicalRequest({
        concept: transfer.concept,
        amountMinor: transfer.amountMinor,
        civilDate: transfer.civilDate,
        sourceAccountId: request.sourceAccountId,
        sourceAccountType: source.type,
        destinationAccountId: request.destinationAccountId,
        destinationAccountType: destination.type,
      });
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedOperationId(reservation.response);

      const created = await tx.financialOperation.create({
        data: {
          userId,
          createdByUserId: userId,
          type: "TRANSFER",
          concept: transfer.concept,
          amountMinor: transfer.amountMinor,
          occurredAt: civilDateAtNoon(transfer.civilDate),
          postedAt: civilDateAtNoon(transfer.civilDate),
          civilDate: civilDateToDatabase(transfer.civilDate),
          movements: { create: transfer.movements },
        },
      });
      await recordAudit(tx, {
        userId,
        operationId: created.id,
        entityType: "FinancialOperation",
        entityId: created.id,
        action: "CREATE",
        after: {
          operationType: created.type,
          status: created.status,
          movementKinds: transfer.movements.map((movement) => movement.kind),
          hasPurchaseDetail: false,
        },
      });
      await completeIdempotency(tx, idempotencyKey, { operationId: created.id });
      return created.id;
    });
  } catch (error) {
    if (
      !requestHash ||
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== "P2002"
    ) throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedOperationId(response);
  }
}

export async function createCardPaymentOperation(
  userId: string,
  requestId: string,
  request: CardPaymentRequest,
): Promise<string> {
  const scope = "card-payment:create";
  const idempotencyKey = { userId, scope, key: requestId };
  let requestHash: string | undefined;

  try {
    return await withSerializableRetry(async (tx) => {
      const accounts = await requireActiveAccounts(tx, userId, [
        request.sourceAccountId,
        request.creditAccountId,
      ]);
      const source = accounts.find((account) => account.id === request.sourceAccountId);
      const credit = accounts.find((account) => account.id === request.creditAccountId);
      if (!source || !credit) throw new FinancialAccountAccessError("NOT_FOUND");

      const payment = buildCardPayment({
        ...request,
        sourceAccountType: source.type,
        creditAccountType: credit.type,
      });
      requestHash = hashCanonicalRequest({
        concept: payment.concept,
        amountMinor: payment.amountMinor,
        civilDate: payment.civilDate,
        sourceAccountId: request.sourceAccountId,
        sourceAccountType: source.type,
        creditAccountId: payment.creditAccountId,
        creditAccountType: credit.type,
      });
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedOperationId(reservation.response);

      const paidAt = civilDateAtNoon(payment.civilDate);
      const created = await tx.financialOperation.create({
        data: {
          userId,
          createdByUserId: userId,
          type: "CARD_PAYMENT",
          concept: payment.concept,
          amountMinor: payment.amountMinor,
          occurredAt: paidAt,
          postedAt: paidAt,
          civilDate: civilDateToDatabase(payment.civilDate),
          movements: { create: payment.movements },
          payment: {
            create: {
              creditAccountId: payment.creditAccountId,
              amountMinor: payment.amountMinor,
              paidAt,
            },
          },
        },
      });
      await recordAudit(tx, {
        userId,
        operationId: created.id,
        entityType: "FinancialOperation",
        entityId: created.id,
        action: "CREATE",
        after: {
          operationType: created.type,
          status: created.status,
          movementKinds: payment.movements.map((movement) => movement.kind),
          hasPaymentDetail: true,
        },
      });
      await completeIdempotency(tx, idempotencyKey, { operationId: created.id });
      return created.id;
    });
  } catch (error) {
    if (
      !requestHash ||
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== "P2002"
    ) throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedOperationId(response);
  }
}

function completedOperationId(response: Prisma.JsonValue | null): string {
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new Error("La solicitud idempotente todavía no está completa.");
  }
  const operationId = (response as Prisma.JsonObject).operationId;
  if (typeof operationId !== "string") throw new Error("La respuesta idempotente es inválida.");
  return operationId;
}
