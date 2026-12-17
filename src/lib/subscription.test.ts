import { describe, expect, it } from "vitest";

import {
  advanceSubscriptionChargeDate,
  assertSubscriptionStatusTransition,
  buildNewSubscription,
  buildOccurrencePeriodKey,
  parseSubscriptionEffectiveDate,
  parseSubscriptionPriceUpdate,
  subscriptionPriceAtDate,
  SubscriptionRuleError,
} from "@/lib/subscription";

describe("reglas puras de suscripciones", () => {
  it("construye suscripciones exactas en BigInt y mapea categoría y clave de periodo", () => {
    const built = buildNewSubscription({
      name: "  Spotify Premium ",
      pillar: "music",
      amount: "129.00",
      frequency: "MONTHLY",
      nextChargeDate: "2026-12-15",
      paymentAccountId: "acc-1",
    });

    expect(built.name).toBe("Spotify Premium");
    expect(built.amountMinor).toBe(12900n);
    expect(built.categorySlug).toBe("musica");
    expect(built.periodKey).toBe("2026-12");

    const weekly = buildNewSubscription({
      name: "Garrafones de agua",
      pillar: "essentials",
      amount: "110.00",
      frequency: "WEEKLY",
      nextChargeDate: "2026-12-10",
      paymentAccountId: "acc-1",
    });
    expect(weekly.periodKey).toBe("2026-12-10");
  });

  it("avanza fechas correctamente en las 7 frecuencias mexicanas sin colisión de periodKey", () => {
    expect(advanceSubscriptionChargeDate("2026-12-10", "WEEKLY")).toEqual({
      nextChargeDate: "2026-12-17",
      nextPeriodKey: "2026-12-17",
    });

    // Quincena mexicana: 15 -> 30 (o fin de febrero) -> 15 del mes siguiente
    expect(advanceSubscriptionChargeDate("2026-12-15", "BIWEEKLY")).toEqual({
      nextChargeDate: "2026-12-30",
      nextPeriodKey: "2026-12-30",
    });
    expect(advanceSubscriptionChargeDate("2026-12-30", "BIWEEKLY")).toEqual({
      nextChargeDate: "2027-01-15",
      nextPeriodKey: "2027-01-15",
    });
    expect(advanceSubscriptionChargeDate("2027-02-15", "BIWEEKLY")).toEqual({
      nextChargeDate: "2027-02-28",
      nextPeriodKey: "2027-02-28",
    });
    expect(advanceSubscriptionChargeDate("2026-12-05", "BIWEEKLY")).toEqual({
      nextChargeDate: "2026-12-20",
      nextPeriodKey: "2026-12-20",
    });

    expect(advanceSubscriptionChargeDate("2027-01-31", "MONTHLY")).toEqual({
      nextChargeDate: "2027-02-28",
      nextPeriodKey: "2027-02",
    });
    expect(advanceSubscriptionChargeDate("2026-12-18", "BIMONTHLY")).toEqual({
      nextChargeDate: "2027-02-18",
      nextPeriodKey: "2027-02",
    });
    expect(advanceSubscriptionChargeDate("2026-12-18", "QUARTERLY")).toEqual({
      nextChargeDate: "2027-03-18",
      nextPeriodKey: "2027-03",
    });
    expect(advanceSubscriptionChargeDate("2026-12-18", "SEMIANNUAL")).toEqual({
      nextChargeDate: "2027-06-18",
      nextPeriodKey: "2027-06",
    });
    expect(advanceSubscriptionChargeDate("2026-12-18", "ANNUAL")).toEqual({
      nextChargeDate: "2027-12-18",
      nextPeriodKey: "2027-12",
    });

    expect(buildOccurrencePeriodKey("2026-12-15", "BIWEEKLY")).toBe("2026-12-15");
    expect(buildOccurrencePeriodKey("2026-12-15", "BIMONTHLY")).toBe("2026-12");
  });

  it("rechaza importes no positivos o nombres cortos", () => {
    expect(() =>
      buildNewSubscription({
        name: "A",
        pillar: "ai",
        amount: "399",
        frequency: "MONTHLY",
        nextChargeDate: "2026-12-15",
        paymentAccountId: "acc-1",
      }),
    ).toThrow(SubscriptionRuleError);

    expect(() =>
      buildNewSubscription({
        name: "ChatGPT Plus",
        pillar: "ai",
        amount: "0",
        frequency: "MONTHLY",
        nextChargeDate: "2026-12-15",
        paymentAccountId: "acc-1",
      }),
    ).toThrow(SubscriptionRuleError);
  });

  it("valida transiciones de estado sin reactivar canceladas", () => {
    expect(() => assertSubscriptionStatusTransition("ACTIVE", "PAUSED")).not.toThrow();
    expect(() => assertSubscriptionStatusTransition("PAUSED", "ACTIVE")).not.toThrow();
    expect(() => assertSubscriptionStatusTransition("ACTIVE", "CANCELED")).not.toThrow();
    expect(() => assertSubscriptionStatusTransition("CANCELED", "ACTIVE")).toThrow(SubscriptionRuleError);
    expect(() => assertSubscriptionStatusTransition("ACTIVE", "ACTIVE")).toThrow(SubscriptionRuleError);
  });

  it("valida actualización de precio positivo", () => {
    expect(parseSubscriptionPriceUpdate("279.50")).toBe(27950n);
    expect(() => parseSubscriptionPriceUpdate("0")).toThrow(SubscriptionRuleError);
    expect(parseSubscriptionEffectiveDate("2027-02-28")).toBe("2027-02-28");
    expect(() => parseSubscriptionEffectiveDate("2027-02-30")).toThrow(SubscriptionRuleError);
  });

  it("resuelve precios por intervalos contiguos sin adelantar una vigencia futura", () => {
    const prices = [
      { amountMinor: 16900n, effectiveFrom: "2026-01-01", effectiveTo: "2027-01-01" },
      { amountMinor: 18900n, effectiveFrom: "2027-01-01", effectiveTo: null },
    ];

    expect(subscriptionPriceAtDate(prices, "2026-12-31", 1n)).toBe(16900n);
    expect(subscriptionPriceAtDate(prices, "2027-01-01", 1n)).toBe(18900n);
    expect(subscriptionPriceAtDate(prices, "2025-12-31", 9900n)).toBe(9900n);
  });
});
