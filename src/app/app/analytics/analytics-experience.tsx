"use client";

import {
  AlertTriangle,
  CalendarCheck2,
  CheckCircle2,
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
  AnimatedMoneyFlip,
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
import { BUDGET_SCOPE_OPTIONS } from "@/lib/planning";

import {
  contributeGoalAction,
  createBudgetAction,
  createGoalAction,
  createMonthlyCloseAction,
} from "./actions";
import { CategoryDonutChart, MonthlyPerspectiveChart, OxygenCurveChart } from "./analytics-charts";

export type AnalyticsSectionMode = "charts" | "forecast" | "goals";

export function AnalyticsExperience({
  section,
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
  section: AnalyticsSectionMode;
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

  if (section === "charts") {
    const perspectiveCards = [
      {
        title: "Flujo en efectivo y banco",
        value: analytics.perspectives.netCashFlowFormatted,
        note: "Efectivo, débito, ahorro e inversión",
        icon: Wallet,
        valueClass: "text-[#155e4b]",
        badgeClass: "bg-[#eaf3ef] text-[#155e4b]",
      },
      {
        title: "Gasto neto",
        value: analytics.perspectives.recognizedConsumptionFormatted,
        note: "Compras reales menos devoluciones",
        icon: ShoppingBag,
        valueClass: "text-[#b4432c]",
        badgeClass: "bg-[#fdf1ee] text-[#b4432c]",
      },
      {
        title: "Deuda en tarjetas",
        value: analytics.perspectives.creditDebtFormatted,
        note: "Saldo por pagar en crédito",
        icon: CreditCard,
        valueClass: "text-[#2b4c7e]",
        badgeClass: "bg-[#eef3fa] text-[#2b4c7e]",
      },
      {
        title: "Ingresos acumulados",
        value: analytics.perspectives.totalIncomeFormatted,
        note: "Entradas registradas en tu historial",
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
                  <AnimatedMoneyFlip value={value} />
                </p>
                <p className="mt-1.5 text-[11px] leading-4 text-[#858074]">{note}</p>
              </article>
            </StaggerItem>
          ))}
        </StaggerGrid>

        {/* Full-width Spacious Dynamic Monthly Chart */}
        <FadeInUp delay={0.04}>
          <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-[#181816]">Comparativo mensual: Ingresos vs. Gastos</h2>
              <p className="mt-0.5 text-xs text-[#5e5b52]">
                Cambia entre barras o curva de tendencia y toca cualquier mes para ver su desglose exacto.
              </p>
            </div>
            <div className="mt-5">
              <MonthlyPerspectiveChart series={analytics.monthlySeries} />
            </div>
          </section>
        </FadeInUp>

        {/* Full-width Spacious Interactive Donut + Category Ranking */}
        <FadeInUp delay={0.08}>
          <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-[#181816]">¿En qué categorías se va tu dinero?</h2>
              <p className="mt-0.5 text-xs text-[#5e5b52]">
                Toca cualquier rubro de la lista o del anillo para inspeccionar su monto y porcentaje.
              </p>
            </div>
            <div className="mt-5">
              <CategoryDonutChart breakdown={analytics.categoryBreakdown} />
            </div>
          </section>
        </FadeInUp>
      </div>
    );
  }

  if (section === "forecast") {
    return (
      <div className="space-y-6">
        <FadeInUp>
          <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-[#155e4b]">
                <span className="grid size-9 place-items-center rounded-xl bg-[#eaf3ef]">
                  <Wind aria-hidden="true" className="size-4" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-[#181816]">Tu dinero libre en los próximos 6 meses</h2>
                  <p className="text-xs text-[#5e5b52]">
                    Calcula cuánto te queda libre después de cuotas MSI y pagos fijos (semanales, quincenales, mensuales o bimestrales).
                  </p>
                </div>
              </div>
              <span data-private-money="true" className="rounded-xl bg-[#f7f6f2] px-3 py-1.5 font-mono text-xs font-semibold text-[#181816]">
                Ingreso mensual estimado: {oxygen.estimatedMonthlyIncomeFormatted}
              </span>
            </div>
            <div className="mt-5">
              <OxygenCurveChart curve={oxygen.curve} />
            </div>
          </section>
        </FadeInUp>

        <FadeInUp delay={0.05}>
          <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-[#fef8e7] text-[#9a6700]">
                <CalendarCheck2 aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-[#181816]">Semáforo de tarjetas: ¿conviene comprar hoy?</h2>
                <p className="text-xs text-[#5e5b52]">
                  Según el día de corte de cada tarjeta, te avisa si hoy tienes más días para pagar o si conviene esperar unos días.
                </p>
              </div>
            </div>

            {oxygen.cardAdvices.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-[#d3cec2] bg-[#f7f6f2] p-6 text-center text-xs text-[#5e5b52]">
                Agrega una tarjeta de crédito en <strong>Cartera → Tarjetas y MSI</strong> con su día de corte y día de pago para activar este semáforo.
              </div>
            ) : (
              <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                {oxygen.cardAdvices.map((card) => (
                  <article
                    key={card.accountId}
                    className={`rounded-2xl border p-4 ${
                      card.waitRecommended
                        ? "border-[#ebd9a7] bg-[#fef8e7]"
                        : "border-[#c7dfd4] bg-[#eaf3ef]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#181816]">
                        {card.accountName}{card.lastFour ? ` · •••• ${card.lastFour}` : ""}
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          card.waitRecommended
                            ? "bg-[#9a6700] text-white"
                            : "bg-[#155e4b] text-white"
                        }`}
                      >
                        {card.waitRecommended ? "Conviene esperar" : "Buen momento"}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-[#181816]">{card.recommendation}</p>
                    <div className="mt-3 flex flex-wrap gap-3 border-t border-black/8 pt-2.5 text-[11px] font-medium text-[#5e5b52]">
                      <span>Corte: día {card.statementDay} ({card.nextCutoffDate})</span>
                      <span>Pago si compras hoy: {card.paymentDateIfBoughtToday}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </FadeInUp>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Goals */}
      <FadeInUp>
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
      <FadeInUp delay={0.05}>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#181816]">Presupuestos mensuales</h2>
                <p className="text-xs text-[#5e5b52]">
                  Cruce en vivo contra tu gasto neto del mes (aviso al 80% y alerta al 100%)
                </p>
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
              <div className="mt-4 space-y-3">
                {budgets.map((budget) => {
                  const barColor =
                    budget.alertLevel === "exceeded"
                      ? "#b4432c"
                      : budget.alertLevel === "warning"
                        ? "#9a6700"
                        : "#155e4b";

                  const cardTone =
                    budget.alertLevel === "exceeded"
                      ? "border-[#f0cfc7] bg-[#fdf1ee]"
                      : budget.alertLevel === "warning"
                        ? "border-[#ebd9a7] bg-[#fef8e7]"
                        : "border-[#e5e1d8] bg-[#f7f6f2]";

                  const badgeTone =
                    budget.alertLevel === "exceeded"
                      ? "bg-[#b4432c] text-white"
                      : budget.alertLevel === "warning"
                        ? "bg-[#9a6700] text-white"
                        : "bg-[#eaf3ef] text-[#155e4b]";

                  const statusLabel =
                    budget.alertLevel === "exceeded"
                      ? budget.exceededByFormatted
                        ? `Excedido · ${budget.usagePercent}%`
                        : "Tope alcanzado · 100%"
                      : budget.alertLevel === "warning"
                        ? `Cerca del tope · ${budget.usagePercent}%`
                        : `En orden · ${budget.usagePercent}%`;

                  return (
                    <article key={budget.id} className={`rounded-xl border p-4 ${cardTone}`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#181816]">{budget.name}</p>
                          <p className="mt-0.5 text-[11px] font-medium text-[#5e5b52]">
                            {budget.scopeLabel} · Mes {budget.periodKey}
                          </p>
                        </div>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeTone}`}>
                          {budget.alertLevel === "safe" ? (
                            <CheckCircle2 aria-hidden="true" className="size-3" />
                          ) : (
                            <AlertTriangle aria-hidden="true" className="size-3" />
                          )}
                          {statusLabel}
                        </span>
                      </div>

                      <div className="mt-3">
                        <AnimatedProgressBar percent={budget.barPercent} color={barColor} className="h-2" />
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5e5b52]">
                        <span>
                          Gastado:{" "}
                          <strong data-private-money="true" className="font-mono text-[#181816]">
                            {budget.spentFormatted}
                          </strong>{" "}
                          de{" "}
                          <span data-private-money="true" className="font-mono font-semibold text-[#181816]">
                            {budget.limitFormatted}
                          </span>
                        </span>
                        {budget.exceededByFormatted ? (
                          <span className="font-semibold text-[#b4432c]">
                            Excedido por{" "}
                            <strong data-private-money="true" className="font-mono">
                              {budget.exceededByFormatted}
                            </strong>
                          </span>
                        ) : (
                          <span>
                            Disponible:{" "}
                            <strong data-private-money="true" className="font-mono text-[#155e4b]">
                              {budget.remainingFormatted}
                            </strong>
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : null}

            {showBudgetForm ? (
              <form action={budgetAction} className="mt-4 space-y-3 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-4">
                <input type="hidden" name="requestId" value={budgetRequestId} />
                <label className="block text-xs font-semibold text-[#181816]">
                  Nombre de tu presupuesto
                  <input name="name" required minLength={2} maxLength={80} placeholder="Ej. Despensa y comidas o Tope mensual" className={inputClass} />
                </label>
                <label className="block text-xs font-semibold text-[#181816]">
                  ¿Qué gasto vigila este tope?
                  <select name="categorySlug" defaultValue="" className={inputClass}>
                    {BUDGET_SCOPE_OPTIONS.map((option) => (
                      <option key={option.slug || "all"} value={option.slug}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-[#181816]">
                    Tope mensual (MXN)
                    <input name="limitAmount" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" placeholder="3500.00" className={inputClass} />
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
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white hover:bg-[#0f493a] disabled:opacity-60"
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
                Descarga todas tus cuentas, movimientos, suscripciones, planes MSI, metas y presupuestos listos para Excel / Google Sheets (CSV) o respaldo completo (JSON).
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <a
                href="/api/export?format=csv"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white transition hover:bg-[#0f493a]"
              >
                <Download aria-hidden="true" className="size-4" />
                Descargar para Excel (CSV)
              </a>
              <a
                href="/api/export?format=json"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#d3cec2] bg-[#f7f6f2] px-4 text-xs font-semibold text-[#181816] transition hover:bg-[#eae6dc]"
              >
                <FileJson aria-hidden="true" className="size-4" />
                Respaldo JSON
              </a>
            </div>
          </section>
        </div>
      </FadeInUp>

      {/* Monthly Close */}
      <FadeInUp delay={0.08}>
        <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#f0eee8] text-[#181816]">
                <Lock aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#181816]">Cierre de mes</h2>
                <p className="mt-0.5 max-w-xl text-xs leading-5 text-[#5e5b52]">
                  Cuando termines de revisar un mes, ciérralo aquí para guardar su fotografía fija y evitar cambios accidentales.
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
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white transition hover:bg-[#0f493a] disabled:opacity-60"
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
                      <span data-private-money="true" className="font-mono font-semibold tabular-nums text-[#155e4b]">{close.incomeFormatted}</span>
                    </p>
                    <p className="flex justify-between text-[#5e5b52]">
                      <span>Gasto neto:</span>
                      <span data-private-money="true" className="font-mono font-semibold tabular-nums text-[#b4432c]">{close.netConsumptionFormatted}</span>
                    </p>
                    <p className="flex justify-between text-[#5e5b52]">
                      <span>Pagos tarjeta:</span>
                      <span data-private-money="true" className="font-mono font-semibold tabular-nums text-[#2b4c7e]">{close.cardPaymentFormatted}</span>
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
