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
import { initialFormState } from "@/lib/form-state";

import {
  contributeGoalAction,
  createBudgetAction,
  createGoalAction,
  createMonthlyCloseAction,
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
  const [goalState, goalAction, goalPending] = useActionState(createGoalAction, initialFormState);
  const [budgetState, budgetAction, budgetPending] = useActionState(createBudgetAction, initialFormState);
  const [closeState, closeAction, closePending] = useActionState(createMonthlyCloseAction, initialFormState);
  const [showGoalForm, setShowGoalForm] = useState(goals.length === 0);
  const [showBudgetForm, setShowBudgetForm] = useState(budgets.length === 0);

  const perspectiveCards = [
    {
      title: "Gasto neto",
      value: analytics.perspectives.recognizedConsumptionFormatted,
      note: "Compras menos devoluciones (sin duplicar pagos de tarjeta)",
      icon: ShoppingBag,
      valueClass: "text-[#b4432c]",
      badgeClass: "bg-[#fdf1ee] text-[#b4432c]",
    },
    {
      title: "Flujo en efectivo y banco",
      value: analytics.perspectives.netCashFlowFormatted,
      note: "Movimientos en efectivo, débito, ahorro e inversión",
      icon: Wallet,
      valueClass: "text-[#155e4b]",
      badgeClass: "bg-[#eaf3ef] text-[#155e4b]",
    },
    {
      title: "Deuda en tarjetas",
      value: analytics.perspectives.creditDebtFormatted,
      note: "Saldo por pagar en cuentas de crédito",
      icon: CreditCard,
      valueClass: "text-[#2b4c7e]",
      badgeClass: "bg-[#eef3fa] text-[#2b4c7e]",
    },
    {
      title: "Ingresos registrados",
      value: analytics.perspectives.totalIncomeFormatted,
      note: "Entradas publicadas en tu historial",
      icon: TrendingUp,
      valueClass: "text-[#181816]",
      badgeClass: "bg-[#f0eee8] text-[#181816]",
    },
  ];

  return (
    <div className="space-y-6">
      <StaggerGrid className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {perspectiveCards.map(({ title, value, note, icon: Icon, valueClass, badgeClass }) => (
          <StaggerItem key={title}>
            <article className="h-full rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
              <span className={`inline-grid size-8 place-items-center rounded-lg ${badgeClass}`}>
                <Icon aria-hidden="true" className="size-4" />
              </span>
              <p className="mt-3 text-xs font-medium text-[#5e5b52]">{title}</p>
              <p data-private-money="true" className={`mt-1 font-mono text-xl font-bold tabular-nums ${valueClass}`}>
                {value}
              </p>
              <p className="mt-1.5 text-[11px] leading-4 text-[#858074]">{note}</p>
            </article>
          </StaggerItem>
        ))}
      </StaggerGrid>

      <FadeInUp delay={0.05}>
        <div className="grid gap-4 lg:grid-cols-[1.35fr_0.95fr]">
          <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
            <h2 className="text-base font-bold text-[#181816]">Ingresos vs. Gasto vs. Pagos por mes</h2>
            <p className="mt-0.5 text-xs text-[#5e5b52]">Comparativo de los últimos meses registrados</p>
            <div className="mt-4">
              <MonthlyPerspectiveChart series={analytics.monthlySeries} />
            </div>
          </section>

          <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
            <h2 className="text-base font-bold text-[#181816]">Distribución por categoría</h2>
            <p className="mt-0.5 text-xs text-[#5e5b52]">Descontando devoluciones de su rubro original</p>
            <div className="mt-4">
              <CategoryDonutChart breakdown={analytics.categoryBreakdown} />
            </div>
          </section>
        </div>
      </FadeInUp>

      <FadeInUp delay={0.08}>
        <div className="grid gap-4 lg:grid-cols-[1.25fr_0.95fr]">
          <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#155e4b]">
                <Wind aria-hidden="true" className="size-4" />
                <h2 className="text-base font-bold text-[#181816]">Compromisos vs. Ingreso libre (6 meses)</h2>
              </div>
              <span data-private-money="true" className="font-mono text-xs text-[#5e5b52]">
                Ingreso base: {oxygen.estimatedMonthlyIncomeFormatted}/mes
              </span>
            </div>
            <div className="mt-4">
              <OxygenCurveChart curve={oxygen.curve} />
            </div>
            {oxygen.curve[0] ? (
              <p className="mt-3 text-xs text-[#5e5b52]">
                Mes actual ({oxygen.curve[0].month}): comprometido{" "}
                <strong data-private-money="true" className="font-mono text-[#181816]">{oxygen.curve[0].committedFormatted}</strong>{" "}
                ({oxygen.curve[0].committedPercent}%) · Ingreso libre{" "}
                <strong data-private-money="true" className="font-mono text-[#155e4b]">{oxygen.curve[0].freeIncomeFormatted}</strong>.
              </p>
            ) : null}
          </section>

          <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
            <div className="flex items-center gap-2 text-[#9a6700]">
              <CalendarCheck2 aria-hidden="true" className="size-4" />
              <h2 className="text-base font-bold text-[#181816]">¿Conviene comprar hoy con tarjeta?</h2>
            </div>

            {oxygen.cardAdvices.length === 0 ? (
              <p className="mt-4 text-xs leading-6 text-[#5e5b52]">
                Registra una tarjeta de crédito en Cuentas con su día de corte y límite de pago para ver qué día conviene comprar.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {oxygen.cardAdvices.map((card) => (
                  <article
                    key={card.accountId}
                    className={`rounded-xl border p-4 ${
                      card.waitRecommended
                        ? "border-[#9a6700]/25 bg-[#fef8e7]"
                        : "border-[#d6e7df] bg-[#eaf3ef]/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#181816]">
                        {card.accountName}{card.lastFour ? ` · •••• ${card.lastFour}` : ""}
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          card.waitRecommended
                            ? "bg-[#9a6700] text-white"
                            : "bg-[#155e4b] text-white"
                        }`}
                      >
                        {card.waitRecommended ? "Conviene esperar" : "Buen momento"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-5 text-[#181816]">{card.recommendation}</p>
                    <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] text-[#5e5b52]">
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
      <FadeInUp delay={0.1}>
        <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-xl bg-[#eaf3ef] text-[#155e4b]">
                <Target aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#181816]">Metas de ahorro</h2>
                <p className="text-xs text-[#5e5b52]">Sigue tus objetivos paso a paso</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowGoalForm((prev) => !prev)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#d6e7df] bg-[#eaf3ef] px-3.5 text-xs font-semibold text-[#155e4b] hover:bg-[#dcece4]"
            >
              <Plus aria-hidden="true" className="size-3.5" />
              {showGoalForm ? "Ocultar" : "Nueva meta"}
            </button>
          </div>

          {goals.length > 0 ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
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
            <form action={goalAction} className="mt-4 grid gap-4 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-4 sm:grid-cols-2">
              <input type="hidden" name="requestId" value={goalRequestId} />
              <label className="text-xs font-semibold text-[#181816]">
                Nombre de la meta
                <input name="name" required minLength={2} maxLength={80} placeholder="Fondo de emergencia" className={inputClass} />
              </label>
              <label className="text-xs font-semibold text-[#181816]">
                Objetivo (MXN)
                <input name="targetAmount" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" placeholder="60000.00" className={inputClass} />
              </label>
              <label className="text-xs font-semibold text-[#181816]">
                Aportación inicial (opcional)
                <input name="initialContribution" inputMode="decimal" pattern="[0-9]+([.][0-9]+)?" placeholder="0.00" className={inputClass} />
              </label>
              <label className="text-xs font-semibold text-[#181816]">
                Fecha objetivo (opcional)
                <input name="targetDate" type="date" className={inputClass} />
              </label>
              {goalState.message ? <p role="alert" className="sm:col-span-2 text-xs font-medium text-[#b4432c]">{goalState.message}</p> : null}
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={goalPending}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white hover:bg-[#0f493a] disabled:opacity-60"
                >
                  <PiggyBank aria-hidden="true" className="size-4" />
                  {goalPending ? "Guardando…" : "Crear meta"}
                </button>
              </div>
            </form>
          ) : null}
        </section>
      </FadeInUp>

      {/* Budgets + Export */}
      <FadeInUp delay={0.12}>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#181816]">Presupuestos mensuales</h2>
                <p className="text-xs text-[#5e5b52]">Define topes claros por rubro</p>
              </div>
              <button
                type="button"
                onClick={() => setShowBudgetForm((prev) => !prev)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] px-3 text-xs font-semibold text-[#181816] hover:bg-[#eae6dc]"
              >
                <Plus aria-hidden="true" className="size-3.5" />
                {showBudgetForm ? "Ocultar" : "Nuevo"}
              </button>
            </div>

            {budgets.length > 0 ? (
              <div className="mt-4 space-y-2.5">
                {budgets.map((budget) => (
                  <div key={budget.id} className="flex items-center justify-between rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-[#181816]">{budget.name}</p>
                      <p className="text-xs text-[#5e5b52]">Desde {budget.startsOn} · Mensual</p>
                    </div>
                    <p data-private-money="true" className="font-mono text-sm font-bold text-[#9a6700]">{budget.limitFormatted}</p>
                  </div>
                ))}
              </div>
            ) : null}

            {showBudgetForm ? (
              <form action={budgetAction} className="mt-4 space-y-3 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-4">
                <input type="hidden" name="requestId" value={budgetRequestId} />
                <label className="block text-xs font-semibold text-[#181816]">
                  Rubro o nombre
                  <input name="name" required minLength={2} maxLength={80} placeholder="Streaming e IA" className={inputClass} />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-[#181816]">
                    Tope mensual (MXN)
                    <input name="limitAmount" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" placeholder="1500.00" className={inputClass} />
                  </label>
                  <label className="block text-xs font-semibold text-[#181816]">
                    Inicio
                    <input name="startsOn" type="date" required defaultValue={defaultDate} className={inputClass} />
                  </label>
                </div>
                {budgetState.message ? <p role="alert" className="text-xs font-medium text-[#b4432c]">{budgetState.message}</p> : null}
                <button
                  type="submit"
                  disabled={budgetPending}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#181816] px-4 text-xs font-semibold text-white hover:bg-[#302f2b] disabled:opacity-60"
                >
                  {budgetPending ? "Guardando…" : "Guardar presupuesto"}
                </button>
              </form>
            ) : null}
          </section>

          <section className="flex flex-col justify-between rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
            <div>
              <h2 className="text-base font-bold text-[#181816]">Respaldo y exportación</h2>
              <p className="mt-2 text-xs leading-6 text-[#5e5b52]">
                Descarga tus cuentas, movimientos, suscripciones, planes MSI, metas y presupuestos. En JSON todos los importes salen exactos en centavos; en CSV quedan listos para Excel o Google Sheets.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <a
                href="/api/export?format=json"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white transition hover:bg-[#0f493a]"
              >
                <FileJson aria-hidden="true" className="size-4" />
                Descargar JSON
              </a>
              <a
                href="/api/export?format=csv"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#d3cec2] bg-[#f7f6f2] px-4 text-xs font-semibold text-[#181816] transition hover:bg-[#eae6dc]"
              >
                <Download aria-hidden="true" className="size-4" />
                Descargar CSV
              </a>
            </div>
          </section>
        </div>
      </FadeInUp>

      {/* Monthly Close */}
      <FadeInUp delay={0.14}>
        <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#f0eee8] text-[#181816]">
                <Lock aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#181816]">Cierre de mes</h2>
                <p className="mt-0.5 max-w-xl text-xs leading-5 text-[#5e5b52]">
                  Cuando termines de revisar un mes, ciérralo aquí para guardar su resumen y evitar cambios accidentales.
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
                className="min-h-10 rounded-xl border border-[#d3cec2] bg-white px-3 text-sm text-[#181816] outline-none focus:border-[#155e4b]"
              />
              <button
                type="submit"
                disabled={closePending}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#181816] px-4 text-xs font-semibold text-white transition hover:bg-[#302f2b] disabled:opacity-60"
              >
                <Lock aria-hidden="true" className="size-3.5" />
                {closePending ? "Cerrando…" : "Cerrar mes"}
              </button>
            </form>
          </div>

          {closeState.message ? <p role="alert" className="mt-3 text-xs font-medium text-[#b4432c]">{closeState.message}</p> : null}

          {monthlyCloses.length > 0 ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {monthlyCloses.map((close) => (
                <article key={close.id} className="rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-sm font-bold text-[#181816]">
                      {close.periodKey} · v{close.version}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        close.status === "CLOSED"
                          ? "bg-[#eaf3ef] text-[#155e4b]"
                          : "bg-[#eae6dc] text-[#5e5b52]"
                      }`}
                    >
                      {close.status === "CLOSED" ? "Vigente" : "Sustituido"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#5e5b52]">
                    {close.operationCount} movimientos · {close.closedAt}
                  </p>
                  <div className="mt-3 space-y-1 text-xs">
                    <p className="flex justify-between text-[#5e5b52]">
                      <span>Ingresos:</span>
                      <span data-private-money="true" className="font-mono tabular-nums font-semibold text-[#155e4b]">{close.incomeFormatted}</span>
                    </p>
                    <p className="flex justify-between text-[#5e5b52]">
                      <span>Gasto neto:</span>
                      <span data-private-money="true" className="font-mono tabular-nums font-semibold text-[#b4432c]">{close.netConsumptionFormatted}</span>
                    </p>
                    <p className="flex justify-between text-[#5e5b52]">
                      <span>Pagos tarjeta:</span>
                      <span data-private-money="true" className="font-mono tabular-nums font-semibold text-[#2b4c7e]">{close.cardPaymentFormatted}</span>
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-xs text-[#858074]">
              Todavía no hay cierres registrados.
            </p>
          )}
        </section>
      </FadeInUp>
    </div>
  );
}

function GoalCard({ goal, contributeRequestId }: { goal: GoalDto; contributeRequestId: string }) {
  const [state, action, pending] = useActionState(contributeGoalAction, initialFormState);

  return (
    <article className="rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-[#181816]">{goal.name}</p>
          <p className="mt-0.5 text-xs text-[#5e5b52]">
            <span data-private-money="true" className="font-mono">{goal.contributedFormatted}</span> de{" "}
            <span data-private-money="true" className="font-mono">{goal.targetFormatted}</span>
          </p>
        </div>
        <span className="font-mono text-xs font-bold text-[#155e4b]">{goal.progressPercent}%</span>
      </div>

      <div className="mt-3">
        <AnimatedProgressBar percent={goal.progressPercent} color="#155e4b" className="h-2" />
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-[#5e5b52]">
        <span>Faltan: <strong data-private-money="true" className="font-mono text-[#181816]">{goal.remainingFormatted}</strong></span>
        {goal.targetDate ? <span>Meta: {goal.targetDate}</span> : null}
      </div>

      {goal.status !== "COMPLETED" ? (
        <form action={action} className="mt-3 flex items-center gap-2 border-t border-[#e5e1d8] pt-3">
          <input type="hidden" name="requestId" value={contributeRequestId} />
          <input type="hidden" name="goalId" value={goal.id} />
          <input
            name="amount"
            inputMode="decimal"
            required
            pattern="[0-9]+([.][0-9]+)?"
            placeholder="Abonar MXN"
            aria-label={`Abonar a ${goal.name}`}
            className="min-h-9 flex-1 rounded-lg border border-[#d3cec2] bg-white px-3 font-mono text-xs text-[#181816] outline-none focus:border-[#155e4b]"
          />
          <button
            type="submit"
            disabled={pending}
            className="min-h-9 rounded-lg bg-[#155e4b] px-3 text-xs font-semibold text-white hover:bg-[#0f493a] disabled:opacity-60"
          >
            {pending ? "…" : "Abonar"}
          </button>
        </form>
      ) : (
        <p className="mt-3 text-xs font-semibold text-[#155e4b]">Meta completada</p>
      )}

      {state.message ? <p role="alert" className="mt-2 text-xs text-[#b4432c]">{state.message}</p> : null}
    </article>
  );
}

const inputClass =
  "mt-1.5 min-h-10 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none transition placeholder:text-[#858074] focus:border-[#155e4b]";
