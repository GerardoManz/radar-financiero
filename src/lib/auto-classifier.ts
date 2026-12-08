import { classifyRadarCategory } from "@/lib/radar-insights";

export type AutoClassification = {
  categoryName: string;
  categorySlug: string;
  merchantName: string;
  merchantNormalized: string;
  necessity: "NEED" | "WANT" | "SAVING_INVESTMENT";
  recurrence: "ONE_TIME" | "RECURRING";
  isAntExpenseCandidate: boolean;
  antExpenseReason: string | null;
};

const KNOWN_MERCHANTS: ReadonlyArray<{
  needle: string;
  merchantName: string;
  categoryName: string;
  categorySlug: string;
  necessity: "NEED" | "WANT" | "SAVING_INVESTMENT";
  recurrence: "ONE_TIME" | "RECURRING";
}> = [
  // Música
  { needle: "spotify", merchantName: "Spotify", categoryName: "Música", categorySlug: "musica", necessity: "WANT", recurrence: "RECURRING" },
  { needle: "apple music", merchantName: "Apple Music", categoryName: "Música", categorySlug: "musica", necessity: "WANT", recurrence: "RECURRING" },
  { needle: "youtube music", merchantName: "YouTube Music", categoryName: "Música", categorySlug: "musica", necessity: "WANT", recurrence: "RECURRING" },
  { needle: "amazon music", merchantName: "Amazon Music", categoryName: "Música", categorySlug: "musica", necessity: "WANT", recurrence: "RECURRING" },

  // Streaming
  { needle: "netflix", merchantName: "Netflix", categoryName: "Video", categorySlug: "video", necessity: "WANT", recurrence: "RECURRING" },
  { needle: "prime video", merchantName: "Prime Video", categoryName: "Video", categorySlug: "video", necessity: "WANT", recurrence: "RECURRING" },
  { needle: "disney", merchantName: "Disney+", categoryName: "Video", categorySlug: "video", necessity: "WANT", recurrence: "RECURRING" },
  { needle: "crunchyroll", merchantName: "Crunchyroll", categoryName: "Video", categorySlug: "video", necessity: "WANT", recurrence: "RECURRING" },
  { needle: "paramount", merchantName: "Paramount+", categoryName: "Video", categorySlug: "video", necessity: "WANT", recurrence: "RECURRING" },

  // IA y Nube
  { needle: "chatgpt", merchantName: "ChatGPT", categoryName: "Software, nube e IA", categorySlug: "software-nube-e-ia", necessity: "WANT", recurrence: "RECURRING" },
  { needle: "claude", merchantName: "Claude", categoryName: "Software, nube e IA", categorySlug: "software-nube-e-ia", necessity: "WANT", recurrence: "RECURRING" },
  { needle: "google one", merchantName: "Google One", categoryName: "Software, nube e IA", categorySlug: "software-nube-e-ia", necessity: "NEED", recurrence: "RECURRING" },
  { needle: "copilot", merchantName: "GitHub Copilot", categoryName: "Software, nube e IA", categorySlug: "software-nube-e-ia", necessity: "WANT", recurrence: "RECURRING" },
  { needle: "icloud", merchantName: "iCloud", categoryName: "Software, nube e IA", categorySlug: "software-nube-e-ia", necessity: "NEED", recurrence: "RECURRING" },

  // Servicios y cotidianos MX
  { needle: "cfe", merchantName: "CFE", categoryName: "Servicios", categorySlug: "servicios", necessity: "NEED", recurrence: "RECURRING" },
  { needle: "electricidad", merchantName: "CFE", categoryName: "Servicios", categorySlug: "servicios", necessity: "NEED", recurrence: "RECURRING" },
  { needle: "telmex", merchantName: "Telmex", categoryName: "Servicios", categorySlug: "servicios", necessity: "NEED", recurrence: "RECURRING" },
  { needle: "totalplay", merchantName: "Totalplay", categoryName: "Servicios", categorySlug: "servicios", necessity: "NEED", recurrence: "RECURRING" },
  { needle: "izzi", merchantName: "Izzi", categoryName: "Servicios", categorySlug: "servicios", necessity: "NEED", recurrence: "RECURRING" },
  { needle: "internet", merchantName: "Internet", categoryName: "Servicios", categorySlug: "servicios", necessity: "NEED", recurrence: "RECURRING" },
  { needle: "pemex", merchantName: "Pemex", categoryName: "Transporte", categorySlug: "transporte", necessity: "NEED", recurrence: "ONE_TIME" },
  { needle: "gasolina", merchantName: "Gasolinera", categoryName: "Transporte", categorySlug: "transporte", necessity: "NEED", recurrence: "ONE_TIME" },
  { needle: "shell", merchantName: "Shell", categoryName: "Transporte", categorySlug: "transporte", necessity: "NEED", recurrence: "ONE_TIME" },
  { needle: "mobil", merchantName: "Mobil", categoryName: "Transporte", categorySlug: "transporte", necessity: "NEED", recurrence: "ONE_TIME" },
  { needle: "walmart", merchantName: "Walmart", categoryName: "Alimentos y salidas", categorySlug: "alimentos-y-salidas", necessity: "NEED", recurrence: "ONE_TIME" },
  { needle: "costco", merchantName: "Costco", categoryName: "Alimentos y salidas", categorySlug: "alimentos-y-salidas", necessity: "NEED", recurrence: "ONE_TIME" },
  { needle: "chedraui", merchantName: "Chedraui", categoryName: "Alimentos y salidas", categorySlug: "alimentos-y-salidas", necessity: "NEED", recurrence: "ONE_TIME" },
  { needle: "soriana", merchantName: "Soriana", categoryName: "Alimentos y salidas", categorySlug: "alimentos-y-salidas", necessity: "NEED", recurrence: "ONE_TIME" },
  { needle: "heb", merchantName: "HEB", categoryName: "Alimentos y salidas", categorySlug: "alimentos-y-salidas", necessity: "NEED", recurrence: "ONE_TIME" },
  { needle: "supermercado", merchantName: "Supermercado", categoryName: "Alimentos y salidas", categorySlug: "alimentos-y-salidas", necessity: "NEED", recurrence: "ONE_TIME" },
  { needle: "despensa", merchantName: "Supermercado", categoryName: "Alimentos y salidas", categorySlug: "alimentos-y-salidas", necessity: "NEED", recurrence: "ONE_TIME" },
  { needle: "farmacia", merchantName: "Farmacia", categoryName: "Salud", categorySlug: "salud", necessity: "NEED", recurrence: "ONE_TIME" },
  { needle: "renta", merchantName: "Vivienda", categoryName: "Vivienda", categorySlug: "vivienda", necessity: "NEED", recurrence: "RECURRING" },

  // Entretenimiento: Cine y Ticketmaster
  { needle: "cinepolis", merchantName: "Cinépolis", categoryName: "Entretenimiento", categorySlug: "entretenimiento", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "cinemex", merchantName: "Cinemex", categoryName: "Entretenimiento", categorySlug: "entretenimiento", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "ticketmaster", merchantName: "Ticketmaster", categoryName: "Entretenimiento", categorySlug: "entretenimiento", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "boletia", merchantName: "Boletia", categoryName: "Entretenimiento", categorySlug: "entretenimiento", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "superboletos", merchantName: "Superboletos", categoryName: "Entretenimiento", categorySlug: "entretenimiento", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "cine", merchantName: "Cine", categoryName: "Entretenimiento", categorySlug: "entretenimiento", necessity: "WANT", recurrence: "ONE_TIME" },

  // Gastos hormiga cotidianos
  { needle: "oxxo", merchantName: "OXXO", categoryName: "Gastos hormiga", categorySlug: "gastos-hormiga", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "7-eleven", merchantName: "7-Eleven", categoryName: "Gastos hormiga", categorySlug: "gastos-hormiga", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "starbucks", merchantName: "Starbucks", categoryName: "Gastos hormiga", categorySlug: "gastos-hormiga", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "cafe", merchantName: "Cafetería", categoryName: "Gastos hormiga", categorySlug: "gastos-hormiga", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "taco", merchantName: "Tacos y antojos", categoryName: "Gastos hormiga", categorySlug: "gastos-hormiga", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "uber eats", merchantName: "Uber Eats", categoryName: "Alimentos y salidas", categorySlug: "alimentos-y-salidas", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "rappi", merchantName: "Rappi", categoryName: "Alimentos y salidas", categorySlug: "alimentos-y-salidas", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "uber", merchantName: "Uber", categoryName: "Transporte", categorySlug: "transporte", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "didi", merchantName: "DiDi", categoryName: "Transporte", categorySlug: "transporte", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "estacionamiento", merchantName: "Estacionamiento", categoryName: "Gastos hormiga", categorySlug: "gastos-hormiga", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "parquimetro", merchantName: "Parquímetro", categoryName: "Gastos hormiga", categorySlug: "gastos-hormiga", necessity: "WANT", recurrence: "ONE_TIME" },
  { needle: "gimnasio", merchantName: "Gimnasio", categoryName: "Cuidado personal", categorySlug: "cuidado-personal", necessity: "NEED", recurrence: "RECURRING" },
];

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function slugifyName(value: string): string {
  return normalize(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "comercio-no-especificado";
}

export function autoClassifyPurchase(
  concept: string,
  amountMinor: bigint,
  antThresholdMinor = 15000n,
): AutoClassification {
  const norm = normalize(concept);

  for (const rule of KNOWN_MERCHANTS) {
    if (norm.includes(rule.needle)) {
      const isAnt = amountMinor > 0n && amountMinor < antThresholdMinor && rule.necessity !== "NEED";
      return {
        categoryName: rule.categoryName,
        categorySlug: rule.categorySlug,
        merchantName: rule.merchantName,
        merchantNormalized: slugifyName(rule.merchantName),
        necessity: rule.necessity,
        recurrence: rule.recurrence,
        isAntExpenseCandidate: isAnt,
        antExpenseReason: isAnt
          ? "Compra no esencial menor a tu umbral de gasto hormiga."
          : null,
      };
    }
  }

  const radarCategory = classifyRadarCategory({ concept });
  let categoryName = "Alimentos y salidas";
  let categorySlug = "alimentos-y-salidas";
  let necessity: "NEED" | "WANT" = "WANT";

  if (radarCategory === "music") {
    categoryName = "Música";
    categorySlug = "musica";
  } else if (radarCategory === "streaming") {
    categoryName = "Video";
    categorySlug = "video";
  } else if (radarCategory === "ai") {
    categoryName = "Software, nube e IA";
    categorySlug = "software-nube-e-ia";
  } else if (radarCategory === "essentials") {
    categoryName = "Servicios";
    categorySlug = "servicios";
    necessity = "NEED";
  } else if (radarCategory === "ant") {
    categoryName = "Gastos hormiga";
    categorySlug = "gastos-hormiga";
  }

  const isAnt = amountMinor > 0n && amountMinor < antThresholdMinor && necessity !== "NEED";
  const merchantName = concept.trim().slice(0, 60) || "Comercio no especificado";

  return {
    categoryName: isAnt && !radarCategory ? "Gastos hormiga" : categoryName,
    categorySlug: isAnt && !radarCategory ? "gastos-hormiga" : categorySlug,
    merchantName,
    merchantNormalized: slugifyName(merchantName),
    necessity,
    recurrence: "ONE_TIME",
    isAntExpenseCandidate: isAnt,
    antExpenseReason: isAnt ? "Compra no esencial menor a tu umbral de gasto hormiga." : null,
  };
}
