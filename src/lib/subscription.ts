import { Temporal } from "@js-temporal/polyfill";

import { decimalToMinor } from "@/lib/money";

export const SUBSCRIPTION_FREQUENCIES = [
  "WEEKLY",
  "BIWEEKLY",
  "MONTHLY",
  "BIMONTHLY",
  "QUARTERLY",
  "SEMIANNUAL",
  "ANNUAL",
] as const;
export type SubscriptionFrequencyKind = (typeof SUBSCRIPTION_FREQUENCIES)[number];

export const SUBSCRIPTION_FREQUENCY_LABELS: Record<SubscriptionFrequencyKind, string> = {
  WEEKLY: "Semanal",
  BIWEEKLY: "Quincenal",
  MONTHLY: "Mensual",
  BIMONTHLY: "Bimestral",
  QUARTERLY: "Trimestral",
  SEMIANNUAL: "Semestral",
  ANNUAL: "Anual",
};

export const SUBSCRIPTION_STATUSES = ["ACTIVE", "PAUSED", "CANCELED"] as const;
export type SubscriptionStatusKind = (typeof SUBSCRIPTION_STATUSES)[number];

export const SUBSCRIPTION_PILLARS = ["music", "streaming", "ai", "essentials", "other"] as const;
export type SubscriptionPillar = (typeof SUBSCRIPTION_PILLARS)[number];

export class SubscriptionRuleError extends Error {}

const PILLAR_CATEGORY_MAP: Record<SubscriptionPillar, { name: string; slug: string }> = {
  music: { name: "Música", slug: "musica" },
  streaming: { name: "Video", slug: "video" },
  ai: { name: "Software, nube e IA", slug: "software-nube-e-ia" },
  essentials: { name: "Servicios", slug: "servicios" },
  other: { name: "Entretenimiento", slug: "entretenimiento" },
};

export type NewSubscriptionInput = {
  name: string;
  pillar: SubscriptionPillar;
  amount: string;
  frequency: SubscriptionFrequencyKind;
  nextChargeDate: string;
  paymentAccountId: string;
};

export type BuiltSubscription = {
  name: string;
  normalizedMerchant: string;
  categoryName: string;
  categorySlug: string;
  amountMinor: bigint;
  frequency: SubscriptionFrequencyKind;
  nextChargeDate: string;
  periodKey: string;
  paymentAccountId: string;
};

export function normalizeSubscriptionSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function buildOccurrencePeriodKey(
  civilDate: string,
  frequency: SubscriptionFrequencyKind,
): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(civilDate)) {
    throw new SubscriptionRuleError("La fecha del cobro es inválida.");
  }
  if (frequency === "WEEKLY" || frequency === "BIWEEKLY") {
    return civilDate;
  }
  return civilDate.slice(0, 7);
}

export function advanceSubscriptionChargeDate(
  currentCivilDate: string,
  frequency: SubscriptionFrequencyKind,
): {
  nextChargeDate: string;
  nextPeriodKey: string;
} {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(currentCivilDate)) {
    throw new SubscriptionRuleError("La fecha actual de cobro es inválida.");
  }

  let current: Temporal.PlainDate;
  try {
    current = Temporal.PlainDate.from(currentCivilDate);
  } catch {
    throw new SubscriptionRuleError("La fecha actual de cobro es inválida.");
  }

  let next: Temporal.PlainDate;
  switch (frequency) {
    case "WEEKLY":
      next = current.add({ days: 7 });
      break;
    case "BIWEEKLY":
      if (current.day === 15) {
        next = current.with({ day: Math.min(30, current.daysInMonth) });
      } else if (current.day >= 28) {
        next = current.add({ months: 1 }).with({ day: 15 });
      } else {
        next = current.add({ days: 15 });
      }
      break;
    case "MONTHLY":
      next = current.add({ months: 1 });
      break;
    case "BIMONTHLY":
      next = current.add({ months: 2 });
      break;
    case "QUARTERLY":
      next = current.add({ months: 3 });
      break;
    case "SEMIANNUAL":
      next = current.add({ months: 6 });
      break;
    case "ANNUAL":
      next = current.add({ years: 1 });
      break;
  }

  const nextChargeDate = next.toString();
  return {
    nextChargeDate,
    nextPeriodKey: buildOccurrencePeriodKey(nextChargeDate, frequency),
  };
}

export function buildNewSubscription(input: NewSubscriptionInput): BuiltSubscription {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 80) {
    throw new SubscriptionRuleError("El nombre de la suscripción debe tener entre 2 y 80 caracteres.");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.nextChargeDate)) {
    throw new SubscriptionRuleError("La fecha del próximo cobro es inválida.");
  }

  const amountMinor = decimalToMinor(input.amount);
  if (amountMinor <= 0n) {
    throw new SubscriptionRuleError("El importe de la suscripción debe ser mayor que cero.");
  }

  const category = PILLAR_CATEGORY_MAP[input.pillar];
  const normalizedMerchant = normalizeSubscriptionSlug(name);
  if (!normalizedMerchant) {
    throw new SubscriptionRuleError("El nombre de la suscripción debe incluir letras o números.");
  }

  return {
    name,
    normalizedMerchant,
    categoryName: category.name,
    categorySlug: category.slug,
    amountMinor,
    frequency: input.frequency,
    nextChargeDate: input.nextChargeDate,
    periodKey: buildOccurrencePeriodKey(input.nextChargeDate, input.frequency),
    paymentAccountId: input.paymentAccountId,
  };
}

export function assertSubscriptionStatusTransition(
  current: SubscriptionStatusKind,
  next: SubscriptionStatusKind,
): void {
  if (current === next) {
    throw new SubscriptionRuleError("La suscripción ya se encuentra en ese estado.");
  }
  if (current === "CANCELED") {
    throw new SubscriptionRuleError("Una suscripción cancelada conserva su historial y no se reactiva; crea una nueva si vuelves a contratarla.");
  }
}

export function parseSubscriptionPriceUpdate(amount: string): bigint {
  const amountMinor = decimalToMinor(amount);
  if (amountMinor <= 0n) {
    throw new SubscriptionRuleError("El nuevo precio debe ser mayor que cero.");
  }
  return amountMinor;
}

export function parseSubscriptionEffectiveDate(value: string): string {
  try {
    return Temporal.PlainDate.from(value).toString();
  } catch {
    throw new SubscriptionRuleError("La fecha de vigencia del precio es inválida.");
  }
}

export function subscriptionPriceAtDate(
  prices: ReadonlyArray<{ amountMinor: bigint; effectiveFrom: string; effectiveTo: string | null }>,
  civilDate: string,
  fallbackMinor: bigint,
): bigint {
  const target = parseSubscriptionEffectiveDate(civilDate);
  const applicable = prices
    .filter((price) => price.effectiveFrom <= target && (price.effectiveTo === null || target < price.effectiveTo))
    .sort((left, right) => right.effectiveFrom.localeCompare(left.effectiveFrom))[0];
  return applicable?.amountMinor ?? fallbackMinor;
}
