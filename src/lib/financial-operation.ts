import { Temporal } from "@js-temporal/polyfill";

import type { FinancialAccountType } from "@/lib/financial-account";
import { allocateMinorUnits, decimalToMinor, sumMinor } from "@/lib/money";

export const BASIC_OPERATION_TYPES = ["INCOME", "PURCHASE"] as const;
export type BasicOperationType = (typeof BASIC_OPERATION_TYPES)[number];

export type BasicOperationInput = {
  type: BasicOperationType;
  concept: string;
  amount: string;
  civilDate: string;
  accountId: string;
  accountType: FinancialAccountType;
};

export type NewBasicOperation = {
  type: BasicOperationType;
  concept: string;
  amountMinor: bigint;
  civilDate: string;
  accountId: string;
  movement: {
    kind: "CASH_IN" | "CASH_OUT" | "CREDIT_CHARGE";
    amountMinor: bigint;
  };
  purchase: null | {
    financingMode: "CASH" | "DEBIT" | "CREDIT_SINGLE_PAYMENT";
  };
};

export class FinancialOperationRuleError extends Error {}

export const ACCOUNT_MOVEMENT_KINDS = [
  "CASH_IN",
  "CASH_OUT",
  "TRANSFER_IN",
  "TRANSFER_OUT",
  "CREDIT_CHARGE",
  "CREDIT_PAYMENT",
  "REFUND",
  "ADJUSTMENT",
  "OPENING_BALANCE",
] as const;

export type AccountMovementKind = (typeof ACCOUNT_MOVEMENT_KINDS)[number];

export const OPERATION_STATUSES = ["PENDING", "POSTED", "VOIDED", "REVERSED"] as const;
export type OperationStatusKind = (typeof OPERATION_STATUSES)[number];

export type OperationMovementSnapshot = {
  accountId: string;
  accountType: FinancialAccountType;
  kind: AccountMovementKind;
  amountMinor: bigint;
};

export type OperationSnapshot = {
  id: string;
  type: string;
  status: OperationStatusKind;
  concept: string;
  amountMinor: bigint;
  civilDate: string;
  movements: OperationMovementSnapshot[];
};

export type OperationReversalPlan = {
  concept: string;
  amountMinor: bigint;
  civilDate: string;
  movements: OperationMovementSnapshot[];
};

const REVERSAL_CONCEPT_PREFIX = "Reverso de ";

export function planOperationReversal(original: OperationSnapshot): OperationReversalPlan {
  if (original.status !== "POSTED") {
    throw new FinancialOperationRuleError("Solo una operación publicada puede revertirse.");
  }
  if (original.type === "REVERSAL") {
    throw new FinancialOperationRuleError("Un reverso no puede revertirse a su vez.");
  }
  if (original.movements.length === 0) {
    throw new FinancialOperationRuleError("La operación no tiene movimientos que revertir.");
  }

  return {
    concept: reversalConcept(original.concept),
    amountMinor: original.amountMinor,
    civilDate: original.civilDate,
    movements: original.movements.map((movement) => ({
      accountId: movement.accountId,
      accountType: movement.accountType,
      kind: oppositeMovementKind(movement),
      amountMinor: -movement.amountMinor,
    })),
  };
}

export function assertOperationVoidable(original: OperationSnapshot): void {
  if (original.status === "VOIDED") {
    throw new FinancialOperationRuleError("La operación ya está anulada.");
  }
  if (original.status === "REVERSED") {
    throw new FinancialOperationRuleError("La operación ya fue revertida.");
  }
  if (original.status === "POSTED") {
    throw new FinancialOperationRuleError("Una operación publicada solo puede revertirse, no anularse.");
  }
  if (original.type === "REVERSAL") {
    throw new FinancialOperationRuleError("Un reverso no puede anularse.");
  }
}

function reversalConcept(concept: string): string {
  const base = concept.trim();
  const available = 120 - REVERSAL_CONCEPT_PREFIX.length;
  return base.length <= available
    ? `${REVERSAL_CONCEPT_PREFIX}${base}`
    : `${REVERSAL_CONCEPT_PREFIX}${base.slice(0, available - 1)}…`;
}

function oppositeMovementKind(movement: OperationMovementSnapshot): AccountMovementKind {
  switch (movement.kind) {
    case "CASH_IN":
      return "CASH_OUT";
    case "CASH_OUT":
      return "CASH_IN";
    case "TRANSFER_IN":
      return "TRANSFER_OUT";
    case "TRANSFER_OUT":
      return "TRANSFER_IN";
    case "CREDIT_PAYMENT":
      return "CREDIT_CHARGE";
    case "CREDIT_CHARGE":
      return "CREDIT_PAYMENT";
    case "REFUND":
      return movement.accountType === "CREDIT_CARD" ? "CREDIT_CHARGE" : "CASH_OUT";
    case "ADJUSTMENT":
    case "OPENING_BALANCE":
      return movement.kind;
  }
}

export type TransferInput = {
  concept: string;
  amount: string;
  civilDate: string;
  sourceAccountId: string;
  sourceAccountType: FinancialAccountType;
  destinationAccountId: string;
  destinationAccountType: FinancialAccountType;
};

export type NewTransfer = {
  concept: string;
  amountMinor: bigint;
  civilDate: string;
  movements: [
    { accountId: string; kind: "TRANSFER_OUT"; amountMinor: bigint },
    { accountId: string; kind: "TRANSFER_IN"; amountMinor: bigint },
  ];
};

export type CardPaymentInput = {
  concept: string;
  amount: string;
  civilDate: string;
  sourceAccountId: string;
  sourceAccountType: FinancialAccountType;
  creditAccountId: string;
  creditAccountType: FinancialAccountType;
};

export type NewCardPayment = {
  concept: string;
  amountMinor: bigint;
  civilDate: string;
  creditAccountId: string;
  movements: [
    { accountId: string; kind: "CASH_OUT"; amountMinor: bigint },
    { accountId: string; kind: "CREDIT_PAYMENT"; amountMinor: bigint },
  ];
};

export function buildBasicOperation(input: BasicOperationInput): NewBasicOperation {
  const concept = input.concept.trim();
  if (concept.length < 2 || concept.length > 120) {
    throw new FinancialOperationRuleError("El concepto debe tener entre 2 y 120 caracteres.");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.civilDate)) {
    throw new FinancialOperationRuleError("La fecha civil es inválida.");
  }

  const amountMinor = decimalToMinor(input.amount);
  if (amountMinor <= 0n) {
    throw new FinancialOperationRuleError("El importe debe ser mayor que cero.");
  }

  if (input.type === "INCOME") {
    if (input.accountType === "CREDIT_CARD") {
      throw new FinancialOperationRuleError("Un ingreso no puede depositarse en una tarjeta de crédito.");
    }

    return {
      type: input.type,
      concept,
      amountMinor,
      civilDate: input.civilDate,
      accountId: input.accountId,
      movement: { kind: "CASH_IN", amountMinor },
      purchase: null,
    };
  }

  const credit = input.accountType === "CREDIT_CARD";
  const financingMode = credit
    ? "CREDIT_SINGLE_PAYMENT"
    : input.accountType === "CASH"
      ? "CASH"
      : "DEBIT";

  return {
    type: input.type,
    concept,
    amountMinor,
    civilDate: input.civilDate,
    accountId: input.accountId,
    movement: {
      kind: credit ? "CREDIT_CHARGE" : "CASH_OUT",
      amountMinor: -amountMinor,
    },
    purchase: { financingMode },
  };
}

export function buildTransfer(input: TransferInput): NewTransfer {
  const concept = input.concept.trim();
  if (concept.length < 2 || concept.length > 120) {
    throw new FinancialOperationRuleError("El concepto debe tener entre 2 y 120 caracteres.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.civilDate)) {
    throw new FinancialOperationRuleError("La fecha civil es inválida.");
  }
  if (input.sourceAccountId === input.destinationAccountId) {
    throw new FinancialOperationRuleError("El origen y el destino deben ser cuentas distintas.");
  }
  if (input.sourceAccountType === "CREDIT_CARD" || input.destinationAccountType === "CREDIT_CARD") {
    throw new FinancialOperationRuleError("Las tarjetas se liquidan mediante pagos, no transferencias.");
  }

  const amountMinor = decimalToMinor(input.amount);
  if (amountMinor <= 0n) {
    throw new FinancialOperationRuleError("El importe debe ser mayor que cero.");
  }

  return {
    concept,
    amountMinor,
    civilDate: input.civilDate,
    movements: [
      { accountId: input.sourceAccountId, kind: "TRANSFER_OUT", amountMinor: -amountMinor },
      { accountId: input.destinationAccountId, kind: "TRANSFER_IN", amountMinor },
    ],
  };
}

export function buildCardPayment(input: CardPaymentInput): NewCardPayment {
  const concept = input.concept.trim();
  if (concept.length < 2 || concept.length > 120) {
    throw new FinancialOperationRuleError("El concepto debe tener entre 2 y 120 caracteres.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.civilDate)) {
    throw new FinancialOperationRuleError("La fecha civil es inválida.");
  }
  if (input.sourceAccountType === "CREDIT_CARD") {
    throw new FinancialOperationRuleError("El pago debe salir de una cuenta no crediticia.");
  }
  if (input.creditAccountType !== "CREDIT_CARD") {
    throw new FinancialOperationRuleError("El destino debe ser una tarjeta de crédito.");
  }
  const amountMinor = decimalToMinor(input.amount);
  if (amountMinor <= 0n) throw new FinancialOperationRuleError("El importe debe ser mayor que cero.");

  return {
    concept,
    amountMinor,
    civilDate: input.civilDate,
    creditAccountId: input.creditAccountId,
    movements: [
      { accountId: input.sourceAccountId, kind: "CASH_OUT", amountMinor: -amountMinor },
      { accountId: input.creditAccountId, kind: "CREDIT_PAYMENT", amountMinor },
    ],
  };
}

export const MSI_INSTALLMENT_COUNTS = [3, 6, 9, 12, 18, 24] as const;

export type MsiPurchaseInput = {
  concept: string;
  amount: string;
  civilDate: string;
  creditAccountId: string;
  creditAccountType: FinancialAccountType;
  installmentCount: number;
  paymentDueDay?: number;
};

export type NewMsiPurchase = {
  concept: string;
  principalMinor: bigint;
  civilDate: string;
  creditAccountId: string;
  installmentCount: number;
  firstInstallmentDate: string;
  movement: { accountId: string; kind: "CREDIT_CHARGE"; amountMinor: bigint };
  installments: Array<{
    installmentNo: number;
    dueDate: string;
    principalMinor: bigint;
  }>;
};

export function buildMsiPurchase(input: MsiPurchaseInput): NewMsiPurchase {
  const concept = input.concept.trim();
  if (concept.length < 2 || concept.length > 120) {
    throw new FinancialOperationRuleError("El concepto debe tener entre 2 y 120 caracteres.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.civilDate)) {
    throw new FinancialOperationRuleError("La fecha civil es inválida.");
  }
  if (input.creditAccountType !== "CREDIT_CARD") {
    throw new FinancialOperationRuleError("Las compras a MSI requieren una tarjeta de crédito.");
  }
  if (!Number.isSafeInteger(input.installmentCount) || input.installmentCount < 2 || input.installmentCount > 48) {
    throw new FinancialOperationRuleError("El número de mensualidades debe estar entre 2 y 48.");
  }

  const principalMinor = decimalToMinor(input.amount);
  if (principalMinor <= 0n) {
    throw new FinancialOperationRuleError("El importe debe ser mayor que cero.");
  }

  const parts = allocateMinorUnits(principalMinor, input.installmentCount);
  const purchaseDate = Temporal.PlainDate.from(input.civilDate);
  const preferredDay = input.paymentDueDay && input.paymentDueDay >= 1 && input.paymentDueDay <= 31
    ? input.paymentDueDay
    : purchaseDate.day;

  const installments = parts.map((partMinor, index) => {
    const targetMonth = purchaseDate.toPlainYearMonth().add({ months: index + 1 });
    const dueDate = targetMonth.toPlainDate({
      day: Math.min(preferredDay, targetMonth.daysInMonth),
    });
    return {
      installmentNo: index + 1,
      dueDate: dueDate.toString(),
      principalMinor: partMinor,
    };
  });

  return {
    concept,
    principalMinor,
    civilDate: input.civilDate,
    creditAccountId: input.creditAccountId,
    installmentCount: input.installmentCount,
    firstInstallmentDate: installments[0].dueDate,
    movement: {
      accountId: input.creditAccountId,
      kind: "CREDIT_CHARGE",
      amountMinor: -principalMinor,
    },
    installments,
  };
}

export type RefundInput = {
  originalOperationId: string;
  originalType: string;
  originalStatus: OperationStatusKind;
  originalAmountMinor: bigint;
  alreadyRefundedMinor: bigint;
  originalAccountId: string;
  concept: string;
  amount: string;
  civilDate: string;
};

export type NewRefund = {
  originalOperationId: string;
  concept: string;
  amountMinor: bigint;
  civilDate: string;
  movement: {
    accountId: string;
    kind: "REFUND";
    amountMinor: bigint;
  };
};

export function buildRefundOperation(input: RefundInput): NewRefund {
  if (input.originalType !== "PURCHASE") {
    throw new FinancialOperationRuleError("Solo una compra puede recibir una devolución.");
  }
  if (input.originalStatus !== "POSTED") {
    throw new FinancialOperationRuleError("Solo una compra publicada puede recibir una devolución.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.civilDate)) {
    throw new FinancialOperationRuleError("La fecha de devolución es inválida.");
  }

  const concept = input.concept.trim();
  if (concept.length < 2 || concept.length > 120) {
    throw new FinancialOperationRuleError("El concepto debe tener entre 2 y 120 caracteres.");
  }

  const amountMinor = decimalToMinor(input.amount);
  if (amountMinor <= 0n) {
    throw new FinancialOperationRuleError("El importe de la devolución debe ser mayor que cero.");
  }

  const remainingRefundable = input.originalAmountMinor - input.alreadyRefundedMinor;
  if (amountMinor > remainingRefundable) {
    throw new FinancialOperationRuleError("La devolución excede el importe disponible de la compra original.");
  }

  return {
    originalOperationId: input.originalOperationId,
    concept,
    amountMinor,
    civilDate: input.civilDate,
    movement: {
      accountId: input.originalAccountId,
      kind: "REFUND",
      amountMinor,
    },
  };
}

export type PurchaseSplitDraft = {
  description: string;
  amount: string;
};

export type BuiltPurchaseSplit = {
  description: string;
  amountMinor: bigint;
};

export function buildPurchaseSplits(
  purchaseAmountMinor: bigint,
  drafts: readonly PurchaseSplitDraft[],
): BuiltPurchaseSplit[] {
  if (drafts.length < 2 || drafts.length > 20) {
    throw new FinancialOperationRuleError("Un desglose debe tener entre 2 y 20 partidas.");
  }

  const built = drafts.map((draft) => {
    const description = draft.description.trim();
    if (description.length < 2 || description.length > 100) {
      throw new FinancialOperationRuleError("Cada partida del desglose debe tener entre 2 y 100 caracteres.");
    }
    const amountMinor = decimalToMinor(draft.amount);
    if (amountMinor <= 0n) {
      throw new FinancialOperationRuleError("Cada partida del desglose debe ser mayor que cero.");
    }
    return { description, amountMinor };
  });

  const total = sumMinor(built.map((item) => item.amountMinor));
  if (total !== purchaseAmountMinor) {
    throw new FinancialOperationRuleError("La suma de las partidas debe coincidir exactamente con el total de la compra.");
  }

  return built;
}

export type OpenInstallmentAllocationTarget = {
  id: string;
  principalMinor: bigint;
  paidMinor: bigint;
};

export type InstallmentAllocationResult = {
  installmentId: string;
  appliedMinor: bigint;
  nextPaidMinor: bigint;
  nextStatus: "PARTIALLY_PAID" | "PAID";
};

export function allocatePaymentToInstallments(
  paymentAmountMinor: bigint,
  openInstallments: readonly OpenInstallmentAllocationTarget[],
): InstallmentAllocationResult[] {
  let remaining = paymentAmountMinor;
  const allocations: InstallmentAllocationResult[] = [];

  for (const item of openInstallments) {
    if (remaining <= 0n) break;
    const owed = item.principalMinor - item.paidMinor;
    if (owed <= 0n) continue;

    const appliedMinor = remaining >= owed ? owed : remaining;
    const nextPaidMinor = item.paidMinor + appliedMinor;
    allocations.push({
      installmentId: item.id,
      appliedMinor,
      nextPaidMinor,
      nextStatus: nextPaidMinor >= item.principalMinor ? "PAID" : "PARTIALLY_PAID",
    });
    remaining -= appliedMinor;
  }

  return allocations;
}
