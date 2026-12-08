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
import { civilDateToDatabase } from "@/lib/dates";
import { db } from "@/lib/db";
import { hashCanonicalRequest } from "@/lib/idempotency";
import { formatMxn, minorToDecimalString, minorToJson } from "@/lib/money";
import {
  annualizedMinor,
  monthlyEquivalentMinor,
} from "@/lib/radar-insights";
import {
  assertSubscriptionStatusTransition,
  buildNewSubscription,
  parseSubscriptionPriceUpdate,
  SubscriptionRuleError,
  type NewSubscriptionInput,
  type SubscriptionStatusKind,
} from "@/lib/subscription";

export type UserSubscriptionDto = {
  id: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  paymentAccountName: string;
  frequency: "MONTHLY" | "ANNUAL";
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
  const rows = await dbListSubscriptions(userId);
  return rows.map((row) => {
    const monthly = monthlyEquivalentMinor(row.amountMinor, row.frequency);
    const annual = annualizedMinor(monthly);
    return {
      id: row.id,
      name: row.name,
      categorySlug: row.category.slug,
      categoryName: row.category.name,
      paymentAccountName: row.paymentAccount.name,
      frequency: row.frequency,
      status: row.status,
      amountMinor: minorToJson(row.amountMinor),
      decimalAmount: minorToDecimalString(row.amountMinor),
      formattedAmount: formatMxn(row.amountMinor),
      formattedMonthly: formatMxn(monthly),
      formattedAnnual: formatMxn(annual),
      nextChargeDate: row.nextChargeDate.toISOString().slice(0, 10),
      priceChangesCount: row._count.priceHistory,
    };
  });
}

async function dbListSubscriptions(userId: string) {
  return db.subscription.findMany({
    where: { userId },
    include: {
      category: { select: { slug: true, name: true } },
      paymentAccount: { select: { name: true } },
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
  const scope = "subscription:price";
  const idempotencyKey = { userId, scope, key: requestId };
  const requestHash = hashCanonicalRequest({ subscriptionId, newAmountMinor, effectiveDate });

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

      const effectiveDbDate = civilDateToDatabase(effectiveDate);
      await tx.subscription.update({
        where: { id: current.id },
        data: { amountMinor: newAmountMinor },
      });

      await tx.subscriptionPrice.upsert({
        where: {
          subscriptionId_effectiveFrom: {
            subscriptionId: current.id,
            effectiveFrom: effectiveDbDate,
          },
        },
        create: {
          userId,
          subscriptionId: current.id,
          amountMinor: newAmountMinor,
          effectiveFrom: effectiveDbDate,
        },
        update: {
          amountMinor: newAmountMinor,
        },
      });

      await recordAudit(tx, {
        userId,
        entityType: "Subscription",
        entityId: current.id,
        action: "UPDATE",
        before: { status: current.status },
        after: { priceUpdated: true },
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

function completedSubscriptionId(response: Prisma.JsonValue | null): string {
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new Error("La solicitud idempotente todavía no está completa.");
  }
  const id = (response as Prisma.JsonObject).subscriptionId;
  if (typeof id !== "string") throw new Error("La respuesta idempotente es inválida.");
  return id;
}
