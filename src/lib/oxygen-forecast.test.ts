import { describe, expect, it } from "vitest";

import { analyzeCardCutoffWindow, buildOxygenCurve } from "@/lib/oxygen-forecast";

describe("curva de oxígeno financiero y fecha de corte", () => {
  it("proyecta compromisos MSI y suscripciones exactos en BigInt", () => {
    const curve = buildOxygenCurve({
      startMonth: "2026-12",
      monthsCount: 3,
      estimatedMonthlyIncomeMinor: 3000000n,
      openInstallments: [
        { dueDate: "2026-12-28", remainingMinor: 100000n },
        { dueDate: "2027-01-28", remainingMinor: 100000n },
      ],
      activeSubscriptions: [
        { name: "Spotify", amountMinor: 12900n, frequency: "MONTHLY", nextChargeDate: "2026-12-10" },
        { name: "Gimnasio anual", amountMinor: 480000n, frequency: "ANNUAL", nextChargeDate: "2027-01-15" },
      ],
    });

    expect(curve).toHaveLength(3);
    expect(curve[0].msiMinor).toBe("100000");
    expect(curve[0].subscriptionsMinor).toBe("12900");
    expect(curve[0].committedMinor).toBe("112900");
    expect(curve[0].freeIncomeMinor).toBe("2887100");

    expect(curve[1].subscriptionsMinor).toBe("492900");
    expect(curve[1].committedMinor).toBe("592900");

    expect(curve[2].msiMinor).toBe("0");
    expect(curve[2].subscriptionsMinor).toBe("12900");

    const mxCurve = buildOxygenCurve({
      startMonth: "2026-12",
      monthsCount: 4,
      estimatedMonthlyIncomeMinor: 2500000n,
      openInstallments: [],
      activeSubscriptions: [
        { name: "Ahorro quincenal", amountMinor: 50000n, frequency: "BIWEEKLY", nextChargeDate: "2026-12-15" },
        { name: "CFE bimestral", amountMinor: 65000n, frequency: "BIMONTHLY", nextChargeDate: "2026-12-18" },
      ],
    });
    expect(mxCurve[0].subscriptionsMinor).toBe("165000"); // Dec: 2x500 + 650 CFE
    expect(mxCurve[1].subscriptionsMinor).toBe("100000"); // Jan: 2x500 only
    expect(mxCurve[2].subscriptionsMinor).toBe("165000"); // Feb: 2x500 + 650 CFE
  });

  it("recomienda esperar cuando faltan pocos días para el corte de tarjeta", () => {
    const nearCutoff = analyzeCardCutoffWindow({
      accountId: "card-1",
      accountName: "Tarjeta Esmeralda",
      lastFour: "4242",
      today: "2026-12-06",
      statementDay: 8,
      paymentDueDay: 28,
    });

    expect(nearCutoff.daysUntilCutoff).toBe(2);
    expect(nearCutoff.waitRecommended).toBe(true);
    expect(nearCutoff.paymentDateIfBoughtToday).toBe("2026-12-28");
    expect(nearCutoff.paymentDateAfterCutoff).toBe("2027-01-28");
    expect(nearCutoff.extraDaysIfWait).toBe(31);

    const freshCycle = analyzeCardCutoffWindow({
      accountId: "card-1",
      accountName: "Tarjeta Esmeralda",
      lastFour: "4242",
      today: "2026-12-10",
      statementDay: 8,
      paymentDueDay: 28,
    });

    expect(freshCycle.waitRecommended).toBe(false);
    expect(freshCycle.nextCutoffDate).toBe("2027-01-08");
  });
});
