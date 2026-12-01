import { describe, expect, it } from "vitest";

import { decimalToMinor } from "@/lib/money";
import {
  hashCanonicalRequest,
  idempotencyExpiresAt,
  IDEMPOTENCY_RETENTION_DAYS,
} from "@/lib/idempotency";

describe("contrato de idempotencia", () => {
  it("produce el mismo hash sin depender del orden de propiedades", () => {
    expect(hashCanonicalRequest({ type: "INCOME", amountMinor: 100n }))
      .toBe(hashCanonicalRequest({ amountMinor: 100n, type: "INCOME" }));
  });

  it("normaliza representaciones decimales equivalentes mediante centavos", () => {
    const hashes = ["1", "1.0", "1.00"].map((amount) =>
      hashCanonicalRequest({ amountMinor: decimalToMinor(amount) })
    );

    expect(new Set(hashes).size).toBe(1);
  });

  it("distingue bigint de cadenas con el mismo texto", () => {
    expect(hashCanonicalRequest({ value: 1n })).not.toBe(hashCanonicalRequest({ value: "1" }));
  });

  it("expira las claves noventa días después", () => {
    const reference = new Date("2026-01-01T00:00:00.000Z");

    expect(IDEMPOTENCY_RETENTION_DAYS).toBe(90);
    expect(idempotencyExpiresAt(reference).toISOString()).toBe("2026-04-01T00:00:00.000Z");
  });
});
