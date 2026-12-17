import "server-only";

import { Temporal } from "@js-temporal/polyfill";

import { getUserTimezone } from "@/data/user-settings";
import { db } from "@/lib/db";
import { formatMxn, minorToJson, sumMinor } from "@/lib/money";
import {
  analyzeCardCutoffWindow,
  buildOxygenCurve,
  type CardCutoffAdviceDto,
  type OxygenMonthDto,
} from "@/lib/oxygen-forecast";
import { subscriptionPriceAtDate } from "@/lib/subscription";

export type OxygenWorkspaceDto = {
  estimatedMonthlyIncomeMinor: string;
  estimatedMonthlyIncomeFormatted: string;
  curve: OxygenMonthDto[];
  cardAdvices: CardCutoffAdviceDto[];
};

export async function getUserOxygenWorkspace(userId: string): Promise<OxygenWorkspaceDto> {
  const userTimezone = await getUserTimezone(userId);
  const today = Temporal.Now.plainDateISO(userTimezone);
  const startMonth = today.toPlainYearMonth().toString();

  const [installments, subscriptions, recentIncomes, cards] = await Promise.all([
    db.installment.findMany({
      where: {
        userId,
        status: { in: ["SCHEDULED", "PARTIALLY_PAID", "OVERDUE"] },
        plan: { purchaseOperation: { status: "POSTED" } },
      },
      select: { dueDate: true, principalMinor: true, paidMinor: true },
    }),
    db.subscription.findMany({
      where: { userId, status: "ACTIVE" },
      select: {
        name: true,
        amountMinor: true,
        frequency: true,
        nextChargeDate: true,
        priceHistory: { orderBy: { effectiveFrom: "asc" } },
      },
    }),
    db.financialOperation.findMany({
      where: { userId, type: "INCOME", status: "POSTED" },
      select: { civilDate: true, amountMinor: true },
      orderBy: { civilDate: "desc" },
      take: 60,
    }),
    db.financialAccount.findMany({
      where: { userId, status: "ACTIVE", type: "CREDIT_CARD" },
      include: { creditCard: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Compute average monthly income across active income months (pure BigInt)
  const incomeByMonth = new Map<string, bigint[]>();
  for (const inc of recentIncomes) {
    const key = inc.civilDate.toISOString().slice(0, 7);
    const list = incomeByMonth.get(key) ?? [];
    list.push(inc.amountMinor);
    incomeByMonth.set(key, list);
  }
  const monthTotals = [...incomeByMonth.values()].slice(0, 3).map((list) => sumMinor(list));
  const estimatedMonthlyIncomeMinor = monthTotals.length > 0
    ? sumMinor(monthTotals) / BigInt(monthTotals.length)
    : 0n;

  const curve = buildOxygenCurve({
    startMonth,
    monthsCount: 6,
    estimatedMonthlyIncomeMinor,
    openInstallments: installments.map((item) => ({
      dueDate: item.dueDate.toISOString().slice(0, 10),
      remainingMinor: item.principalMinor > item.paidMinor ? item.principalMinor - item.paidMinor : 0n,
    })),
    activeSubscriptions: subscriptions.map((sub) => ({
      name: sub.name,
      amountMinor: subscriptionPriceAtDate(
        sub.priceHistory.map((price) => ({
          amountMinor: price.amountMinor,
          effectiveFrom: price.effectiveFrom.toISOString().slice(0, 10),
          effectiveTo: price.effectiveTo?.toISOString().slice(0, 10) ?? null,
        })),
        sub.nextChargeDate.toISOString().slice(0, 10),
        sub.amountMinor,
      ),
      frequency: sub.frequency,
      nextChargeDate: sub.nextChargeDate.toISOString().slice(0, 10),
    })),
  });

  const cardAdvices = cards
    .filter((card) => card.creditCard !== null)
    .map((card) =>
      analyzeCardCutoffWindow({
        accountId: card.id,
        accountName: card.name,
        lastFour: card.lastFour,
        today: today.toString(),
        statementDay: card.creditCard!.statementDay,
        paymentDueDay: card.creditCard!.paymentDueDay,
      }),
    );

  return {
    estimatedMonthlyIncomeMinor: minorToJson(estimatedMonthlyIncomeMinor),
    estimatedMonthlyIncomeFormatted: formatMxn(estimatedMonthlyIncomeMinor),
    curve,
    cardAdvices,
  };
}
