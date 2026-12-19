"use client";

import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  CreditCard,
  Flame,
  Layers,
  PlayCircle,
  Plus,
  Repeat,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";

import { BankLogo } from "@/components/bank-logos";
import { openInAppTutorials } from "@/components/in-app-tutorials-modal";
import { useLocale } from "@/components/locale-provider";
import { AnimatedMoneyFlip, AnimatedProgressBar, FadeInUp, StaggerGrid, StaggerItem } from "@/components/motion-primitives";
import type { CategoryBreakdownPoint, UserAnalyticsDto } from "@/data/analytics";
import type { FinancialAccountDto } from "@/data/financial-accounts";
import type { BudgetDto } from "@/data/planning";
import type { PrivateOverview } from "@/data/private-overview";
import { MEXICAN_BANKS, resolveAccountInstitutionLabel } from "@/lib/mexican-banks";

type DashboardExperienceProps = {
  overview: PrivateOverview;
  radarItemCount: number;
  perspectives: UserAnalyticsDto["perspectives"];
  categoryBreakdown: CategoryBreakdownPoint[];
  accounts: FinancialAccountDto[];
  budgets?: BudgetDto[];
};

export function DashboardExperience({
  overview,
  radarItemCount,
  perspectives,
  categoryBreakdown,
  accounts,
  budgets = [],
}: DashboardExperienceProps) {
  const { dict } = useLocale();
  const d = dict.dashboard;
  const isNewUser = overview.accounts === 0;
  const liquidAccounts = accounts.filter((acc) => acc.type !== "CREDIT_CARD").slice(0, 4);
  const creditCards = accounts.filter((acc) => acc.type === "CREDIT_CARD").slice(0, 4);
  const alertBudgets = budgets.filter((budget) => budget.alertLevel !== "safe");

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* First-time guidance if no accounts yet */}
      {isNewUser ? (
        <FadeInUp>
          <section className="rounded-2xl border border-[#c7dfd4] bg-[#eaf3ef] p-5 sm:p-6">
            <h2 className="text-base font-bold text-[#155e4b] sm:text-lg">{d.firstStepsTitle}</h2>
            <p className="mt-1 text-sm text-[#2c5347]">
              {d.firstStepsDesc}
            </p>
            <ul className="mt-3.5 grid gap-2 text-xs font-medium text-[#181816] sm:grid-cols-3">
              {[d.quickGuideStep1, d.quickGuideStep2, d.quickGuideStep3].map((stepText) => (
                <li
                  key={stepText}
                  className="flex items-start gap-2 rounded-xl border border-[#d6e7df] bg-white/80 p-2.5"
                >
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#155e4b]" />
                  <span>{stepText}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link
                href="/app/accounts"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white transition hover:bg-[#0f493a]"
              >
                {d.firstStepsCta}
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => openInAppTutorials({ topic: "resumen", autoPlay: true })}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#155e4b]/30 bg-white px-4 text-xs font-semibold text-[#155e4b] transition hover:bg-[#f7f6f2]"
              >
                <PlayCircle aria-hidden="true" className="size-4" />
                {d.watchTutorialCta}
              </button>
            </div>
          </section>
        </FadeInUp>
      ) : null}

      {/* Core Fusion Block: 3 Perspectives by Money Type (Efectivo · Deuda TDC · Consumo) */}
      <FadeInUp delay={0.03}>
        <section aria-label={d.walletTitle} className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
          <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.985 }} className="col-span-2 md:col-span-1">
            <Link
              href="/app/accounts?view=cash"
              className="block h-full rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] transition hover:border-[#155e4b]/40"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#5e5b52]">{d.cashDebit}</p>
                <Wallet aria-hidden="true" className="size-4 text-[#155e4b]" />
              </div>
              <p
                data-private-money="true"
                className="mt-2 font-mono text-2xl font-bold tabular-nums tracking-tight text-[#155e4b] sm:text-3xl"
              >
                <AnimatedMoneyFlip value={perspectives.netCashFlowFormatted} />
              </p>
              <p className="mt-2 text-xs text-[#5e5b52]">
                {d.incomeLabel}{" "}
                <span data-private-money="true" className="font-mono font-semibold text-[#181816]">
                  {perspectives.totalIncomeFormatted}
                </span>
              </p>
            </Link>
          </motion.div>

          <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.985 }}>
            <Link
              href="/app/accounts?view=cards"
              className="block h-full rounded-2xl border border-[#e5e1d8] bg-white p-4 shadow-[0_1px_2px_rgba(24,24,22,0.04)] transition hover:border-[#2b4c7e]/40 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#5e5b52]">{d.creditDebt}</p>
                <CreditCard aria-hidden="true" className="size-4 text-[#2b4c7e]" />
              </div>
              <p
                data-private-money="true"
                className="mt-2 font-mono text-lg font-bold tabular-nums tracking-tight text-[#2b4c7e] sm:text-2xl"
              >
                <AnimatedMoneyFlip value={perspectives.creditDebtFormatted} />
              </p>
              <p className="mt-1.5 text-[11px] text-[#5e5b52]">
                {overview.openInstallments}{" "}
                {overview.openInstallments === 1 ? d.msiInstallmentSingular : d.msiInstallmentPlural}
              </p>
            </Link>
          </motion.div>

          <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.985 }}>
            <Link
              href="/app/operations?view=history"
              className="block h-full rounded-2xl border border-[#e5e1d8] bg-white p-4 shadow-[0_1px_2px_rgba(24,24,22,0.04)] transition hover:border-[#b4432c]/40 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#5e5b52]">{d.consumption}</p>
                <Flame aria-hidden="true" className="size-4 text-[#b4432c]" />
              </div>
              <p
                data-private-money="true"
                className="mt-2 font-mono text-lg font-bold tabular-nums tracking-tight text-[#b4432c] sm:text-2xl"
              >
                <AnimatedMoneyFlip value={perspectives.recognizedConsumptionFormatted} />
              </p>
              <p className="mt-1.5 text-[11px] text-[#5e5b52]">
                {overview.operations}{" "}
                {overview.operations === 1 ? d.movementSingular : d.movementPlural}
              </p>
            </Link>
          </motion.div>
        </section>
      </FadeInUp>

      {/* Live Budget Alert Banner when any monthly budget reaches >=80% or >=100% */}
      {alertBudgets.length > 0 ? (
        <FadeInUp delay={0.04}>
          <section
            aria-label={d.budgetAlertSubtitle}
            className="rounded-2xl border border-[#ebd9a7] bg-[#fef8e7] p-4 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-xl bg-[#9a6700] text-white">
                  <AlertTriangle aria-hidden="true" className="size-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#181816]">
                    {alertBudgets.some((b) => b.alertLevel === "exceeded")
                      ? d.budgetAlertExceeded
                      : d.budgetAlertWarning}
                  </h2>
                  <p className="text-xs text-[#5e5b52]">
                    {d.budgetAlertSubtitle}
                  </p>
                </div>
              </div>
              <Link
                href="/app/analytics?view=goals"
                className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#181816] shadow-2xs transition hover:bg-[#f7f6f2]"
              >
                {d.budgetAlertCta}
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {alertBudgets.slice(0, 4).map((budget) => {
                const isExceeded = budget.alertLevel === "exceeded";
                return (
                  <div
                    key={budget.id}
                    className="rounded-xl border border-black/10 bg-white p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-[#181816]">{budget.name}</p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                          isExceeded
                            ? "bg-[#fdf1ee] text-[#b4432c]"
                            : "bg-[#fef8e7] text-[#9a6700]"
                        }`}
                      >
                        {budget.usagePercent}%
                      </span>
                    </div>
                    <div className="mt-2">
                      <AnimatedProgressBar
                        percent={budget.barPercent}
                        color={isExceeded ? "#b4432c" : "#9a6700"}
                        className="h-1.5"
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#5e5b52]">
                      <span data-private-money="true" className="font-mono font-semibold text-[#181816]">
                        {budget.spentFormatted}
                      </span>{" "}
                      {d.budgetOf}{" "}
                      <span data-private-money="true" className="font-mono">
                        {budget.limitFormatted}
                      </span>
                      {budget.exceededByFormatted ? (
                        <span className="font-semibold text-[#b4432c]">
                          {" "}· +{budget.exceededByFormatted}
                        </span>
                      ) : null}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </FadeInUp>
      ) : null}

      {/* Minimalist 2 Primary Actions + Clean Secondary Strip */}
      <FadeInUp delay={0.05}>
        <section aria-label={d.newExpense} className="space-y-2.5">
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/app/operations"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#155e4b] px-4 text-sm font-semibold text-white transition hover:bg-[#0f493a]"
            >
              <Plus aria-hidden="true" className="size-4" />
              {d.newExpense}
            </Link>

            <Link
              href="/app/operations?tab=ticket"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-[#d3cec2] bg-white px-4 text-sm font-semibold text-[#181816] transition hover:bg-[#f0eee8]"
            >
              <Camera aria-hidden="true" className="size-4 text-[#155e4b]" />
              {d.scanReceipt}
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <Link
              href="/app/operations?view=ant"
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#e5e1d8] bg-white px-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#9a6700]/40"
            >
              <Flame aria-hidden="true" className="size-3.5 text-[#9a6700]" />
              <span>{d.dailyLeaks}</span>
            </Link>
            <Link
              href="/app/operations?tab=msi"
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#e5e1d8] bg-white px-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#2b4c7e]/40"
            >
              <Layers aria-hidden="true" className="size-3.5 text-[#2b4c7e]" />
              <span>{d.msiPurchase}</span>
            </Link>
            <Link
              href="/app/operations?tab=payment"
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#e5e1d8] bg-white px-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#155e4b]/40"
            >
              <CreditCard aria-hidden="true" className="size-3.5 text-[#155e4b]" />
              <span>{d.payCard}</span>
            </Link>
          </div>
        </section>
      </FadeInUp>

      {/* High-visibility Dynamic Spending Breakdown right on Resumen so charts aren't hidden */}
      <FadeInUp delay={0.07}>
        <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e1d8] pb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-xl bg-[#eaf3ef] text-[#155e4b]">
                <BarChart3 aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#181816]">{d.spendingTitle}</h2>
                <p className="text-xs text-[#5e5b52]">
                  {categoryBreakdown.length > 0 ? d.spendingHasData : d.spendingEmptySub}
                </p>
              </div>
            </div>
            <Link
              href="/app/analytics"
              className="inline-flex items-center gap-1 rounded-xl bg-[#eaf3ef] px-3 py-1.5 text-xs font-bold text-[#155e4b] transition hover:bg-[#dcece4]"
            >
              {d.viewCharts}
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f7f6f2] p-4 text-xs text-[#5e5b52]">
              <span>{d.spendingEmptyNote}</span>
              <Link href="/app/analytics" className="font-bold text-[#155e4b] underline underline-offset-4">
                {d.tryCharts}
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {categoryBreakdown.slice(0, 4).map((cat, idx) => {
                const colors = ["#155e4b", "#2b5592", "#c24129", "#b07600"];
                const barColor = colors[idx % colors.length];
                return (
                  <Link
                    key={cat.name}
                    href="/app/analytics"
                    className="block rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-3.5 transition hover:border-[#155e4b]/40 hover:bg-white"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-bold text-[#181816]">{cat.name}</span>
                      <span className="shrink-0 font-mono font-bold text-[#181816]">
                        <span data-private-money="true">{cat.formatted}</span>{" "}
                        <span className="text-[#5e5b52]">({cat.sharePercent}%)</span>
                      </span>
                    </div>
                    <div className="mt-2">
                      <AnimatedProgressBar percent={cat.sharePercent} color={barColor} className="h-2" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </FadeInUp>

      {/* Two-column Minimalist Overview: Cartera by Money Type + Control & Análisis */}
      <FadeInUp delay={0.08}>
        <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Cartera split cleanly: Efectivo/Débito vs Tarjetas */}
          <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
            <div className="flex items-center justify-between gap-2 border-b border-[#e5e1d8] pb-3.5">
              <div>
                <h2 className="text-base font-bold text-[#181816]">{d.walletTitle}</h2>
                <p className="text-xs text-[#5e5b52]">
                  {overview.accounts}{" "}
                  {overview.accounts === 1 ? d.activeAccountSingular : d.activeAccountPlural}
                </p>
              </div>
              <Link
                href="/app/accounts"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#155e4b] hover:underline"
              >
                {d.openWallet}
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>

            {accounts.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm text-[#5e5b52]">
                  {d.noAccountsNote}
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {MEXICAN_BANKS.slice(0, 8).map((bank) => (
                    <BankLogo key={bank.key} bankKey={bank.key} size="sm" />
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {liquidAccounts.length > 0 ? (
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#858074]">
                      {d.liquidGroup}
                    </p>
                    <StaggerGrid className="divide-y divide-[#e5e1d8]">
                      {liquidAccounts.map((account) => (
                        <StaggerItem key={account.id}>
                          <AccountMiniRow account={account} accountTypeLabels={d.accountTypes} />
                        </StaggerItem>
                      ))}
                    </StaggerGrid>
                  </div>
                ) : null}

                {creditCards.length > 0 ? (
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#858074]">
                      {d.cardsGroup}
                    </p>
                    <StaggerGrid className="divide-y divide-[#e5e1d8]">
                      {creditCards.map((account) => (
                        <StaggerItem key={account.id}>
                          <AccountMiniRow account={account} accountTypeLabels={d.accountTypes} />
                        </StaggerItem>
                      ))}
                    </StaggerGrid>
                  </div>
                ) : null}
              </div>
            )}
          </section>

          {/* Clean 3-row Navigation Hub for Fijos, Hormiga & Análisis */}
          <section className="flex flex-col justify-between rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
            <div>
              <h2 className="text-base font-bold text-[#181816]">{d.controlTitle}</h2>
              <p className="mt-0.5 text-xs text-[#5e5b52]">
                {d.controlSubtitle}
              </p>

              <div className="mt-4 space-y-2.5">
                <Link
                  href="/app/accounts?view=bills"
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-3.5 transition hover:border-[#155e4b]/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#eaf3ef] text-[#155e4b]">
                      <Repeat aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#181816]">{d.billsTitle}</p>
                      <p className="truncate text-xs text-[#5e5b52]">
                        {overview.activeSubscriptions > 0
                          ? `${overview.activeSubscriptions} ${d.billsActiveSuffix}`
                          : d.billsEmpty}
                      </p>
                    </div>
                  </div>
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-[#858074]" />
                </Link>

                <Link
                  href="/app/operations?view=ant"
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-3.5 transition hover:border-[#9a6700]/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#fef8e7] text-[#9a6700]">
                      <Flame aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#181816]">{d.antTitle}</p>
                      <p className="truncate text-xs text-[#5e5b52]">
                        {radarItemCount > 0
                          ? `${radarItemCount} ${d.antDetectedSuffix}`
                          : d.antEmpty}
                      </p>
                    </div>
                  </div>
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-[#858074]" />
                </Link>

                <Link
                  href="/app/analytics"
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-3.5 transition hover:border-[#2b4c7e]/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#eef3fa] text-[#2b4c7e]">
                      <BarChart3 aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#181816]">{d.analysisTitle}</p>
                      <p className="truncate text-xs text-[#5e5b52]">
                        {d.analysisSubtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-[#858074]" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </FadeInUp>
    </div>
  );
}

function AccountMiniRow({
  account,
  accountTypeLabels,
}: {
  account: FinancialAccountDto;
  accountTypeLabels: Record<FinancialAccountDto["type"], string>;
}) {
  const resolved = resolveAccountInstitutionLabel({
    institution: account.institution,
    accountName: account.name,
    accountType: account.type,
  });

  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="flex min-w-0 items-center gap-3">
        <BankLogo
          bankKey={resolved.bank?.key}
          institution={account.institution}
          accountName={account.name}
          accountType={account.type}
          size="md"
        />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-sm font-semibold text-[#181816]">{account.name}</p>
            <span
              className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                resolved.bank || account.institution
                  ? "bg-[#eaf3ef] text-[#155e4b]"
                  : resolved.isCashFallback
                    ? "bg-[#f0eee8] text-[#181816]"
                    : "bg-[#f0eee8] text-[#858074]"
              }`}
            >
              {resolved.displayLabel}
            </span>
          </div>
          <p className="truncate text-xs text-[#5e5b52]">
            {accountTypeLabels[account.type]}
            {account.lastFour ? ` · •••• ${account.lastFour}` : ""}
          </p>
        </div>
      </div>
      <p data-private-money="true" className="shrink-0 font-mono text-sm font-semibold tabular-nums text-[#181816]">
        {account.currentBalance}
      </p>
    </div>
  );
}
