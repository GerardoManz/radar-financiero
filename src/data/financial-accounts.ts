import "server-only";

import { createHash } from "node:crypto";

import { Prisma } from "@/generated/prisma/client";
import type { NewFinancialAccount } from "@/lib/financial-account";
import { db } from "@/lib/db";
import { formatMxn } from "@/lib/money";

export type FinancialAccountDto = {
  id: string;
  name: string;
  type: NewFinancialAccount["type"];
  institution: string | null;
  lastFour: string | null;
  openingBalance: string;
  creditLimit: string | null;
};

export async function listFinancialAccounts(userId: string): Promise<FinancialAccountDto[]> {
  const accounts = await db.financialAccount.findMany({
    where: { userId, status: "ACTIVE" },
    include: { creditCard: true },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });

  return accounts.map((account) => ({
    id: account.id,
    name: account.name,
    type: account.type,
    institution: account.institution,
    lastFour: account.lastFour,
    openingBalance: formatMxn(account.openingBalanceMinor),
    creditLimit: account.creditCard?.creditLimitMinor
      ? formatMxn(account.creditCard.creditLimitMinor)
      : null,
  }));
}

export async function createFinancialAccount(
  userId: string,
  requestId: string,
  account: NewFinancialAccount,
): Promise<string> {
  const requestHash = createHash("sha256").update(JSON.stringify({
    ...account,
    openingBalanceMinor: account.openingBalanceMinor.toString(),
    creditCard: account.creditCard
      ? { ...account.creditCard, creditLimitMinor: account.creditCard.creditLimitMinor.toString() }
      : null,
  })).digest("hex");

  try {
    return await db.$transaction(async (tx) => {
      const previous = await tx.idempotencyRecord.findUnique({
        where: { userId_scope_key: { userId, scope: "financial-account:create", key: requestId } },
      });

      if (previous) return completedAccountId(previous.requestHash, requestHash, previous.response);

      await tx.idempotencyRecord.create({
        data: { userId, scope: "financial-account:create", key: requestId, requestHash },
      });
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
      await tx.idempotencyRecord.update({
        where: { userId_scope_key: { userId, scope: "financial-account:create", key: requestId } },
        data: { status: "COMPLETED", response: { accountId: created.id } },
      });
      return created.id;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const previous = await db.idempotencyRecord.findUnique({
      where: { userId_scope_key: { userId, scope: "financial-account:create", key: requestId } },
    });
    if (!previous) throw error;
    return completedAccountId(previous.requestHash, requestHash, previous.response);
  }
}

function completedAccountId(storedHash: string, requestHash: string, response: Prisma.JsonValue | null): string {
  if (storedHash !== requestHash) throw new Error("La clave de idempotencia ya fue usada con otros datos.");
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new Error("La solicitud idempotente todavía no está completa.");
  }
  const accountId = (response as Prisma.JsonObject).accountId;
  if (typeof accountId !== "string") throw new Error("La respuesta idempotente es inválida.");
  return accountId;
}
