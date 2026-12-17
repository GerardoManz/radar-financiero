import "server-only";

import { Temporal } from "@js-temporal/polyfill";

import { getUserTimezone } from "@/data/user-settings";
import { db } from "@/lib/db";
import { formatMxn, minorToJson, sumMinor } from "@/lib/money";
import {
  buildRadarItemDto,
  classifyRadarCategory,
  getInteractiveCatalogPresets,
  type RadarCategoryKey,
  type RadarItemDto,
} from "@/lib/radar-insights";
import { SUBSCRIPTION_FREQUENCY_LABELS, subscriptionPriceAtDate } from "@/lib/subscription";

const CATEGORY_ACCENTS: Record<RadarCategoryKey, string> = {
  music: "#10B981",
  streaming: "#F43F5E",
  ai: "#8B5CF6",
  ant: "#F59E0B",
  essentials: "#0EA5E9",
};

const BRAND_ACCENTS: Array<[string, string]> = [
  ["spotify", "#1DB954"],
  ["apple music", "#FA2D48"],
  ["youtube", "#FF0033"],
  ["amazon", "#00A8E1"],
  ["netflix", "#E50914"],
  ["disney", "#113CCF"],
  ["crunchyroll", "#F47521"],
  ["max", "#2563EB"],
  ["chatgpt", "#10A37F"],
  ["claude", "#D97757"],
  ["google", "#4285F4"],
  ["copilot", "#8B5CF6"],
  ["oxxo", "#FB923C"],
  ["cafe", "#F59E0B"],
  ["café", "#F59E0B"],
  ["cfe", "#008E5B"],
  ["agua", "#0284C7"],
  ["gas lp", "#EA580C"],
  ["gas natural", "#EA580C"],
  ["gasolina", "#EF4444"],
  ["internet", "#0284C7"],
  ["plan celular", "#0F766E"],
  ["seguro", "#1D4ED8"],
  ["colegiatura", "#7C3AED"],
  ["supermercado", "#16A34A"],
  ["farmacia", "#10B981"],
];

function resolveAccent(name: string, category: RadarCategoryKey): string {
  const lower = name.toLowerCase();
  for (const [needle, color] of BRAND_ACCENTS) {
    if (lower.includes(needle)) return color;
  }
  return CATEGORY_ACCENTS[category];
}

export type RadarWorkspaceData = {
  hasRealItems: boolean;
  antThresholdMinor: string;
  antThresholdFormatted: string;
  realItems: RadarItemDto[];
  simulatorPresets: RadarItemDto[];
};

export async function getUserRadarWorkspace(userId: string): Promise<RadarWorkspaceData> {
  const userTimezone = await getUserTimezone(userId);
  const today = Temporal.Now.plainDateISO(userTimezone).toString();
  const [settings, subscriptions, purchases] = await Promise.all([
    db.userSettings.findUnique({
      where: { userId },
      select: { antExpenseThresholdMinor: true },
    }),
    db.subscription.findMany({
      where: { userId, status: { not: "CANCELED" } },
      include: {
        category: { select: { slug: true, name: true } },
        subcategory: { select: { slug: true, name: true } },
        merchant: { select: { name: true } },
        paymentAccount: { select: { name: true } },
        priceHistory: { orderBy: { effectiveFrom: "asc" } },
      },
      orderBy: [{ status: "asc" }, { amountMinor: "desc" }],
    }),
    db.financialOperation.findMany({
      where: { userId, type: "PURCHASE", status: "POSTED" },
      include: {
        purchaseDetail: {
          include: {
            category: { select: { slug: true, name: true } },
            subcategory: { select: { slug: true, name: true } },
            merchant: { select: { name: true } },
          },
        },
      },
      orderBy: [{ civilDate: "desc" }, { createdAt: "desc" }],
      take: 150,
    }),
  ]);

  const thresholdMinor = settings?.antExpenseThresholdMinor ?? 15000n;
  const realItems: RadarItemDto[] = [];
  const subscribedKeys = new Set<string>();

  for (const sub of subscriptions) {
    const amountMinor = subscriptionPriceAtDate(
      sub.priceHistory.map((price) => ({
        amountMinor: price.amountMinor,
        effectiveFrom: price.effectiveFrom.toISOString().slice(0, 10),
        effectiveTo: price.effectiveTo?.toISOString().slice(0, 10) ?? null,
      })),
      today,
      sub.amountMinor,
    );
    const category = classifyRadarCategory({
      categorySlug: sub.category.slug,
      subcategorySlug: sub.subcategory?.slug,
      merchantName: sub.merchant.name,
      concept: sub.name,
    });
    if (!category) continue;

    subscribedKeys.add(`${category}:${sub.merchant.name.toLowerCase()}`);
    const statusLabel = sub.status === "ACTIVE" ? "Suscripción activa" : sub.status === "PAUSED" ? "Pausada" : "Cancelada";

    realItems.push(
      buildRadarItemDto({
        id: `sub-${sub.id}`,
        category,
        name: sub.name,
        subtitle: `${sub.paymentAccount.name} · Cobro ${SUBSCRIPTION_FREQUENCY_LABELS[sub.frequency].toLowerCase()}`,
        source: "real",
        frequency: sub.frequency,
        amountMinor,
        nextDate: sub.nextChargeDate.toISOString().slice(0, 10),
        statusLabel,
        activeByDefault: sub.status === "ACTIVE",
        accent: resolveAccent(sub.name, category),
        tag: sub.subcategory?.name ?? sub.category.name,
      }),
    );
  }

  const purchaseBuckets = new Map<string, {
    category: RadarCategoryKey;
    name: string;
    tag: string;
    amounts: bigint[];
    latestDate: string;
  }>();

  for (const purchase of purchases) {
    const detail = purchase.purchaseDetail;
    const isAntCandidate = detail?.isAntExpenseCandidate || (purchase.amountMinor > 0n && purchase.amountMinor < thresholdMinor);
    const category = classifyRadarCategory({
      categorySlug: detail?.category?.slug,
      subcategorySlug: detail?.subcategory?.slug,
      merchantName: detail?.merchant?.name,
      concept: purchase.concept,
      isAntExpenseCandidate: isAntCandidate,
    });
    if (!category) continue;

    const displayName = detail?.merchant?.name && detail.merchant.name !== "Comercio no especificado"
      ? detail.merchant.name
      : purchase.concept;

    if (category !== "ant" && subscribedKeys.has(`${category}:${displayName.toLowerCase()}`)) {
      continue;
    }

    const bucketKey = `${category}:${displayName.toLowerCase()}`;
    const civilDate = purchase.civilDate.toISOString().slice(0, 10);
    const existing = purchaseBuckets.get(bucketKey);

    if (existing) {
      existing.amounts.push(purchase.amountMinor);
      if (civilDate > existing.latestDate) existing.latestDate = civilDate;
    } else {
      purchaseBuckets.set(bucketKey, {
        category,
        name: displayName,
        tag: detail?.subcategory?.name ?? detail?.category?.name ?? (category === "ant" ? "Gasto hormiga" : "Compra registrada"),
        amounts: [purchase.amountMinor],
        latestDate: civilDate,
      });
    }
  }

  for (const [key, bucket] of purchaseBuckets.entries()) {
    const totalMinor = sumMinor(bucket.amounts);
    realItems.push(
      buildRadarItemDto({
        id: `op-${Buffer.from(key).toString("base64url").slice(0, 20)}`,
        category: bucket.category,
        name: bucket.name,
        subtitle: bucket.amounts.length === 1
          ? `1 compra registrada · Última: ${bucket.latestDate}`
          : `${bucket.amounts.length} compras registradas · Última: ${bucket.latestDate}`,
        source: "real",
        frequency: "ONE_TIME",
        amountMinor: totalMinor,
        nextDate: bucket.latestDate,
        statusLabel: bucket.category === "ant" ? "Detectado en compras" : "Cargo detectado",
        occurrencesCount: bucket.amounts.length,
        activeByDefault: true,
        accent: resolveAccent(bucket.name, bucket.category),
        tag: bucket.tag,
      }),
    );
  }

  return {
    hasRealItems: realItems.length > 0,
    antThresholdMinor: minorToJson(thresholdMinor),
    antThresholdFormatted: formatMxn(thresholdMinor),
    realItems,
    simulatorPresets: getInteractiveCatalogPresets(),
  };
}
