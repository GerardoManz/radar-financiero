import { describe, expect, it } from "vitest";

import {
  buildMonthlyCloseSnapshot,
  MonthlyCloseRuleError,
  operationFingerprint,
  parseBankCsvPreview,
} from "@/lib/monthly-close";

describe("cierre mensual inmutable e importador CSV", () => {
  it("genera snapshot congelado exacto en centavos para el periodo", () => {
    const close = buildMonthlyCloseSnapshot("2026-11", [
      { id: "op-1", type: "INCOME", status: "POSTED", concept: "Nómina", civilDate: "2026-11-01", amountMinor: 3000000n },
      { id: "op-2", type: "PURCHASE", status: "POSTED", concept: "Spotify", civilDate: "2026-11-10", amountMinor: 12900n },
      { id: "op-3", type: "REFUND", status: "POSTED", concept: "Devolución", civilDate: "2026-11-12", amountMinor: 2900n },
      { id: "op-4", type: "PURCHASE", status: "REVERSED", concept: "Revertida", civilDate: "2026-11-15", amountMinor: 99900n },
      { id: "op-5", type: "PURCHASE", status: "POSTED", concept: "Otro mes", civilDate: "2026-12-01", amountMinor: 50000n },
    ]);

    expect(close.snapshot.operationCount).toBe(3);
    expect(close.snapshot.incomeMinor).toBe("3000000");
    expect(close.snapshot.grossConsumptionMinor).toBe("12900");
    expect(close.snapshot.refundMinor).toBe("2900");
    expect(close.snapshot.netConsumptionMinor).toBe("10000");
    expect(close.operationSnapshots).toHaveLength(3);
  });

  it("rechaza cerrar un periodo vacío o inválido", () => {
    expect(() => buildMonthlyCloseSnapshot("2026-13", [])).toThrow(MonthlyCloseRuleError);
    expect(() => buildMonthlyCloseSnapshot("2026-11", [])).toThrow(MonthlyCloseRuleError);
  });

  it("parsea CSV bancario mexicano y marca duplicados sin perder centavos", () => {
    const csv = [
      "Fecha,Descripción,Cargo,Abono",
      '18/11/2026,"Café OXXO","$78.50",""',
      "2026-11-20,Nómina quincenal,,15000.00",
      "18/11/2026,Café OXXO,78.50,",
    ].join("\n");

    const existing = new Set([operationFingerprint("2026-11-20", 1500000n, "Nómina quincenal")]);
    const preview = parseBankCsvPreview(csv, existing);

    expect(preview.rows).toHaveLength(3);
    expect(preview.rows[0].type).toBe("PURCHASE");
    expect(preview.rows[0].amountMinor).toBe("7850");
    expect(preview.rows[0].possibleDuplicate).toBe(false);
    expect(preview.rows[1].type).toBe("INCOME");
    expect(preview.rows[1].possibleDuplicate).toBe(true);
    expect(preview.rows[2].possibleDuplicate).toBe(true);
  });
});
