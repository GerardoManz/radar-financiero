import { describe, expect, it } from "vitest";

import {
  buildGoalContribution,
  buildNewBudget,
  buildNewGoal,
  computeGoalProgress,
  evaluateBudgetUsage,
  matchBudgetSpentMinor,
  PlanningRuleError,
} from "@/lib/planning";

describe("reglas puras de metas y presupuestos", () => {
  it("crea metas exactas en BigInt y calcula avance sin convertir importes", () => {
    const goal = buildNewGoal({
      name: "Fondo de emergencia",
      targetAmount: "60000.00",
      initialContribution: "15000.00",
      targetDate: "2027-12-01",
    });

    expect(goal.targetMinor).toBe(6000000n);
    expect(goal.contributedMinor).toBe(1500000n);
    expect(goal.status).toBe("ACTIVE");

    const progress = computeGoalProgress(goal.contributedMinor, goal.targetMinor);
    expect(progress.remainingMinor).toBe(4500000n);
    expect(progress.progressPercent).toBe(25);
  });

  it("completa una meta al alcanzar o superar el objetivo", () => {
    const updated = buildGoalContribution(500000n, 600000n, "1000.00");
    expect(updated.nextContributedMinor).toBe(600000n);
    expect(updated.nextStatus).toBe("COMPLETED");
  });

  it("rechaza presupuestos y metas con importes o categorías inválidas", () => {
    expect(() =>
      buildNewGoal({ name: "Meta", targetAmount: "0" }),
    ).toThrow(PlanningRuleError);

    expect(() =>
      buildNewBudget({ name: "Streaming", limitAmount: "0", startsOn: "2026-12-01" }),
    ).toThrow(PlanningRuleError);

    expect(() =>
      buildNewBudget({
        name: "Streaming",
        limitAmount: "500.00",
        startsOn: "2026-12-01",
        categorySlug: "categoria-inexistente",
      }),
    ).toThrow(PlanningRuleError);
  });

  it("evalúa alertas de presupuesto en safe (<80%), warning (>=80%) y exceeded (>=100%) con BigInt exacto", () => {
    const safe = evaluateBudgetUsage(45000n, 100000n);
    expect(safe.alertLevel).toBe("safe");
    expect(safe.usagePercent).toBe(45);
    expect(safe.remainingMinor).toBe(55000n);
    expect(safe.exceededByMinor).toBe(0n);

    const nearWarningBoundary = evaluateBudgetUsage(79999n, 100000n);
    expect(nearWarningBoundary.alertLevel).toBe("safe");
    expect(nearWarningBoundary.usagePercent).toBe(79);

    const warning = evaluateBudgetUsage(80000n, 100000n);
    expect(warning.alertLevel).toBe("warning");
    expect(warning.usagePercent).toBe(80);
    expect(warning.remainingMinor).toBe(20000n);

    const nearLimit = evaluateBudgetUsage(99900n, 100000n);
    expect(nearLimit.alertLevel).toBe("warning");
    expect(nearLimit.usagePercent).toBe(99);
    expect(nearLimit.remainingMinor).toBe(100n);

    const exceeded = evaluateBudgetUsage(125000n, 100000n);
    expect(exceeded.alertLevel).toBe("exceeded");
    expect(exceeded.usagePercent).toBe(125);
    expect(exceeded.barPercent).toBe(100);
    expect(exceeded.remainingMinor).toBe(0n);
    expect(exceeded.exceededByMinor).toBe(25000n);

    const negativeNet = evaluateBudgetUsage(-5000n, 100000n);
    expect(negativeNet.spentMinor).toBe(0n);
    expect(negativeNet.alertLevel).toBe("safe");
  });

  it("cruza consumo mensual neto (compras menos devoluciones) por categoría, gastos hormiga o mes completo", () => {
    const items = [
      { civilDate: "2026-12-03", categorySlug: "servicios", isAnt: false, netMinor: 65000n },
      { civilDate: "2026-12-05", categorySlug: "alimentos-y-salidas", isAnt: false, netMinor: 120000n },
      { civilDate: "2026-12-06", categorySlug: "alimentos-y-salidas", isAnt: false, netMinor: -20000n },
      { civilDate: "2026-12-08", categorySlug: "alimentos-y-salidas", isAnt: true, netMinor: 4500n },
      { civilDate: "2026-12-09", categorySlug: "gastos-hormiga", isAnt: true, netMinor: 3800n },
      { civilDate: "2026-11-30", categorySlug: "servicios", isAnt: false, netMinor: 99900n },
    ];

    // Total monthly net consumption in 2026-12: 650 + 1200 - 200 + 45 + 38 = $1,733.00 (173300n)
    expect(
      matchBudgetSpentMinor({ categorySlug: null, startsOn: "2026-12-01" }, "2026-12", items),
    ).toBe(173300n);

    // Servicios in 2026-12: $650.00 (ignores Nov 30)
    expect(
      matchBudgetSpentMinor({ categorySlug: "servicios", startsOn: "2026-01-01" }, "2026-12", items),
    ).toBe(65000n);

    // Gastos hormiga includes explicit gastos-hormiga + ant-flagged items: 4500n + 3800n = 8300n
    expect(
      matchBudgetSpentMinor({ categorySlug: "gastos-hormiga", startsOn: "2026-12-01" }, "2026-12", items),
    ).toBe(8300n);

    // Future budget doesn't accumulate current month purchases before startsOn
    expect(
      matchBudgetSpentMinor({ categorySlug: null, startsOn: "2027-01-01" }, "2026-12", items),
    ).toBe(0n);
  });
});
