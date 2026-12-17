import { Temporal } from "@js-temporal/polyfill";

import { formatMxn, minorToDecimalString, minorToJson, sumMinor } from "@/lib/money";
import { computeSharePercent, monthlyEquivalentMinor } from "@/lib/radar-insights";
import type { SubscriptionFrequencyKind } from "@/lib/subscription";

export type OpenInstallmentInput = {
  dueDate: string;
  remainingMinor: bigint;
};

export type ActiveSubscriptionInput = {
  name: string;
  amountMinor: bigint;
  frequency: SubscriptionFrequencyKind;
  nextChargeDate: string;
};

export type OxygenMonthDto = {
  month: string;
  msiMinor: string;
  subscriptionsMinor: string;
  committedMinor: string;
  estimatedIncomeMinor: string;
  freeIncomeMinor: string;
  msiDecimal: string;
  subscriptionsDecimal: string;
  freeIncomeDecimal: string;
  msiFormatted: string;
  subscriptionsFormatted: string;
  committedFormatted: string;
  freeIncomeFormatted: string;
  committedPercent: number;
};

export function buildOxygenCurve(input: {
  startMonth: string; // YYYY-MM
  monthsCount: number;
  estimatedMonthlyIncomeMinor: bigint;
  openInstallments: readonly OpenInstallmentInput[];
  activeSubscriptions: readonly ActiveSubscriptionInput[];
}): OxygenMonthDto[] {
  const start = Temporal.PlainYearMonth.from(input.startMonth);
  const count = Math.max(1, Math.min(24, input.monthsCount));
  const income = input.estimatedMonthlyIncomeMinor < 0n ? 0n : input.estimatedMonthlyIncomeMinor;

  const result: OxygenMonthDto[] = [];

  for (let offset = 0; offset < count; offset += 1) {
    const ym = start.add({ months: offset });
    const monthKey = ym.toString();

    const msiMinor = sumMinor(
      input.openInstallments
        .filter((item) => item.dueDate.startsWith(monthKey) && item.remainingMinor > 0n)
        .map((item) => item.remainingMinor),
    );

    const subscriptionsMinor = sumMinor(
      input.activeSubscriptions.map((sub) => subscriptionOutflowInMonth(sub, ym)),
    );

    const committedMinor = msiMinor + subscriptionsMinor;
    const freeIncomeMinor = income > committedMinor ? income - committedMinor : 0n;
    const committedPercent = income > 0n ? computeSharePercent(committedMinor, income) : 0;

    result.push({
      month: monthKey,
      msiMinor: minorToJson(msiMinor),
      subscriptionsMinor: minorToJson(subscriptionsMinor),
      committedMinor: minorToJson(committedMinor),
      estimatedIncomeMinor: minorToJson(income),
      freeIncomeMinor: minorToJson(freeIncomeMinor),
      msiDecimal: minorToDecimalString(msiMinor),
      subscriptionsDecimal: minorToDecimalString(subscriptionsMinor),
      freeIncomeDecimal: minorToDecimalString(freeIncomeMinor),
      msiFormatted: formatMxn(msiMinor),
      subscriptionsFormatted: formatMxn(subscriptionsMinor),
      committedFormatted: formatMxn(committedMinor),
      freeIncomeFormatted: formatMxn(freeIncomeMinor),
      committedPercent,
    });
  }

  return result;
}

function subscriptionOutflowInMonth(
  sub: ActiveSubscriptionInput,
  ym: Temporal.PlainYearMonth,
): bigint {
  switch (sub.frequency) {
    case "WEEKLY":
      return monthlyEquivalentMinor(sub.amountMinor, "WEEKLY");
    case "BIWEEKLY":
      return sub.amountMinor * 2n;
    case "MONTHLY":
      return sub.amountMinor;
    case "BIMONTHLY":
    case "QUARTERLY":
    case "SEMIANNUAL": {
      const step = sub.frequency === "BIMONTHLY" ? 2 : sub.frequency === "QUARTERLY" ? 3 : 6;
      const nextYm = Temporal.PlainDate.from(sub.nextChargeDate).toPlainYearMonth();
      const diffMonths = (ym.year - nextYm.year) * 12 + (ym.month - nextYm.month);
      return ((diffMonths % step) + step) % step === 0 ? sub.amountMinor : 0n;
    }
    case "ANNUAL": {
      const nextYm = Temporal.PlainDate.from(sub.nextChargeDate).toPlainYearMonth();
      return nextYm.month === ym.month ? sub.amountMinor : 0n;
    }
  }
}

export type CardCutoffAdviceDto = {
  accountId: string;
  accountName: string;
  lastFour: string | null;
  statementDay: number;
  paymentDueDay: number;
  nextCutoffDate: string;
  daysUntilCutoff: number;
  paymentDateIfBoughtToday: string;
  paymentDateAfterCutoff: string;
  extraDaysIfWait: number;
  waitRecommended: boolean;
  recommendation: string;
};

function clampDay(ym: Temporal.PlainYearMonth, day: number): Temporal.PlainDate {
  return ym.toPlainDate({ day: Math.min(Math.max(1, day), ym.daysInMonth) });
}

function dueDateForStatement(statementDate: Temporal.PlainDate, paymentDueDay: number): Temporal.PlainDate {
  const sameMonthDue = clampDay(statementDate.toPlainYearMonth(), paymentDueDay);
  if (Temporal.PlainDate.compare(sameMonthDue, statementDate) > 0) {
    return sameMonthDue;
  }
  return clampDay(statementDate.toPlainYearMonth().add({ months: 1 }), paymentDueDay);
}

export function analyzeCardCutoffWindow(input: {
  accountId: string;
  accountName: string;
  lastFour: string | null;
  today: string;
  statementDay: number;
  paymentDueDay: number;
}): CardCutoffAdviceDto {
  const today = Temporal.PlainDate.from(input.today);
  const currentMonthCutoff = clampDay(today.toPlainYearMonth(), input.statementDay);

  const nextCutoff = Temporal.PlainDate.compare(today, currentMonthCutoff) <= 0
    ? currentMonthCutoff
    : clampDay(today.toPlainYearMonth().add({ months: 1 }), input.statementDay);

  const followingCutoff = clampDay(nextCutoff.toPlainYearMonth().add({ months: 1 }), input.statementDay);

  const daysUntilCutoff = today.until(nextCutoff, { largestUnit: "days" }).days;
  const paymentToday = dueDateForStatement(nextCutoff, input.paymentDueDay);
  const paymentAfter = dueDateForStatement(followingCutoff, input.paymentDueDay);
  const extraDaysIfWait = paymentToday.until(paymentAfter, { largestUnit: "days" }).days;
  const waitRecommended = daysUntilCutoff <= 4;

  const recommendation = waitRecommended
    ? daysUntilCutoff === 0
      ? `Hoy es día de corte. Si esperas a mañana ganarás ~${extraDaysIfWait} días extra antes de pagar.`
      : `Faltan ${daysUntilCutoff} días para tu corte (${nextCutoff.toString()}). Si puedes esperar, ganarás ~${extraDaysIfWait} días extra de financiamiento.`
    : `Buen momento para usarla: tu corte es el ${nextCutoff.toString()} (faltan ${daysUntilCutoff} días) y pagarías hasta el ${paymentToday.toString()}.`;

  return {
    accountId: input.accountId,
    accountName: input.accountName,
    lastFour: input.lastFour,
    statementDay: input.statementDay,
    paymentDueDay: input.paymentDueDay,
    nextCutoffDate: nextCutoff.toString(),
    daysUntilCutoff,
    paymentDateIfBoughtToday: paymentToday.toString(),
    paymentDateAfterCutoff: paymentAfter.toString(),
    extraDaysIfWait,
    waitRecommended,
    recommendation,
  };
}
