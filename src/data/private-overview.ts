import "server-only";

import { db } from "@/lib/db";

export type PrivateOverview = {
  accounts: number;
  operations: number;
  activeSubscriptions: number;
  openInstallments: number;
};

export async function getPrivateOverview(userId: string): Promise<PrivateOverview> {
  const [accounts, operations, activeSubscriptions, openInstallments] = await Promise.all([
    db.financialAccount.count({ where: { userId, status: "ACTIVE" } }),
    db.financialOperation.count({ where: { userId, status: { in: ["PENDING", "POSTED"] } } }),
    db.subscription.count({ where: { userId, status: "ACTIVE" } }),
    db.installment.count({
      where: { userId, status: { in: ["SCHEDULED", "PARTIALLY_PAID", "OVERDUE"] } },
    }),
  ]);

  return { accounts, operations, activeSubscriptions, openInstallments };
}
