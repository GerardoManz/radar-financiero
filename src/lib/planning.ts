import Decimal from "decimal.js";

import { decimalToMinor, MONEY_ROUNDING } from "@/lib/money";
import { computeSharePercent } from "@/lib/radar-insights";

export class PlanningRuleError extends Error {}

export type BudgetAlertLevel = "safe" | "warning" | "exceeded";

export type BudgetScopeOption = {
  slug: string;
  label: string;
  categoryName: string | null;
};

export const BUDGET_SCOPE_OPTIONS: ReadonlyArray<BudgetScopeOption> = [
  { slug: "", label: "Todo el gasto del mes", categoryName: null },
  { slug: "alimentos-y-salidas", label: "Alimentos y salidas (súper, restaurantes, delivery)", categoryName: "Alimentos y salidas" },
  { slug: "servicios", label: "Servicios del hogar (luz, agua, internet, gas, celular)", categoryName: "Servicios" },
  { slug: "transporte", label: "Transporte y gasolina", categoryName: "Transporte" },
  { slug: "gastos-hormiga", label: "Gastos hormiga", categoryName: "Gastos hormiga" },
  { slug: "entretenimiento", label: "Entretenimiento (cine, conciertos, salidas)", categoryName: "Entretenimiento" },
  { slug: "comercio-electronico", label: "Compras en línea y tiendas (Amazon, Mercado Libre)", categoryName: "Comercio electrónico" },
  { slug: "video", label: "Streaming de video", categoryName: "Video" },
  { slug: "musica", label: "Música", categoryName: "Música" },
  { slug: "software-nube-e-ia", label: "Software, nube e IA", categoryName: "Software, nube e IA" },
  { slug: "vivienda", label: "Vivienda (renta, hipoteca, mantenimiento)", categoryName: "Vivienda" },
  { slug: "salud", label: "Salud y farmacia", categoryName: "Salud" },
  { slug: "educacion", label: "Educación y colegiaturas", categoryName: "Educación" },
  { slug: "cuidado-personal", label: "Cuidado personal y gimnasio", categoryName: "Cuidado personal" },
];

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
  categorySlug?: string;
};

export type BuiltBudget = {
  name: string;
  limitMinor: bigint;
  startsOn: string;
  categorySlug: string | null;
  categoryName: string | null;
};

export function resolveBudgetScopeOption(rawSlug?: string | null): BudgetScopeOption {
  const normalized = rawSlug?.trim() ?? "";
  if (!normalized) {
    return BUDGET_SCOPE_OPTIONS[0];
  }
  const found = BUDGET_SCOPE_OPTIONS.find((option) => option.slug === normalized);
  if (!found) {
    throw new PlanningRuleError("La categoría del presupuesto no es válida.");
  }
  return found;
}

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
  const scope = resolveBudgetScopeOption(input.categorySlug);

  return {
    name,
    limitMinor,
    startsOn: input.startsOn,
    categorySlug: scope.slug || null,
    categoryName: scope.categoryName,
  };
}

export type BudgetUsageEvaluation = {
  spentMinor: bigint;
  remainingMinor: bigint;
  exceededByMinor: bigint;
  usagePercent: number;
  barPercent: number;
  alertLevel: BudgetAlertLevel;
};

export function evaluateBudgetUsage(spentMinor: bigint, limitMinor: bigint): BudgetUsageEvaluation {
  if (limitMinor <= 0n) {
    throw new PlanningRuleError("El límite del presupuesto debe ser mayor que cero.");
  }

  const normalizedSpentMinor = spentMinor < 0n ? 0n : spentMinor;
  const remainingMinor = limitMinor > normalizedSpentMinor ? limitMinor - normalizedSpentMinor : 0n;
  const exceededByMinor = normalizedSpentMinor > limitMinor ? normalizedSpentMinor - limitMinor : 0n;

  const isExceeded = normalizedSpentMinor >= limitMinor;
  const isWarning = !isExceeded && normalizedSpentMinor * 100n >= limitMinor * 80n;
  const alertLevel: BudgetAlertLevel = isExceeded ? "exceeded" : isWarning ? "warning" : "safe";

  const rawPercent = Number(
    new Decimal(normalizedSpentMinor.toString())
      .times(100)
      .div(new Decimal(limitMinor.toString()))
      .toDecimalPlaces(0, MONEY_ROUNDING)
      .toFixed(0),
  );

  let usagePercent = rawPercent;
  if (!isExceeded && usagePercent >= 100) {
    usagePercent = 99;
  } else if (alertLevel === "safe" && usagePercent >= 80) {
    usagePercent = 79;
  }

  const barPercent = Math.max(0, Math.min(100, usagePercent));

  return {
    spentMinor: normalizedSpentMinor,
    remainingMinor,
    exceededByMinor,
    usagePercent,
    barPercent,
    alertLevel,
  };
}

export type BudgetConsumptionItem = {
  civilDate: string;
  categorySlug: string | null;
  isAnt: boolean;
  netMinor: bigint;
};

export function matchBudgetSpentMinor(
  budget: {
    categorySlug: string | null;
    startsOn: string;
    endsOn?: string | null;
  },
  currentMonthKey: string,
  items: ReadonlyArray<BudgetConsumptionItem>,
): bigint {
  const monthStart = `${currentMonthKey}-01`;
  const effectiveStart = budget.startsOn > monthStart ? budget.startsOn : monthStart;

  let total = 0n;
  for (const item of items) {
    if (!item.civilDate.startsWith(`${currentMonthKey}-`)) continue;
    if (item.civilDate < effectiveStart) continue;
    if (budget.endsOn && item.civilDate > budget.endsOn) continue;

    if (!budget.categorySlug) {
      total += item.netMinor;
      continue;
    }

    if (budget.categorySlug === "gastos-hormiga") {
      if (item.categorySlug === "gastos-hormiga" || item.isAnt) {
        total += item.netMinor;
      }
      continue;
    }

    if (item.categorySlug === budget.categorySlug) {
      total += item.netMinor;
    }
  }

  return total < 0n ? 0n : total;
}
