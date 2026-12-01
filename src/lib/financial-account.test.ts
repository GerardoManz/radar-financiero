import { describe, expect, it } from "vitest";

import {
  buildFinancialAccount,
  calculateCurrentBalanceMinor,
  FinancialAccountAccessError,
  FinancialAccountRuleError,
  planAccountUpdate,
} from "@/lib/financial-account";

describe("reglas de cuentas financieras", () => {
  it("calcula el saldo actual desde el saldo inicial y movimientos publicados", () => {
    expect(calculateCurrentBalanceMinor(100_000n, [50_000n, -20_000n])).toBe(130_000n);
    expect(calculateCurrentBalanceMinor(-320_000n, [-82_530n, 100_000n])).toBe(-302_530n);
  });

  it("conserva el saldo combinado de una transferencia propia", () => {
    const source = calculateCurrentBalanceMinor(500_000n, [-100_001n]);
    const destination = calculateCurrentBalanceMinor(200_000n, [100_001n]);

    expect(source + destination).toBe(700_000n);
  });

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

describe("actualización segura de metadatos de cuentas", () => {
  const noFacts = { hasFinancialFacts: false };

  it("permite editar alias, institución y últimos cuatro", () => {
    expect(planAccountUpdate(
      { type: "CHECKING" },
      { name: "  Cuenta principal  ", institution: " Banco ", lastFour: "4321", type: "CHECKING" },
      noFacts,
    )).toEqual({
      name: "Cuenta principal",
      institution: "Banco",
      lastFour: "4321",
      type: "CHECKING",
      typeChanged: false,
      creditCardAction: "none",
      creditCard: null,
    });
  });

  it("limpia institución y últimos cuatro cuando llegan vacíos", () => {
    const plan = planAccountUpdate(
      { type: "CASH" },
      { name: "Efectivo", institution: "", lastFour: "", type: "CASH" },
      noFacts,
    );

    expect(plan.institution).toBeNull();
    expect(plan.lastFour).toBeNull();
    expect(plan.creditCardAction).toBe("none");
  });

  it("rechaza el cambio de tipo cuando existen hechos financieros", () => {
    expect(() => planAccountUpdate(
      { type: "CREDIT_CARD" },
      { name: "Tarjeta", institution: null, lastFour: "1234", type: "CHECKING" },
      { hasFinancialFacts: true },
    )).toThrow(/movimientos o compromisos/);
  });

  it("permite cambiar de tipo sin historial y elimina la configuración de tarjeta", () => {
    const plan = planAccountUpdate(
      { type: "CREDIT_CARD" },
      { name: "Tarjeta", institution: null, lastFour: "1234", type: "SAVINGS" },
      noFacts,
    );

    expect(plan).toMatchObject({ type: "SAVINGS", typeChanged: true, creditCardAction: "delete" });
  });

  it("exige configuración completa al convertir en tarjeta", () => {
    expect(() => planAccountUpdate(
      { type: "CHECKING" },
      { name: "Tarjeta", institution: null, lastFour: "1234", type: "CREDIT_CARD" },
      noFacts,
    )).toThrow(/tarjeta nueva/);

    expect(() => planAccountUpdate(
      { type: "CHECKING" },
      {
        name: "Tarjeta",
        institution: null,
        lastFour: "1234",
        type: "CREDIT_CARD",
        statementDay: 8,
        creditLimit: "50000",
      },
      noFacts,
    )).toThrow(/completos/);
  });

  it("ignora la configuración de tarjeta cuando la cuenta ya es tarjeta", () => {
    const plan = planAccountUpdate(
      { type: "CREDIT_CARD" },
      { name: "Tarjeta renovada", institution: null, lastFour: "1234", type: "CREDIT_CARD" },
      noFacts,
    );

    expect(plan.creditCardAction).toBe("none");
    expect(plan.name).toBe("Tarjeta renovada");
  });

  it("rechaza datos inválidos y campos de tarjeta en otras cuentas", () => {
    expect(() => planAccountUpdate(
      { type: "CASH" },
      { name: "x", institution: null, lastFour: null, type: "CASH" },
      noFacts,
    )).toThrow(FinancialAccountRuleError);

    expect(() => planAccountUpdate(
      { type: "CASH" },
      { name: "Efectivo", institution: null, lastFour: "12", type: "CASH" },
      noFacts,
    )).toThrow(FinancialAccountRuleError);

    expect(() => planAccountUpdate(
      { type: "CASH" },
      {
        name: "Efectivo",
        institution: null,
        lastFour: null,
        type: "CASH",
        statementDay: 8,
        paymentDueDay: 28,
        creditLimit: "1000",
      },
      noFacts,
    )).toThrow(/Solo una tarjeta/);
  });
});

describe("errores de acceso a cuentas", () => {
  it("distingue cuenta inexistente, archivada y archivada dos veces", () => {
    const notFound = new FinancialAccountAccessError("NOT_FOUND");
    const archived = new FinancialAccountAccessError("ARCHIVED");
    const alreadyArchived = new FinancialAccountAccessError("ALREADY_ARCHIVED");

    expect(notFound.reason).toBe("NOT_FOUND");
    expect(archived.reason).toBe("ARCHIVED");
    expect(alreadyArchived.reason).toBe("ALREADY_ARCHIVED");
    expect(notFound.message).not.toBe(archived.message);
    expect(alreadyArchived.message).not.toBe(archived.message);
    expect(archived.message).toContain("archivada");
  });
});
