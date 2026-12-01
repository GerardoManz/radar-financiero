import { describe, expect, it } from "vitest";

import { buildFinancialAccount, FinancialAccountRuleError } from "@/lib/financial-account";

describe("reglas de cuentas financieras", () => {
  it("convierte una cuenta bancaria a centavos exactos", () => {
    expect(buildFinancialAccount({
      name: " Cuenta principal ",
      type: "CHECKING",
      institution: "Banco",
      lastFour: "1234",
      openingBalance: "1000.005",
    })).toEqual({
      name: "Cuenta principal",
      type: "CHECKING",
      institution: "Banco",
      lastFour: "1234",
      openingBalanceMinor: 100001n,
      creditCard: null,
    });
  });

  it("construye una tarjeta con su configuración", () => {
    const account = buildFinancialAccount({
      name: "Tarjeta",
      type: "CREDIT_CARD",
      institution: "Banco",
      lastFour: "4242",
      openingBalance: "-3200",
      statementDay: 8,
      paymentDueDay: 28,
      creditLimit: "50000",
    });

    expect(account.openingBalanceMinor).toBe(-320000n);
    expect(account.creditCard?.creditLimitMinor).toBe(5000000n);
  });

  it("rechaza configuración de tarjeta en otro tipo de cuenta", () => {
    expect(() => buildFinancialAccount({
      name: "Efectivo",
      type: "CASH",
      openingBalance: "100",
      statementDay: 8,
    })).toThrow(FinancialAccountRuleError);
  });

  it("exige últimos cuatro y límite positivo en tarjetas", () => {
    expect(() => buildFinancialAccount({
      name: "Tarjeta",
      type: "CREDIT_CARD",
      openingBalance: "0",
      statementDay: 8,
      paymentDueDay: 28,
      creditLimit: "0",
    })).toThrow(FinancialAccountRuleError);
  });
});
