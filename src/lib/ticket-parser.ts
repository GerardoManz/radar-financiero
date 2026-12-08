import { decimalToMinor, formatMxn, minorToDecimalString, minorToJson, sumMinor } from "@/lib/money";

export type TicketKind = "supermarket" | "gas" | "cfe" | "cinema" | "event" | "convenience" | "general";

export type ExtractedTicketLineItem = {
  description: string;
  amount: string;
  amountMinor: string;
  amountFormatted: string;
};

export type ParsedTicketResult = {
  kind: TicketKind;
  kindLabel: string;
  merchant: string;
  concept: string;
  amount: string | null;
  amountMinor: string | null;
  amountFormatted: string | null;
  civilDate: string | null;
  confidence: "alta" | "media" | "revisar";
  highlights: string[];
  lineItems: ExtractedTicketLineItem[];
  rawText: string;
};

const TICKET_DETECTORS: ReadonlyArray<{
  kind: TicketKind;
  kindLabel: string;
  patterns: ReadonlyArray<{ needle: RegExp; merchant: string }>;
}> = [
  {
    kind: "cfe",
    kindLabel: "Recibo CFE",
    patterns: [
      { needle: /\bcfe\b|comision federal de electricidad|suministrador de servicios basicos/i, merchant: "CFE" },
    ],
  },
  {
    kind: "gas",
    kindLabel: "Ticket de gasolina",
    patterns: [
      { needle: /\bpemex\b/i, merchant: "Pemex" },
      { needle: /\bmobil\b/i, merchant: "Mobil" },
      { needle: /\bshell\b/i, merchant: "Shell" },
      { needle: /\boxxo\s*gas\b/i, merchant: "OXXO Gas" },
      { needle: /\bg500\b/i, merchant: "G500" },
      { needle: /\bbp\b.*(?:magna|premium|diesel|litros)|\b(?:magna|premium|diesel)\b.*(?:litros|lts)/i, merchant: "Gasolinera" },
    ],
  },
  {
    kind: "cinema",
    kindLabel: "Boleto de cine",
    patterns: [
      { needle: /cinepolis|sala\s+vip|dulceria\s+cinepolis/i, merchant: "Cinépolis" },
      { needle: /cinemex|platino\s+cinemex/i, merchant: "Cinemex" },
      { needle: /\bsala\s+\d+\b|\bbutaca\b|\bfuncion\b/i, merchant: "Cine" },
    ],
  },
  {
    kind: "event",
    kindLabel: "Boleto de evento",
    patterns: [
      { needle: /ticketmaster/i, merchant: "Ticketmaster" },
      { needle: /superboletos/i, merchant: "Superboletos" },
      { needle: /boletia/i, merchant: "Boletia" },
      { needle: /eticket/i, merchant: "eTicket" },
    ],
  },
  {
    kind: "supermarket",
    kindLabel: "Ticket de supermercado",
    patterns: [
      { needle: /walmart|nueva wal mart/i, merchant: "Walmart" },
      { needle: /bodega aurrera/i, merchant: "Bodega Aurrerá" },
      { needle: /costco/i, merchant: "Costco" },
      { needle: /sam'?s\s*club/i, merchant: "Sam's Club" },
      { needle: /chedraui/i, merchant: "Chedraui" },
      { needle: /soriana/i, merchant: "Soriana" },
      { needle: /\bheb\b|h-e-b/i, merchant: "HEB" },
      { needle: /la comer|city market|fresko/i, merchant: "La Comer" },
    ],
  },
  {
    kind: "convenience",
    kindLabel: "Tienda de conveniencia",
    patterns: [
      { needle: /\boxxo\b|cadena comercial oxxo/i, merchant: "OXXO" },
      { needle: /7-?eleven/i, merchant: "7-Eleven" },
      { needle: /starbucks/i, merchant: "Starbucks" },
    ],
  },
];

const MONTHS_ES: Record<string, string> = {
  ene: "01", enero: "01",
  feb: "02", febrero: "02",
  mar: "03", marzo: "03",
  abr: "04", abril: "04",
  may: "05", mayo: "05",
  jun: "06", junio: "06",
  jul: "07", julio: "07",
  ago: "08", agosto: "08",
  sep: "09", sept: "09", septiembre: "09",
  oct: "10", octubre: "10",
  nov: "11", noviembre: "11",
  dic: "12", diciembre: "12",
};

function stripAccents(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function parseMexicanTicketText(rawText: string, fallbackDate?: string): ParsedTicketResult {
  const normalized = stripAccents(rawText);
  const lines = rawText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  // 1. Detect merchant & ticket kind
  let kind: TicketKind = "general";
  let kindLabel = "Ticket / Recibo";
  let merchant = "";

  outer: for (const group of TICKET_DETECTORS) {
    for (const pattern of group.patterns) {
      if (pattern.needle.test(normalized)) {
        kind = group.kind;
        kindLabel = group.kindLabel;
        merchant = pattern.merchant;
        break outer;
      }
    }
  }

  if (!merchant) {
    merchant = lines.find((line) => /[A-Za-zÁÉÍÓÚÑ]{3,}/.test(line) && !/^rfc|^fecha|^folio/i.test(line))?.slice(0, 42) ?? "Ticket escaneado";
  }

  // 2. Extract civil date
  const civilDate = extractTicketDate(normalized) ?? fallbackDate ?? null;

  // 3. Extract total amount (prioritizing explicit TOTAL / A PAGAR lines, skipping subtotal/cambio/iva)
  const totalMinor = extractTicketTotalMinor(lines);

  // 4. Extract creative domain-specific highlights (litros, kWh, sala/boletos, cargo por servicio)
  const highlights: string[] = [];

  if (kind === "gas") {
    const fuelMatch = normalized.match(/\b(magna|premium|diesel|regular|supreme)\b/i);
    const litersMatch = normalized.match(/(\d+(?:\.\d{1,3})?)\s*(?:l|lt|lts|litros)\b/i);
    if (fuelMatch) highlights.push(`Combustible: ${fuelMatch[1].toUpperCase()}`);
    if (litersMatch) highlights.push(`Volumen: ${litersMatch[1]} L`);
  } else if (kind === "cfe") {
    const kwhMatch = normalized.match(/(\d{2,5})\s*kwh/i);
    if (kwhMatch) highlights.push(`Consumo: ${kwhMatch[1]} kWh`);
    highlights.push("Servicio eléctrico bimestral/mensual");
  } else if (kind === "cinema") {
    const salaMatch = normalized.match(/sala\s*([a-z0-9]+)/i);
    const seatsMatch = normalized.match(/(?:asientos?|butacas?)\s*[:#-]?\s*([a-z0-9,\s-]{2,18})/i);
    if (salaMatch) highlights.push(`Sala ${salaMatch[1].toUpperCase()}`);
    if (seatsMatch) highlights.push(`Asientos: ${seatsMatch[1].trim()}`);
  } else if (kind === "event") {
    const feeMatch = normalized.match(/cargo(?:s)?\s+por\s+servicio[^\d]*\$?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/i);
    const qtyMatch = normalized.match(/(\d+)\s*boletos?/i);
    if (qtyMatch) highlights.push(`${qtyMatch[1]} boletos`);
    if (feeMatch) highlights.push(`Cargo por servicio: $${feeMatch[1]}`);
  }

  // 5. Extract itemized lines for supermarket/convenience/cinema splits
  const lineItems = extractLineItems(lines, totalMinor);
  if (lineItems.length >= 2) {
    highlights.push(`${lineItems.length} artículos detectados (listos para desglose)`);
  }

  // 6. Build smart human concept
  const concept = buildSmartConcept(kind, merchant, highlights);

  const confidence: ParsedTicketResult["confidence"] =
    totalMinor !== null && kind !== "general"
      ? "alta"
      : totalMinor !== null
        ? "media"
        : "revisar";

  return {
    kind,
    kindLabel,
    merchant,
    concept,
    amount: totalMinor !== null ? minorToDecimalString(totalMinor) : null,
    amountMinor: totalMinor !== null ? minorToJson(totalMinor) : null,
    amountFormatted: totalMinor !== null ? formatMxn(totalMinor) : null,
    civilDate,
    confidence,
    highlights,
    lineItems,
    rawText,
  };
}

function buildSmartConcept(kind: TicketKind, merchant: string, highlights: readonly string[]): string {
  if (kind === "gas") {
    const fuel = highlights.find((h) => h.startsWith("Combustible:"))?.replace("Combustible: ", "");
    return fuel ? `Gasolina ${merchant} (${fuel})` : `Gasolina ${merchant}`;
  }
  if (kind === "cfe") return "Recibo CFE Electricidad";
  if (kind === "cinema") return `Boletos ${merchant}`;
  if (kind === "event") return `Boletos ${merchant}`;
  if (kind === "supermarket") return `Despensa ${merchant}`;
  return merchant.slice(0, 120);
}

function extractTicketDate(normalizedText: string): string | null {
  // YYYY-MM-DD
  const iso = normalizedText.match(/\b(20\d{2})[/-](0[1-9]|1[0-2])[/-](0[1-9]|[12]\d|3[01])\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  // DD/MM/YYYY or DD-MM-YY
  const dmy = normalizedText.match(/\b(0?[1-9]|[12]\d|3[01])[/-](0?[1-9]|1[0-2])[/-](20\d{2}|\d{2})\b/);
  if (dmy) {
    const year = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    return `${year}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  }

  // DD MMM YYYY (e.g. "15 NOV 2026" or "08 DIC 26" common on CFE & Ticketmaster!)
  const esText = normalizedText.match(/\b(0?[1-9]|[12]\d|3[01])\s+(?:de\s+)?(ene(?:ro)?|feb(?:rero)?|mar(?:zo)?|abr(?:il)?|may(?:o)?|jun(?:io)?|jul(?:io)?|ago(?:sto)?|sep(?:t|tiembre)?|oct(?:ubre)?|nov(?:iembre)?|dic(?:iembre)?)\s+(?:de\s+)?(20\d{2}|\d{2})\b/i);
  if (esText) {
    const month = MONTHS_ES[esText[2].toLowerCase()];
    const year = esText[3].length === 2 ? `20${esText[3]}` : esText[3];
    if (month) return `${year}-${month}-${esText[1].padStart(2, "0")}`;
  }

  return null;
}

function parseMoneyToken(token: string): bigint | null {
  const clean = token.replace(/[\s$,MXN]/gi, "");
  if (!/^\d+(?:\.\d{1,2})?$/.test(clean)) return null;
  try {
    const minor = decimalToMinor(clean);
    return minor > 0n ? minor : null;
  } catch {
    return null;
  }
}

function extractTicketTotalMinor(lines: readonly string[]): bigint | null {
  const priorityTotals: bigint[] = [];
  const fallbackAmounts: bigint[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const normLine = stripAccents(lines[i]).toLowerCase();
    const isIgnored = /\b(subtotal|iva|ieps|cambio|efectivo recibido|ahorro|descuento|folio|rfc|telefono|kwh|litros)\b/.test(normLine);
    const isTotalLine = /\b(total\s*a\s*pagar|importe\s*total|gran\s*total|total\s*mxn|total\s*mn|total)\b/.test(normLine) && !normLine.includes("subtotal");

    const matches = lines[i].match(/\$?\s*\d{1,3}(?:,\d{3})*(?:\.\d{2})|\$?\s*\d+\.\d{2}/g) ?? [];
    for (const token of matches) {
      const minor = parseMoneyToken(token);
      if (!minor) continue;
      if (isTotalLine) priorityTotals.push(minor);
      else if (!isIgnored) fallbackAmounts.push(minor);
    }

    // Sometimes CFE puts "TOTAL A PAGAR" on one line and "$684.00" on the very next line!
    if (isTotalLine && matches.length === 0 && lines[i + 1]) {
      const nextMatches = lines[i + 1].match(/\$?\s*\d{1,3}(?:,\d{3})*(?:\.\d{2})?/g) ?? [];
      for (const token of nextMatches) {
        const minor = parseMoneyToken(token);
        if (minor) priorityTotals.push(minor);
      }
    }
  }

  if (priorityTotals.length > 0) {
    return priorityTotals[priorityTotals.length - 1];
  }

  if (fallbackAmounts.length > 0) {
    return fallbackAmounts.reduce((max, cur) => (cur > max ? cur : max), 0n);
  }

  return null;
}

function extractLineItems(lines: readonly string[], totalMinor: bigint | null): ExtractedTicketLineItem[] {
  const items: ExtractedTicketLineItem[] = [];
  const skipPattern = /\b(total|subtotal|iva|ieps|cambio|efectivo|tarjeta|visa|mastercard|pago|rfc|fecha|hora|folio|ticket|sucursal|gracias|kwh)\b/i;

  for (const line of lines) {
    const norm = stripAccents(line);
    if (skipPattern.test(norm)) continue;
    const match = line.match(/^(.{3,48}?)\s+\$?\s*(\d{1,3}(?:,\d{3})*\.\d{2}|\d+\.\d{2})$/);
    if (!match) continue;
    const desc = match[1].replace(/^[\d\sxX*]+/, "").trim();
    const minor = parseMoneyToken(match[2]);
    if (!desc || desc.length < 2 || !minor) continue;
    if (totalMinor !== null && minor >= totalMinor) continue;

    items.push({
      description: desc.slice(0, 80),
      amount: minorToDecimalString(minor),
      amountMinor: minorToJson(minor),
      amountFormatted: formatMxn(minor),
    });
  }

  // Keep up to 8 items if their sum doesn't exceed total
  if (totalMinor !== null && items.length > 0) {
    const sum = sumMinor(items.map((item) => decimalToMinor(item.amount)));
    if (sum > totalMinor) return items.slice(0, 6);
  }

  return items.slice(0, 8);
}

export const SAMPLE_TICKETS: ReadonlyArray<{ id: string; label: string; brand: string; text: string }> = [
  {
    id: "cfe",
    label: "Recibo CFE",
    brand: "CFE",
    text: "COMISION FEDERAL DE ELECTRICIDAD\nCFE SUMINISTRADOR DE SERVICIOS BASICOS\nPERIODO FACTURADO: 08 OCT 2026 - 08 DIC 2026\nCONSUMO: 312 kWh\nFECHA LIMITE DE PAGO: 18 DIC 2026\nTOTAL A PAGAR\n$684.00",
  },
  {
    id: "pemex",
    label: "Gasolina Pemex",
    brand: "Gasolina",
    text: "ESTACION DE SERVICIO PEMEX\nFECHA: 08/12/2026 09:15\nPRODUCTO: MAGNA 87 OCT\nVOLUMEN: 34.500 LITROS\nPRECIO/L: $24.64\nSUBTOTAL: $732.76\nIVA: $117.24\nTOTAL MXN: $850.00",
  },
  {
    id: "walmart",
    label: "Supermercado Walmart",
    brand: "Walmart",
    text: "NUEVA WAL MART DE MEXICO\nFECHA: 07/12/2026\nLECHE DESLACTOSADA 3L       89.50\nPECHUGA DE POLLO 1KG       164.00\nDETERGENTE LIQUIDO         189.00\nFRUTA Y VERDURA VARIADA    245.50\nPAN INTEGRAL                58.00\nSUBTOTAL                   746.00\nTOTAL A PAGAR             $746.00",
  },
  {
    id: "cinepolis",
    label: "Boleto Cinépolis",
    brand: "Cinépolis",
    text: "CINEPOLIS GALERIAS\nFECHA: 06 DIC 2026\nSALA 7 VIP\nASIENTOS: D4, D5\n2 BOLETOS TRADICIONAL      198.00\nCOMBO PALOMITAS Y REFRESCO 220.00\nTOTAL A PAGAR             $418.00",
  },
  {
    id: "ticketmaster",
    label: "Ticketmaster",
    brand: "Ticketmaster",
    text: "TICKETMASTER MEXICO\nCONCIERTO ESTADIO GNP\nFECHA: 05/12/2026\n2 BOLETOS SECCION GENERAL 2400.00\nCARGO POR SERVICIO         480.00\nTOTAL MXN                $2,880.00",
  },
];
