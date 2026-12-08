import { describe, expect, it } from "vitest";

import {
  buildGoalContribution,
  buildNewBudget,
  buildNewGoal,
  computeGoalProgress,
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

  it("rechaza presupuestos y metas con importes inválidos", () => {
    expect(() =>
      buildNewGoal({ name: "Meta", targetAmount: "0" }),
    ).toThrow(PlanningRuleError);

    expect(() =>
      buildNewBudget({ name: "Streaming", limitAmount: "0", startsOn: "2026-12-01" }),
    ).toThrow(PlanningRuleError);
  });
});
