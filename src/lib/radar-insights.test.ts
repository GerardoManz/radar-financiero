import { describe, expect, it } from "vitest";

import {
  annualizedMinor,
  buildRadarItemDto,
  classifyRadarCategory,
  computeSharePercent,
  exactAnnualMinor,
  getInteractiveCatalogPresets,
  monthlyEquivalentMinor,
  projectAntHabitMinor,
  summarizeRadarSelection,
} from "@/lib/radar-insights";

describe("reglas puras del radar de suscripciones y gastos hormiga", () => {
  it("clasifica música, streaming, IA y gastos hormiga determinísticamente", () => {
    expect(classifyRadarCategory({ categorySlug: "musica" })).toBe("music");
    expect(classifyRadarCategory({ categorySlug: "video" })).toBe("streaming");
    expect(classifyRadarCategory({ categorySlug: "software-nube-e-ia" })).toBe("ai");
    expect(classifyRadarCategory({ categorySlug: "gastos-hormiga" })).toBe("ant");
    expect(classifyRadarCategory({ merchantName: "Spotify" })).toBe("music");
    expect(classifyRadarCategory({ concept: "Suscripción Crunchyroll" })).toBe("streaming");
    expect(classifyRadarCategory({ concept: "Plan Claude Pro" })).toBe("ai");
    expect(classifyRadarCategory({ concept: "Compra menor", isAntExpenseCandidate: true })).toBe("ant");
    expect(classifyRadarCategory({ concept: "Tacos de canasta" })).toBe("ant");
    expect(classifyRadarCategory({ concept: "Refresco OXXO" })).toBe("ant");
    expect(classifyRadarCategory({ concept: "Viaje corto Uber" })).toBe("ant");
    expect(classifyRadarCategory({ concept: "Parquímetro centro" })).toBe("ant");
    expect(classifyRadarCategory({ concept: "Recibo CFE bimestral" })).toBe("essentials");
    expect(classifyRadarCategory({ concept: "Agua potable municipal" })).toBe("essentials");
    expect(classifyRadarCategory({ concept: "Gas LP estacionario" })).toBe("essentials");
    expect(classifyRadarCategory({ concept: "Gasolina Pemex" })).toBe("essentials");
    expect(classifyRadarCategory({ concept: "Internet Megacable" })).toBe("essentials");
    expect(classifyRadarCategory({ concept: "Internet Starlink" })).toBe("essentials");
    expect(classifyRadarCategory({ concept: "Plan celular Bait" })).toBe("essentials");
    expect(classifyRadarCategory({ concept: "Seguro de auto" })).toBe("essentials");
    expect(classifyRadarCategory({ concept: "Agua embotellada" })).toBe("ant");
    expect(classifyRadarCategory({ categorySlug: "vivienda", concept: "Renta" })).toBe("essentials");
    expect(classifyRadarCategory({ categorySlug: "otros", concept: "Regalo especial" })).toBeNull();
  });

  it("prorratea las 7 frecuencias mexicanas (semanal a anual) a mensual exacto con ROUND_HALF_UP", () => {
    expect(monthlyEquivalentMinor(10000n, "WEEKLY")).toBe(43333n);
    expect(exactAnnualMinor(10000n, "WEEKLY")).toBe(520000n);
    expect(monthlyEquivalentMinor(50000n, "BIWEEKLY")).toBe(100000n);
    expect(exactAnnualMinor(50000n, "BIWEEKLY")).toBe(1200000n);
    expect(monthlyEquivalentMinor(12900n, "MONTHLY")).toBe(12900n);
    expect(monthlyEquivalentMinor(65000n, "BIMONTHLY")).toBe(32500n);
    expect(exactAnnualMinor(65000n, "BIMONTHLY")).toBe(390000n);
    expect(monthlyEquivalentMinor(100000n, "QUARTERLY")).toBe(33333n);
    expect(exactAnnualMinor(100000n, "QUARTERLY")).toBe(400000n);
    expect(monthlyEquivalentMinor(120000n, "SEMIANNUAL")).toBe(20000n);
    expect(exactAnnualMinor(120000n, "SEMIANNUAL")).toBe(240000n);
    expect(monthlyEquivalentMinor(120000n, "ANNUAL")).toBe(10000n);
    expect(monthlyEquivalentMinor(100000n, "ANNUAL")).toBe(8333n);
    expect(monthlyEquivalentMinor(100004n, "ANNUAL")).toBe(8334n);
    expect(annualizedMinor(12900n)).toBe(154800n);
  });

  it("proyecta hábitos hormiga en BigInt sin pérdida de precisión", () => {
    const projection = projectAntHabitMinor(7500n, 3);
    expect(projection.weeklyMinor).toBe(22500n);
    expect(projection.annualMinor).toBe(1170000n);
    expect(projection.monthlyMinor).toBe(97500n);
  });

  it("calcula porcentajes acotados entre 0 y 100 usando decimal.js", () => {
    expect(computeSharePercent(0n, 10000n)).toBe(0);
    expect(computeSharePercent(5000n, 0n)).toBe(0);
    expect(computeSharePercent(2500n, 10000n)).toBe(25);
    expect(computeSharePercent(1n, 3n)).toBe(33.3);
  });

  it("resume selección activa y ahorro simulado sin mutar hechos", () => {
    const items = [
      buildRadarItemDto({
        id: "m1",
        category: "music",
        name: "Spotify",
        subtitle: "Plan mensual",
        source: "real",
        frequency: "MONTHLY",
        amountMinor: 12900n,
        statusLabel: "Activa",
        accent: "#1DB954",
        tag: "Música",
      }),
      buildRadarItemDto({
        id: "s1",
        category: "streaming",
        name: "Netflix",
        subtitle: "Plan mensual",
        source: "real",
        frequency: "MONTHLY",
        amountMinor: 29900n,
        statusLabel: "Activa",
        accent: "#E50914",
        tag: "Streaming",
      }),
      buildRadarItemDto({
        id: "a1",
        category: "ai",
        name: "ChatGPT",
        subtitle: "Plan mensual",
        source: "real",
        frequency: "MONTHLY",
        amountMinor: 39900n,
        statusLabel: "Activa",
        accent: "#10A37F",
        tag: "IA",
      }),
    ];

    const summary = summarizeRadarSelection(items, new Set(["m1", "a1"]));
    expect(summary.activeMonthlyMinor).toBe(52800n);
    expect(summary.activeAnnualMinor).toBe(633600n);
    expect(summary.pausedMonthlyMinor).toBe(29900n);
    expect(summary.pausedAnnualMinor).toBe(358800n);
    expect(summary.activeCount).toBe(2);
    expect(summary.pausedCount).toBe(1);
    expect(summary.byCategory.music.monthlyMinor).toBe(12900n);
    expect(summary.byCategory.streaming.monthlyMinor).toBe(0n);
    expect(summary.byCategory.ai.monthlyMinor).toBe(39900n);
  });

  it("expone catálogo interactivo completo para las cuatro categorías", () => {
    const presets = getInteractiveCatalogPresets();
    expect(presets.some((item) => item.category === "music")).toBe(true);
    expect(presets.some((item) => item.category === "streaming")).toBe(true);
    expect(presets.some((item) => item.category === "ai")).toBe(true);
    expect(presets.some((item) => item.category === "ant")).toBe(true);
    expect(presets.some((item) => item.category === "essentials")).toBe(true);
  });
});
