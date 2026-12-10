"use client";

import {
  ArrowRight,
  BarChart3,
  Camera,
  CreditCard,
  Flame,
  Layers,
  Plus,
  Repeat,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";

import { BankLogo } from "@/components/bank-logos";
import { AnimatedMoneyFlip, FadeInUp, StaggerGrid, StaggerItem } from "@/components/motion-primitives";
import type { UserAnalyticsDto } from "@/data/analytics";
import type { FinancialAccountDto } from "@/data/financial-accounts";
import type { PrivateOverview } from "@/data/private-overview";
import { MEXICAN_BANKS, resolveAccountInstitutionLabel } from "@/lib/mexican-banks";

type DashboardExperienceProps = {
  overview: PrivateOverview;
  radarItemCount: number;
  perspectives: UserAnalyticsDto["perspectives"];
  accounts: FinancialAccountDto[];
};

const ACCOUNT_TYPE_LABELS: Record<FinancialAccountDto["type"], string> = {
  CASH: "Efectivo",
  CHECKING: "Débito / Banco",
  SAVINGS: "Ahorro",
  CREDIT_CARD: "Tarjeta de crédito",
  INVESTMENT: "Inversión",
};

export function DashboardExperience({
  overview,
  radarItemCount,
  perspectives,
  accounts,
}: DashboardExperienceProps) {
  const isNewUser = overview.accounts === 0;
  const liquidAccounts = accounts.filter((acc) => acc.type !== "CREDIT_CARD").slice(0, 4);
  const creditCards = accounts.filter((acc) => acc.type === "CREDIT_CARD").slice(0, 4);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* First-time guidance if no accounts yet */}
      {isNewUser ? (
        <FadeInUp>
          <section className="rounded-2xl border border-[#d6e7df] bg-[#eaf3ef] p-5">
            <h2 className="text-base font-bold text-[#155e4b]">Empieza en 2 pasos</h2>
            <p className="mt-1 text-sm text-[#2c5347]">
              Crea tu primera cuenta en Cartera (efectivo, débito o tarjeta) y después registra tu primer gasto o escanea un ticket.
            </p>
            <div className="mt-4">
              <Link
                href="/app/accounts"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white hover:bg-[#0f493a]"
              >
                1. Abrir Cartera y crear cuenta
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>
          </section>
        </FadeInUp>
      ) : null}

      {/* Core Fusion Block: 3 Perspectives by Money Type (Efectivo · Deuda TDC · Consumo) */}
      <FadeInUp delay={0.03}>
        <section aria-label="Resumen por tipo de dinero" className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
          <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.985 }} className="col-span-2 md:col-span-1">
            <Link
              href="/app/accounts?view=cash"
              className="block h-full rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] transition hover:border-[#155e4b]/40"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#5e5b52]">Efectivo y débito</p>
                <Wallet aria-hidden="true" className="size-4 text-[#155e4b]" />
              </div>
              <p
                data-private-money="true"
                className="mt-2 font-mono text-2xl font-bold tabular-nums tracking-tight text-[#155e4b] sm:text-3xl"
              >
                <AnimatedMoneyFlip value={perspectives.netCashFlowFormatted} />
              </p>
              <p className="mt-2 text-xs text-[#5e5b52]">
                Ingresos:{" "}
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
                <p className="text-xs font-semibold text-[#5e5b52]">Deuda TDC</p>
                <CreditCard aria-hidden="true" className="size-4 text-[#2b4c7e]" />
              </div>
              <p
                data-private-money="true"
                className="mt-2 font-mono text-lg font-bold tabular-nums tracking-tight text-[#2b4c7e] sm:text-2xl"
              >
                <AnimatedMoneyFlip value={perspectives.creditDebtFormatted} />
              </p>
              <p className="mt-1.5 text-[11px] text-[#5e5b52]">
                {overview.openInstallments} {overview.openInstallments === 1 ? "cuota MSI" : "cuotas MSI"}
              </p>
            </Link>
          </motion.div>

          <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.985 }}>
            <Link
              href="/app/operations"
              className="block h-full rounded-2xl border border-[#e5e1d8] bg-white p-4 shadow-[0_1px_2px_rgba(24,24,22,0.04)] transition hover:border-[#b4432c]/40 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#5e5b52]">Consumo</p>
                <Flame aria-hidden="true" className="size-4 text-[#b4432c]" />
              </div>
              <p
                data-private-money="true"
                className="mt-2 font-mono text-lg font-bold tabular-nums tracking-tight text-[#b4432c] sm:text-2xl"
              >
                <AnimatedMoneyFlip value={perspectives.recognizedConsumptionFormatted} />
              </p>
              <p className="mt-1.5 text-[11px] text-[#5e5b52]">
                {overview.operations} {overview.operations === 1 ? "movimiento" : "movimientos"}
              </p>
            </Link>
          </motion.div>
        </section>
      </FadeInUp>

      {/* Minimalist 2 Primary Actions + Clean Secondary Strip */}
      <FadeInUp delay={0.05}>
        <section aria-label="Acciones principales" className="space-y-2.5">
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/app/operations"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#155e4b] px-4 text-sm font-semibold text-white transition hover:bg-[#0f493a]"
            >
              <Plus aria-hidden="true" className="size-4" />
              Nuevo gasto
            </Link>

            <Link
              href="/app/operations?tab=ticket"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-[#d3cec2] bg-white px-4 text-sm font-semibold text-[#181816] transition hover:bg-[#f0eee8]"
            >
              <Camera aria-hidden="true" className="size-4 text-[#155e4b]" />
              Escanear ticket
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <Link
              href="/app/operations?view=ant"
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#e5e1d8] bg-white px-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#9a6700]/40"
            >
              <Flame aria-hidden="true" className="size-3.5 text-[#9a6700]" />
              <span>Hormiga</span>
            </Link>
            <Link
              href="/app/operations?tab=msi"
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#e5e1d8] bg-white px-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#2b4c7e]/40"
            >
              <Layers aria-hidden="true" className="size-3.5 text-[#2b4c7e]" />
              <span>Compra MSI</span>
            </Link>
            <Link
              href="/app/operations?tab=payment"
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#e5e1d8] bg-white px-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#155e4b]/40"
            >
              <CreditCard aria-hidden="true" className="size-3.5 text-[#155e4b]" />
              <span>Pagar TDC</span>
            </Link>
          </div>
        </section>
      </FadeInUp>

      {/* Two-column Minimalist Overview: Cartera by Money Type + Control & Análisis */}
      <FadeInUp delay={0.08}>
        <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Cartera split cleanly: Efectivo/Débito vs Tarjetas */}
          <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
            <div className="flex items-center justify-between gap-2 border-b border-[#e5e1d8] pb-3.5">
              <div>
                <h2 className="text-base font-bold text-[#181816]">Tu cartera por tipo</h2>
                <p className="text-xs text-[#5e5b52]">
                  {overview.accounts} {overview.accounts === 1 ? "cuenta activa" : "cuentas activas"}
                </p>
              </div>
              <Link
                href="/app/accounts"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#155e4b] hover:underline"
              >
                Abrir cartera
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>

            {accounts.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm text-[#5e5b52]">
                  Aún no has agregado cuentas. Elige entre los 15 bancos de México o efectivo en Cartera.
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
                      Efectivo, débito y ahorro
                    </p>
                    <StaggerGrid className="divide-y divide-[#e5e1d8]">
                      {liquidAccounts.map((account) => (
                        <StaggerItem key={account.id}>
                          <AccountMiniRow account={account} />
                        </StaggerItem>
                      ))}
                    </StaggerGrid>
                  </div>
                ) : null}

                {creditCards.length > 0 ? (
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#858074]">
                      Tarjetas de crédito
                    </p>
                    <StaggerGrid className="divide-y divide-[#e5e1d8]">
                      {creditCards.map((account) => (
                        <StaggerItem key={account.id}>
                          <AccountMiniRow account={account} />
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
              <h2 className="text-base font-bold text-[#181816]">Control y seguimiento</h2>
              <p className="mt-0.5 text-xs text-[#5e5b52]">
                Todo organizado sin perderte entre menús.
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
                      <p className="text-sm font-bold text-[#181816]">Fijos y suscripciones</p>
                      <p className="truncate text-xs text-[#5e5b52]">
                        {overview.activeSubscriptions > 0
                          ? `${overview.activeSubscriptions} activos (CFE, agua, internet, apps)`
                          : "CFE, agua, gas, internet, plan celular y apps"}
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
                      <p className="text-sm font-bold text-[#181816]">Gastos hormiga</p>
                      <p className="truncate text-xs text-[#5e5b52]">
                        {radarItemCount > 0
                          ? `${radarItemCount} conceptos detectados · catálogo de 20 gastos MX`
                          : "Anota café, OXXO, tacos o transporte en 1 clic"}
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
                      <p className="text-sm font-bold text-[#181816]">Análisis y simulador</p>
                      <p className="truncate text-xs text-[#5e5b52]">
                        Gráficas, metas, cortes de tarjeta y ahorro anual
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

function AccountMiniRow({ account }: { account: FinancialAccountDto }) {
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
            {ACCOUNT_TYPE_LABELS[account.type]}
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
