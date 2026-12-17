"use client";

import {
  ArrowUpRight,
  ChevronDown,
  Clock,
  Coffee,
  Film,
  Fuel,
  Gauge,
  Music2,
  RotateCcw,
  Sparkles,
  Tv,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { BrandLogo, detectBrandKey, getBrandAccent } from "@/components/brand-logos";
import { useLocale } from "@/components/locale-provider";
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
  RADAR_CATEGORIES,
  RADAR_CATEGORY_META,
  summarizeRadarSelection,
  type RadarCategoryKey,
  type RadarItemDto,
} from "@/lib/radar-insights";

type FilterKey = "all" | RadarCategoryKey;
type SourceMode = "real" | "simulator";

export function RadarExperience({ workspace }: { workspace: RadarWorkspaceData }) {
  const { dict } = useLocale();
  const [sourceMode, setSourceMode] = useState<SourceMode>(workspace.hasRealItems ? "real" : "simulator");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [enabledReal, setEnabledReal] = useState<Set<string>>(
    () => new Set(workspace.realItems.filter((item) => item.activeByDefault).map((item) => item.id)),
  );
  const [enabledSim, setEnabledSim] = useState<Set<string>>(
    () => new Set(workspace.simulatorPresets.filter((item) => item.activeByDefault).map((item) => item.id)),
  );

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
    <div className="space-y-6">
      {/* Mode bar & Quick Category Selector */}
      <FadeInUp>
        <div className="space-y-4 rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#eaf3ef] px-3 py-1 text-xs font-semibold text-[#155e4b]">
                <Zap aria-hidden="true" className="size-3.5" />
                {sourceMode === "real" ? dict.radarUi.realBadge : dict.radarUi.simBadge}
              </div>
              <p className="text-sm leading-6 text-[#5e5b52]">
                {sourceMode === "real"
                  ? `${dict.radarUi.realDescPrefix} ${workspace.antThresholdFormatted}.`
                  : dict.radarUi.simDesc}
              </p>
            </div>

            <div className="inline-flex shrink-0 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-1">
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
                    className={`min-h-9 rounded-lg px-4 text-xs font-semibold transition ${
                      active
                        ? "bg-[#155e4b] text-white"
                        : "text-[#5e5b52] hover:text-[#181816]"
                    }`}
                  >
                    {mode === "real" ? `${dict.radarUi.yourDataTab} (${workspace.realItems.length})` : dict.radarUi.simTab}
                  </button>
                );
              })}
            </div>
          </div>

          <LiveRadarScanner onSelectCategory={(cat) => setFilter((prev) => (prev === cat ? "all" : cat))} />
        </div>
      </FadeInUp>

      {/* KPI Strip */}
      <FadeInUp delay={0.04}>
        <div className="grid gap-3.5 sm:grid-cols-3">
          <SpotlightCard className="p-5">
            <p className="text-xs font-medium text-[#5e5b52]">{dict.radarUi.activeMonthly}</p>
            <p data-private-money="true" className="mt-2 text-2xl font-bold text-[#181816]">
              <AnimatedMoneyFlip value={formatMxn(summary.activeMonthlyMinor)} />
            </p>
            <p className="mt-1.5 text-xs text-[#5e5b52]">
              {summary.activeCount} {summary.activeCount === 1 ? dict.radarUi.activeItemSingular : dict.radarUi.activeItemPlural}
            </p>
          </SpotlightCard>

          <SpotlightCard className="p-5">
            <p className="text-xs font-medium text-[#5e5b52]">{dict.radarUi.projected12m}</p>
            <p data-private-money="true" className="mt-2 text-2xl font-bold text-[#181816]">
              <AnimatedMoneyFlip value={formatMxn(summary.activeAnnualMinor)} />
            </p>
            <p className="mt-1.5 text-xs text-[#5e5b52]">{dict.radarUi.annualizedNote}</p>
          </SpotlightCard>

          <SpotlightCard
            className={`p-5 ${
              summary.pausedMonthlyMinor > 0n
                ? "border-[#c7dfd4] bg-[#eaf3ef]/60"
                : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#155e4b]">{dict.radarUi.savingsIfPaused}</p>
              {summary.pausedCount > 0 ? (
                <button
                  type="button"
                  onClick={resetSelection}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#c7dfd4] bg-white px-2 py-1 text-[11px] font-medium text-[#155e4b] hover:bg-[#eaf3ef]"
                >
                  <RotateCcw aria-hidden="true" className="size-3" />
                  {dict.radarUi.restore}
                </button>
              ) : null}
            </div>
            <p data-private-money="true" className="mt-2 text-2xl font-bold text-[#155e4b]">
              <AnimatedMoneyFlip value={formatMxn(summary.pausedAnnualMinor)} />
            </p>
            <p className="mt-1.5 text-xs text-[#2c5347]">
              <span data-private-money="true" className="font-mono">{formatMxn(summary.pausedMonthlyMinor)}</span>{dict.antPanel.perMonthSuffix} · {summary.pausedCount} {dict.radarUi.pausedSuffix}
            </p>
          </SpotlightCard>
        </div>
      </FadeInUp>

      {/* 5 Category Distribution Tiles */}
      <FadeInUp delay={0.06}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {RADAR_CATEGORIES.map((categoryKey) => {
            const meta = RADAR_CATEGORY_META[categoryKey];
            const stats = summary.byCategory[categoryKey];
            const selected = filter === categoryKey;
            const barColor =
              categoryKey === "music"
                ? "#155e4b"
                : categoryKey === "streaming"
                  ? "#b4432c"
                  : categoryKey === "ai"
                    ? "#2b4c7e"
                    : categoryKey === "essentials"
                      ? "#285e61"
                      : "#9a6700";

            return (
              <button
                key={categoryKey}
                type="button"
                onClick={() => setFilter((prev) => (prev === categoryKey ? "all" : categoryKey))}
                className={`rounded-2xl border p-4 text-left transition ${
                  selected
                    ? `${meta.accentBorder} ${meta.accentBg}`
                    : "border-[#e5e1d8] bg-white hover:border-[#d3cec2]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <CategoryIcon category={categoryKey} active={stats.activeCount > 0} color={barColor} />
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#5e5b52]">
                    {stats.sharePercent}%
                  </span>
                </div>
                <p className="mt-3 text-sm font-bold text-[#181816]">{dict.radarUi.categories[categoryKey]}</p>
                <p data-private-money="true" className="mt-0.5 font-mono text-xs font-medium tabular-nums text-[#5e5b52]">
                  {formatMxn(stats.monthlyMinor)}{dict.antPanel.perMonthSuffix}
                </p>
                <div className="mt-3">
                  <AnimatedProgressBar percent={stats.sharePercent} color={barColor} className="h-1.5" />
                </div>
              </button>
            );
          })}
        </div>
      </FadeInUp>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {([
          { key: "all", label: `${dict.radarUi.allTab} (${items.length})` },
          ...RADAR_CATEGORIES.map((key) => ({
            key,
            label: `${dict.radarUi.categories[key]} (${items.filter((item) => item.category === key).length})`,
          })),
        ] as Array<{ key: FilterKey; label: string }>).map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`min-h-9 shrink-0 rounded-xl border px-3.5 text-xs font-semibold transition ${
                active
                  ? "border-[#181816] bg-[#181816] text-white"
                  : "border-[#e5e1d8] bg-white text-[#5e5b52] hover:text-[#181816]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Platform & Ant-Expense Cards */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d3cec2] bg-white p-8 text-center">
          <p className="text-base font-semibold text-[#181816]">{dict.radarUi.emptyTitle}</p>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-[#5e5b52]">
            {dict.radarUi.emptyDesc}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setSourceMode("simulator")}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white hover:bg-[#0f493a]"
            >
              <Sparkles aria-hidden="true" className="size-4" />
              {dict.radarUi.openSimulator}
            </button>
            <Link
              href="/app/operations"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#d3cec2] bg-white px-4 text-xs font-semibold text-[#181816] hover:bg-[#f0eee8]"
            >
              {dict.radarUi.recordReal}
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2">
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
        </div>
      )}

      {/* Cost-per-Use & Life-Hours Evaluator */}
      <section aria-labelledby="life-hours-heading" className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
          <div className="flex items-center gap-2 text-[#2b4c7e]">
            <Gauge aria-hidden="true" className="size-4" />
            <h2 id="life-hours-heading" className="text-base font-bold text-[#181816]">
              {dict.radarUi.costPerUseTitle}
            </h2>
          </div>

          {inspectedItem && costPerUse ? (
            <div className="mt-4 space-y-4">
              <label className="block text-xs font-semibold text-[#181816]">
                {dict.radarUi.chooseService}
                <select
                  value={inspectedItem.id}
                  onChange={(event) => setSelectedCostItemId(event.target.value)}
                  className="mt-1.5 min-h-10 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none focus:border-[#2b4c7e]"
                >
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.formattedMonthly}{dict.antPanel.perMonthSuffix})
                    </option>
                  ))}
                </select>
              </label>

              <div>
                <p className="text-xs text-[#5e5b52]">{dict.radarUi.usageQuestion}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[
                    { label: dict.radarUi.usageDaily, value: 30 },
                    { label: dict.radarUi.usageFrequent, value: 12 },
                    { label: dict.radarUi.usageOccasional, value: 4 },
                    { label: dict.radarUi.usageRare, value: 2 },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setUsagePreset(opt.value)}
                      className={`min-h-9 rounded-lg border px-3 text-xs font-semibold transition ${
                        usagePreset === opt.value
                          ? "border-[#2b4c7e] bg-[#2b4c7e] text-white"
                          : "border-[#e5e1d8] bg-[#f7f6f2] text-[#5e5b52] hover:text-[#181816]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[#5e5b52]">{dict.radarUi.costPerUseLabel}</span>
                  <span data-private-money="true" className="font-mono text-lg font-bold tabular-nums text-[#181816]">
                    {costPerUse.costPerUseFormatted}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-[#2b4c7e]">{costPerUse.advice}</p>
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
          <div>
            <div className="flex items-center gap-2 text-[#155e4b]">
              <Clock aria-hidden="true" className="size-4" />
              <h3 className="text-base font-bold text-[#181816]">{dict.radarUi.lifeHoursTitle}</h3>
            </div>
            <p className="mt-1 text-xs text-[#5e5b52]">
              {dict.radarUi.lifeHoursDesc}
            </p>

            <label className="mt-4 block text-xs font-semibold text-[#181816]">
              {dict.radarUi.hourlyWageLabel}
              <input
                value={hourlyWage}
                inputMode="decimal"
                onChange={(event) => setHourlyWage(event.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 font-mono text-sm text-[#181816] outline-none focus:border-[#155e4b]"
              />
            </label>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-4">
              <p className="text-xs text-[#5e5b52]">{dict.radarUi.hoursPerYear}</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181816]">{annualLifeHours}</p>
              <p data-private-money="true" className="mt-1 font-mono text-[11px] text-[#5e5b52]">{formatMxn(summary.activeAnnualMinor)}</p>
            </div>
            <div className="rounded-xl border border-[#c7dfd4] bg-[#eaf3ef] p-4">
              <p className="text-xs text-[#155e4b]">{dict.radarUi.hoursSaved}</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#155e4b]">{savedLifeHours}</p>
              <p data-private-money="true" className="mt-1 font-mono text-[11px] text-[#2c5347]">{formatMxn(summary.pausedAnnualMinor)} {dict.radarUi.pausedLabel}</p>
            </div>
          </div>
        </div>
      </section>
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
  const { dict } = useLocale();
  const meta = RADAR_CATEGORY_META[item.category];
  const brand = detectBrandKey(item.name, item.category);
  const brandAccent = getBrandAccent(brand);

  return (
    <SpotlightCard
      accent={brandAccent}
      active={active}
      className={`p-4 sm:p-5 ${active ? "bg-white" : "bg-[#f7f6f2] opacity-70"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <BrandLogo name={item.name} category={item.category} size="md" active={active} />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-bold text-[#181816]">{item.name}</h3>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.accentBorder} ${meta.accentBg} ${meta.accentText}`}>
                {dict.radarUi.categories[item.category]}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-[#5e5b52]">{item.subtitle}</p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={active}
          aria-label={active ? `Pausar ${item.name} en la simulación` : `Activar ${item.name} en la simulación`}
          onClick={onToggleActive}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b] ${
            active ? "border-[#155e4b] bg-[#155e4b]" : "border-[#d3cec2] bg-[#e5e1d8]"
          }`}
        >
          <span
            className="size-4 rounded-full bg-white shadow transition-transform"
            style={{ transform: active ? "translateX(20px)" : "translateX(0px)" }}
          />
        </button>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] text-[#5e5b52]">
            {item.frequency === "MONTHLY" || item.frequency === "ONE_TIME"
              ? dict.radarUi.monthlyCost
              : dict.radarUi.monthlyEquivalent}
          </p>
          <p data-private-money="true" className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#181816]">
            {item.formattedMonthly}
          </p>
        </div>

        <div className="text-right">
          <p className="text-[11px] text-[#5e5b52]">{dict.radarUi.perYear}</p>
          <p data-private-money="true" className="font-mono text-xs font-semibold tabular-nums text-[#5e5b52]">
            {item.formattedAnnual}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <AnimatedProgressBar percent={active ? Math.max(sharePercent, 4) : 0} color="#155e4b" className="h-1.5" />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-xs">
        <span className="text-[#5e5b52]">
          {active ? `${sharePercent}${dict.radarUi.ofActiveTotal}` : dict.radarUi.pausedInSim}
        </span>
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={expanded}
          className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 font-medium text-[#5e5b52] hover:bg-[#f0eee8] hover:text-[#181816]"
        >
          {dict.radarUi.details}
          <motion.span animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.18 }}>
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
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mt-3 space-y-3 border-t border-[#e5e1d8] pt-3 text-xs text-[#5e5b52]">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-[#f7f6f2] p-2.5">
                  <p className="text-[11px] text-[#858074]">{dict.radarUi.statusLabel}</p>
                  <p className="mt-0.5 font-semibold text-[#181816]">{item.statusLabel}</p>
                </div>
                <div className="rounded-lg bg-[#f7f6f2] p-2.5">
                  <p className="text-[11px] text-[#858074]">{dict.radarUi.tagLabel}</p>
                  <p className="mt-0.5 font-semibold text-[#181816]">{item.tag}</p>
                </div>
              </div>
              {item.nextDate ? (
                <p>{dict.radarUi.nextCharge} <span className="font-mono font-semibold text-[#181816]">{item.nextDate}</span></p>
              ) : null}
              <Link
                href={`/app/operations?presetConcept=${encodeURIComponent(item.name)}&presetAmount=${encodeURIComponent(item.decimalAmount)}`}
                className="inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-xl border border-[#d3cec2] bg-[#f7f6f2] px-3 font-semibold text-[#181816] transition hover:bg-[#eae6dc]"
              >
                {dict.radarUi.recordInActivity}
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </SpotlightCard>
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
