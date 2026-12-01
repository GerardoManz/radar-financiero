import { describe, expect, it } from "vitest";

import { buildBasicOperation, buildCardPayment, buildTransfer, FinancialOperationRuleError } from "@/lib/financial-operation";

describe("reglas de operaciones básicas", () => {
  it("registra un ingreso como entrada positiva", () => {
    const operation = buildBasicOperation({
      type: "INCOME",
      concept: "Nómina",
      amount: "1000.005",
      civilDate: "2026-11-18",
      accountId: "bank",
      accountType: "CHECKING",
    });
    expect(operation.amountMinor).toBe(100001n);
    expect(operation.movement).toEqual({ kind: "CASH_IN", amountMinor: 100001n });
    expect(operation.purchase).toBeNull();
  });

  it("registra una compra de crédito como deuda negativa", () => {
    const operation = buildBasicOperation({
      type: "PURCHASE",
      concept: "Supermercado",
      amount: "825.30",
      civilDate: "2026-11-18",
      accountId: "card",
      accountType: "CREDIT_CARD",
    });
    expect(operation.movement).toEqual({ kind: "CREDIT_CHARGE", amountMinor: -82530n });
    expect(operation.purchase).toEqual({ financingMode: "CREDIT_SINGLE_PAYMENT" });
  });

  it("rechaza ingresos en tarjetas", () => {
    expect(() => buildBasicOperation({
      type: "INCOME",
      concept: "Ingreso",
      amount: "100",
      civilDate: "2026-11-18",
      accountId: "card",
      accountType: "CREDIT_CARD",
    })).toThrow(FinancialOperationRuleError);
  });

  it("rechaza importes no positivos", () => {
    expect(() => buildBasicOperation({
      type: "PURCHASE",
      concept: "Compra",
      amount: "0",
      civilDate: "2026-11-18",
      accountId: "cash",
      accountType: "CASH",
    })).toThrow(FinancialOperationRuleError);
  });
});

describe("reglas de pagos de tarjeta", () => {
  it("conserva efectivo y reducción de deuda", () => {
    const payment = buildCardPayment({
      concept: "Pago de tarjeta",
      amount: "5000",
      civilDate: "2026-11-18",
      sourceAccountId: "bank",
      sourceAccountType: "CHECKING",
      creditAccountId: "card",
      creditAccountType: "CREDIT_CARD",
    });
    expect(payment.amountMinor).toBe(500000n);
    expect(payment.movements[0].amountMinor + payment.movements[1].amountMinor).toBe(0n);
  });

  it("rechaza un destino no crediticio", () => {
    expect(() => buildCardPayment({
      concept: "Pago",
      amount: "100",
      civilDate: "2026-11-18",
      sourceAccountId: "bank",
      sourceAccountType: "CHECKING",
      creditAccountId: "savings",
      creditAccountType: "SAVINGS",
    })).toThrow(FinancialOperationRuleError);
  });
});

describe("reglas de transferencias propias", () => {
  it("conserva exactamente el importe entre dos cuentas", () => {
    const transfer = buildTransfer({
      concept: "Aportación a ahorro",
      amount: "1000.01",
      civilDate: "2026-11-18",
      sourceAccountId: "bank",
      sourceAccountType: "CHECKING",
      destinationAccountId: "savings",
      destinationAccountType: "SAVINGS",
    });
    expect(transfer.movements).toEqual([
      { accountId: "bank", kind: "TRANSFER_OUT", amountMinor: -100001n },
      { accountId: "savings", kind: "TRANSFER_IN", amountMinor: 100001n },
    ]);
    expect(transfer.movements.reduce((sum, item) => sum + item.amountMinor, 0n)).toBe(0n);
  });

  it("rechaza mismo origen y destino", () => {
    expect(() => buildTransfer({
      concept: "Transferencia",
      amount: "100",
      civilDate: "2026-11-18",
      sourceAccountId: "bank",
      sourceAccountType: "CHECKING",
      destinationAccountId: "bank",
      destinationAccountType: "CHECKING",
    })).toThrow(FinancialOperationRuleError);
  });

  it("rechaza tarjetas en transferencias", () => {
    expect(() => buildTransfer({
      concept: "Transferencia",
      amount: "100",
      civilDate: "2026-11-18",
      sourceAccountId: "bank",
      sourceAccountType: "CHECKING",
      destinationAccountId: "card",
      destinationAccountType: "CREDIT_CARD",
    })).toThrow(FinancialOperationRuleError);
  });
});
