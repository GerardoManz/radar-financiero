import { createHash } from "node:crypto";

export const IDEMPOTENCY_RETENTION_DAYS = 90;

type CanonicalValue =
  | null
  | boolean
  | number
  | string
  | bigint
  | Date
  | readonly CanonicalValue[]
  | { readonly [key: string]: CanonicalValue | undefined };

export function hashCanonicalRequest(value: CanonicalValue): string {
  return createHash("sha256").update(canonicalStringify(value)).digest("hex");
}

export function idempotencyExpiresAt(referenceDate = new Date()): Date {
  return new Date(referenceDate.getTime() + IDEMPOTENCY_RETENTION_DAYS * 24 * 60 * 60 * 1_000);
}

function canonicalStringify(value: CanonicalValue): string {
  if (value === null || typeof value === "boolean" || typeof value === "string") {
    return JSON.stringify(value);
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("El valor canónico debe ser finito.");
    return JSON.stringify(value);
  }

  if (typeof value === "bigint") {
    return `{"$bigint":${JSON.stringify(value.toString())}}`;
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) throw new TypeError("La fecha canónica debe ser válida.");
    return `{"$date":${JSON.stringify(value.toISOString())}}`;
  }

  if (Array.isArray(value)) {
    return `[${value.map(canonicalStringify).join(",")}]`;
  }

  const entries = Object.entries(value)
    .filter((entry): entry is [string, CanonicalValue] => entry[1] !== undefined)
    .sort(([left], [right]) => left.localeCompare(right));

  return `{${entries.map(([key, child]) =>
    `${JSON.stringify(key)}:${canonicalStringify(child)}`
  ).join(",")}}`;
}
