import { Temporal } from "@js-temporal/polyfill";

import { product } from "@/config/product";

export type CivilDate = `${number}-${number}-${number}`;

export function parseCivilDate(value: string): Temporal.PlainDate {
  return Temporal.PlainDate.from(value);
}

export function civilDateToDatabase(value: string): Date {
  const date = parseCivilDate(value);
  return new Date(Date.UTC(date.year, date.month - 1, date.day));
}

export function civilDateAtNoon(value: string, timezone = product.timezone): Date {
  return new Date(
    parseCivilDate(value).toZonedDateTime({ timeZone: timezone, plainTime: "12:00" }).epochMilliseconds,
  );
}

export function monthUtcRange(
  yearMonth: string,
  timezone = product.timezone,
): { start: Date; endExclusive: Date } {
  const month = Temporal.PlainYearMonth.from(yearMonth);
  const startDate = month.toPlainDate({ day: 1 });
  const endDate = month.add({ months: 1 }).toPlainDate({ day: 1 });

  return {
    start: new Date(
      startDate.toZonedDateTime({ timeZone: timezone, plainTime: "00:00" }).epochMilliseconds,
    ),
    endExclusive: new Date(
      endDate.toZonedDateTime({ timeZone: timezone, plainTime: "00:00" }).epochMilliseconds,
    ),
  };
}

export function addMonthsClamped(value: string, months: number): Temporal.PlainDate {
  const date = parseCivilDate(value);
  const targetMonth = date.toPlainYearMonth().add({ months });
  return targetMonth.toPlainDate({ day: Math.min(date.day, targetMonth.daysInMonth) });
}

export function buildMonthlySchedule(firstDate: string, count: number): Temporal.PlainDate[] {
  if (!Number.isSafeInteger(count) || count <= 0) {
    throw new RangeError("El número de cuotas debe ser un entero positivo.");
  }

  return Array.from({ length: count }, (_, index) => addMonthsClamped(firstDate, index));
}
