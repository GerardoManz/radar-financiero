import "server-only";

import { Prisma } from "@/generated/prisma/client";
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
import { formatMxn } from "@/lib/money";
import {
  buildGoalContribution,
  buildNewBudget,
  buildNewGoal,
  computeGoalProgress,
  PlanningRuleError,
  type NewBudgetInput,
  type NewGoalInput,
} from "@/lib/planning";

export type GoalDto = {
  id: string;
  name: string;
  status: string;
  targetFormatted: string;
  contributedFormatted: string;
  remainingFormatted: string;
  targetDate: string | null;
  progressPercent: number;
};

export type BudgetDto = {
  id: string;
  name: string;
  period: string;
  limitFormatted: string;
  startsOn: string;
};

export async function listUserPlanning(userId: string): Promise<{
  goals: GoalDto[];
  budgets: BudgetDto[];
}> {
  const [goals, budgets] = await Promise.all([
    db.goal.findMany({ where: { userId }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] }),
    db.budget.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }),
  ]);

  return {
    goals: goals.map((goal) => {
      const progress = computeGoalProgress(goal.contributedMinor, goal.targetMinor);
      return {
        id: goal.id,
        name: goal.name,
        status: goal.status,
        targetFormatted: formatMxn(goal.targetMinor),
        contributedFormatted: formatMxn(goal.contributedMinor),
        remainingFormatted: formatMxn(progress.remainingMinor),
        targetDate: goal.targetDate ? goal.targetDate.toISOString().slice(0, 10) : null,
        progressPercent: progress.progressPercent,
      };
    }),
    budgets: budgets.map((budget) => ({
      id: budget.id,
      name: budget.name,
      period: budget.period,
      limitFormatted: formatMxn(budget.limitMinor),
      startsOn: budget.startsOn.toISOString().slice(0, 10),
    })),
  };
}

export async function createUserGoal(
  userId: string,
  requestId: string,
  input: NewGoalInput,
): Promise<string> {
  const built = buildNewGoal(input);
  const scope = "goal:create";
  const idempotencyKey = { userId, scope, key: requestId };
  const requestHash = hashCanonicalRequest({
    name: built.name,
    targetMinor: built.targetMinor,
    contributedMinor: built.contributedMinor,
    targetDate: built.targetDate,
  });

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedId(reservation.response, "goalId");

      const exists = await tx.goal.findUnique({
        where: { userId_name: { userId, name: built.name } },
        select: { id: true },
      });
      if (exists) throw new PlanningRuleError("Ya tienes una meta con ese nombre.");

      const created = await tx.goal.create({
        data: {
          userId,
          name: built.name,
          targetMinor: built.targetMinor,
          contributedMinor: built.contributedMinor,
          targetDate: built.targetDate ? civilDateToDatabase(built.targetDate) : null,
          status: built.status,
        },
      });

      await recordAudit(tx, {
        userId,
        entityType: "Goal",
        entityId: created.id,
        action: "CREATE",
        after: { status: created.status },
      });

      await completeIdempotency(tx, idempotencyKey, { goalId: created.id });
      return created.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedId(response, "goalId");
  }
}

export async function contributeToUserGoal(
  userId: string,
  requestId: string,
  goalId: string,
  amount: string,
): Promise<string> {
  const scope = "goal:contribute";
  const idempotencyKey = { userId, scope, key: requestId };
  const requestHash = hashCanonicalRequest({ goalId, amount: amount.trim() });

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedId(reservation.response, "goalId");

      const current = await tx.goal.findFirst({
        where: { id: goalId, userId },
        select: { id: true, contributedMinor: true, targetMinor: true, status: true },
      });
      if (!current) throw new PlanningRuleError("La meta no existe o no pertenece al usuario.");
      if (current.status === "CANCELED") throw new PlanningRuleError("La meta está cancelada.");

      const updated = buildGoalContribution(current.contributedMinor, current.targetMinor, amount);
      await tx.goal.update({
        where: { id: current.id },
        data: {
          contributedMinor: updated.nextContributedMinor,
          status: updated.nextStatus,
        },
      });

      await recordAudit(tx, {
        userId,
        entityType: "Goal",
        entityId: current.id,
        action: "UPDATE",
        before: { status: current.status },
        after: { status: updated.nextStatus, contributed: true },
      });

      await completeIdempotency(tx, idempotencyKey, { goalId: current.id });
      return current.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedId(response, "goalId");
  }
}

export async function createUserBudget(
  userId: string,
  requestId: string,
  input: NewBudgetInput,
): Promise<string> {
  const built = buildNewBudget(input);
  const scope = "budget:create";
  const idempotencyKey = { userId, scope, key: requestId };
  const requestHash = hashCanonicalRequest({
    name: built.name,
    limitMinor: built.limitMinor,
    startsOn: built.startsOn,
  });

  try {
    return await withSerializableRetry(async (tx) => {
      const reservation = await reserveIdempotency(tx, { ...idempotencyKey, requestHash });
      if (reservation.reused) return completedId(reservation.response, "budgetId");

      const startsOnDb = civilDateToDatabase(built.startsOn);
      const exists = await tx.budget.findUnique({
        where: { userId_name_startsOn: { userId, name: built.name, startsOn: startsOnDb } },
        select: { id: true },
      });
      if (exists) throw new PlanningRuleError("Ya existe un presupuesto con ese nombre para esa fecha.");

      const created = await tx.budget.create({
        data: {
          userId,
          name: built.name,
          limitMinor: built.limitMinor,
          startsOn: startsOnDb,
          period: "MONTHLY",
        },
      });

      await recordAudit(tx, {
        userId,
        entityType: "Budget",
        entityId: created.id,
        action: "CREATE",
        after: { period: created.period },
      });

      await completeIdempotency(tx, idempotencyKey, { budgetId: created.id });
      return created.id;
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const response = await recoverCompletedIdempotency(idempotencyKey, requestHash);
    if (response === undefined) throw error;
    return completedId(response, "budgetId");
  }
}

function completedId(response: Prisma.JsonValue | null, field: "goalId" | "budgetId"): string {
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new Error("La solicitud idempotente todavía no está completa.");
  }
  const value = (response as Prisma.JsonObject)[field];
  if (typeof value !== "string") throw new Error("La respuesta idempotente es inválida.");
  return value;
}
