import { decimalToMinor } from "@/lib/money";

export const SUBSCRIPTION_FREQUENCIES = ["MONTHLY", "ANNUAL"] as const;
export type SubscriptionFrequencyKind = (typeof SUBSCRIPTION_FREQUENCIES)[number];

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
    periodKey: input.nextChargeDate.slice(0, 7),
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
