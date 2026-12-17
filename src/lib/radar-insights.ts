import Decimal from "decimal.js";

import { formatMxn, minorFromJson, minorToDecimalString, minorToJson, MONEY_ROUNDING, sumMinor } from "@/lib/money";

export const RADAR_CATEGORIES = ["music", "streaming", "ai", "ant", "essentials"] as const;
export type RadarCategoryKey = (typeof RADAR_CATEGORIES)[number];

export type RadarFrequency =
  | "WEEKLY"
  | "BIWEEKLY"
  | "MONTHLY"
  | "BIMONTHLY"
  | "QUARTERLY"
  | "SEMIANNUAL"
  | "ANNUAL"
  | "ONE_TIME";

export type RadarItemDto = {
  id: string;
  category: RadarCategoryKey;
  name: string;
  subtitle: string;
  source: "real" | "simulator";
  frequency: RadarFrequency;
  amountMinor: string;
  monthlyMinor: string;
  annualMinor: string;
  formattedAmount: string;
  formattedMonthly: string;
  formattedAnnual: string;
  decimalAmount: string;
  nextDate: string | null;
  statusLabel: string;
  occurrencesCount: number;
  activeByDefault: boolean;
  accent: string;
  tag: string;
};

export type RadarCategoryMeta = {
  key: RadarCategoryKey;
  label: string;
  shortLabel: string;
  tagline: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
};

export const RADAR_CATEGORY_META: Record<RadarCategoryKey, RadarCategoryMeta> = {
  music: {
    key: "music",
    label: "Plataformas de música",
    shortLabel: "Música",
    tagline: "Audio en streaming, planes individuales y familiares",
    accentText: "text-[#155e4b]",
    accentBg: "bg-[#eaf3ef]",
    accentBorder: "border-[#c7dfd4]",
  },
  streaming: {
    key: "streaming",
    label: "Suscripciones de streaming",
    shortLabel: "Streaming",
    tagline: "Video bajo demanda, anime y complementos",
    accentText: "text-[#b4432c]",
    accentBg: "bg-[#fdf1ee]",
    accentBorder: "border-[#f0cfc7]",
  },
  ai: {
    key: "ai",
    label: "Suscripciones de IA y nube",
    shortLabel: "IA y Nube",
    tagline: "Modelos de IA, copilotos y almacenamiento cloud",
    accentText: "text-[#2b4c7e]",
    accentBg: "bg-[#eef3fa]",
    accentBorder: "border-[#cbd9ed]",
  },
  ant: {
    key: "ant",
    label: "Gastos hormiga",
    shortLabel: "Hormiga",
    tagline: "Pequeñas fugas frecuentes que pesan al año",
    accentText: "text-[#9a6700]",
    accentBg: "bg-[#fef8e7]",
    accentBorder: "border-[#ebd9a7]",
  },
  essentials: {
    key: "essentials",
    label: "Servicios y cotidianos",
    shortLabel: "Cotidianos",
    tagline: "Luz, agua, gas, internet, gasolina, despensa, renta y salud",
    accentText: "text-[#285e61]",
    accentBg: "bg-[#edf6f6]",
    accentBorder: "border-[#c5e0e1]",
  },
};

const MUSIC_KEYWORDS = ["spotify", "apple music", "amazon music", "youtube music", "tidal", "deezer", "musica", "música"];
const STREAMING_KEYWORDS = ["netflix", "prime video", "disney", "max", "hbo", "crunchyroll", "paramount", "vix", "apple tv", "video", "streaming"];
const AI_KEYWORDS = ["chatgpt", "openai", "claude", "anthropic", "gemini", "copilot", "cursor", "midjourney", "perplexity", "google one", "icloud", "software", "nube"];
const ANT_KEYWORDS = [
  "hormiga",
  "cafe",
  "café",
  "starbucks",
  "snack",
  "oxxo",
  "7-eleven",
  "tiendita",
  "botana",
  "taco",
  "tacos",
  "pan dulce",
  "antojo",
  "refresco",
  "coca",
  "agua embotellada",
  "bebida",
  "uber eats",
  "rappi",
  "didi",
  "delivery",
  "envio",
  "envío",
  "uber",
  "propina",
  "estacionamiento",
  "parquimetro",
  "parquímetro",
  "recarga",
  "telcel",
  "comision",
  "comisión",
  "cajero",
];

const ESSENTIALS_KEYWORDS = [
  "cfe",
  "electricidad",
  "recibo de luz",
  "agua potable",
  "recibo de agua",
  "servicio de agua",
  "garrafon",
  "sacmex",
  "siapa",
  "agua y drenaje",
  "cespt",
  "sapal",
  "japac",
  "gas lp",
  "gas natural",
  "naturgy",
  "tanque de gas",
  "gas estacionario",
  "gasolina",
  "combustible",
  "gasolinera",
  "pemex",
  "shell",
  "mobil",
  "g500",
  "telmex",
  "totalplay",
  "izzi",
  "megacable",
  "starlink",
  "internet",
  "plan celular",
  "plan telefonico",
  "telefonia",
  "at&t",
  "movistar",
  "bait",
  "unefon",
  "supermercado",
  "despensa",
  "walmart",
  "aurrera",
  "sams",
  "chedraui",
  "soriana",
  "costco",
  "la comer",
  "tianguis",
  "mercado",
  "carniceria",
  "tortilleria",
  "renta",
  "hipoteca",
  "infonavit",
  "fovissste",
  "mantenimiento",
  "condominio",
  "predial",
  "seguro",
  "colegiatura",
  "guarderia",
  "escuela",
  "universidad",
  "farmacia",
  "medicamentos",
  "consulta",
  "dentista",
  "laboratorio",
  "metrobus",
  "transporte",
  "caseta",
  "televia",
  "verificacion",
  "tenencia",
  "gimnasio",
  "gym",
  "mascota",
  "veterinario",
  "lavanderia",
];

function normalizeText(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function classifyRadarCategory(input: {
  categorySlug?: string | null;
  subcategorySlug?: string | null;
  merchantName?: string | null;
  concept?: string | null;
  isAntExpenseCandidate?: boolean;
}): RadarCategoryKey | null {
  const slug = normalizeText(input.categorySlug);
  if (slug === "musica") return "music";
  if (slug === "video") return "streaming";
  if (slug === "software-nube-e-ia") return "ai";
  if (slug === "gastos-hormiga") return "ant";
  if (["servicios", "transporte", "vivienda", "salud", "alimentos-y-salidas", "cuidado-personal"].includes(slug)) {
    return "essentials";
  }

  const haystack = [
    slug,
    normalizeText(input.subcategorySlug),
    normalizeText(input.merchantName),
    normalizeText(input.concept),
  ].join(" ");

  if (MUSIC_KEYWORDS.some((keyword) => haystack.includes(normalizeText(keyword)))) return "music";
  if (STREAMING_KEYWORDS.some((keyword) => haystack.includes(normalizeText(keyword)))) return "streaming";
  if (AI_KEYWORDS.some((keyword) => haystack.includes(normalizeText(keyword))) || /\bia\b/.test(haystack)) return "ai";
  if (ESSENTIALS_KEYWORDS.some((keyword) => haystack.includes(normalizeText(keyword))) || /\bmetro\b/.test(haystack)) {
    return "essentials";
  }
  if (input.isAntExpenseCandidate || ANT_KEYWORDS.some((keyword) => haystack.includes(normalizeText(keyword)))) {
    return "ant";
  }

  return null;
}

export function monthlyEquivalentMinor(amountMinor: bigint, frequency: RadarFrequency): bigint {
  if (amountMinor < 0n) {
    throw new RangeError("El importe mensual equivalente no puede ser negativo.");
  }
  const amount = new Decimal(amountMinor.toString());
  switch (frequency) {
    case "WEEKLY":
      return BigInt(amount.times(52).div(12).toDecimalPlaces(0, MONEY_ROUNDING).toFixed(0));
    case "BIWEEKLY":
      return amountMinor * 2n;
    case "MONTHLY":
    case "ONE_TIME":
      return amountMinor;
    case "BIMONTHLY":
      return BigInt(amount.div(2).toDecimalPlaces(0, MONEY_ROUNDING).toFixed(0));
    case "QUARTERLY":
      return BigInt(amount.div(3).toDecimalPlaces(0, MONEY_ROUNDING).toFixed(0));
    case "SEMIANNUAL":
      return BigInt(amount.div(6).toDecimalPlaces(0, MONEY_ROUNDING).toFixed(0));
    case "ANNUAL":
      return BigInt(amount.div(12).toDecimalPlaces(0, MONEY_ROUNDING).toFixed(0));
  }
}

export function exactAnnualMinor(amountMinor: bigint, frequency: RadarFrequency): bigint {
  if (amountMinor < 0n) {
    throw new RangeError("El importe anualizado no puede ser negativo.");
  }
  switch (frequency) {
    case "WEEKLY":
      return amountMinor * 52n;
    case "BIWEEKLY":
      return amountMinor * 24n;
    case "MONTHLY":
    case "ONE_TIME":
      return amountMinor * 12n;
    case "BIMONTHLY":
      return amountMinor * 6n;
    case "QUARTERLY":
      return amountMinor * 4n;
    case "SEMIANNUAL":
      return amountMinor * 2n;
    case "ANNUAL":
      return amountMinor;
  }
}

export function annualizedMinor(monthlyMinor: bigint): bigint {
  if (monthlyMinor < 0n) {
    throw new RangeError("El importe anualizado no puede ser negativo.");
  }
  return monthlyMinor * 12n;
}

export function computeSharePercent(partMinor: bigint, totalMinor: bigint): number {
  if (partMinor <= 0n || totalMinor <= 0n) return 0;
  const ratio = new Decimal(partMinor.toString())
    .div(new Decimal(totalMinor.toString()))
    .times(100)
    .toDecimalPlaces(1, MONEY_ROUNDING);
  const value = Number(ratio.toFixed(1));
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function projectAntHabitMinor(unitAmountMinor: bigint, timesPerWeek: number): {
  weeklyMinor: bigint;
  monthlyMinor: bigint;
  annualMinor: bigint;
} {
  if (unitAmountMinor < 0n) {
    throw new RangeError("El importe por evento no puede ser negativo.");
  }
  if (!Number.isSafeInteger(timesPerWeek) || timesPerWeek < 0 || timesPerWeek > 70) {
    throw new RangeError("La frecuencia semanal debe ser un entero entre 0 y 70.");
  }

  const weeklyMinor = unitAmountMinor * BigInt(timesPerWeek);
  const annualMinor = weeklyMinor * 52n;
  const monthlyMinor = BigInt(
    new Decimal(annualMinor.toString())
      .div(12)
      .toDecimalPlaces(0, MONEY_ROUNDING)
      .toFixed(0),
  );

  return { weeklyMinor, monthlyMinor, annualMinor };
}

export type RadarSummary = {
  activeMonthlyMinor: bigint;
  activeAnnualMinor: bigint;
  pausedMonthlyMinor: bigint;
  pausedAnnualMinor: bigint;
  activeCount: number;
  pausedCount: number;
  byCategory: Record<RadarCategoryKey, {
    monthlyMinor: bigint;
    annualMinor: bigint;
    activeCount: number;
    sharePercent: number;
  }>;
};

export function summarizeRadarSelection(
  items: readonly RadarItemDto[],
  enabledIds: ReadonlySet<string>,
): RadarSummary {
  const activeMonthlyList: bigint[] = [];
  const pausedMonthlyList: bigint[] = [];
  const categoryTotals: Record<RadarCategoryKey, bigint[]> = {
    music: [],
    streaming: [],
    ai: [],
    ant: [],
    essentials: [],
  };
  const categoryCounts: Record<RadarCategoryKey, number> = {
    music: 0,
    streaming: 0,
    ai: 0,
    ant: 0,
    essentials: 0,
  };

  let activeCount = 0;
  let pausedCount = 0;

  for (const item of items) {
    const monthly = minorFromJson(item.monthlyMinor);
    if (enabledIds.has(item.id)) {
      activeMonthlyList.push(monthly);
      categoryTotals[item.category].push(monthly);
      categoryCounts[item.category] += 1;
      activeCount += 1;
    } else {
      pausedMonthlyList.push(monthly);
      pausedCount += 1;
    }
  }

  const activeMonthlyMinor = sumMinor(activeMonthlyList);
  const pausedMonthlyMinor = sumMinor(pausedMonthlyList);

  const byCategory = {
    music: buildCategorySummary(sumMinor(categoryTotals.music), categoryCounts.music, activeMonthlyMinor),
    streaming: buildCategorySummary(sumMinor(categoryTotals.streaming), categoryCounts.streaming, activeMonthlyMinor),
    ai: buildCategorySummary(sumMinor(categoryTotals.ai), categoryCounts.ai, activeMonthlyMinor),
    ant: buildCategorySummary(sumMinor(categoryTotals.ant), categoryCounts.ant, activeMonthlyMinor),
    essentials: buildCategorySummary(sumMinor(categoryTotals.essentials), categoryCounts.essentials, activeMonthlyMinor),
  };

  return {
    activeMonthlyMinor,
    activeAnnualMinor: annualizedMinor(activeMonthlyMinor),
    pausedMonthlyMinor,
    pausedAnnualMinor: annualizedMinor(pausedMonthlyMinor),
    activeCount,
    pausedCount,
    byCategory,
  };
}

function buildCategorySummary(monthlyMinor: bigint, activeCount: number, totalActiveMonthlyMinor: bigint) {
  return {
    monthlyMinor,
    annualMinor: annualizedMinor(monthlyMinor),
    activeCount,
    sharePercent: computeSharePercent(monthlyMinor, totalActiveMonthlyMinor),
  };
}

export function buildRadarItemDto(input: {
  id: string;
  category: RadarCategoryKey;
  name: string;
  subtitle: string;
  source: "real" | "simulator";
  frequency: RadarFrequency;
  amountMinor: bigint;
  nextDate?: string | null;
  statusLabel: string;
  occurrencesCount?: number;
  activeByDefault?: boolean;
  accent: string;
  tag: string;
}): RadarItemDto {
  const monthly = monthlyEquivalentMinor(input.amountMinor, input.frequency);
  const annual = exactAnnualMinor(input.amountMinor, input.frequency);

  return {
    id: input.id,
    category: input.category,
    name: input.name,
    subtitle: input.subtitle,
    source: input.source,
    frequency: input.frequency,
    amountMinor: minorToJson(input.amountMinor),
    monthlyMinor: minorToJson(monthly),
    annualMinor: minorToJson(annual),
    formattedAmount: formatMxn(input.amountMinor),
    formattedMonthly: formatMxn(monthly),
    formattedAnnual: formatMxn(annual),
    decimalAmount: minorToDecimalString(input.amountMinor),
    nextDate: input.nextDate ?? null,
    statusLabel: input.statusLabel,
    occurrencesCount: input.occurrencesCount ?? 1,
    activeByDefault: input.activeByDefault ?? true,
    accent: input.accent,
    tag: input.tag,
  };
}

export function getInteractiveCatalogPresets(): RadarItemDto[] {
  return [
    buildRadarItemDto({
      id: "preset-music-spotify",
      category: "music",
      name: "Spotify Premium",
      subtitle: "Plan Individual MX · Audio sin anuncios",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 12900n,
      statusLabel: "Referencia MX",
      accent: "#1DB954",
      tag: "Hi-Fi / Podcasts",
    }),
    buildRadarItemDto({
      id: "preset-music-apple",
      category: "music",
      name: "Apple Music",
      subtitle: "Plan Individual · Audio espacial Lossless",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 12900n,
      statusLabel: "Referencia MX",
      activeByDefault: false,
      accent: "#FA2D48",
      tag: "Lossless",
    }),
    buildRadarItemDto({
      id: "preset-music-youtube",
      category: "music",
      name: "YouTube Music",
      subtitle: "Música + reproducción en segundo plano",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 11900n,
      statusLabel: "Referencia MX",
      activeByDefault: false,
      accent: "#FF0033",
      tag: "Catálogo video",
    }),
    buildRadarItemDto({
      id: "preset-music-amazon",
      category: "music",
      name: "Amazon Music Unlimited",
      subtitle: "Audio HD incluido o plan individual",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 12900n,
      statusLabel: "Referencia MX",
      activeByDefault: false,
      accent: "#00A8E1",
      tag: "HD Audio",
    }),
    buildRadarItemDto({
      id: "preset-streaming-netflix",
      category: "streaming",
      name: "Netflix Estándar",
      subtitle: "Full HD · 2 dispositivos simultáneos",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 24900n,
      statusLabel: "Referencia MX",
      accent: "#E50914",
      tag: "Series y cine",
    }),
    buildRadarItemDto({
      id: "preset-streaming-prime",
      category: "streaming",
      name: "Amazon Prime Video",
      subtitle: "Streaming + envíos incluidos",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 9900n,
      statusLabel: "Referencia MX",
      accent: "#00A8E1",
      tag: "Paquete",
    }),
    buildRadarItemDto({
      id: "preset-streaming-disney",
      category: "streaming",
      name: "Disney+ Estándar",
      subtitle: "Pixar, Marvel, Star Wars y ESPN",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 21900n,
      statusLabel: "Referencia MX",
      activeByDefault: false,
      accent: "#113CCF",
      tag: "Familiar",
    }),
    buildRadarItemDto({
      id: "preset-streaming-max",
      category: "streaming",
      name: "Max Platino",
      subtitle: "HBO, cine 4K y deportes en vivo",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 23900n,
      statusLabel: "Referencia MX",
      activeByDefault: false,
      accent: "#002BE7",
      tag: "4K HDR",
    }),
    buildRadarItemDto({
      id: "preset-streaming-crunchyroll",
      category: "streaming",
      name: "Crunchyroll Mega Fan",
      subtitle: "Simulcast anime sin anuncios",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 14900n,
      statusLabel: "Referencia MX",
      activeByDefault: false,
      accent: "#F47521",
      tag: "Anime",
    }),
    buildRadarItemDto({
      id: "preset-ai-chatgpt",
      category: "ai",
      name: "ChatGPT Plus",
      subtitle: "Asistente IA diario · Razonamiento y voz",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 39900n,
      statusLabel: "Referencia MX",
      accent: "#10A37F",
      tag: "LLM diario",
    }),
    buildRadarItemDto({
      id: "preset-ai-claude",
      category: "ai",
      name: "Claude Pro",
      subtitle: "Análisis largo, redacción y código",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 39900n,
      statusLabel: "Referencia MX",
      activeByDefault: false,
      accent: "#D97757",
      tag: "Código y análisis",
    }),
    buildRadarItemDto({
      id: "preset-ai-google-one",
      category: "ai",
      name: "Google One AI Premium",
      subtitle: "2 TB en nube + Gemini avanzado",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 39500n,
      statusLabel: "Referencia MX",
      accent: "#4285F4",
      tag: "Nube + IA",
    }),
    buildRadarItemDto({
      id: "preset-ai-copilot",
      category: "ai",
      name: "GitHub Copilot Pro",
      subtitle: "Asistencia de programación en IDE",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 19900n,
      statusLabel: "Referencia MX",
      activeByDefault: false,
      accent: "#8B5CF6",
      tag: "DevTools",
    }),
    buildRadarItemDto({
      id: "preset-ant-coffee",
      category: "ant",
      name: "Café de paso / Cafetería",
      subtitle: "3 veces/semana · $75.00 por vaso",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: projectAntHabitMinor(7500n, 3).monthlyMinor,
      statusLabel: "Cotidiano",
      occurrencesCount: 13,
      accent: "#D97706",
      tag: "Cafetería diaria",
    }),
    buildRadarItemDto({
      id: "preset-ant-oxxo",
      category: "ant",
      name: "OXXO / 7-Eleven (botana)",
      subtitle: "4 veces/semana · $58.00 por pasada",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: projectAntHabitMinor(5800n, 4).monthlyMinor,
      statusLabel: "Cotidiano",
      occurrencesCount: 17,
      accent: "#E11D48",
      tag: "Tiendita rápida",
    }),
    buildRadarItemDto({
      id: "preset-ant-tacos",
      category: "ant",
      name: "Tacos, pan dulce y antojos",
      subtitle: "3 veces/semana · $85.00 por antojo",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: projectAntHabitMinor(8500n, 3).monthlyMinor,
      statusLabel: "Cotidiano",
      occurrencesCount: 13,
      accent: "#F97316",
      tag: "Comida al paso",
    }),
    buildRadarItemDto({
      id: "preset-ant-beverage",
      category: "ant",
      name: "Refrescos y agua embotellada",
      subtitle: "5 veces/semana · $26.00 diarios",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: projectAntHabitMinor(2600n, 5).monthlyMinor,
      statusLabel: "Cotidiano",
      occurrencesCount: 22,
      accent: "#0EA5E9",
      tag: "Bebidas diarias",
    }),
    buildRadarItemDto({
      id: "preset-ant-delivery",
      category: "ant",
      name: "Envíos Uber Eats / Rappi",
      subtitle: "2 veces/semana · $65.00 en envíos y cuotas",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: projectAntHabitMinor(6500n, 2).monthlyMinor,
      statusLabel: "Cargo oculto",
      occurrencesCount: 9,
      accent: "#10B981",
      tag: "Apps delivery",
    }),
    buildRadarItemDto({
      id: "preset-ant-rideshare",
      category: "ant",
      name: "Viajes cortos en Uber / DiDi",
      subtitle: "2 veces/semana · $95.00 trayectos cortos",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: projectAntHabitMinor(9500n, 2).monthlyMinor,
      statusLabel: "Cotidiano",
      activeByDefault: false,
      occurrencesCount: 9,
      accent: "#14B8A6",
      tag: "Movilidad rápida",
    }),
    buildRadarItemDto({
      id: "preset-ant-parking",
      category: "ant",
      name: "Estacionamiento y parquímetro",
      subtitle: "3 veces/semana · $50.00 + propinas",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: projectAntHabitMinor(5000n, 3).monthlyMinor,
      statusLabel: "Efectivo",
      activeByDefault: false,
      occurrencesCount: 13,
      accent: "#2563EB",
      tag: "Auto / calle",
    }),
    buildRadarItemDto({
      id: "preset-ant-topup",
      category: "ant",
      name: "Recargas y comisiones de cajero",
      subtitle: "2 veces/semana · $45.00 en retiros o datos",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: projectAntHabitMinor(4500n, 2).monthlyMinor,
      statusLabel: "Fuga silenciosa",
      activeByDefault: false,
      occurrencesCount: 9,
      accent: "#6366F1",
      tag: "Datos y cajero",
    }),
    buildRadarItemDto({
      id: "preset-ess-gasolina",
      category: "essentials",
      name: "Gasolina / Combustible",
      subtitle: "Carga semanal promedio · Pemex / Mobil / Shell",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 160000n,
      statusLabel: "Cotidiano fijo",
      occurrencesCount: 4,
      accent: "#EF4444",
      tag: "Transporte",
    }),
    buildRadarItemDto({
      id: "preset-ess-cfe",
      category: "essentials",
      name: "CFE (Electricidad)",
      subtitle: "Prorrateo mensual de recibo bimestral",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 65000n,
      statusLabel: "Servicio hogar",
      accent: "#008E5B",
      tag: "Luz / CFE",
    }),
    buildRadarItemDto({
      id: "preset-ess-internet",
      category: "essentials",
      name: "Internet en casa",
      subtitle: "Cualquier compañía (fibra, cable o satelital)",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 55000n,
      statusLabel: "Servicio hogar",
      accent: "#0284C7",
      tag: "Conectividad",
    }),
    buildRadarItemDto({
      id: "preset-ess-mobile-plan",
      category: "essentials",
      name: "Plan o recarga celular",
      subtitle: "Cualquier operador móvil mensual",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 34900n,
      statusLabel: "Conectividad",
      accent: "#0F766E",
      tag: "Telefonía",
    }),
    buildRadarItemDto({
      id: "preset-ess-super",
      category: "essentials",
      name: "Supermercado y despensa",
      subtitle: "Súper, mercado, tianguis y alimentos del hogar",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 420000n,
      statusLabel: "Esencial",
      occurrencesCount: 4,
      accent: "#16A34A",
      tag: "Alimentos",
    }),
    buildRadarItemDto({
      id: "preset-ess-water",
      category: "essentials",
      name: "Agua potable y garrafones",
      subtitle: "Recibo de agua municipal + garrafones mensuales",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 28000n,
      statusLabel: "Servicio hogar",
      accent: "#0284C7",
      tag: "Agua",
    }),
    buildRadarItemDto({
      id: "preset-ess-gas",
      category: "essentials",
      name: "Gas LP / Gas Natural",
      subtitle: "Cilindro, estacionario o recibo mensual de gas",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 45000n,
      statusLabel: "Servicio hogar",
      accent: "#EA580C",
      tag: "Gas",
    }),
    buildRadarItemDto({
      id: "preset-ess-insurance",
      category: "essentials",
      name: "Seguros (auto / gastos médicos)",
      subtitle: "Prorrateo mensual de pólizas activas",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 95000n,
      statusLabel: "Protección",
      activeByDefault: false,
      accent: "#1D4ED8",
      tag: "Seguros",
    }),
    buildRadarItemDto({
      id: "preset-ess-education",
      category: "essentials",
      name: "Educación / Colegiaturas / Cursos",
      subtitle: "Escuela, guardería, idiomas o capacitación",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 180000n,
      statusLabel: "Educación",
      activeByDefault: false,
      accent: "#7C3AED",
      tag: "Educación",
    }),
    buildRadarItemDto({
      id: "preset-ess-pharmacy",
      category: "essentials",
      name: "Farmacia y salud",
      subtitle: "Medicamentos y consultas cotidianas",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 45000n,
      statusLabel: "Salud",
      activeByDefault: false,
      accent: "#10B981",
      tag: "Bienestar",
    }),
    buildRadarItemDto({
      id: "preset-ess-housing",
      category: "essentials",
      name: "Renta / Mantenimiento",
      subtitle: "Pago mensual de vivienda o condominio",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 850000n,
      statusLabel: "Vivienda",
      activeByDefault: false,
      accent: "#6366F1",
      tag: "Hogar",
    }),
    buildRadarItemDto({
      id: "preset-ess-transit",
      category: "essentials",
      name: "Transporte público / Casetas",
      subtitle: "Metro, Metrobús, autobús o peaje",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 42000n,
      statusLabel: "Movilidad",
      activeByDefault: false,
      accent: "#F97316",
      tag: "Traslado",
    }),
    buildRadarItemDto({
      id: "preset-ess-gym",
      category: "essentials",
      name: "Gimnasio / Deporte",
      subtitle: "Mensualidad fitness o club deportivo",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 55900n,
      statusLabel: "Salud",
      activeByDefault: false,
      accent: "#F59E0B",
      tag: "Bienestar",
    }),
    buildRadarItemDto({
      id: "preset-ess-pets",
      category: "essentials",
      name: "Mascotas y veterinario",
      subtitle: "Croquetas, estética y cuidado mensual",
      source: "simulator",
      frequency: "MONTHLY",
      amountMinor: 65000n,
      statusLabel: "Hogar",
      activeByDefault: false,
      accent: "#FB7185",
      tag: "Mascotas",
    }),
  ];
}
