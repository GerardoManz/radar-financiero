"use client";

import {
  ArrowUpRight,
  ChevronDown,
  Clock,
  Coffee,
  Film,
  Flame,
  Fuel,
  Gauge,
  Minus,
  Music2,
  Plus,
  RotateCcw,
  Sparkles,
  Tv,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { BrandLogo, detectBrandKey, getBrandAccent } from "@/components/brand-logos";
import {
  AnimatedMoneyFlip,
  AnimatedProgressBar,
  EqualizerBars,
  FadeInUp,
  LiveRadarScanner,
  NeuralPulseDot,
  SpotlightCard,
} from "@/components/motion-primitives";
import type { RadarWorkspaceData } from "@/data/radar-insights";
import { decimalToMinor, formatMxn, minorFromJson } from "@/lib/money";
import { computeCostPerUse, computeLifeHoursLabel } from "@/lib/quick-capture";
import {
  computeSharePercent,
  projectAntHabitMinor,
  RADAR_CATEGORIES,
  RADAR_CATEGORY_META,
  summarizeRadarSelection,
  type RadarCategoryKey,
  type RadarItemDto,
} from "@/lib/radar-insights";

type FilterKey = "all" | RadarCategoryKey;
type SourceMode = "real" | "simulator";

const ANT_QUICK_HABITS = [
  { label: "Café diario", amount: "75.00", defaultFreq: 3 },
  { label: "OXXO / Botana", amount: "58.00", defaultFreq: 4 },
  { label: "Tacos / Antojos", amount: "85.00", defaultFreq: 3 },
  { label: "Refresco / Agua", amount: "26.00", defaultFreq: 5 },
  { label: "Uber Eats / Envío", amount: "65.00", defaultFreq: 2 },
  { label: "Uber / DiDi corto", amount: "95.00", defaultFreq: 2 },
  { label: "Estacionamiento", amount: "50.00", defaultFreq: 3 },
  { label: "Recarga / Cajero", amount: "45.00", defaultFreq: 2 },
] as const;

export function RadarExperience({ workspace }: { workspace: RadarWorkspaceData }) {
  const [sourceMode, setSourceMode] = useState<SourceMode>(workspace.hasRealItems ? "real" : "simulator");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [enabledReal, setEnabledReal] = useState<Set<string>>(
    () => new Set(workspace.realItems.filter((item) => item.activeByDefault).map((item) => item.id)),
  );
  const [enabledSim, setEnabledSim] = useState<Set<string>>(
    () => new Set(workspace.simulatorPresets.filter((item) => item.activeByDefault).map((item) => item.id)),
  );

  // Interactive ant-expense habit lab (strictly simulation, never mutates DB facts)
  const [habitLabel, setHabitLabel] = useState<string>("Café diario");
  const [habitAmount, setHabitAmount] = useState<string>("75.00");
  const [habitWeeklyCount, setHabitWeeklyCount] = useState<number>(3);

  // Interactive cost-per-use & life-hours calculator
  const [hourlyWage, setHourlyWage] = useState<string>("200.00");
  const [usagePreset, setUsagePreset] = useState<number>(12);
  const [selectedCostItemId, setSelectedCostItemId] = useState<string | null>(null);

  const items = sourceMode === "real" ? workspace.realItems : workspace.simulatorPresets;
  const enabledIds = sourceMode === "real" ? enabledReal : enabledSim;

  const summary = useMemo(() => summarizeRadarSelection(items, enabledIds), [items, enabledIds]);

  const filteredItems = useMemo(
    () => (filter === "all" ? items : items.filter((item) => item.category === filter)),
    [items, filter],
  );

  const habitProjection = useMemo(() => {
    const clean = habitAmount.trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(clean)) return null;
    try {
      const unitMinor = decimalToMinor(clean);
      return {
        unitMinor,
        ...projectAntHabitMinor(unitMinor, habitWeeklyCount),
      };
    } catch {
      return null;
    }
  }, [habitAmount, habitWeeklyCount]);

  const hourlyWageMinor = parseHourlyWageMinor(hourlyWage);

  const inspectedItem = useMemo(() => {
    const pool = items.filter((item) => item.category !== "ant");
    if (pool.length === 0) return items[0] ?? null;
    return pool.find((item) => item.id === selectedCostItemId) ?? pool[0];
  }, [items, selectedCostItemId]);

  const costPerUse = useMemo(() => {
    if (!inspectedItem) return null;
    return computeCostPerUse(minorFromJson(inspectedItem.monthlyMinor), usagePreset);
  }, [inspectedItem, usagePreset]);

  const annualLifeHours = useMemo(
    () => computeLifeHoursLabel(summary.activeAnnualMinor, hourlyWageMinor),
    [summary.activeAnnualMinor, hourlyWageMinor],
  );

  const savedLifeHours = useMemo(
    () => computeLifeHoursLabel(summary.pausedAnnualMinor, hourlyWageMinor),
    [summary.pausedAnnualMinor, hourlyWageMinor],
  );

  function toggleItem(id: string) {
    const setter = sourceMode === "real" ? setEnabledReal : setEnabledSim;
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function resetSelection() {
    if (sourceMode === "real") {
      setEnabledReal(new Set(workspace.realItems.filter((item) => item.activeByDefault).map((item) => item.id)));
    } else {
      setEnabledSim(new Set(workspace.simulatorPresets.filter((item) => item.activeByDefault).map((item) => item.id)));
    }
  }

  return (
    <div className="space-y-6 py-6 sm:space-y-8 sm:py-8">
      {/* Mode bar & Live Radar Scanner */}
      <FadeInUp>
        <div className="grid items-center gap-6 rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl lg:grid-cols-[1.2fr_0.8fr] sm:p-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
              <Zap aria-hidden="true" className="size-3" />
              {sourceMode === "real" ? "Datos privados verificados" : "Simulador interactivo MX"}
            </div>
            <p className="text-sm leading-6 text-zinc-300">
              {sourceMode === "real"
                ? `Analiza tus suscripciones y compras reales. Umbral de gasto hormiga: ${workspace.antThresholdFormatted}. Toca cualquier logo en el radar para filtrar.`
                : "Enciende o pausa plataformas de música, streaming, IA y hábitos hormiga para ver tu ahorro anual y horas de vida al instante sin alterar hechos reales."}
            </p>

            <div className="inline-flex rounded-2xl border border-white/10 bg-black/30 p-1">
              {(["real", "simulator"] as const).map((mode) => {
                const active = sourceMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setSourceMode(mode);
                      setExpandedId(null);
                    }}
                    className={`relative min-h-10 rounded-xl px-4 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 ${
                      active ? "text-emerald-950" : "text-zinc-300 hover:text-white"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="radar-source-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 28 }}
                        className="absolute inset-0 rounded-xl bg-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.35)]"
                      />
                    ) : null}
                    <span className="relative z-10">
                      {mode === "real" ? `Tus datos (${workspace.realItems.length})` : "Simulador MX"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mx-auto w-full max-w-[240px]">
            <LiveRadarScanner onSelectCategory={(cat) => setFilter((prev) => (prev === cat ? "all" : cat))} />
          </div>
        </div>
      </FadeInUp>

      {/* Animated KPI Strip with rolling flip numbers */}
      <FadeInUp delay={0.05}>
        <div className="grid gap-3 sm:grid-cols-3">
          <SpotlightCard
            accent="#34D399"
            className="rounded-3xl border border-white/10 bg-white/[0.045] p-5"
          >
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-400">
              Carga mensual activa
            </p>
            <p className="mt-3 text-2xl font-semibold text-white sm:text-3xl">
              <AnimatedMoneyFlip value={formatMxn(summary.activeMonthlyMinor)} />
            </p>
            <p className="mt-2 text-xs text-zinc-400">
              {summary.activeCount} {summary.activeCount === 1 ? "concepto encendido" : "conceptos encendidos"}
            </p>
          </SpotlightCard>

          <SpotlightCard
            accent="#8B5CF6"
            className="rounded-3xl border border-white/10 bg-white/[0.045] p-5"
          >
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-400">
              Impacto proyectado a 12 meses
            </p>
            <p className="mt-3 text-2xl font-semibold text-white sm:text-3xl">
              <AnimatedMoneyFlip value={formatMxn(summary.activeAnnualMinor)} />
            </p>
            <p className="mt-2 text-xs text-zinc-400">Cálculo exacto en centavos BigInt</p>
          </SpotlightCard>

          <SpotlightCard
            accent="#10B981"
            className={`rounded-3xl border p-5 transition ${
              summary.pausedMonthlyMinor > 0n
                ? "border-emerald-400/35 bg-emerald-400/[0.09]"
                : "border-white/10 bg-white/[0.045]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-emerald-300">
                Ahorro simulado al recortar
              </p>
              {summary.pausedCount > 0 ? (
                <button
                  type="button"
                  onClick={resetSelection}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-black/25 px-2 py-1 text-[11px] font-medium text-zinc-300 hover:text-white"
                >
                  <RotateCcw aria-hidden="true" className="size-3" />
                  Restaurar
                </button>
              ) : null}
            </div>
            <p className="mt-3 text-2xl font-semibold text-emerald-200 sm:text-3xl">
              <AnimatedMoneyFlip value={formatMxn(summary.pausedAnnualMinor)} />
            </p>
            <p className="mt-2 text-xs text-emerald-200/80">
              {formatMxn(summary.pausedMonthlyMinor)}/mes · {summary.pausedCount} pausados
            </p>
          </SpotlightCard>
        </div>
      </FadeInUp>

      {/* 5 Category Distribution Tiles */}
      <FadeInUp delay={0.1}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {RADAR_CATEGORIES.map((categoryKey) => {
            const meta = RADAR_CATEGORY_META[categoryKey];
            const stats = summary.byCategory[categoryKey];
            const selected = filter === categoryKey;
            const barColor =
              categoryKey === "music"
                ? "#34d399"
                : categoryKey === "streaming"
                  ? "#fb7185"
                  : categoryKey === "ai"
                    ? "#a78bfa"
                    : categoryKey === "essentials"
                      ? "#38bdf8"
                      : "#fbbf24";

            return (
              <motion.button
                key={categoryKey}
                type="button"
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setFilter((prev) => (prev === categoryKey ? "all" : categoryKey))}
                className={`group rounded-2xl border p-4 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 ${
                  selected
                    ? `${meta.accentBorder} ${meta.accentBg} shadow-lg shadow-black/25`
                    : "border-white/10 bg-white/[0.04] hover:border-white/20"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <CategoryIcon category={categoryKey} active={stats.activeCount > 0} color={barColor} />
                  <span className="font-mono text-xs font-semibold tabular-nums text-zinc-300">
                    {stats.sharePercent}%
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold text-white">{meta.shortLabel}</p>
                <p className="mt-0.5 font-mono text-xs font-medium tabular-nums text-zinc-300">
                  {formatMxn(stats.monthlyMinor)}/mes
                </p>
                <div className="mt-3">
                  <AnimatedProgressBar percent={stats.sharePercent} color={barColor} className="h-1.5" />
                </div>
              </motion.button>
            );
          })}
        </div>
      </FadeInUp>

      {/* Filter Tabs */}
      <FadeInUp delay={0.14}>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {([
            { key: "all", label: `Todo (${items.length})` },
            ...RADAR_CATEGORIES.map((key) => ({
              key,
              label: `${RADAR_CATEGORY_META[key].shortLabel} (${items.filter((item) => item.category === key).length})`,
            })),
          ] as Array<{ key: FilterKey; label: string }>).map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`relative min-h-10 shrink-0 rounded-full border px-4 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 ${
                  active ? "border-emerald-400/50 text-emerald-950" : "border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="radar-category-tab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-emerald-400"
                  />
                ) : null}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </FadeInUp>

      {/* Interactive Animated Platform & Ant-Expense Cards */}
      {filteredItems.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-3xl border border-dashed border-white/15 bg-white/[0.03] p-8 text-center"
        >
          <p className="text-base font-semibold text-white">
            Aún no hay registros en esta categoría
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-400">
            Registra una compra en Operaciones o cambia al modo Simulador MX para explorar plataformas de música, streaming, IA y gastos hormiga.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setSourceMode("simulator")}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300"
            >
              <Sparkles aria-hidden="true" className="size-4" />
              Abrir Simulador MX
            </button>
            <Link
              href="/app/operations"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Registrar operación real
            </Link>
          </div>
        </motion.div>
      ) : (
        <motion.div layout className="grid gap-3 sm:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item) => {
              const active = enabledIds.has(item.id);
              const expanded = expandedId === item.id;
              const shareOfActive = active
                ? computeSharePercent(minorFromJson(item.monthlyMinor), summary.activeMonthlyMinor)
                : 0;

              return (
                <RadarItemCard
                  key={item.id}
                  item={item}
                  active={active}
                  expanded={expanded}
                  sharePercent={shareOfActive}
                  onToggleActive={() => toggleItem(item.id)}
                  onToggleExpand={() => setExpandedId((prev) => (prev === item.id ? null : item.id))}
                />
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Interactive Ant-Expense Habit Simulator */}
      <FadeInUp delay={0.18}>
        <section
          aria-labelledby="ant-lab-heading"
          className="rounded-[2rem] border border-amber-400/20 bg-gradient-to-br from-amber-400/[0.08] via-white/[0.03] to-transparent p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <motion.span
                animate={{ rotate: [0, -8, 8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="grid size-11 shrink-0 place-items-center rounded-2xl border border-amber-400/30 bg-amber-400/15 text-amber-300"
              >
                <Flame aria-hidden="true" className="size-5" />
              </motion.span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
                  Laboratorio interactivo de gasto hormiga
                </p>
                <h2 id="ant-lab-heading" className="mt-1 text-xl font-semibold text-white">
                  Calcula cuánto cuesta un pequeño hábito al año
                </h2>
              </div>
            </div>
            <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1 text-xs text-amber-200">
              No altera tus saldos
            </span>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {ANT_QUICK_HABITS.map((preset) => {
              const selected = habitLabel === preset.label;
              return (
                <motion.button
                  key={preset.label}
                  type="button"
                  whileHover={{ y: -2, scale: 1.03 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => {
                    setHabitLabel(preset.label);
                    setHabitAmount(preset.amount);
                    setHabitWeeklyCount(preset.defaultFreq);
                  }}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-2xl border pl-1.5 pr-3.5 text-xs font-semibold transition ${
                    selected
                      ? "border-amber-300/70 bg-amber-300/20 text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.2)]"
                      : "border-white/10 bg-black/30 text-zinc-200 hover:border-amber-400/40"
                  }`}
                >
                  <BrandLogo name={preset.label} category="ant" size="sm" active={selected} />
                  <span>{preset.label} · ${preset.amount}</span>
                </motion.button>
              );
            })}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <label className="block text-xs font-medium text-zinc-300">
              Concepto del hábito
              <input
                value={habitLabel}
                onChange={(event) => setHabitLabel(event.target.value)}
                maxLength={60}
                className="mt-2 min-h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 text-sm text-white outline-none focus:border-amber-400/60"
              />
            </label>

            <label className="block text-xs font-medium text-zinc-300">
              Costo por vez (MXN)
              <input
                value={habitAmount}
                inputMode="decimal"
                onChange={(event) => setHabitAmount(event.target.value)}
                className="mt-2 min-h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 font-mono text-sm text-white outline-none focus:border-amber-400/60"
              />
            </label>

            <div>
              <p className="text-xs font-medium text-zinc-300">Veces por semana</p>
              <div className="mt-2 flex min-h-11 items-center justify-between rounded-xl border border-white/10 bg-black/30 px-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  aria-label="Disminuir frecuencia semanal"
                  onClick={() => setHabitWeeklyCount((value) => Math.max(0, value - 1))}
                  className="grid size-8 place-items-center rounded-lg bg-white/[0.06] text-zinc-200 hover:bg-white/15"
                >
                  <Minus aria-hidden="true" className="size-4" />
                </motion.button>
                <span className="font-mono text-base font-semibold tabular-nums text-amber-200">
                  {habitWeeklyCount}× / sem
                </span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  aria-label="Aumentar frecuencia semanal"
                  onClick={() => setHabitWeeklyCount((value) => Math.min(21, value + 1))}
                  className="grid size-8 place-items-center rounded-lg bg-white/[0.06] text-zinc-200 hover:bg-white/15"
                >
                  <Plus aria-hidden="true" className="size-4" />
                </motion.button>
              </div>
            </div>
          </div>

          {habitProjection ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
                <p className="text-xs text-zinc-400">Por semana</p>
                <p className="mt-1 text-lg font-semibold text-white">
                  <AnimatedMoneyFlip value={formatMxn(habitProjection.weeklyMinor)} />
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
                <p className="text-xs text-zinc-400">Promedio mensual</p>
                <p className="mt-1 text-lg font-semibold text-amber-200">
                  <AnimatedMoneyFlip value={formatMxn(habitProjection.monthlyMinor)} />
                </p>
              </div>
              <div className="rounded-2xl border border-amber-400/30 bg-amber-400/12 p-4">
                <p className="text-xs text-amber-200/80">Fuga anual acumulada</p>
                <p className="mt-1 text-lg font-semibold text-amber-100">
                  <AnimatedMoneyFlip value={formatMxn(habitProjection.annualMinor)} />
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-xs text-amber-200">Ingresa un importe decimal válido (ej. 75.00).</p>
          )}

          {habitProjection && habitProjection.unitMinor > 0n ? (
            <div className="mt-5">
              <Link
                href={`/app/operations?presetConcept=${encodeURIComponent(habitLabel.trim() || "Gasto hormiga")}&presetAmount=${encodeURIComponent(habitAmount.trim())}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-300 px-5 text-sm font-semibold text-amber-950 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
              >
                Registrar una compra real de {habitLabel || "gasto hormiga"}
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          ) : null}
        </section>
      </FadeInUp>

      {/* Interactive Cost-per-Use & Life-Hours Evaluator */}
      <FadeInUp delay={0.22}>
        <section
          aria-labelledby="life-hours-heading"
          className="grid gap-4 lg:grid-cols-2"
        >
          <div className="rounded-[2rem] border border-violet-400/20 bg-violet-400/[0.05] p-5 sm:p-6">
            <div className="flex items-center gap-2.5 text-violet-300">
              <Gauge aria-hidden="true" className="size-5" />
              <p className="text-xs font-semibold uppercase tracking-[0.16em]">Índice de aprovechamiento</p>
            </div>
            <h2 id="life-hours-heading" className="mt-2 text-lg font-semibold text-white">
              Costo real por cada vez que la usas
            </h2>

            {inspectedItem && costPerUse ? (
              <div className="mt-4 space-y-4">
                <label className="block text-xs font-medium text-zinc-300">
                  Evaluar plataforma
                  <select
                    value={inspectedItem.id}
                    onChange={(event) => setSelectedCostItemId(event.target.value)}
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 text-sm text-white outline-none focus:border-violet-400/60"
                  >
                    {items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.formattedMonthly}/mes)
                      </option>
                    ))}
                  </select>
                </label>

                <div>
                  <p className="text-xs text-zinc-400">¿Cuántas veces al mes la usas realmente?</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {[
                      { label: "Diario (30×)", value: 30 },
                      { label: "Frecuente (12×)", value: 12 },
                      { label: "Ocasional (4×)", value: 4 },
                      { label: "Casi nulo (2×)", value: 2 },
                    ].map((opt) => (
                      <motion.button
                        key={opt.value}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => setUsagePreset(opt.value)}
                        className={`min-h-9 rounded-xl border px-3 text-xs font-semibold transition ${
                          usagePreset === opt.value
                            ? "border-violet-300/60 bg-violet-400 text-violet-950"
                            : "border-white/10 bg-black/25 text-zinc-300 hover:border-violet-400/35"
                        }`}
                      >
                        {opt.label}
                      </motion.button>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-zinc-400">Costo por uso</span>
                    <span className="font-mono text-lg font-semibold tabular-nums text-white">
                      {costPerUse.costPerUseFormatted}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-violet-200">{costPerUse.advice}</p>
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-col justify-between rounded-[2rem] border border-emerald-400/20 bg-emerald-400/[0.05] p-5 sm:p-6">
            <div>
              <div className="flex items-center gap-2.5 text-emerald-300">
                <Clock aria-hidden="true" className="size-5" />
                <p className="text-xs font-semibold uppercase tracking-[0.16em]">Traductor a horas de vida</p>
              </div>
              <h3 className="mt-2 text-lg font-semibold text-white">
                ¿Cuántas horas de tu trabajo cuesta tu radar al año?
              </h3>

              <label className="mt-4 block text-xs font-medium text-zinc-300">
                Tu ingreso estimado por hora (MXN)
                <input
                  value={hourlyWage}
                  inputMode="decimal"
                  onChange={(event) => setHourlyWage(event.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 font-mono text-sm text-white outline-none focus:border-emerald-400/60"
                />
              </label>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                <p className="text-xs text-zinc-400">Radar activo al año</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">{annualLifeHours}</p>
                <p className="mt-1 text-[11px] text-zinc-500">{formatMxn(summary.activeAnnualMinor)}</p>
              </div>
              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/12 p-4">
                <p className="text-xs text-emerald-200/80">Horas recuperadas</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-200">{savedLifeHours}</p>
                <p className="mt-1 text-[11px] text-emerald-200/75">{formatMxn(summary.pausedAnnualMinor)} pausados</p>
              </div>
            </div>
          </div>
        </section>
      </FadeInUp>
    </div>
  );
}

function RadarItemCard({
  item,
  active,
  expanded,
  sharePercent,
  onToggleActive,
  onToggleExpand,
}: {
  item: RadarItemDto;
  active: boolean;
  expanded: boolean;
  sharePercent: number;
  onToggleActive: () => void;
  onToggleExpand: () => void;
}) {
  const meta = RADAR_CATEGORY_META[item.category];
  const brand = detectBrandKey(item.name, item.category);
  const brandAccent = getBrandAccent(brand);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: active ? 1 : 0.62, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
    >
      <SpotlightCard
        accent={brandAccent}
        active={active}
        className={`rounded-3xl border p-4 transition-colors sm:p-5 ${
          active
            ? "border-white/15 bg-white/[0.05] shadow-xl shadow-black/30"
            : "border-white/8 bg-white/[0.02]"
        }`}
      >
        {/* Brand-colored glowing top beam */}
        <motion.span
          aria-hidden="true"
          animate={{ opacity: active ? 0.95 : 0.15 }}
          className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px]"
          style={{ background: `linear-gradient(90deg, transparent, ${brandAccent}, transparent)` }}
        />

        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <BrandLogo name={item.name} category={item.category} size="md" active={active} />

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate font-semibold text-white">{item.name}</h3>
                {item.category === "music" ? (
                  <EqualizerBars active={active} color={brandAccent} />
                ) : item.category === "ai" ? (
                  <NeuralPulseDot active={active} color={brandAccent} />
                ) : (
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${meta.accentBorder} ${meta.accentBg} ${meta.accentText}`}>
                    {meta.shortLabel}
                  </span>
                )}
              </div>
              <p className="mt-1 truncate text-xs text-zinc-400">{item.subtitle}</p>
            </div>
          </div>

          {/* Interactive toggle switch */}
          <motion.button
            type="button"
            role="switch"
            aria-checked={active}
            aria-label={active ? `Pausar ${item.name} en la simulación` : `Activar ${item.name} en la simulación`}
            whileTap={{ scale: 0.88 }}
            onClick={onToggleActive}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 ${
              active ? "border-emerald-400/50 bg-emerald-400/25" : "border-white/15 bg-black/40"
            }`}
          >
            <motion.span
              layout
              transition={{ type: "spring", stiffness: 560, damping: 28 }}
              className="size-5 rounded-full shadow"
              style={{
                marginLeft: active ? "auto" : "0",
                backgroundColor: active ? brandAccent : "#71717a",
                boxShadow: active ? `0 0 12px ${brandAccent}` : undefined,
              }}
            />
          </motion.button>
        </div>

        {/* Price & share meter */}
        <div className="mt-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
              {item.frequency === "ANNUAL" ? "Equivalente mensual" : "Impacto mensual"}
            </p>
            <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-white">
              {item.formattedMonthly}
            </p>
          </div>

          <div className="text-right">
            <p className="text-[11px] text-zinc-500">Al año</p>
            <p className="font-mono text-xs font-medium tabular-nums text-zinc-300">
              {item.formattedAnnual}
            </p>
          </div>
        </div>

        <div className="mt-3">
          <AnimatedProgressBar percent={active ? Math.max(sharePercent, 4) : 0} color={brandAccent} className="h-1.5" />
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 text-xs">
          <span className="text-zinc-400">
            {active ? `${sharePercent}% del radar activo` : "Pausado en simulador"}
          </span>
          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={expanded}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 font-medium text-zinc-300 transition hover:bg-white/[0.06] hover:text-white"
          >
            Detalles
            <motion.span animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
              <ChevronDown aria-hidden="true" className="size-3.5" />
            </motion.span>
          </button>
        </div>

        <AnimatePresence initial={false}>
          {expanded ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-3 space-y-3 border-t border-white/10 pt-3 text-xs text-zinc-300">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-black/25 p-2.5">
                    <p className="text-[11px] text-zinc-500">Estado</p>
                    <p className="mt-0.5 font-medium text-zinc-100">{item.statusLabel}</p>
                  </div>
                  <div className="rounded-xl bg-black/25 p-2.5">
                    <p className="text-[11px] text-zinc-500">Etiqueta</p>
                    <p className="mt-0.5 font-medium text-zinc-100">{item.tag}</p>
                  </div>
                </div>
                {item.nextDate ? (
                  <p className="text-zinc-400">Fecha de referencia / próximo cargo: <span className="font-mono text-zinc-200">{item.nextDate}</span></p>
                ) : null}
                <Link
                  href={`/app/operations?presetConcept=${encodeURIComponent(item.name)}&presetAmount=${encodeURIComponent(item.decimalAmount)}`}
                  className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-3 font-semibold text-white transition hover:bg-white/12"
                >
                  Registrar cargo real en Operaciones
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </SpotlightCard>
    </motion.div>
  );
}

function CategoryIcon({
  category,
  active,
  color,
}: {
  category: RadarCategoryKey;
  active: boolean;
  color: string;
}) {
  if (category === "music") {
    return active ? <EqualizerBars active color={color} /> : <Music2 aria-hidden="true" className="size-5 text-zinc-500" />;
  }
  if (category === "streaming") {
    return (
      <motion.span
        animate={active ? { scale: [1, 1.08, 1] } : { scale: 1 }}
        transition={active ? { duration: 2.8, repeat: Infinity, ease: "easeInOut" } : undefined}
        style={{ color: active ? color : "#71717a" }}
      >
        {active ? <Film aria-hidden="true" className="size-5" /> : <Tv aria-hidden="true" className="size-5" />}
      </motion.span>
    );
  }
  if (category === "ai") {
    return (
      <span className="flex items-center gap-1.5" style={{ color: active ? color : "#71717a" }}>
        <Sparkles aria-hidden="true" className="size-4" />
        <NeuralPulseDot active={active} color={color} />
      </span>
    );
  }
  if (category === "essentials") {
    return (
      <motion.span
        animate={active ? { scale: [1, 1.08, 1] } : { scale: 1 }}
        transition={active ? { duration: 2.5, repeat: Infinity, ease: "easeInOut" } : undefined}
        style={{ color: active ? color : "#71717a" }}
      >
        <Fuel aria-hidden="true" className="size-5" />
      </motion.span>
    );
  }
  return (
    <motion.span
      animate={active ? { y: [0, -1.5, 0] } : { y: 0 }}
      transition={active ? { duration: 2.2, repeat: Infinity, ease: "easeInOut" } : undefined}
      style={{ color: active ? color : "#71717a" }}
    >
      <Coffee aria-hidden="true" className="size-5" />
    </motion.span>
  );
}

function parseHourlyWageMinor(value: string): bigint {
  const clean = value.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(clean)) return 0n;
  try {
    return decimalToMinor(clean);
  } catch {
    return 0n;
  }
}
