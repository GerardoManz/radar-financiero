import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { recordAudit } from "@/data/audit-events";
import {
  completeIdempotency,
  recoverCompletedIdempotency,
  reserveIdempotency,
  withSerializableRetry,
} from "@/data/idempotency";
import {
  calculateCurrentBalanceMinor,
  FinancialAccountAccessError,
  planAccountUpdate,
  type AccountMetadataPatch,
  type NewFinancialAccount,
} from "@/lib/financial-account";
import { db } from "@/lib/db";
import { hashCanonicalRequest } from "@/lib/idempotency";
import { formatMxn } from "@/lib/money";

export type FinancialAccountDto = {
  id: string;
  name: string;
  type: NewFinancialAccount["type"];
  institution: string | null;
  lastFour: string | null;
  openingBalance: string;
  currentBalance: string;
  creditLimit: string | null;
  status: "ACTIVE" | "ARCHIVED";
};

export type ListFinancialAccountsOptions = {
  includeArchived?: boolean;
};

export async function listFinancialAccounts(
  userId: string,
  options: ListFinancialAccountsOptions = {},
): Promise<FinancialAccountDto[]> {
  const statusFilter = options.includeArchived ? undefined : ("ACTIVE" as const);

  const { accounts, movementTotals } = await db.$transaction(async (tx) => {
    const listedAccounts = await tx.financialAccount.findMany({
      where: { userId, ...(statusFilter ? { status: statusFilter } : {}) },
      include: { creditCard: true },
      orderBy: [{ status: "asc" }, { type: "asc" }, { name: "asc" }],
    });
    const accountIds = listedAccounts.map((account) => account.id);
    const totals = accountIds.length === 0
      ? []
      : await tx.accountMovement.groupBy({
          by: ["accountId"],
          where: {
            userId,
            accountId: { in: accountIds },
            operation: { status: "POSTED" },
          },
          _sum: { amountMinor: true },
        });

    return { accounts: listedAccounts, movementTotals: totals };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });

  const movementTotalByAccount = new Map(
    movementTotals.map((total) => [total.accountId, total._sum.amountMinor ?? 0n]),
  );

  return accounts.map((account) => ({
    id: account.id,
    name: account.name,
    type: account.type,
    institution: account.institution,
    lastFour: account.lastFour,
    openingBalance: formatMxn(account.openingBalanceMinor),
    currentBalance: formatMxn(calculateCurrentBalanceMinor(
      account.openingBalanceMinor,
      [movementTotalByAccount.get(account.id) ?? 0n],
    )),
    creditLimit: account.creditCard?.creditLimitMinor
      ? formatMxn(account.creditCard.creditLimitMinor)
      : null,
    status: account.status,
  }));
}

export async function createFinancialAccount(
  userId: string,
  requestId: string,
  account: NewFinancialAccount,
): Promise<string> {
  const scope = "financial-account:create";
  const requestHash = hashCanonicalRequest({
    name: account.name,
    type: account.type,
    institution: account.institution,
    lastFour: account.lastFour,
    openingBalanceMinor: account.openingBalanceMinor,
    creditCard: account.creditCard
      ? {
          statementDay: account.creditCard.statementDay,
          paymentDueDay: account.creditCard.paymentDueDay,
          creditLimitMinor: account.creditCard.creditLimitMinor,
        }
      : null,
  });
  const idempotencyKey = { userId, scope, key: requestId };

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, {
        ...idempotencyKey,
        requestHash,
      });
      if (reservation.reused) return completedAccountId(reservation.response);

      const created = await tx.financialAccount.create({
        data: {
          userId,
          name: account.name,
          type: account.type,
          institution: account.institution,
          lastFour: account.lastFour,
          openingBalanceMinor: account.openingBalanceMinor,
          creditCard: account.creditCard ? { create: account.creditCard } : undefined,
        },
      });
      await recordAudit(tx, {
        userId,
        entityType: "FinancialAccount",
        entityId: created.id,
        action: "CREATE",
        after: {
          accountType: created.type,
          status: created.status,
          hasInstitution: created.institution !== null,
          hasLastFour: created.lastFour !== null,
          hasCreditCardConfig: account.creditCard !== null,
        },
      });
      await completeIdempotency(tx, idempotencyKey, { accountId: created.id });
      return created.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedAccountId(response);
  }
}

export async function updateFinancialAccount(
  userId: string,
  requestId: string,
  accountId: string,
  patch: AccountMetadataPatch,
): Promise<string> {
  const scope = "financial-account:update";
  const requestHash = hashCanonicalRequest({
    accountId,
    name: patch.name,
    institution: patch.institution,
    lastFour: patch.lastFour,
    type: patch.type,
    statementDay: patch.statementDay ?? null,
    paymentDueDay: patch.paymentDueDay ?? null,
    creditLimit: patch.creditLimit ?? null,
  });
  const idempotencyKey = { userId, scope, key: requestId };

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedAccountId(reservation.response);

      const current = await tx.financialAccount.findFirst({
        where: { id: accountId, userId },
        include: {
          creditCard: true,
          _count: {
            select: { movements: true, subscriptions: true, installmentPlans: true, payments: true },
          },
        },
      });
      if (!current) throw new FinancialAccountAccessError("NOT_FOUND");
      if (current.status === "ARCHIVED") throw new FinancialAccountAccessError("ARCHIVED");

      const plan = planAccountUpdate(current, patch, {
        hasFinancialFacts: Object.values(current._count).some((count) => count > 0),
      });

      const updated = await tx.financialAccount.update({
        where: { id: current.id },
        data: {
          name: plan.name,
          institution: plan.institution,
          lastFour: plan.lastFour,
          type: plan.type,
          creditCard: creditCardMutation(plan.creditCardAction, plan.creditCard),
        },
      });
      await recordAudit(tx, {
        userId,
        entityType: "FinancialAccount",
        entityId: updated.id,
        action: "UPDATE",
        before: {
          name: current.name,
          institution: current.institution,
          lastFour: current.lastFour,
          accountType: current.type,
          status: current.status,
        },
        after: {
          name: updated.name,
          institution: updated.institution,
          lastFour: updated.lastFour,
          accountType: updated.type,
          status: updated.status,
          creditCardAction: plan.creditCardAction,
        },
      });
      await completeIdempotency(tx, idempotencyKey, { accountId: updated.id });
      return updated.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedAccountId(response);
  }
}

export async function archiveFinancialAccount(
  userId: string,
  requestId: string,
  accountId: string,
): Promise<string> {
  const scope = "financial-account:archive";
  const requestHash = hashCanonicalRequest({ accountId, action: "archive" });
  const idempotencyKey = { userId, scope, key: requestId };

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedAccountId(reservation.response);

      const account = await tx.financialAccount.findFirst({
        where: { id: accountId, userId },
        select: { id: true, status: true },
      });
      if (!account) throw new FinancialAccountAccessError("NOT_FOUND");
      if (account.status === "ARCHIVED") throw new FinancialAccountAccessError("ALREADY_ARCHIVED");

      await tx.financialAccount.update({
        where: { id: account.id },
        data: { status: "ARCHIVED" },
      });
      await recordAudit(tx, {
        userId,
        entityType: "FinancialAccount",
        entityId: account.id,
        action: "ARCHIVE",
        before: { status: "ACTIVE" },
        after: { status: "ARCHIVED" },
      });
      await completeIdempotency(tx, idempotencyKey, { accountId: account.id, status: "ARCHIVED" });
      return account.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedAccountId(response);
  }
}

function creditCardMutation(
  action: "none" | "create" | "update" | "delete",
  creditCard: { statementDay: number; paymentDueDay: number; creditLimitMinor: bigint } | null,
) {
  if (action === "none") return undefined;
  if (action === "delete") return { delete: true as const };
  if (!creditCard) throw new Error("Falta la configuración de la tarjeta.");
  return action === "create"
    ? { create: creditCard }
    : { update: creditCard };
}

function completedAccountId(response: Prisma.JsonValue | null): string {
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new Error("La solicitud idempotente todavía no está completa.");
  }
  const accountId = (response as Prisma.JsonObject).accountId;
  if (typeof accountId !== "string") throw new Error("La respuesta idempotente es inválida.");
  return accountId;
}
