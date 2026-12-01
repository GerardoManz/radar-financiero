import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { FinancialAccountAccessError } from "@/lib/financial-account";

export type OwnedAccountReference = {
  id: string;
  type: "CASH" | "CHECKING" | "SAVINGS" | "CREDIT_CARD" | "INVESTMENT";
  status: "ACTIVE" | "ARCHIVED";
};

export async function requireActiveAccounts(
  tx: Prisma.TransactionClient,
  userId: string,
  accountIds: readonly string[],
): Promise<OwnedAccountReference[]> {
  const uniqueIds = [...new Set(accountIds)];
  const accounts = await tx.financialAccount.findMany({
    where: { id: { in: uniqueIds }, userId },
    select: { id: true, type: true, status: true },
  });

  for (const accountId of uniqueIds) {
    if (!accounts.some((account) => account.id === accountId)) {
      throw new FinancialAccountAccessError("NOT_FOUND");
    }
  }

  for (const account of accounts) {
    if (account.status === "ARCHIVED") {
      throw new FinancialAccountAccessError("ARCHIVED");
    }
  }

  return accounts;
}
