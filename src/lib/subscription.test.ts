import { describe, expect, it } from "vitest";

import {
  assertSubscriptionStatusTransition,
  buildNewSubscription,
  parseSubscriptionPriceUpdate,
  SubscriptionRuleError,
} from "@/lib/subscription";

describe("reglas puras de suscripciones", () => {
  it("construye suscripciones exactas en BigInt y mapea categoría", () => {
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
  });
});
