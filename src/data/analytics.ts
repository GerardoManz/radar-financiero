import "server-only";

import { db } from "@/lib/db";
import { formatMxn, minorToDecimalString, minorToJson, sumMinor } from "@/lib/money";
import { computeSharePercent } from "@/lib/radar-insights";

export type MonthlyPerspectivePoint = {
  month: string;
  incomeDecimal: string;
  consumptionDecimal: string;
  cardPaymentDecimal: string;
  incomeFormatted: string;
  consumptionFormatted: string;
  cardPaymentFormatted: string;
};

export type CategoryBreakdownPoint = {
  name: string;
  decimalAmount: string;
  formatted: string;
  sharePercent: number;
};

export type UserAnalyticsDto = {
  perspectives: {
    recognizedConsumptionFormatted: string;
    recognizedConsumptionMinor: string;
    netCashFlowFormatted: string;
    netCashFlowMinor: string;
    creditDebtFormatted: string;
    creditDebtMinor: string;
    totalIncomeFormatted: string;
    totalIncomeMinor: string;
  };
  monthlySeries: MonthlyPerspectivePoint[];
  categoryBreakdown: CategoryBreakdownPoint[];
};

export async function getUserAnalytics(userId: string): Promise<UserAnalyticsDto> {
  const [accounts, operations] = await Promise.all([
    db.financialAccount.findMany({
      where: { userId },
      select: { id: true, type: true, openingBalanceMinor: true },
    }),
    db.financialOperation.findMany({
      where: { userId, status: "POSTED" },
      include: {
        movements: { select: { accountId: true, kind: true, amountMinor: true } },
        purchaseDetail: { include: { category: { select: { name: true } } } },
        refundAsRefund: {
          include: {
            originalOperation: {
              include: {
                purchaseDetail: { include: { category: { select: { name: true } } } },
              },
            },
          },
        },
      },
      orderBy: { civilDate: "asc" },
    }),
  ]);

  const accountTypeMap = new Map(accounts.map((account) => [account.id, account.type]));

  // 1. Recognized Consumption = PURCHASE - REFUND
  const grossPurchases = sumMinor(
    operations.filter((op) => op.type === "PURCHASE").map((op) => op.amountMinor),
  );
  const refunds = sumMinor(
    operations.filter((op) => op.type === "REFUND").map((op) => op.amountMinor),
  );
  const recognizedConsumptionMinor = grossPurchases - refunds;

  // Total income
  const totalIncomeMinor = sumMinor(
    operations.filter((op) => op.type === "INCOME").map((op) => op.amountMinor),
  );

  // 2. Cash flow on non-credit accounts (CASH, CHECKING, SAVINGS, INVESTMENT)
  const cashFlowMovements: bigint[] = [];
  const creditMovements: bigint[] = [];

  for (const op of operations) {
    for (const movement of op.movements) {
      const accountType = accountTypeMap.get(movement.accountId);
      if (accountType === "CREDIT_CARD") {
        creditMovements.push(movement.amountMinor);
      } else if (accountType) {
        cashFlowMovements.push(movement.amountMinor);
      }
    }
  }

  const netCashFlowMinor = sumMinor(cashFlowMovements);

  // 3. Credit card debt = negative balances across credit accounts (reported as positive owed amount if negative)
  const creditOpeningMinor = sumMinor(
    accounts.filter((account) => account.type === "CREDIT_CARD").map((account) => account.openingBalanceMinor),
  );
  const creditBalanceMinor = creditOpeningMinor + sumMinor(creditMovements);
  const creditDebtMinor = creditBalanceMinor < 0n ? -creditBalanceMinor : 0n;

  // Monthly series
  const byMonth = new Map<string, { income: bigint[]; consumption: bigint[]; payments: bigint[] }>();
  const byCategory = new Map<string, bigint[]>();

  for (const op of operations) {
    const month = op.civilDate.toISOString().slice(0, 7);
    const bucket = byMonth.get(month) ?? { income: [], consumption: [], payments: [] };

    if (op.type === "INCOME") bucket.income.push(op.amountMinor);
    if (op.type === "PURCHASE") {
      bucket.consumption.push(op.amountMinor);
      const categoryName = op.purchaseDetail?.category?.name ?? "Compras generales";
      const list = byCategory.get(categoryName) ?? [];
      list.push(op.amountMinor);
      byCategory.set(categoryName, list);
    }
    if (op.type === "REFUND") {
      bucket.consumption.push(-op.amountMinor);
      const refundCategoryName =
        op.refundAsRefund?.originalOperation?.purchaseDetail?.category?.name ?? "Compras generales";
      const list = byCategory.get(refundCategoryName) ?? [];
      list.push(-op.amountMinor);
      byCategory.set(refundCategoryName, list);
    }
    if (op.type === "CARD_PAYMENT") bucket.payments.push(op.amountMinor);

    byMonth.set(month, bucket);
  }

  const monthlySeries: MonthlyPerspectivePoint[] = [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([month, data]) => {
      const income = sumMinor(data.income);
      const consumption = sumMinor(data.consumption);
      const payment = sumMinor(data.payments);
      return {
        month,
        incomeDecimal: minorToDecimalString(income),
        consumptionDecimal: minorToDecimalString(consumption < 0n ? 0n : consumption),
        cardPaymentDecimal: minorToDecimalString(payment),
        incomeFormatted: formatMxn(income),
        consumptionFormatted: formatMxn(consumption),
        cardPaymentFormatted: formatMxn(payment),
      };
    });

  const positiveCategories = [...byCategory.entries()]
    .map(([name, list]) => ({ name, amount: sumMinor(list) }))
    .filter((entry) => entry.amount > 0n);

  const totalCatMinor = sumMinor(positiveCategories.map((entry) => entry.amount));
  const categoryBreakdown: CategoryBreakdownPoint[] = positiveCategories
    .map(({ name, amount }) => ({
      name,
      amount,
      decimalAmount: minorToDecimalString(amount),
      formatted: formatMxn(amount),
      sharePercent: computeSharePercent(amount, totalCatMinor),
    }))
    .sort((a, b) => (b.amount > a.amount ? 1 : b.amount < a.amount ? -1 : 0))
    .slice(0, 8)
    .map(({ name, decimalAmount, formatted, sharePercent }) => ({
      name,
      decimalAmount,
      formatted,
      sharePercent,
    }));

  return {
    perspectives: {
      recognizedConsumptionFormatted: formatMxn(recognizedConsumptionMinor),
      recognizedConsumptionMinor: minorToJson(recognizedConsumptionMinor),
      netCashFlowFormatted: formatMxn(netCashFlowMinor),
      netCashFlowMinor: minorToJson(netCashFlowMinor),
      creditDebtFormatted: formatMxn(creditDebtMinor),
      creditDebtMinor: minorToJson(creditDebtMinor),
      totalIncomeFormatted: formatMxn(totalIncomeMinor),
      totalIncomeMinor: minorToJson(totalIncomeMinor),
    },
    monthlySeries,
    categoryBreakdown,
  };
}
