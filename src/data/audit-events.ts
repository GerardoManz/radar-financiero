import "server-only";

import { Prisma } from "@/generated/prisma/client";

const AUDIT_RULES_VERSION = "1";

export type AuditAction = "CREATE" | "UPDATE" | "ARCHIVE";

type AuditInput = {
  userId: string;
  operationId?: string;
  entityType: "FinancialAccount" | "FinancialOperation" | "Subscription" | "InstallmentPlan" | "Budget" | "Goal" | "MonthlyClose" | "UserSettings";
  entityId: string;
  action: AuditAction;
  before?: Prisma.InputJsonObject;
  after: Prisma.InputJsonObject;
};

export async function recordAudit(tx: Prisma.TransactionClient, input: AuditInput): Promise<void> {
  await tx.auditEvent.create({
    data: {
      userId: input.userId,
      actorUserId: input.userId,
      operationId: input.operationId,
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      before: input.before
        ? { rulesVersion: AUDIT_RULES_VERSION, ...input.before }
        : undefined,
      after: {
        rulesVersion: AUDIT_RULES_VERSION,
        ...input.after,
      },
    },
  });
}
