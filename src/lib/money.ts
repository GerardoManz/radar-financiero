import Decimal from "decimal.js";

export const MONEY_SCALE = 2;
export const MONEY_ROUNDING = Decimal.ROUND_HALF_UP;
export const POSTGRES_BIGINT_MIN = -9_223_372_036_854_775_808n;
export const POSTGRES_BIGINT_MAX = 9_223_372_036_854_775_807n;

Decimal.set({ precision: 40, rounding: MONEY_ROUNDING });

export type MinorUnitJson = string;

function assertPostgresBigInt(value: bigint): bigint {
  if (value < POSTGRES_BIGINT_MIN || value > POSTGRES_BIGINT_MAX) {
    throw new RangeError("El importe excede el rango BigInt de PostgreSQL.");
  }

  return value;
}

export function decimalToMinor(value: string | Decimal): bigint {
  const decimal = value instanceof Decimal ? value : new Decimal(value);

  if (!decimal.isFinite()) {
    throw new RangeError("El importe debe ser finito.");
  }

  return assertPostgresBigInt(BigInt(
    decimal
      .times(new Decimal(10).pow(MONEY_SCALE))
      .toDecimalPlaces(0, MONEY_ROUNDING)
      .toFixed(0),
  ));
}

export function minorToDecimalString(value: bigint): string {
  return new Decimal(value.toString())
    .div(new Decimal(10).pow(MONEY_SCALE))
    .toFixed(MONEY_SCALE);
}

export function minorToJson(value: bigint): MinorUnitJson {
  return value.toString();
}

export function minorFromJson(value: MinorUnitJson): bigint {
  if (!/^-?\d+$/.test(value)) {
    throw new TypeError("Los centavos JSON deben ser una cadena entera.");
  }

  return assertPostgresBigInt(BigInt(value));
}

export function formatMxn(value: bigint, locale = "es-MX"): string {
  const sign = value < 0n ? "-" : "";
  const absolute = value < 0n ? -value : value;
  const whole = absolute / 100n;
  const cents = absolute % 100n;
  const grouped = whole
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, locale === "es-MX" ? "," : ",");

  return `${sign}$${grouped}.${cents.toString().padStart(2, "0")} MXN`;
}

export function allocateMinorUnits(totalMinor: bigint, parts: number): bigint[] {
  if (totalMinor < 0n) {
    throw new RangeError("El principal no puede ser negativo.");
  }

  if (!Number.isSafeInteger(parts) || parts <= 0) {
    throw new RangeError("El número de partes debe ser un entero positivo.");
  }

  const divisor = BigInt(parts);
  const base = totalMinor / divisor;
  const remainder = totalMinor % divisor;

  return Array.from({ length: parts }, (_, index) =>
    BigInt(index) < remainder ? base + 1n : base,
  );
}

export function sumMinor(values: readonly bigint[]): bigint {
  return values.reduce((total, value) => total + value, 0n);
}
