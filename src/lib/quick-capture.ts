import Decimal from "decimal.js";

import { decimalToMinor, formatMxn, minorToDecimalString, MONEY_ROUNDING } from "@/lib/money";

export type QuickCaptureAccountHint = {
  id: string;
  name: string;
  type: string;
};

export type ParsedQuickCapture = {
  type: "PURCHASE" | "INCOME";
  concept: string;
  amount: string;
  amountFormatted: string;
  matchedAccountId: string | null;
  matchedAccountName: string | null;
};

const INCOME_HINT = /(?:^|\s)(?:\+|nomina|nómina|ingreso|sueldo|pago recibido|deposito|depósito)(?:\s|$)/i;

export function parseQuickExpenseText(
  rawText: string,
  accounts: readonly QuickCaptureAccountHint[] = [],
): ParsedQuickCapture | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const amountMatch = trimmed.match(/([+-]?\$?\s*\d+(?:[.,]\d{1,2})?)/);
  if (!amountMatch) return null;

  const rawToken = amountMatch[1];
  const isPlus = rawToken.trim().startsWith("+");
  const normalizedNum = rawToken.replace(/[+$\s]/g, "").replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalizedNum)) return null;

  let amountMinor: bigint;
  try {
    amountMinor = decimalToMinor(normalizedNum);
  } catch {
    return null;
  }
  if (amountMinor <= 0n) return null;

  const withoutAmount = trimmed.replace(amountMatch[0], " ").replace(/\s+/g, " ").trim();
  const type: "PURCHASE" | "INCOME" = isPlus || INCOME_HINT.test(trimmed) ? "INCOME" : "PURCHASE";

  let matchedAccount: QuickCaptureAccountHint | null = null;
  let concept = withoutAmount;

  const lower = withoutAmount.toLowerCase();
  for (const account of accounts) {
    if (lower.includes(account.name.toLowerCase())) {
      matchedAccount = account;
      concept = concept.replace(new RegExp(escapeRegex(account.name), "i"), "").trim();
      break;
    }
  }

  if (!matchedAccount) {
    if (/\b(?:tarjeta|tdc|tc|cr[eé]dito)\b/i.test(lower)) {
      matchedAccount = accounts.find((a) => a.type === "CREDIT_CARD") ?? null;
      concept = concept.replace(/\b(?:tarjeta|tdc|tc|cr[eé]dito)\b/gi, "").trim();
    } else if (/\b(?:efectivo|cash)\b/i.test(lower)) {
      matchedAccount = accounts.find((a) => a.type === "CASH") ?? null;
      concept = concept.replace(/\b(?:efectivo|cash)\b/gi, "").trim();
    } else if (/\b(?:d[eé]bito|banco|n[oó]mina|cheques)\b/i.test(lower)) {
      matchedAccount = accounts.find((a) => a.type === "CHECKING") ?? null;
      concept = concept.replace(/\b(?:d[eé]bito|banco|cheques)\b/gi, "").trim();
    } else if (/\b(?:ahorro|b[oó]veda)\b/i.test(lower)) {
      matchedAccount = accounts.find((a) => a.type === "SAVINGS") ?? null;
      concept = concept.replace(/\b(?:ahorro|b[oó]veda)\b/gi, "").trim();
    }
  }

  const finalConcept = (concept.replace(/\s+/g, " ").trim() || (type === "INCOME" ? "Ingreso rápido" : "Gasto rápido")).slice(0, 120);

  return {
    type,
    concept: finalConcept,
    amount: minorToDecimalString(amountMinor),
    amountFormatted: formatMxn(amountMinor),
    matchedAccountId: matchedAccount?.id ?? null,
    matchedAccountName: matchedAccount?.name ?? null,
  };
}

export type CostPerUseResult = {
  costPerUseMinor: bigint;
  costPerUseFormatted: string;
  rating: "excelente" | "saludable" | "revisar" | "ociosa";
  advice: string;
};

export function computeCostPerUse(monthlyMinor: bigint, usesPerMonth: number): CostPerUseResult {
  if (monthlyMinor <= 0n || !Number.isSafeInteger(usesPerMonth) || usesPerMonth <= 0) {
    return {
      costPerUseMinor: monthlyMinor > 0n ? monthlyMinor : 0n,
      costPerUseFormatted: formatMxn(monthlyMinor > 0n ? monthlyMinor : 0n),
      rating: "ociosa",
      advice: "Sin uso registrado este mes: candidata inmediata para pausar o rotar.",
    };
  }

  const costPerUseMinor = BigInt(
    new Decimal(monthlyMinor.toString())
      .div(usesPerMonth)
      .toDecimalPlaces(0, MONEY_ROUNDING)
      .toFixed(0),
  );

  if (costPerUseMinor <= 1500n) {
    return {
      costPerUseMinor,
      costPerUseFormatted: formatMxn(costPerUseMinor),
      rating: "excelente",
      advice: "Alto retorno por uso: la estás aprovechando al máximo.",
    };
  }
  if (costPerUseMinor <= 5000n) {
    return {
      costPerUseMinor,
      costPerUseFormatted: formatMxn(costPerUseMinor),
      rating: "saludable",
      advice: "Uso equilibrado frente al costo mensual.",
    };
  }
  if (costPerUseMinor <= 12000n) {
    return {
      costPerUseMinor,
      costPerUseFormatted: formatMxn(costPerUseMinor),
      rating: "revisar",
      advice: "Costo por uso alto: considera rotarla mes por mes con otra plataforma.",
    };
  }

  return {
    costPerUseMinor,
    costPerUseFormatted: formatMxn(costPerUseMinor),
    rating: "ociosa",
    advice: "Subutilizada: pausar este plan libera efectivo sin afectar tu día a día.",
  };
}

export function computeLifeHoursLabel(amountMinor: bigint, hourlyWageMinor: bigint): string {
  if (amountMinor <= 0n || hourlyWageMinor <= 0n) return "0.0 h";
  const hours = new Decimal(amountMinor.toString())
    .div(new Decimal(hourlyWageMinor.toString()))
    .toDecimalPlaces(1, MONEY_ROUNDING);
  return `${hours.toFixed(1)} h`;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
