import { decimalToMinor } from "@/lib/money";
import { computeSharePercent } from "@/lib/radar-insights";

export class PlanningRuleError extends Error {}

export type NewGoalInput = {
  name: string;
  targetAmount: string;
  initialContribution?: string;
  targetDate?: string;
};

export type BuiltGoal = {
  name: string;
  targetMinor: bigint;
  contributedMinor: bigint;
  targetDate: string | null;
  status: "ACTIVE" | "COMPLETED";
};

export function buildNewGoal(input: NewGoalInput): BuiltGoal {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 80) {
    throw new PlanningRuleError("El nombre de la meta debe tener entre 2 y 80 caracteres.");
  }

  const targetMinor = decimalToMinor(input.targetAmount);
  if (targetMinor <= 0n) {
    throw new PlanningRuleError("El objetivo de la meta debe ser mayor que cero.");
  }

  const rawInitial = input.initialContribution?.trim() ?? "";
  const contributedMinor = rawInitial ? decimalToMinor(rawInitial) : 0n;
  if (contributedMinor < 0n) {
    throw new PlanningRuleError("La aportación inicial no puede ser negativa.");
  }

  const targetDate = input.targetDate?.trim() || null;
  if (targetDate && !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
    throw new PlanningRuleError("La fecha objetivo es inválida.");
  }

  return {
    name,
    targetMinor,
    contributedMinor,
    targetDate,
    status: contributedMinor >= targetMinor ? "COMPLETED" : "ACTIVE",
  };
}

export function buildGoalContribution(currentMinor: bigint, targetMinor: bigint, deltaAmount: string): {
  nextContributedMinor: bigint;
  nextStatus: "ACTIVE" | "COMPLETED";
  deltaMinor: bigint;
} {
  const deltaMinor = decimalToMinor(deltaAmount);
  if (deltaMinor <= 0n) {
    throw new PlanningRuleError("La aportación debe ser mayor que cero.");
  }
  const nextContributedMinor = currentMinor + deltaMinor;
  return {
    deltaMinor,
    nextContributedMinor,
    nextStatus: nextContributedMinor >= targetMinor ? "COMPLETED" : "ACTIVE",
  };
}

export function computeGoalProgress(contributedMinor: bigint, targetMinor: bigint): {
  remainingMinor: bigint;
  progressPercent: number;
} {
  const remainingMinor = targetMinor > contributedMinor ? targetMinor - contributedMinor : 0n;
  return {
    remainingMinor,
    progressPercent: computeSharePercent(contributedMinor, targetMinor),
  };
}

export type NewBudgetInput = {
  name: string;
  limitAmount: string;
  startsOn: string;
};

export type BuiltBudget = {
  name: string;
  limitMinor: bigint;
  startsOn: string;
};

export function buildNewBudget(input: NewBudgetInput): BuiltBudget {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 80) {
    throw new PlanningRuleError("El nombre del presupuesto debe tener entre 2 y 80 caracteres.");
  }
  const limitMinor = decimalToMinor(input.limitAmount);
  if (limitMinor <= 0n) {
    throw new PlanningRuleError("El límite del presupuesto debe ser mayor que cero.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.startsOn)) {
    throw new PlanningRuleError("La fecha de inicio del presupuesto es inválida.");
  }

  return { name, limitMinor, startsOn: input.startsOn };
}
