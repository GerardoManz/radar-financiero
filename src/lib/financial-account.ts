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

export type CreditCardConfigPlan = {
  statementDay: number;
  paymentDueDay: number;
  creditLimitMinor: bigint;
};

export type NewFinancialAccount = {
  name: string;
  type: FinancialAccountType;
  institution: string | null;
  lastFour: string | null;
  openingBalanceMinor: bigint;
  creditCard: null | CreditCardConfigPlan;
};

export type AccountMetadataPatch = {
  name: string;
  institution: string | null;
  lastFour: string | null;
  type: FinancialAccountType;
  statementDay?: number;
  paymentDueDay?: number;
  creditLimit?: string;
};

export type AccountUpdatePlan = {
  name: string;
  institution: string | null;
  lastFour: string | null;
  type: FinancialAccountType;
  typeChanged: boolean;
  creditCardAction: "none" | "create" | "update" | "delete";
  creditCard: CreditCardConfigPlan | null;
};

export type FinancialAccountFacts = {
  hasFinancialFacts: boolean;
};

export class FinancialAccountRuleError extends Error {}

export type FinancialAccountAccessReason = "NOT_FOUND" | "ARCHIVED" | "ALREADY_ARCHIVED";

const ACCESS_MESSAGES: Record<FinancialAccountAccessReason, string> = {
  NOT_FOUND: "La cuenta no existe o no pertenece al usuario.",
  ARCHIVED: "La cuenta está archivada; no admite cambios ni operaciones nuevas.",
  ALREADY_ARCHIVED: "La cuenta ya está archivada.",
};

export class FinancialAccountAccessError extends Error {
  readonly reason: FinancialAccountAccessReason;

  constructor(reason: FinancialAccountAccessReason) {
    super(ACCESS_MESSAGES[reason]);
    this.name = "FinancialAccountAccessError";
    this.reason = reason;
  }
}

export function calculateCurrentBalanceMinor(
  openingBalanceMinor: bigint,
  postedMovementAmounts: Iterable<bigint>,
): bigint {
  let balance = openingBalanceMinor;

  for (const amountMinor of postedMovementAmounts) {
    balance += amountMinor;
  }

  return balance;
}

export function buildFinancialAccount(input: FinancialAccountInput): NewFinancialAccount {
  const name = normalizeAccountName(input.name);
  const institution = normalizeInstitution(input.institution);
  const lastFour = normalizeLastFour(input.lastFour);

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

  return {
    name,
    type: input.type,
    institution,
    lastFour,
    openingBalanceMinor,
    creditCard: buildCreditCardConfig(input),
  };
}

export function planAccountUpdate(
  current: { type: FinancialAccountType },
  patch: AccountMetadataPatch,
  facts: FinancialAccountFacts,
): AccountUpdatePlan {
  const name = normalizeAccountName(patch.name);
  const institution = normalizeInstitution(patch.institution);
  const lastFour = normalizeLastFour(patch.lastFour);
  const typeChanged = patch.type !== current.type;

  if (typeChanged && facts.hasFinancialFacts) {
    throw new FinancialAccountRuleError(
      "No se puede cambiar el tipo de una cuenta con movimientos o compromisos registrados.",
    );
  }

  const cardFieldValues = [patch.statementDay, patch.paymentDueDay, patch.creditLimit]
    .filter((value) => value !== undefined && value !== "");

  if (patch.type !== "CREDIT_CARD") {
    if (cardFieldValues.length > 0) {
      throw new FinancialAccountRuleError("Solo una tarjeta admite corte, vencimiento y límite de crédito.");
    }

    return {
      name,
      institution,
      lastFour,
      type: patch.type,
      typeChanged,
      creditCardAction: current.type === "CREDIT_CARD" ? "delete" : "none",
      creditCard: null,
    };
  }

  if (!lastFour) {
    throw new FinancialAccountRuleError("Una tarjeta requiere sus últimos cuatro dígitos.");
  }

  if (cardFieldValues.length === 0) {
    if (current.type === "CREDIT_CARD") {
      return { name, institution, lastFour, type: patch.type, typeChanged, creditCardAction: "none", creditCard: null };
    }
    throw new FinancialAccountRuleError("Una tarjeta nueva requiere corte, día de pago y límite de crédito.");
  }

  if (cardFieldValues.length !== 3) {
    throw new FinancialAccountRuleError("Proporciona día de corte, día de pago y límite completos.");
  }

  return {
    name,
    institution,
    lastFour,
    type: patch.type,
    typeChanged,
    creditCardAction: current.type === "CREDIT_CARD" ? "update" : "create",
    creditCard: buildCreditCardConfig(patch),
  };
}

function buildCreditCardConfig(input: {
  statementDay?: number;
  paymentDueDay?: number;
  creditLimit?: string;
}): CreditCardConfigPlan {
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
    statementDay: input.statementDay,
    paymentDueDay: input.paymentDueDay,
    creditLimitMinor,
  };
}

function normalizeAccountName(value: string): string {
  const name = value.trim();
  if (name.length < 2 || name.length > 80) {
    throw new FinancialAccountRuleError("El nombre debe tener entre 2 y 80 caracteres.");
  }
  return name;
}

function normalizeInstitution(value: string | null | undefined): string | null {
  const institution = value?.trim() || null;
  if (institution && institution.length > 80) {
    throw new FinancialAccountRuleError("La institución no puede exceder 80 caracteres.");
  }
  return institution;
}

function normalizeLastFour(value: string | null | undefined): string | null {
  const lastFour = value?.trim() || null;
  if (lastFour && !/^\d{4}$/.test(lastFour)) {
    throw new FinancialAccountRuleError("Los últimos cuatro deben contener exactamente cuatro dígitos.");
  }
  return lastFour;
}
