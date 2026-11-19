import { describe, expect, it } from "vitest";

import {
  allocateMinorUnits,
  decimalToMinor,
  minorFromJson,
  minorToDecimalString,
  minorToJson,
  sumMinor,
} from "@/lib/money";

describe("contrato monetario", () => {
  it("convierte decimales a centavos con ROUND_HALF_UP", () => {
    expect(decimalToMinor("1000.005")).toBe(100001n);
    expect(decimalToMinor("-1.005")).toBe(-101n);
  });

  it("serializa BigInt como cadena sin pérdida", () => {
    const amount = 9_007_199_254_740_993n;
    expect(minorFromJson(minorToJson(amount))).toBe(amount);
    expect(minorToDecimalString(100001n)).toBe("1000.01");
  });

  it("rechaza centavos fuera del rango persistible", () => {
    expect(() => minorFromJson("9223372036854775808")).toThrow(RangeError);
    expect(() => decimalToMinor("92233720368547758.08")).toThrow(RangeError);
  });

  it("rechaza contratos JSON que no sean enteros", () => {
    expect(() => minorFromJson("100.01")).toThrow(TypeError);
    expect(() => minorFromJson("1e2")).toThrow(TypeError);
  });

  it("distribuye $1,000.01 en tres cuotas exactas", () => {
    const installments = allocateMinorUnits(100001n, 3);
    expect(installments).toEqual([33334n, 33334n, 33333n]);
    expect(sumMinor(installments)).toBe(100001n);
  });

  it("rechaza repartos inválidos", () => {
    expect(() => allocateMinorUnits(-1n, 3)).toThrow(RangeError);
    expect(() => allocateMinorUnits(100n, 0)).toThrow(RangeError);
  });
});
