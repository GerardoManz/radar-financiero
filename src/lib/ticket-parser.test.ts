import { describe, expect, it } from "vitest";

import { autoClassifyPurchase } from "@/lib/auto-classifier";
import { parseMexicanTicketText, SAMPLE_TICKETS } from "@/lib/ticket-parser";

describe("auto-clasificación de compras y parser de tickets mexicanos", () => {
  it("clasifica automáticamente comercio, categoría y gasto hormiga", () => {
    const oxxo = autoClassifyPurchase("OXXO botana", 5800n, 15000n);
    expect(oxxo.merchantName).toBe("OXXO");
    expect(oxxo.categorySlug).toBe("gastos-hormiga");
    expect(oxxo.isAntExpenseCandidate).toBe(true);

    const cfe = autoClassifyPurchase("Recibo CFE", 68400n, 15000n);
    expect(cfe.merchantName).toBe("CFE");
    expect(cfe.categorySlug).toBe("servicios");
    expect(cfe.isAntExpenseCandidate).toBe(false);

    const agua = autoClassifyPurchase("Agua potable", 12000n, 15000n);
    expect(agua.categorySlug).toBe("servicios");
    expect(agua.necessity).toBe("NEED");
    expect(agua.isAntExpenseCandidate).toBe(false);

    const gas = autoClassifyPurchase("Gas LP", 45000n, 15000n);
    expect(gas.categorySlug).toBe("servicios");
    expect(gas.necessity).toBe("NEED");

    const internet = autoClassifyPurchase("Internet en casa", 55000n, 15000n);
    expect(internet.merchantName).toBe("Internet en casa");
    expect(internet.categorySlug).toBe("servicios");

    const cine = autoClassifyPurchase("Boletos Cinépolis", 41800n, 15000n);
    expect(cine.merchantName).toBe("Cinépolis");
    expect(cine.categorySlug).toBe("entretenimiento");
  });

  it("extrae monto, fecha, comercio y detalles de tickets CFE, Pemex, Walmart, Cinépolis y Ticketmaster", () => {
    const byId = new Map(SAMPLE_TICKETS.map((sample) => [sample.id, sample.text]));

    const cfe = parseMexicanTicketText(byId.get("cfe")!);
    expect(cfe.kind).toBe("cfe");
    expect(cfe.amountMinor).toBe("68400");
    expect(cfe.highlights.some((h) => h.includes("312 kWh"))).toBe(true);

    const gas = parseMexicanTicketText(byId.get("pemex")!);
    expect(gas.kind).toBe("gas");
    expect(gas.amountMinor).toBe("85000");
    expect(gas.civilDate).toBe("2026-12-08");
    expect(gas.highlights.some((h) => h.includes("34.500 L"))).toBe(true);

    const walmart = parseMexicanTicketText(byId.get("walmart")!);
    expect(walmart.kind).toBe("supermarket");
    expect(walmart.amountMinor).toBe("74600");
    expect(walmart.lineItems.length).toBeGreaterThanOrEqual(4);

    const cine = parseMexicanTicketText(byId.get("cinepolis")!);
    expect(cine.kind).toBe("cinema");
    expect(cine.amountMinor).toBe("41800");
    expect(cine.civilDate).toBe("2026-12-06");
    expect(cine.highlights.some((h) => h.includes("Sala 7"))).toBe(true);

    const tm = parseMexicanTicketText(byId.get("ticketmaster")!);
    expect(tm.kind).toBe("event");
    expect(tm.amountMinor).toBe("288000");
    expect(tm.highlights.some((h) => h.includes("480.00"))).toBe(true);
  });
});
