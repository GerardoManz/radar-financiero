import "server-only";

import { Temporal } from "@js-temporal/polyfill";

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
  evaluateBudgetUsage,
  matchBudgetSpentMinor,
  PlanningRuleError,
  type BudgetAlertLevel,
  type BudgetConsumptionItem,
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
  scopeLabel: string;
  categorySlug: string | null;
  limitFormatted: string;
  spentFormatted: string;
  remainingFormatted: string;
  exceededByFormatted: string | null;
  usagePercent: number;
  barPercent: number;
  alertLevel: BudgetAlertLevel;
  startsOn: string;
  periodKey: string;
};

export async function listUserPlanning(
  userId: string,
  currentMonthKey?: string,
): Promise<{
  goals: GoalDto[];
  budgets: BudgetDto[];
}> {
  let resolvedMonthKey = currentMonthKey;
  if (!resolvedMonthKey) {
    const settings = await db.userSettings.findUnique({
      where: { userId },
      select: { timezone: true },
    });
    const timezone = settings?.timezone ?? "America/Mexico_City";
    resolvedMonthKey = Temporal.Now.plainDateISO(timezone).toPlainYearMonth().toString();
  }

  const yearMonth = Temporal.PlainYearMonth.from(resolvedMonthKey);
  const monthStartDb = civilDateToDatabase(yearMonth.toPlainDate({ day: 1 }).toString());
  const nextMonthStartDb = civilDateToDatabase(
    yearMonth.add({ months: 1 }).toPlainDate({ day: 1 }).toString(),
  );

  const [goals, budgets, monthOperations] = await Promise.all([
    db.goal.findMany({ where: { userId }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] }),
    db.budget.findMany({
      where: { userId },
      include: { category: { select: { name: true, slug: true } } },
      orderBy: { createdAt: "desc" },
    }),
    db.financialOperation.findMany({
      where: {
        userId,
        status: "POSTED",
        type: { in: ["PURCHASE", "REFUND"] },
        civilDate: { gte: monthStartDb, lt: nextMonthStartDb },
      },
      select: {
        type: true,
        amountMinor: true,
        civilDate: true,
        purchaseDetail: {
          select: {
            isAntExpenseCandidate: true,
            category: { select: { slug: true } },
          },
        },
        refundAsRefund: {
          select: {
            originalOperation: {
              select: {
                purchaseDetail: {
                  select: {
                    isAntExpenseCandidate: true,
                    category: { select: { slug: true } },
                  },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  const consumptionItems: BudgetConsumptionItem[] = monthOperations.map((op) => {
    const civilDate = op.civilDate.toISOString().slice(0, 10);
    if (op.type === "REFUND") {
      const originalDetail = op.refundAsRefund?.originalOperation?.purchaseDetail;
      return {
        civilDate,
        categorySlug: originalDetail?.category?.slug ?? null,
        isAnt: Boolean(originalDetail?.isAntExpenseCandidate),
        netMinor: -op.amountMinor,
      };
    }

    return {
      civilDate,
      categorySlug: op.purchaseDetail?.category?.slug ?? null,
      isAnt: Boolean(op.purchaseDetail?.isAntExpenseCandidate),
      netMinor: op.amountMinor,
    };
  });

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
    budgets: budgets.map((budget) => {
      const startsOn = budget.startsOn.toISOString().slice(0, 10);
      const endsOn = budget.endsOn ? budget.endsOn.toISOString().slice(0, 10) : null;
      const categorySlug = budget.category?.slug ?? null;
      const spentMinor = matchBudgetSpentMinor(
        { categorySlug, startsOn, endsOn },
        resolvedMonthKey,
        consumptionItems,
      );
      const usage = evaluateBudgetUsage(spentMinor, budget.limitMinor);

      return {
        id: budget.id,
        name: budget.name,
        period: budget.period,
        scopeLabel: budget.category?.name ?? "Todo el gasto del mes",
        categorySlug,
        limitFormatted: formatMxn(budget.limitMinor),
        spentFormatted: formatMxn(usage.spentMinor),
        remainingFormatted: formatMxn(usage.remainingMinor),
        exceededByFormatted: usage.exceededByMinor > 0n ? formatMxn(usage.exceededByMinor) : null,
        usagePercent: usage.usagePercent,
        barPercent: usage.barPercent,
        alertLevel: usage.alertLevel,
        startsOn,
        periodKey: resolvedMonthKey,
      };
    }),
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
    categorySlug: built.categorySlug,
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

      const category = built.categorySlug && built.categoryName
        ? await tx.category.upsert({
            where: { userId_slug: { userId, slug: built.categorySlug } },
            create: { userId, name: built.categoryName, slug: built.categorySlug, isSystem: true },
            update: {},
            select: { id: true },
          })
        : null;

      const created = await tx.budget.create({
        data: {
          userId,
          name: built.name,
          limitMinor: built.limitMinor,
          startsOn: startsOnDb,
          period: "MONTHLY",
          categoryId: category?.id ?? null,
        },
      });

      await recordAudit(tx, {
        userId,
        entityType: "Budget",
        entityId: created.id,
        action: "CREATE",
        after: { period: created.period, hasCategory: Boolean(category?.id) },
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
