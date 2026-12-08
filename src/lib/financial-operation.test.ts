import { describe, expect, it } from "vitest";

import {
  allocatePaymentToInstallments,
  assertOperationVoidable,
  buildBasicOperation,
  buildCardPayment,
  buildMsiPurchase,
  buildPurchaseSplits,
  buildRefundOperation,
  buildTransfer,
  FinancialOperationRuleError,
  planOperationReversal,
  type OperationSnapshot,
} from "@/lib/financial-operation";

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

function postedPurchase(): OperationSnapshot {
  return {
    id: "op-1",
    type: "PURCHASE",
    status: "POSTED",
    concept: "Supermercado",
    amountMinor: 82530n,
    civilDate: "2026-11-18",
    movements: [
      { accountId: "card", accountType: "CREDIT_CARD", kind: "CREDIT_CHARGE", amountMinor: -82530n },
    ],
  };
}

describe("plan de reverso", () => {
  it("invierte el signo y el tipo de movimiento", () => {
    const plan = planOperationReversal(postedPurchase());
    expect(plan.concept).toBe("Reverso de Supermercado");
    expect(plan.amountMinor).toBe(82530n);
    expect(plan.civilDate).toBe("2026-11-18");
    expect(plan.movements).toEqual([
      { accountId: "card", accountType: "CREDIT_CARD", kind: "CREDIT_PAYMENT", amountMinor: 82530n },
    ]);
  });

  it("reversa un ingreso como salida de efectivo", () => {
    const plan = planOperationReversal({
      ...postedPurchase(),
      type: "INCOME",
      concept: "Nómina",
      movements: [
        { accountId: "bank", accountType: "CHECKING", kind: "CASH_IN", amountMinor: 100000n },
      ],
    });
    expect(plan.movements[0]).toEqual({
      accountId: "bank",
      accountType: "CHECKING",
      kind: "CASH_OUT",
      amountMinor: -100000n,
    });
  });

  it("reversa una transferencia como par completo", () => {
    const plan = planOperationReversal({
      ...postedPurchase(),
      type: "TRANSFER",
      movements: [
        { accountId: "bank", accountType: "CHECKING", kind: "TRANSFER_OUT", amountMinor: -50000n },
        { accountId: "vault", accountType: "SAVINGS", kind: "TRANSFER_IN", amountMinor: 50000n },
      ],
    });
    expect(plan.movements.map((movement) => movement.kind)).toEqual(["TRANSFER_IN", "TRANSFER_OUT"]);
    expect(plan.movements.map((movement) => movement.amountMinor)).toEqual([50000n, -50000n]);
  });

  it("reversa un pago de tarjeta como cargo", () => {
    const plan = planOperationReversal({
      ...postedPurchase(),
      type: "CARD_PAYMENT",
      movements: [
        { accountId: "bank", accountType: "CHECKING", kind: "CASH_OUT", amountMinor: -20000n },
        { accountId: "card", accountType: "CREDIT_CARD", kind: "CREDIT_PAYMENT", amountMinor: 20000n },
      ],
    });
    expect(plan.movements.map((movement) => movement.kind)).toEqual(["CASH_IN", "CREDIT_CHARGE"]);
  });

  it("reversa un reembolso según la cuenta", () => {
    const plan = planOperationReversal({
      ...postedPurchase(),
      movements: [
        { accountId: "card", accountType: "CREDIT_CARD", kind: "REFUND", amountMinor: 1000n },
        { accountId: "bank", accountType: "CHECKING", kind: "REFUND", amountMinor: 1000n },
      ],
    });
    expect(plan.movements.map((movement) => movement.kind)).toEqual(["CREDIT_CHARGE", "CASH_OUT"]);
  });

  it("conserva el tipo de ajustes y saldos iniciales", () => {
    const plan = planOperationReversal({
      ...postedPurchase(),
      movements: [
        { accountId: "bank", accountType: "CHECKING", kind: "ADJUSTMENT", amountMinor: -100n },
        { accountId: "vault", accountType: "SAVINGS", kind: "OPENING_BALANCE", amountMinor: 100n },
      ],
    });
    expect(plan.movements.map((movement) => movement.kind)).toEqual(["ADJUSTMENT", "OPENING_BALANCE"]);
    expect(plan.movements.map((movement) => movement.amountMinor)).toEqual([100n, -100n]);
  });

  it("recorta el concepto del reverso a 120 caracteres", () => {
    const plan = planOperationReversal({ ...postedPurchase(), concept: "x".repeat(400) });
    expect(plan.concept.length).toBe(120);
    expect(plan.concept.startsWith("Reverso de ")).toBe(true);
  });

  it("rechaza operaciones que no están publicadas", () => {
    for (const status of ["PENDING", "VOIDED", "REVERSED"] as const) {
      expect(() => planOperationReversal({ ...postedPurchase(), status })).toThrow(FinancialOperationRuleError);
    }
  });

  it("rechaza reversar un reverso", () => {
    expect(() => planOperationReversal({ ...postedPurchase(), type: "REVERSAL" })).toThrow(FinancialOperationRuleError);
  });

  it("rechaza operaciones sin movimientos", () => {
    expect(() => planOperationReversal({ ...postedPurchase(), movements: [] })).toThrow(FinancialOperationRuleError);
  });
});

describe("anulación de operaciones", () => {
  it("permite anular una operación pendiente", () => {
    expect(() => assertOperationVoidable({ ...postedPurchase(), status: "PENDING" })).not.toThrow();
  });

  it("rechaza anular una publicada", () => {
    expect(() => assertOperationVoidable(postedPurchase())).toThrow(FinancialOperationRuleError);
  });

  it("rechaza anular una ya anulada o revertida", () => {
    expect(() => assertOperationVoidable({ ...postedPurchase(), status: "VOIDED" })).toThrow(FinancialOperationRuleError);
    expect(() => assertOperationVoidable({ ...postedPurchase(), status: "REVERSED" })).toThrow(FinancialOperationRuleError);
  });

  it("rechaza anular un reverso", () => {
    expect(() => assertOperationVoidable({ ...postedPurchase(), status: "PENDING", type: "REVERSAL" })).toThrow(FinancialOperationRuleError);
  });
});

describe("reglas de compras a MSI", () => {
  it("reconoce todo el consumo y deuda al comprar y reparte residuos en primeras cuotas", () => {
    const msi = buildMsiPurchase({
      concept: "Laptop trabajo",
      amount: "1000.01",
      civilDate: "2026-11-18",
      creditAccountId: "card-1",
      creditAccountType: "CREDIT_CARD",
      installmentCount: 3,
      paymentDueDay: 28,
    });

    expect(msi.principalMinor).toBe(100001n);
    expect(msi.movement).toEqual({
      accountId: "card-1",
      kind: "CREDIT_CHARGE",
      amountMinor: -100001n,
    });
    expect(msi.installments.map((item) => item.principalMinor)).toEqual([33334n, 33334n, 33333n]);
    expect(msi.installments.map((item) => item.dueDate)).toEqual(["2026-12-28", "2027-01-28", "2027-02-28"]);
  });

  it("rechaza compras MSI en cuentas que no son tarjeta de crédito", () => {
    expect(() =>
      buildMsiPurchase({
        concept: "Compra",
        amount: "3000",
        civilDate: "2026-11-18",
        creditAccountId: "bank-1",
        creditAccountType: "CHECKING",
        installmentCount: 6,
      }),
    ).toThrow(FinancialOperationRuleError);
  });

  it("aplica pagos a cuotas MSI abiertas en orden FIFO exacto", () => {
    const allocations = allocatePaymentToInstallments(50000n, [
      { id: "i1", principalMinor: 33334n, paidMinor: 0n },
      { id: "i2", principalMinor: 33334n, paidMinor: 0n },
    ]);

    expect(allocations).toEqual([
      { installmentId: "i1", appliedMinor: 33334n, nextPaidMinor: 33334n, nextStatus: "PAID" },
      { installmentId: "i2", appliedMinor: 16666n, nextPaidMinor: 16666n, nextStatus: "PARTIALLY_PAID" },
    ]);
  });

  it("valida devoluciones parciales sin exceder la compra original y desgloses exactos", () => {
    const refund = buildRefundOperation({
      originalOperationId: "op-1",
      originalType: "PURCHASE",
      originalStatus: "POSTED",
      originalAmountMinor: 100000n,
      alreadyRefundedMinor: 25000n,
      originalAccountId: "card-1",
      concept: "Devolución parcial",
      amount: "750.00",
      civilDate: "2026-12-08",
    });
    expect(refund.amountMinor).toBe(75000n);
    expect(refund.movement).toEqual({ accountId: "card-1", kind: "REFUND", amountMinor: 75000n });

    expect(() =>
      buildRefundOperation({
        originalOperationId: "op-1",
        originalType: "PURCHASE",
        originalStatus: "POSTED",
        originalAmountMinor: 100000n,
        alreadyRefundedMinor: 25000n,
        originalAccountId: "card-1",
        concept: "Exceso",
        amount: "750.01",
        civilDate: "2026-12-08",
      }),
    ).toThrow(FinancialOperationRuleError);

    const splits = buildPurchaseSplits(100000n, [
      { description: "Despensa", amount: "650.00" },
      { description: "Hogar", amount: "350.00" },
    ]);
    expect(splits.map((s) => s.amountMinor)).toEqual([65000n, 35000n]);
    expect(() =>
      buildPurchaseSplits(100000n, [
        { description: "Despensa", amount: "600.00" },
        { description: "Hogar", amount: "350.00" },
      ]),
    ).toThrow(FinancialOperationRuleError);
  });
});
