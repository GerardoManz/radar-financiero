import { decimalToMinor, formatMxn, minorToDecimalString, minorToJson, sumMinor } from "@/lib/money";

export class MonthlyCloseRuleError extends Error {}

export type CloseableOperationInput = {
  id: string;
  type: string;
  status: string;
  concept: string;
  civilDate: string;
  amountMinor: bigint;
};

export type BuiltMonthlyClose = {
  periodKey: string;
  rulesVersion: string;
  snapshot: {
    periodKey: string;
    operationCount: number;
    incomeMinor: string;
    grossConsumptionMinor: string;
    refundMinor: string;
    netConsumptionMinor: string;
    cardPaymentMinor: string;
    transferMinor: string;
  };
  operationSnapshots: Array<{
    operationId: string;
    snapshot: {
      type: string;
      status: string;
      civilDate: string;
      amountMinor: string;
    };
  }>;
};

export function buildMonthlyCloseSnapshot(
  periodKey: string,
  operations: readonly CloseableOperationInput[],
): BuiltMonthlyClose {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodKey)) {
    throw new MonthlyCloseRuleError("El periodo debe tener formato AAAA-MM.");
  }

  const eligible = operations.filter(
    (op) => op.status === "POSTED" && op.civilDate.startsWith(periodKey),
  );

  if (eligible.length === 0) {
    throw new MonthlyCloseRuleError(`No existen operaciones publicadas en el periodo ${periodKey} para cerrar.`);
  }

  const incomeMinor = sumMinor(eligible.filter((op) => op.type === "INCOME").map((op) => op.amountMinor));
  const grossConsumptionMinor = sumMinor(eligible.filter((op) => op.type === "PURCHASE").map((op) => op.amountMinor));
  const refundMinor = sumMinor(eligible.filter((op) => op.type === "REFUND").map((op) => op.amountMinor));
  const netConsumptionMinor = grossConsumptionMinor - refundMinor;
  const cardPaymentMinor = sumMinor(eligible.filter((op) => op.type === "CARD_PAYMENT").map((op) => op.amountMinor));
  const transferMinor = sumMinor(eligible.filter((op) => op.type === "TRANSFER").map((op) => op.amountMinor));

  return {
    periodKey,
    rulesVersion: "1",
    snapshot: {
      periodKey,
      operationCount: eligible.length,
      incomeMinor: minorToJson(incomeMinor),
      grossConsumptionMinor: minorToJson(grossConsumptionMinor),
      refundMinor: minorToJson(refundMinor),
      netConsumptionMinor: minorToJson(netConsumptionMinor),
      cardPaymentMinor: minorToJson(cardPaymentMinor),
      transferMinor: minorToJson(transferMinor),
    },
    operationSnapshots: eligible.map((op) => ({
      operationId: op.id,
      snapshot: {
        type: op.type,
        status: op.status,
        civilDate: op.civilDate,
        amountMinor: minorToJson(op.amountMinor),
      },
    })),
  };
}

export type ParsedCsvRow = {
  rowIndex: number;
  civilDate: string;
  concept: string;
  type: "PURCHASE" | "INCOME";
  amount: string;
  amountMinor: string;
  amountFormatted: string;
  possibleDuplicate: boolean;
  fingerprint: string;
};

export type CsvPreviewResult = {
  rows: ParsedCsvRow[];
  skippedLines: number;
};

export function operationFingerprint(civilDate: string, amountMinor: bigint, concept: string): string {
  const norm = concept
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 24);
  return `${civilDate}|${amountMinor.toString()}|${norm}`;
}

export function parseBankCsvPreview(
  csvText: string,
  existingFingerprints: ReadonlySet<string> = new Set(),
): CsvPreviewResult {
  const rawLines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (rawLines.length === 0) return { rows: [], skippedLines: 0 };

  const rows: ParsedCsvRow[] = [];
  const seenInBatch = new Set<string>();
  let skippedLines = 0;

  for (let index = 0; index < rawLines.length; index += 1) {
    const cells = splitCsvLine(rawLines[index]);
    if (cells.length < 3) {
      skippedLines += 1;
      continue;
    }

    const civilDate = normalizeCsvDate(cells[0]);
    if (!civilDate) {
      // Likely header row or malformed line
      if (index > 0) skippedLines += 1;
      continue;
    }

    const concept = cells[1].trim().replace(/\s+/g, " ").slice(0, 120);
    if (concept.length < 2) {
      skippedLines += 1;
      continue;
    }

    let type: "PURCHASE" | "INCOME" = "PURCHASE";
    let amountMinor: bigint | null = null;

    if (cells.length >= 4 && (cells[2].trim() || cells[3].trim())) {
      // Format: Fecha, Concepto, Cargo, Abono
      const debit = parseCsvMoney(cells[2]);
      const credit = parseCsvMoney(cells[3]);
      if (debit !== null && debit !== 0n) {
        type = "PURCHASE";
        amountMinor = debit < 0n ? -debit : debit;
      } else if (credit !== null && credit !== 0n) {
        type = "INCOME";
        amountMinor = credit < 0n ? -credit : credit;
      }
    } else {
      // Format: Fecha, Concepto, Monto (negative = compra, positive = ingreso or explicit type)
      const signed = parseCsvMoney(cells[2]);
      if (signed !== null && signed !== 0n) {
        if (signed < 0n) {
          type = "PURCHASE";
          amountMinor = -signed;
        } else {
          type = cells[3]?.trim().toUpperCase() === "INCOME" ? "INCOME" : "PURCHASE";
          amountMinor = signed;
        }
      }
    }

    if (amountMinor === null || amountMinor <= 0n) {
      skippedLines += 1;
      continue;
    }

    const fingerprint = operationFingerprint(civilDate, amountMinor, concept);
    const possibleDuplicate = existingFingerprints.has(fingerprint) || seenInBatch.has(fingerprint);
    seenInBatch.add(fingerprint);

    rows.push({
      rowIndex: index + 1,
      civilDate,
      concept,
      type,
      amount: minorToDecimalString(amountMinor),
      amountMinor: minorToJson(amountMinor),
      amountFormatted: formatMxn(amountMinor),
      possibleDuplicate,
      fingerprint,
    });
  }

  return { rows, skippedLines };
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeCsvDate(raw: string): string | null {
  const clean = raw.trim().replace(/^["']|["']$/g, "");
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;

  const dmy = clean.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, "0");
    const month = dmy[2].padStart(2, "0");
    const year = dmy[3];
    if (Number(month) >= 1 && Number(month) <= 12 && Number(day) >= 1 && Number(day) <= 31) {
      return `${year}-${month}-${day}`;
    }
  }
  return null;
}

function parseCsvMoney(raw: string): bigint | null {
  const clean = raw
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\s|MXN|\$/gi, "")
    .replace(/,/g, "");
  if (!clean || !/^-?\d+(?:\.\d{1,2})?$/.test(clean)) return null;
  try {
    return decimalToMinor(clean);
  } catch {
    return null;
  }
}
