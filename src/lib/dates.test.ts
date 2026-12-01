import { describe, expect, it } from "vitest";

import { buildMonthlySchedule, civilDateAtNoon, monthUtcRange } from "@/lib/dates";

describe("convenciones temporales", () => {
  it("usa intervalos mensuales semiabiertos en America/Mexico_City", () => {
    const range = monthUtcRange("2026-11");
    expect(range.start.toISOString()).toBe("2026-11-01T06:00:00.000Z");
    expect(range.endExclusive.toISOString()).toBe("2026-12-01T06:00:00.000Z");
  });

  it("ajusta recurrencias al último día de meses cortos", () => {
    expect(buildMonthlySchedule("2024-01-31", 3).map(String)).toEqual([
      "2024-01-31",
      "2024-02-29",
      "2024-03-31",
    ]);
  });

  it("convierte el mediodía civil al instante de la zona", () => {
    expect(civilDateAtNoon("2026-11-18").toISOString()).toBe("2026-11-18T18:00:00.000Z");
  });
});
