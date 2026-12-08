"use client";

import {
  CalendarCheck2,
  CreditCard,
  Download,
  FileJson,
  Lock,
  PiggyBank,
  Plus,
  ShoppingBag,
  Target,
  TrendingUp,
  Wallet,
  Wind,
} from "lucide-react";
import { motion } from "motion/react";
import { useActionState, useState } from "react";

import {
  AnimatedProgressBar,
  FadeInUp,
  StaggerGrid,
  StaggerItem,
} from "@/components/motion-primitives";
import type { UserAnalyticsDto } from "@/data/analytics";
import type { MonthlyCloseDto } from "@/data/monthly-closes";
import type { OxygenWorkspaceDto } from "@/data/oxygen-forecast";
import type { BudgetDto, GoalDto } from "@/data/planning";

import {
  contributeGoalAction,
  createBudgetAction,
  createGoalAction,
  createMonthlyCloseAction,
  initialPlanningFormState,
} from "./actions";
import { CategoryDonutChart, MonthlyPerspectiveChart, OxygenCurveChart } from "./analytics-charts";

export function AnalyticsExperience({
  analytics,
  oxygen,
  monthlyCloses,
  goals,
  budgets,
  defaultDate,
  defaultPeriodKey,
  goalRequestId,
  budgetRequestId,
  closeRequestId,
  contributeRequestIds,
}: {
  analytics: UserAnalyticsDto;
  oxygen: OxygenWorkspaceDto;
  monthlyCloses: MonthlyCloseDto[];
  goals: GoalDto[];
  budgets: BudgetDto[];
  defaultDate: string;
  defaultPeriodKey: string;
  goalRequestId: string;
  budgetRequestId: string;
  closeRequestId: string;
  contributeRequestIds: Record<string, string>;
}) {
  const [goalState, goalAction, goalPending] = useActionState(createGoalAction, initialPlanningFormState);
  const [budgetState, budgetAction, budgetPending] = useActionState(createBudgetAction, initialPlanningFormState);
  const [closeState, closeAction, closePending] = useActionState(createMonthlyCloseAction, initialPlanningFormState);
  const [showGoalForm, setShowGoalForm] = useState(goals.length === 0);
  const [showBudgetForm, setShowBudgetForm] = useState(budgets.length === 0);

  const perspectiveCards = [
    {
      title: "Consumo reconocido",
      value: analytics.perspectives.recognizedConsumptionFormatted,
      note: "Compras netas menos devoluciones (sin duplicar pagos de tarjeta)",
      icon: ShoppingBag,
      tone: "border-rose-400/25 bg-rose-400/[0.06] text-rose-300",
    },
    {
      title: "Flujo neto de efectivo",
      value: analytics.perspectives.netCashFlowFormatted,
      note: "Movimientos reales en efectivo, banco, ahorro e inversión",
      icon: Wallet,
      tone: "border-emerald-400/25 bg-emerald-400/[0.06] text-emerald-300",
    },
    {
      title: "Deuda en tarjetas",
      value: analytics.perspectives.creditDebtFormatted,
      note: "Pasivo vivo en cuentas de crédito después de pagos y devoluciones",
      icon: CreditCard,
      tone: "border-amber-400/25 bg-amber-400/[0.06] text-amber-300",
    },
    {
      title: "Ingresos publicados",
      value: analytics.perspectives.totalIncomeFormatted,
      note: "Entradas registradas y verificadas en tu historial",
      icon: TrendingUp,
      tone: "border-sky-400/25 bg-sky-400/[0.06] text-sky-300",
    },
  ];

  return (
    <div className="space-y-7 py-6 sm:space-y-8 sm:py-8">
      {/* 3+1 Separated Perspectives */}
      <StaggerGrid className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {perspectiveCards.map(({ title, value, note, icon: Icon, tone }) => (
          <StaggerItem key={title}>
            <motion.article
              whileHover={{ y: -3 }}
              className={`h-full rounded-3xl border p-5 ${tone.split(" ").slice(0, 2).join(" ")}`}
            >
              <Icon aria-hidden="true" className={`size-4 ${tone.split(" ")[2]}`} />
              <p className="mt-4 text-xs font-medium text-zinc-300">{title}</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-white">{value}</p>
              <p className="mt-2 text-[11px] leading-4 text-zinc-400">{note}</p>
            </motion.article>
          </StaggerItem>
        ))}
      </StaggerGrid>

      {/* Interactive ECharts */}
      <FadeInUp delay={0.08}>
        <div className="grid gap-4 lg:grid-cols-[1.35fr_0.95fr]">
          <section className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-md">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300">
              Serie mensual interactiva
            </p>
            <h2 className="mt-1 text-lg font-semibold text-white">Ingresos vs. Consumo vs. Pagos</h2>
            <div className="mt-4">
              <MonthlyPerspectiveChart series={analytics.monthlySeries} />
            </div>
          </section>

          <section className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-md">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-300">
              Distribución por categoría
            </p>
            <h2 className="mt-1 text-lg font-semibold text-white">¿Dónde se concentra tu consumo?</h2>
            <div className="mt-4">
              <CategoryDonutChart breakdown={analytics.categoryBreakdown} />
            </div>
          </section>
        </div>
      </FadeInUp>

      {/* Curva de Oxígeno Financiero + Calculadora de Fecha de Corte */}
      <FadeInUp delay={0.1}>
        <div className="grid gap-4 lg:grid-cols-[1.25fr_0.95fr]">
          <section className="rounded-[2rem] border border-emerald-400/20 bg-emerald-400/[0.04] p-5 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-300">
                <Wind aria-hidden="true" className="size-4" />
                <p className="text-xs font-semibold uppercase tracking-[0.16em]">Curva de oxígeno financiero</p>
              </div>
              <span className="font-mono text-xs text-zinc-400">
                Ingreso base: {oxygen.estimatedMonthlyIncomeFormatted}/mes
              </span>
            </div>
            <h2 className="mt-1 text-lg font-semibold text-white">
              Compromisos MSI + Suscripciones vs. Ingreso libre (6 meses)
            </h2>
            <div className="mt-4">
              <OxygenCurveChart curve={oxygen.curve} />
            </div>
            {oxygen.curve[0] ? (
              <p className="mt-3 text-xs text-zinc-300">
                Mes actual ({oxygen.curve[0].month}): comprometido{" "}
                <strong className="font-mono text-white">{oxygen.curve[0].committedFormatted}</strong>{" "}
                ({oxygen.curve[0].committedPercent}% de tu ingreso estimado) · Oxígeno libre{" "}
                <strong className="font-mono text-emerald-200">{oxygen.curve[0].freeIncomeFormatted}</strong>.
              </p>
            ) : null}
          </section>

          <section className="rounded-[2rem] border border-amber-400/20 bg-amber-400/[0.04] p-5 backdrop-blur-md">
            <div className="flex items-center gap-2 text-amber-300">
              <CalendarCheck2 aria-hidden="true" className="size-4" />
              <p className="text-xs font-semibold uppercase tracking-[0.16em]">Calculadora de fecha de corte</p>
            </div>
            <h2 className="mt-1 text-lg font-semibold text-white">¿Conviene comprar hoy con tarjeta?</h2>

            {oxygen.cardAdvices.length === 0 ? (
              <p className="mt-4 text-xs leading-6 text-zinc-400">
                Registra una tarjeta de crédito en Cuentas con su día de corte y límite de pago para activar recomendaciones automáticas de ventana de financiamiento.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {oxygen.cardAdvices.map((card) => (
                  <article
                    key={card.accountId}
                    className={`rounded-2xl border p-4 ${
                      card.waitRecommended
                        ? "border-amber-400/35 bg-amber-400/[0.08]"
                        : "border-emerald-400/25 bg-black/25"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-white">
                        {card.accountName}{card.lastFour ? ` · •••• ${card.lastFour}` : ""}
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                          card.waitRecommended
                            ? "bg-amber-300 text-amber-950"
                            : "bg-emerald-400/20 text-emerald-200"
                        }`}
                      >
                        {card.waitRecommended ? "Conviene esperar" : "Ventana óptima"}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-zinc-200">{card.recommendation}</p>
                    <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-zinc-400">
                      <span>Corte: día {card.statementDay} ({card.nextCutoffDate})</span>
                      <span>Pago si compras hoy: {card.paymentDateIfBoughtToday}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </FadeInUp>

      {/* Goals */}
      <FadeInUp delay={0.12}>
        <section className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-400/15 text-emerald-300">
                <Target aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300">Metas de ahorro</p>
                <h2 className="text-lg font-semibold text-white">Convierte recortes en objetivos reales</h2>
              </div>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowGoalForm((prev) => !prev)}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 text-xs font-semibold text-emerald-200 hover:bg-emerald-400/20"
            >
              <Plus aria-hidden="true" className="size-3.5" />
              {showGoalForm ? "Ocultar" : "Nueva meta"}
            </motion.button>
          </div>

          {goals.length > 0 ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {goals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  contributeRequestId={contributeRequestIds[goal.id] ?? goalRequestId}
                />
              ))}
            </div>
          ) : null}

          {showGoalForm ? (
            <form action={goalAction} className="mt-5 grid gap-4 rounded-2xl border border-white/10 bg-black/25 p-4 sm:grid-cols-2">
              <input type="hidden" name="requestId" value={goalRequestId} />
              <label className="text-xs font-medium text-zinc-300">
                Nombre de la meta
                <input name="name" required minLength={2} maxLength={80} placeholder="Fondo de emergencia" className={inputClass} />
              </label>
              <label className="text-xs font-medium text-zinc-300">
                Objetivo (MXN)
                <input name="targetAmount" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" placeholder="60000.00" className={inputClass} />
              </label>
              <label className="text-xs font-medium text-zinc-300">
                Aportación inicial (opcional)
                <input name="initialContribution" inputMode="decimal" pattern="[0-9]+([.][0-9]+)?" placeholder="0.00" className={inputClass} />
              </label>
              <label className="text-xs font-medium text-zinc-300">
                Fecha objetivo (opcional)
                <input name="targetDate" type="date" className={inputClass} />
              </label>
              {goalState.message ? <p role="alert" className="sm:col-span-2 text-xs text-amber-200">{goalState.message}</p> : null}
              <div className="sm:col-span-2">
                <motion.button
                  type="submit"
                  disabled={goalPending}
                  whileTap={{ scale: 0.96 }}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 hover:bg-emerald-300 disabled:opacity-60"
                >
                  <PiggyBank aria-hidden="true" className="size-4" />
                  {goalPending ? "Guardando…" : "Crear meta"}
                </motion.button>
              </div>
            </form>
          ) : null}
        </section>
      </FadeInUp>

      {/* Budgets + Verifiable Export */}
      <FadeInUp delay={0.16}>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-300">Presupuestos mensuales</p>
                <h2 className="mt-1 text-lg font-semibold text-white">Topes claros por rubro</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowBudgetForm((prev) => !prev)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 text-xs font-semibold text-amber-200"
              >
                <Plus aria-hidden="true" className="size-3.5" />
                {showBudgetForm ? "Ocultar" : "Nuevo"}
              </button>
            </div>

            {budgets.length > 0 ? (
              <div className="mt-4 space-y-2.5">
                {budgets.map((budget) => (
                  <div key={budget.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/25 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-white">{budget.name}</p>
                      <p className="text-xs text-zinc-400">Desde {budget.startsOn} · Mensual</p>
                    </div>
                    <p className="font-mono text-sm font-semibold text-amber-200">{budget.limitFormatted}</p>
                  </div>
                ))}
              </div>
            ) : null}

            {showBudgetForm ? (
              <form action={budgetAction} className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-black/25 p-4">
                <input type="hidden" name="requestId" value={budgetRequestId} />
                <label className="block text-xs font-medium text-zinc-300">
                  Rubro o nombre
                  <input name="name" required minLength={2} maxLength={80} placeholder="Streaming e IA" className={inputClass} />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-zinc-300">
                    Tope mensual (MXN)
                    <input name="limitAmount" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" placeholder="1500.00" className={inputClass} />
                  </label>
                  <label className="block text-xs font-medium text-zinc-300">
                    Inicio
                    <input name="startsOn" type="date" required defaultValue={defaultDate} className={inputClass} />
                  </label>
                </div>
                {budgetState.message ? <p role="alert" className="text-xs text-amber-200">{budgetState.message}</p> : null}
                <motion.button
                  type="submit"
                  disabled={budgetPending}
                  whileTap={{ scale: 0.96 }}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-amber-300 px-4 text-xs font-semibold text-amber-950 hover:bg-amber-200 disabled:opacity-60"
                >
                  {budgetPending ? "Guardando…" : "Guardar presupuesto"}
                </motion.button>
              </form>
            ) : null}
          </section>

          <section className="flex flex-col justify-between rounded-[2rem] border border-sky-400/20 bg-sky-400/[0.05] p-5 sm:p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-300">Portabilidad auditable</p>
              <h2 className="mt-1 text-lg font-semibold text-white">Exporta tu información exacta</h2>
              <p className="mt-2 text-sm leading-6 text-zinc-300">
                Descarga tus cuentas, operaciones, suscripciones, planes MSI, metas y presupuestos. En JSON todos los importes se exportan como cadenas enteras de centavos MXN; en CSV listos para Excel o Google Sheets.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <motion.a
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                href="/api/export?format=json"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-300 px-5 text-sm font-semibold text-sky-950 transition hover:bg-sky-200"
              >
                <FileJson aria-hidden="true" className="size-4" />
                Descargar JSON exacto
              </motion.a>
              <motion.a
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                href="/api/export?format=csv"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 text-sm font-semibold text-white transition hover:bg-white/12"
              >
                <Download aria-hidden="true" className="size-4" />
                Descargar CSV
              </motion.a>
            </div>
          </section>
        </div>
      </FadeInUp>

      {/* Immutable Monthly Close */}
      <FadeInUp delay={0.2}>
        <section className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.08] text-emerald-300">
                <Lock aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300">
                  Cierre mensual inmutable
                </p>
                <h2 className="mt-1 text-lg font-semibold text-white">
                  Congela tu foto financiera mes a mes
                </h2>
                <p className="mt-1 max-w-xl text-xs leading-5 text-zinc-400">
                  Al cerrar un periodo se guarda un snapshot versionado y sus operaciones quedan protegidas contra reversos o reemplazos silenciosos.
                </p>
              </div>
            </div>

            <form action={closeAction} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="requestId" value={closeRequestId} />
              <input
                name="periodKey"
                type="month"
                required
                defaultValue={defaultPeriodKey}
                aria-label="Periodo a cerrar"
                className="min-h-11 rounded-xl border border-white/15 bg-black/30 px-3.5 text-sm text-white outline-none focus:border-emerald-400/60"
              />
              <motion.button
                type="submit"
                disabled={closePending}
                whileTap={{ scale: 0.96 }}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-400 px-4 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 disabled:opacity-60"
              >
                <Lock aria-hidden="true" className="size-4" />
                {closePending ? "Cerrando…" : "Cerrar mes"}
              </motion.button>
            </form>
          </div>

          {closeState.message ? <p role="alert" className="mt-3 text-xs text-amber-200">{closeState.message}</p> : null}

          {monthlyCloses.length > 0 ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {monthlyCloses.map((close) => (
                <article key={close.id} className="rounded-2xl border border-white/10 bg-black/25 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-sm font-semibold text-white">
                      {close.periodKey} · v{close.version}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        close.status === "CLOSED"
                          ? "bg-emerald-400/15 text-emerald-200"
                          : "bg-zinc-500/20 text-zinc-400"
                      }`}
                    >
                      {close.status === "CLOSED" ? "Vigente" : "Sustituido"}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-zinc-400">
                    {close.operationCount} operaciones congeladas · {close.closedAt}
                  </p>
                  <div className="mt-3 space-y-1 text-xs">
                    <p className="flex justify-between text-zinc-300">
                      <span>Ingresos:</span>
                      <span className="font-mono tabular-nums text-emerald-200">{close.incomeFormatted}</span>
                    </p>
                    <p className="flex justify-between text-zinc-300">
                      <span>Consumo neto:</span>
                      <span className="font-mono tabular-nums text-rose-200">{close.netConsumptionFormatted}</span>
                    </p>
                    <p className="flex justify-between text-zinc-300">
                      <span>Pagos tarjeta:</span>
                      <span className="font-mono tabular-nums text-amber-200">{close.cardPaymentFormatted}</span>
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-xs text-zinc-500">
              Todavía no hay cierres mensuales registrados. Cuando termines de capturar un mes, ciérralo aquí para congelarlo.
            </p>
          )}
        </section>
      </FadeInUp>
    </div>
  );
}

function GoalCard({ goal, contributeRequestId }: { goal: GoalDto; contributeRequestId: string }) {
  const [state, action, pending] = useActionState(contributeGoalAction, initialPlanningFormState);

  return (
    <motion.article
      layout
      whileHover={{ y: -2 }}
      className="rounded-2xl border border-white/10 bg-black/25 p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-white">{goal.name}</p>
          <p className="mt-0.5 text-xs text-zinc-400">
            {goal.contributedFormatted} de {goal.targetFormatted}
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-emerald-300">{goal.progressPercent}%</span>
      </div>

      <div className="mt-3">
        <AnimatedProgressBar percent={goal.progressPercent} color="#34d399" className="h-2" />
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-zinc-400">
        <span>Faltan: <strong className="font-mono text-zinc-200">{goal.remainingFormatted}</strong></span>
        {goal.targetDate ? <span>Meta: {goal.targetDate}</span> : null}
      </div>

      {goal.status !== "COMPLETED" ? (
        <form action={action} className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3">
          <input type="hidden" name="requestId" value={contributeRequestId} />
          <input type="hidden" name="goalId" value={goal.id} />
          <input
            name="amount"
            inputMode="decimal"
            required
            pattern="[0-9]+([.][0-9]+)?"
            placeholder="Abonar MXN"
            aria-label={`Abonar a ${goal.name}`}
            className="min-h-9 flex-1 rounded-lg border border-white/10 bg-black/35 px-3 font-mono text-xs text-white outline-none focus:border-emerald-400/60"
          />
          <motion.button
            type="submit"
            disabled={pending}
            whileTap={{ scale: 0.94 }}
            className="min-h-9 rounded-lg bg-emerald-400 px-3 text-xs font-semibold text-emerald-950 hover:bg-emerald-300 disabled:opacity-60"
          >
            {pending ? "…" : "Abonar"}
          </motion.button>
        </form>
      ) : (
        <p className="mt-3 text-xs font-semibold text-emerald-300">¡Meta completada!</p>
      )}

      {state.message ? <p role="alert" className="mt-2 text-xs text-amber-200">{state.message}</p> : null}
    </motion.article>
  );
}

const inputClass = "mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-400/60";
