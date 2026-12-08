import { describe, expect, it } from "vitest";

import {
  computeCostPerUse,
  computeLifeHoursLabel,
  parseQuickExpenseText,
} from "@/lib/quick-capture";

describe("captura relámpago, costo por uso y horas de vida", () => {
  const accounts = [
    { id: "cash-1", name: "Efectivo", type: "CASH" },
    { id: "card-1", name: "Tarjeta Esmeralda", type: "CREDIT_CARD" },
    { id: "bank-1", name: "Cuenta principal", type: "CHECKING" },
  ];

  it("interpreta lenguaje natural mexicano con monto y pista de cuenta", () => {
    const parsed = parseQuickExpenseText("Café OXXO 78.50 tarjeta", accounts);
    expect(parsed).not.toBeNull();
    expect(parsed?.type).toBe("PURCHASE");
    expect(parsed?.concept).toBe("Café OXXO");
    expect(parsed?.amount).toBe("78.50");
    expect(parsed?.matchedAccountId).toBe("card-1");

    const income = parseQuickExpenseText("Nómina +15000 banco", accounts);
    expect(income?.type).toBe("INCOME");
    expect(income?.amount).toBe("15000.00");
    expect(income?.matchedAccountId).toBe("bank-1");
  });

  it("calcula costo por uso exacto y clasificación de aprovechamiento", () => {
    const spotifyDaily = computeCostPerUse(12900n, 30);
    expect(spotifyDaily.costPerUseMinor).toBe(430n);
    expect(spotifyDaily.rating).toBe("excelente");

    const idleAi = computeCostPerUse(39900n, 2);
    expect(idleAi.costPerUseMinor).toBe(19950n);
    expect(idleAi.rating).toBe("ociosa");
  });

  it("traduce importes exactos en centavos a horas de vida", () => {
    expect(computeLifeHoursLabel(150000n, 20000n)).toBe("7.5 h");
    expect(computeLifeHoursLabel(0n, 20000n)).toBe("0.0 h");
  });
});
