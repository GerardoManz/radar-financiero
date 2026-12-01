import { decimalToMinor } from "@/lib/money";

export const FINANCIAL_ACCOUNT_TYPES = [
  "CASH",
  "CHECKING",
  "SAVINGS",
  "CREDIT_CARD",
  "INVESTMENT",
] as const;

export type FinancialAccountType = (typeof FINANCIAL_ACCOUNT_TYPES)[number];

export type FinancialAccountInput = {
  name: string;
  type: FinancialAccountType;
  institution?: string;
  lastFour?: string;
  openingBalance: string;
  statementDay?: number;
  paymentDueDay?: number;
  creditLimit?: string;
};

export type NewFinancialAccount = {
  name: string;
  type: FinancialAccountType;
  institution: string | null;
  lastFour: string | null;
  openingBalanceMinor: bigint;
  creditCard: null | {
    statementDay: number;
    paymentDueDay: number;
    creditLimitMinor: bigint;
  };
};

export class FinancialAccountRuleError extends Error {}

export function buildFinancialAccount(input: FinancialAccountInput): NewFinancialAccount {
  const name = input.name.trim();
  const institution = input.institution?.trim() || null;
  const lastFour = input.lastFour?.trim() || null;

  if (name.length < 2 || name.length > 80) {
    throw new FinancialAccountRuleError("El nombre debe tener entre 2 y 80 caracteres.");
  }

  if (institution && institution.length > 80) {
    throw new FinancialAccountRuleError("La institución no puede exceder 80 caracteres.");
  }

  if (lastFour && !/^\d{4}$/.test(lastFour)) {
    throw new FinancialAccountRuleError("Los últimos cuatro deben contener exactamente cuatro dígitos.");
  }

  const openingBalanceMinor = decimalToMinor(input.openingBalance);

  if (input.type !== "CREDIT_CARD") {
    if (input.statementDay || input.paymentDueDay || input.creditLimit) {
      throw new FinancialAccountRuleError("Solo una tarjeta admite corte, vencimiento y límite de crédito.");
    }

    return {
      name,
      type: input.type,
      institution,
      lastFour,
      openingBalanceMinor,
      creditCard: null,
    };
  }

  if (!lastFour) {
    throw new FinancialAccountRuleError("Una tarjeta requiere sus últimos cuatro dígitos.");
  }

  if (!input.statementDay || input.statementDay < 1 || input.statementDay > 31) {
    throw new FinancialAccountRuleError("El día de corte debe estar entre 1 y 31.");
  }

  if (!input.paymentDueDay || input.paymentDueDay < 1 || input.paymentDueDay > 31) {
    throw new FinancialAccountRuleError("El día de pago debe estar entre 1 y 31.");
  }

  if (!input.creditLimit) {
    throw new FinancialAccountRuleError("Una tarjeta requiere límite de crédito.");
  }

  const creditLimitMinor = decimalToMinor(input.creditLimit);
  if (creditLimitMinor <= 0n) {
    throw new FinancialAccountRuleError("El límite de crédito debe ser mayor que cero.");
  }

  return {
    name,
    type: input.type,
    institution,
    lastFour,
    openingBalanceMinor,
    creditCard: {
      statementDay: input.statementDay,
      paymentDueDay: input.paymentDueDay,
      creditLimitMinor,
    },
  };
}
