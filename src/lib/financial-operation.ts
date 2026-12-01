import type { FinancialAccountType } from "@/lib/financial-account";
import { decimalToMinor } from "@/lib/money";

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
