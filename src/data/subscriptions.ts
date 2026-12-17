import "server-only";

import { Temporal } from "@js-temporal/polyfill";
import { Prisma } from "@/generated/prisma/client";
import { product } from "@/config/product";
import { requireActiveAccounts } from "@/data/account-access";
import { recordAudit } from "@/data/audit-events";
import {
  completeIdempotency,
  recoverCompletedIdempotency,
  reserveIdempotency,
  withSerializableRetry,
} from "@/data/idempotency";
import { civilDateAtNoon, civilDateToDatabase } from "@/lib/dates";
import { db } from "@/lib/db";
import { buildBasicOperation } from "@/lib/financial-operation";
import { hashCanonicalRequest } from "@/lib/idempotency";
import { formatMxn, minorToDecimalString, minorToJson } from "@/lib/money";
import {
  exactAnnualMinor,
  monthlyEquivalentMinor,
} from "@/lib/radar-insights";
import {
  advanceSubscriptionChargeDate,
  assertSubscriptionStatusTransition,
  buildNewSubscription,
  buildOccurrencePeriodKey,
  parseSubscriptionEffectiveDate,
  parseSubscriptionPriceUpdate,
  subscriptionPriceAtDate,
  SubscriptionRuleError,
  type NewSubscriptionInput,
  type SubscriptionFrequencyKind,
  type SubscriptionStatusKind,
} from "@/lib/subscription";

export type UserSubscriptionDto = {
  id: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  paymentAccountName: string;
  frequency: SubscriptionFrequencyKind;
  status: SubscriptionStatusKind;
  amountMinor: string;
  decimalAmount: string;
  formattedAmount: string;
  formattedMonthly: string;
  formattedAnnual: string;
  nextChargeDate: string;
  priceChangesCount: number;
};

export async function listUserSubscriptions(userId: string): Promise<UserSubscriptionDto[]> {
  const timezone = await db.userSettings.findUnique({
    where: { userId },
    select: { timezone: true },
  });
  const today = Temporal.Now.plainDateISO(timezone?.timezone ?? product.timezone).toString();
  const rows = await dbListSubscriptions(userId, civilDateToDatabase(today));
  return rows.map((row) => {
    const amountMinor = row.priceHistory[0]?.amountMinor ?? row.amountMinor;
    const monthly = monthlyEquivalentMinor(amountMinor, row.frequency);
    const annual = exactAnnualMinor(amountMinor, row.frequency);
    return {
      id: row.id,
      name: row.name,
      categorySlug: row.category.slug,
      categoryName: row.category.name,
      paymentAccountName: row.paymentAccount.name,
      frequency: row.frequency,
      status: row.status,
      amountMinor: minorToJson(amountMinor),
      decimalAmount: minorToDecimalString(amountMinor),
      formattedAmount: formatMxn(amountMinor),
      formattedMonthly: formatMxn(monthly),
      formattedAnnual: formatMxn(annual),
      nextChargeDate: row.nextChargeDate.toISOString().slice(0, 10),
      priceChangesCount: row._count.priceHistory,
    };
  });
}

async function dbListSubscriptions(userId: string, today: Date) {
  return db.subscription.findMany({
    where: { userId },
    include: {
      category: { select: { slug: true, name: true } },
      paymentAccount: { select: { name: true } },
      priceHistory: {
        where: {
          effectiveFrom: { lte: today },
          OR: [{ effectiveTo: null }, { effectiveTo: { gt: today } }],
        },
        orderBy: { effectiveFrom: "desc" },
        take: 1,
      },
      _count: { select: { priceHistory: true } },
    },
    orderBy: [{ status: "asc" }, { amountMinor: "desc" }],
  });
}

export async function createUserSubscription(
  userId: string,
  requestId: string,
  input: NewSubscriptionInput,
): Promise<string> {
  const built = buildNewSubscription(input);
  const scope = "subscription:create";
  const idempotencyKey = { userId, scope, key: requestId };
  const requestHash = hashCanonicalRequest({
    name: built.name,
    categorySlug: built.categorySlug,
    amountMinor: built.amountMinor,
    frequency: built.frequency,
    nextChargeDate: built.nextChargeDate,
    paymentAccountId: built.paymentAccountId,
  });

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedSubscriptionId(reservation.response);

      await requireActiveAccounts(tx, userId, [built.paymentAccountId]);

      const existingByName = await tx.subscription.findUnique({
        where: { userId_name: { userId, name: built.name } },
        select: { id: true },
      });
      if (existingByName) {
        throw new SubscriptionRuleError("Ya existe una suscripción con ese nombre.");
      }

      const category = await tx.category.upsert({
        where: { userId_slug: { userId, slug: built.categorySlug } },
        create: { userId, name: built.categoryName, slug: built.categorySlug, isSystem: true },
        update: {},
      });

      const merchant = await tx.merchant.upsert({
        where: { userId_normalizedName: { userId, normalizedName: built.normalizedMerchant } },
        create: { userId, name: built.name, normalizedName: built.normalizedMerchant },
        update: {},
      });

      const nextChargeDbDate = civilDateToDatabase(built.nextChargeDate);
      const created = await tx.subscription.create({
        data: {
          userId,
          name: built.name,
          categoryId: category.id,
          merchantId: merchant.id,
          paymentAccountId: built.paymentAccountId,
          amountMinor: built.amountMinor,
          frequency: built.frequency,
          nextChargeDate: nextChargeDbDate,
          status: "ACTIVE",
          priceHistory: {
            create: {
              amountMinor: built.amountMinor,
              effectiveFrom: nextChargeDbDate,
            },
          },
          occurrences: {
            create: {
              periodKey: built.periodKey,
              dueDate: nextChargeDbDate,
              amountMinor: built.amountMinor,
              status: "FORECAST",
            },
          },
        },
      });

      await recordAudit(tx, {
        userId,
        entityType: "Subscription",
        entityId: created.id,
        action: "CREATE",
        after: {
          status: created.status,
          frequency: created.frequency,
          categorySlug: built.categorySlug,
        },
      });

      await completeIdempotency(tx, idempotencyKey, { subscriptionId: created.id });
      return created.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedSubscriptionId(response);
  }
}

export async function transitionUserSubscriptionStatus(
  userId: string,
  requestId: string,
  subscriptionId: string,
  nextStatus: SubscriptionStatusKind,
): Promise<string> {
  const scope = "subscription:status";
  const idempotencyKey = { userId, scope, key: requestId };
  const requestHash = hashCanonicalRequest({ subscriptionId, nextStatus });

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedSubscriptionId(reservation.response);

      const current = await tx.subscription.findFirst({
        where: { id: subscriptionId, userId },
        select: { id: true, status: true },
      });
      if (!current) {
        throw new SubscriptionRuleError("La suscripción no existe o no pertenece al usuario.");
      }

      assertSubscriptionStatusTransition(current.status, nextStatus);

      const updated = await tx.subscription.updateMany({
        where: { id: current.id, userId, status: current.status },
        data: {
          status: nextStatus,
          canceledAt: nextStatus === "CANCELED" ? new Date() : null,
        },
      });
      if (updated.count !== 1) {
        throw new SubscriptionRuleError("La suscripción cambió de estado; intenta nuevamente.");
      }

      if (nextStatus === "CANCELED") {
        await tx.subscriptionOccurrence.updateMany({
          where: { subscriptionId: current.id, userId, status: "FORECAST" },
          data: { status: "CANCELED" },
        });
      }

      await recordAudit(tx, {
        userId,
        entityType: "Subscription",
        entityId: current.id,
        action: "UPDATE",
        before: { status: current.status },
        after: { status: nextStatus },
      });

      await completeIdempotency(tx, idempotencyKey, { subscriptionId: current.id, status: nextStatus });
      return current.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedSubscriptionId(response);
  }
}

export async function updateUserSubscriptionPrice(
  userId: string,
  requestId: string,
  subscriptionId: string,
  newAmount: string,
  effectiveDate: string,
): Promise<string> {
  const newAmountMinor = parseSubscriptionPriceUpdate(newAmount);
  const normalizedEffectiveDate = parseSubscriptionEffectiveDate(effectiveDate);
  const scope = "subscription:price";
  const idempotencyKey = { userId, scope, key: requestId };
  const requestHash = hashCanonicalRequest({ subscriptionId, newAmountMinor, effectiveDate: normalizedEffectiveDate });

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedSubscriptionId(reservation.response);

      const current = await tx.subscription.findFirst({
        where: { id: subscriptionId, userId },
        select: { id: true, status: true, amountMinor: true },
      });
      if (!current) {
        throw new SubscriptionRuleError("La suscripción no existe o no pertenece al usuario.");
      }
      if (current.status === "CANCELED") {
        throw new SubscriptionRuleError("No se puede actualizar el precio de una suscripción cancelada.");
      }

      const effectiveDbDate = civilDateToDatabase(normalizedEffectiveDate);
      const existingAtDate = await tx.subscriptionPrice.findUnique({
        where: {
          subscriptionId_effectiveFrom: {
            subscriptionId: current.id,
            effectiveFrom: effectiveDbDate,
          },
        },
        select: { id: true },
      });
      const previousPrice = await tx.subscriptionPrice.findFirst({
        where: { subscriptionId: current.id, effectiveFrom: { lt: effectiveDbDate } },
        orderBy: { effectiveFrom: "desc" },
        select: { id: true },
      });
      const nextPrice = await tx.subscriptionPrice.findFirst({
        where: { subscriptionId: current.id, effectiveFrom: { gt: effectiveDbDate } },
        orderBy: { effectiveFrom: "asc" },
        select: { effectiveFrom: true },
      });
      const settings = await tx.userSettings.findUnique({
        where: { userId },
        select: { timezone: true },
      });

      if (previousPrice) {
        await tx.subscriptionPrice.update({
          where: { id: previousPrice.id },
          data: { effectiveTo: effectiveDbDate },
        });
      }

      if (existingAtDate) {
        await tx.subscriptionPrice.update({
          where: { id: existingAtDate.id },
          data: { amountMinor: newAmountMinor, effectiveTo: nextPrice?.effectiveFrom ?? null },
        });
      } else {
        await tx.subscriptionPrice.create({
          data: {
            userId,
            subscriptionId: current.id,
            amountMinor: newAmountMinor,
            effectiveFrom: effectiveDbDate,
            effectiveTo: nextPrice?.effectiveFrom ?? null,
          },
        });
      }

      await tx.subscriptionOccurrence.updateMany({
        where: {
          subscriptionId: current.id,
          userId,
          status: "FORECAST",
          dueDate: {
            gte: effectiveDbDate,
            ...(nextPrice ? { lt: nextPrice.effectiveFrom } : {}),
          },
        },
        data: { amountMinor: newAmountMinor },
      });

      const today = civilDateToDatabase(
        Temporal.Now.plainDateISO(settings?.timezone ?? product.timezone).toString(),
      );
      const currentPrice = await tx.subscriptionPrice.findFirst({
        where: {
          subscriptionId: current.id,
          effectiveFrom: { lte: today },
          OR: [{ effectiveTo: null }, { effectiveTo: { gt: today } }],
        },
        orderBy: { effectiveFrom: "desc" },
        select: { amountMinor: true },
      });
      if (currentPrice && currentPrice.amountMinor !== current.amountMinor) {
        await tx.subscription.update({
          where: { id: current.id },
          data: { amountMinor: currentPrice.amountMinor },
        });
      }

      await recordAudit(tx, {
        userId,
        entityType: "Subscription",
        entityId: current.id,
        action: "UPDATE",
        before: { status: current.status },
        after: { priceUpdated: true, effectiveDate: normalizedEffectiveDate },
      });

      await completeIdempotency(tx, idempotencyKey, { subscriptionId: current.id });
      return current.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedSubscriptionId(response);
  }
}

const NEED_CATEGORY_SLUGS = new Set([
  "servicios",
  "vivienda",
  "salud",
  "educacion",
  "transporte",
  "cuidado-personal",
]);

async function allocateUniqueOccurrenceKey(
  tx: Prisma.TransactionClient,
  subscriptionId: string,
  preferredKey: string,
  fallbackDateKey: string,
  uniqueSuffix: string,
): Promise<string> {
  const first = await tx.subscriptionOccurrence.findUnique({
    where: { subscriptionId_periodKey: { subscriptionId, periodKey: preferredKey } },
    select: { id: true },
  });
  if (!first) return preferredKey;

  if (fallbackDateKey !== preferredKey) {
    const second = await tx.subscriptionOccurrence.findUnique({
      where: { subscriptionId_periodKey: { subscriptionId, periodKey: fallbackDateKey } },
      select: { id: true },
    });
    if (!second) return fallbackDateKey;
  }

  return `${fallbackDateKey}#${uniqueSuffix}`;
}

export async function recordUserSubscriptionPayment(
  userId: string,
  requestId: string,
  subscriptionId: string,
  paidCivilDate: string,
): Promise<{ subscriptionId: string; operationId: string; nextChargeDate: string }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paidCivilDate)) {
    throw new SubscriptionRuleError("La fecha de pago es inválida.");
  }

  const scope = "subscription:pay";
  const idempotencyKey = { userId, scope, key: requestId };
  const requestHash = hashCanonicalRequest({ subscriptionId, paidCivilDate });

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedSubscriptionPayment(reservation.response);

      const sub = await tx.subscription.findFirst({
        where: { id: subscriptionId, userId },
        include: {
          category: { select: { slug: true } },
          priceHistory: { orderBy: { effectiveFrom: "asc" } },
          occurrences: {
            where: { status: "FORECAST" },
            orderBy: { dueDate: "asc" },
            take: 1,
          },
        },
      });
      if (!sub) {
        throw new SubscriptionRuleError("La suscripción o servicio no existe o no pertenece al usuario.");
      }
      if (sub.status !== "ACTIVE") {
        throw new SubscriptionRuleError("Solo puedes registrar el pago de una suscripción o servicio activo.");
      }

      const [paymentAccount] = await requireActiveAccounts(tx, userId, [sub.paymentAccountId]);
      const scheduledDateStr = sub.nextChargeDate.toISOString().slice(0, 10);
      const scheduledAmountMinor = sub.occurrences[0]?.amountMinor ?? subscriptionPriceAtDate(
        sub.priceHistory.map((price) => ({
          amountMinor: price.amountMinor,
          effectiveFrom: price.effectiveFrom.toISOString().slice(0, 10),
          effectiveTo: price.effectiveTo?.toISOString().slice(0, 10) ?? null,
        })),
        scheduledDateStr,
        sub.amountMinor,
      );
      const builtOp = buildBasicOperation({
        type: "PURCHASE",
        concept: sub.name,
        amount: minorToDecimalString(scheduledAmountMinor),
        civilDate: paidCivilDate,
        accountId: paymentAccount.id,
        accountType: paymentAccount.type,
      });

      const occurredAt = civilDateAtNoon(paidCivilDate);
      const necessity = NEED_CATEGORY_SLUGS.has(sub.category.slug) ? "NEED" : "WANT";

      const createdOperation = await tx.financialOperation.create({
        data: {
          userId,
          createdByUserId: userId,
          type: "PURCHASE",
          status: "POSTED",
          concept: builtOp.concept,
          amountMinor: builtOp.amountMinor,
          occurredAt,
          postedAt: occurredAt,
          civilDate: civilDateToDatabase(paidCivilDate),
          movements: {
            create: [
              {
                accountId: paymentAccount.id,
                kind: builtOp.movement.kind,
                amountMinor: builtOp.movement.amountMinor,
              },
            ],
          },
          purchaseDetail: {
            create: {
              categoryId: sub.categoryId,
              subcategoryId: sub.subcategoryId,
              merchantId: sub.merchantId,
              financingMode: builtOp.purchase ? builtOp.purchase.financingMode : "DEBIT",
              necessity,
              recurrence: "RECURRING",
              isAntExpenseCandidate: false,
              classificationPending: false,
            },
          },
        },
        select: { id: true },
      });

      const openForecast = sub.occurrences[0];

      if (openForecast) {
        await tx.subscriptionOccurrence.update({
          where: { id: openForecast.id },
          data: {
            status: "CONFIRMED",
            operationId: createdOperation.id,
            amountMinor: scheduledAmountMinor,
          },
        });
      } else {
        const preferredCurrentKey = buildOccurrencePeriodKey(scheduledDateStr, sub.frequency);
        const confirmedPeriodKey = await allocateUniqueOccurrenceKey(
          tx,
          sub.id,
          preferredCurrentKey,
          scheduledDateStr,
          createdOperation.id.slice(-8),
        );
        await tx.subscriptionOccurrence.create({
          data: {
            userId,
            subscriptionId: sub.id,
            periodKey: confirmedPeriodKey,
            dueDate: civilDateToDatabase(scheduledDateStr),
            amountMinor: scheduledAmountMinor,
            status: "CONFIRMED",
            operationId: createdOperation.id,
          },
        });
      }

      const advanced = advanceSubscriptionChargeDate(scheduledDateStr, sub.frequency);
      const nextChargeDbDate = civilDateToDatabase(advanced.nextChargeDate);
      const nextChargeAmountMinor = subscriptionPriceAtDate(
        sub.priceHistory.map((price) => ({
          amountMinor: price.amountMinor,
          effectiveFrom: price.effectiveFrom.toISOString().slice(0, 10),
          effectiveTo: price.effectiveTo?.toISOString().slice(0, 10) ?? null,
        })),
        advanced.nextChargeDate,
        scheduledAmountMinor,
      );

      await tx.subscription.update({
        where: { id: sub.id },
        data: { nextChargeDate: nextChargeDbDate },
      });

      const existingNextOccurrence = await tx.subscriptionOccurrence.findUnique({
        where: {
          subscriptionId_periodKey: {
            subscriptionId: sub.id,
            periodKey: advanced.nextPeriodKey,
          },
        },
        select: { id: true, status: true },
      });

      if (!existingNextOccurrence) {
        await tx.subscriptionOccurrence.create({
          data: {
            userId,
            subscriptionId: sub.id,
            periodKey: advanced.nextPeriodKey,
            dueDate: nextChargeDbDate,
            amountMinor: nextChargeAmountMinor,
            status: "FORECAST",
          },
        });
      } else if (existingNextOccurrence.status === "FORECAST") {
        await tx.subscriptionOccurrence.update({
          where: { id: existingNextOccurrence.id },
          data: {
            dueDate: nextChargeDbDate,
            amountMinor: nextChargeAmountMinor,
          },
        });
      } else {
        const fallbackForecastKey = await allocateUniqueOccurrenceKey(
          tx,
          sub.id,
          advanced.nextChargeDate,
          advanced.nextChargeDate,
          `next-${createdOperation.id.slice(-6)}`,
        );
        await tx.subscriptionOccurrence.create({
          data: {
            userId,
            subscriptionId: sub.id,
            periodKey: fallbackForecastKey,
            dueDate: nextChargeDbDate,
            amountMinor: nextChargeAmountMinor,
            status: "FORECAST",
          },
        });
      }

      await recordAudit(tx, {
        userId,
        operationId: createdOperation.id,
        entityType: "FinancialOperation",
        entityId: createdOperation.id,
        action: "CREATE",
        after: {
          operationType: "PURCHASE",
          status: "POSTED",
          movementKinds: [builtOp.movement.kind],
          fromSubscription: true,
        },
      });

      await recordAudit(tx, {
        userId,
        operationId: createdOperation.id,
        entityType: "Subscription",
        entityId: sub.id,
        action: "UPDATE",
        before: { nextChargeDate: scheduledDateStr },
        after: { nextChargeDate: advanced.nextChargeDate, paymentConfirmed: true },
      });

      const result = {
        subscriptionId: sub.id,
        operationId: createdOperation.id,
        nextChargeDate: advanced.nextChargeDate,
      };
      await completeIdempotency(tx, idempotencyKey, result);
      return result;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedSubscriptionPayment(response);
  }
}

function completedSubscriptionPayment(response: Prisma.JsonValue | null): {
  subscriptionId: string;
  operationId: string;
  nextChargeDate: string;
} {
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new Error("La solicitud idempotente todavía no está completa.");
  }
  const obj = response as Prisma.JsonObject;
  if (
    typeof obj.subscriptionId !== "string" ||
    typeof obj.operationId !== "string" ||
    typeof obj.nextChargeDate !== "string"
  ) {
    throw new Error("La respuesta idempotente es inválida.");
  }
  return {
    subscriptionId: obj.subscriptionId,
    operationId: obj.operationId,
    nextChargeDate: obj.nextChargeDate,
  };
}

function completedSubscriptionId(response: Prisma.JsonValue | null): string {
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new Error("La solicitud idempotente todavía no está completa.");
  }
  const id = (response as Prisma.JsonObject).subscriptionId;
  if (typeof id !== "string") throw new Error("La respuesta idempotente es inválida.");
  return id;
}
