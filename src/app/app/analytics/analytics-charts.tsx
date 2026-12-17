"use client";

import * as echarts from "echarts";
import { BarChart3, Eye, Sparkles, Table2, TrendingUp } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

import { useLocale } from "@/components/locale-provider";
import { AnimatedMoneyFlip, AnimatedProgressBar } from "@/components/motion-primitives";
import { useThemePreference } from "@/components/theme-mode";
import type { CategoryBreakdownPoint, MonthlyPerspectivePoint } from "@/data/analytics";
import type { OxygenMonthDto } from "@/lib/oxygen-forecast";

const MONTH_SHORT_ES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

const MONTH_LONG_ES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const MONTH_SHORT_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const MONTH_LONG_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function formatMonthShort(ym: string, locale: string = "es-MX"): string {
  const [year, monthStr] = ym.split("-");
  const idx = Number(monthStr) - 1;
  if (!year || Number.isNaN(idx) || idx < 0 || idx > 11) return ym;
  const list = locale === "en-MX" ? MONTH_SHORT_EN : MONTH_SHORT_ES;
  return `${list[idx]} ${year.slice(2)}`;
}

function formatMonthLong(ym: string, locale: string = "es-MX"): string {
  const [year, monthStr] = ym.split("-");
  const idx = Number(monthStr) - 1;
  if (!year || Number.isNaN(idx) || idx < 0 || idx > 11) return ym;
  const list = locale === "en-MX" ? MONTH_LONG_EN : MONTH_LONG_ES;
  return `${list[idx]} ${year}`;
}

function formatAxisMxn(value: number): string {
  if (value === 0) return "$0";
  if (Math.abs(value) >= 1000) {
    const k = value / 1000;
    return `$${Number.isInteger(k) ? k.toFixed(0) : k.toFixed(1)}k`;
  }
  return `$${value}`;
}

function formatNumberMxn(num: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

const DEMO_MONTHLY_SERIES: MonthlyPerspectivePoint[] = [
  {
    month: "2026-09",
    incomeDecimal: "18500.00",
    consumptionDecimal: "12400.00",
    cardPaymentDecimal: "3200.00",
    incomeFormatted: "$18,500.00",
    consumptionFormatted: "$12,400.00",
    cardPaymentFormatted: "$3,200.00",
  },
  {
    month: "2026-10",
    incomeDecimal: "19200.00",
    consumptionDecimal: "13950.00",
    cardPaymentDecimal: "3800.00",
    incomeFormatted: "$19,200.00",
    consumptionFormatted: "$13,950.00",
    cardPaymentFormatted: "$3,800.00",
  },
  {
    month: "2026-11",
    incomeDecimal: "21000.00",
    consumptionDecimal: "11800.00",
    cardPaymentDecimal: "4100.00",
    incomeFormatted: "$21,000.00",
    consumptionFormatted: "$11,800.00",
    cardPaymentFormatted: "$4,100.00",
  },
  {
    month: "2026-12",
    incomeDecimal: "24500.00",
    consumptionDecimal: "13100.00",
    cardPaymentDecimal: "3600.00",
    incomeFormatted: "$24,500.00",
    consumptionFormatted: "$13,100.00",
    cardPaymentFormatted: "$3,600.00",
  },
];

const DEMO_CATEGORY_BREAKDOWN: CategoryBreakdownPoint[] = [
  { name: "Alimentos y despensa", decimalAmount: "4850.00", formatted: "$4,850.00", sharePercent: 37 },
  { name: "Servicios (CFE, agua, internet)", decimalAmount: "2650.00", formatted: "$2,650.00", sharePercent: 20.2 },
  { name: "Transporte y gasolina", decimalAmount: "2400.00", formatted: "$2,400.00", sharePercent: 18.3 },
  { name: "Gastos hormiga", decimalAmount: "1890.00", formatted: "$1,890.00", sharePercent: 14.4 },
  { name: "Suscripciones y entretenimiento", decimalAmount: "1310.00", formatted: "$1,310.00", sharePercent: 10.1 },
];

function getChartTheme(isDark: boolean) {
  return {
    tooltipBg: isDark ? "#1d1c1a" : "#ffffff",
    tooltipBorder: isDark ? "#3f3c36" : "#e5e1d8",
    tooltipText: isDark ? "#f2efe9" : "#181816",
    legendText: isDark ? "#d6d1c5" : "#45423b",
    axisLine: isDark ? "#3a3731" : "#dcd7cc",
    splitLine: isDark ? "#292824" : "#ece9e0",
    axisLabel: isDark ? "#cbc6ba" : "#4a4740",
    pieBorder: isDark ? "#1d1c1a" : "#ffffff",
    income: isDark ? "#3ecf9e" : "#155e4b",
    incomeSoft: isDark ? "rgba(62, 207, 158, 0.22)" : "rgba(21, 94, 75, 0.16)",
    consumption: isDark ? "#f08269" : "#c24129",
    consumptionSoft: isDark ? "rgba(240, 130, 105, 0.22)" : "rgba(194, 65, 41, 0.15)",
    cardPayment: isDark ? "#7db0f5" : "#2b5592",
    cardPaymentSoft: isDark ? "rgba(125, 176, 245, 0.22)" : "rgba(43, 85, 146, 0.14)",
    donutColors: isDark
      ? ["#3ecf9e", "#7db0f5", "#f08269", "#eab854", "#6bc4c9", "#c98bb8", "#8bc79a", "#e69c73"]
      : ["#155e4b", "#2b5592", "#c24129", "#b07600", "#1e7a7f", "#8a4b76", "#4b7f62", "#c96a3b"],
  };
}

/* -------------------------------------------------------------------------- */
/* 1. DYNAMIC MONTHLY PERSPECTIVE CHART (Bars / Smooth Area + Month Inspector) */
/* -------------------------------------------------------------------------- */
export function MonthlyPerspectiveChart({ series }: { series: MonthlyPerspectivePoint[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { locale, dict } = useLocale();
  const { effectiveTheme } = useThemePreference();
  const [chartType, setChartType] = useState<"bar" | "area">("bar");
  const [showDemo, setShowDemo] = useState(false);
  const [visibleKeys, setVisibleKeys] = useState<{
    income: boolean;
    consumption: boolean;
    cardPayment: boolean;
  }>({
    income: true,
    consumption: true,
    cardPayment: true,
  });

  const activeSeries = useMemo(
    () => (series.length > 0 ? series : showDemo ? DEMO_MONTHLY_SERIES : []),
    [series, showDemo],
  );
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);

  const inspectedPoint = useMemo(() => {
    if (activeSeries.length === 0) return null;
    if (selectedIndex >= 0 && selectedIndex < activeSeries.length) {
      return activeSeries[selectedIndex];
    }
    return activeSeries[activeSeries.length - 1];
  }, [activeSeries, selectedIndex]);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || activeSeries.length === 0) return;

    const palette = getChartTheme(effectiveTheme === "dark");
    const chart = echarts.init(node, undefined, { renderer: "canvas" });

    const isArea = chartType === "area";
    const builtSeries: echarts.SeriesOption[] = [];

    if (visibleKeys.income) {
      builtSeries.push({
        name: dict.charts.income,
        type: isArea ? "line" : "bar",
        smooth: isArea ? 0.36 : undefined,
        symbolSize: 9,
        barMaxWidth: 28,
        lineStyle: isArea ? { width: 3.2, color: palette.income } : undefined,
        areaStyle: isArea
          ? {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: palette.incomeSoft },
                { offset: 1, color: "rgba(0,0,0,0)" },
              ]),
            }
          : undefined,
        itemStyle: {
          color: palette.income,
          borderRadius: isArea ? undefined : [7, 7, 0, 0],
        },
        emphasis: { focus: "series" },
        data: activeSeries.map((point) => Number(point.incomeDecimal)),
      });
    }

    if (visibleKeys.consumption) {
      builtSeries.push({
        name: dict.charts.netSpend,
        type: isArea ? "line" : "bar",
        smooth: isArea ? 0.36 : undefined,
        symbolSize: 9,
        barMaxWidth: 28,
        lineStyle: isArea ? { width: 3.2, color: palette.consumption } : undefined,
        areaStyle: isArea
          ? {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: palette.consumptionSoft },
                { offset: 1, color: "rgba(0,0,0,0)" },
              ]),
            }
          : undefined,
        itemStyle: {
          color: palette.consumption,
          borderRadius: isArea ? undefined : [7, 7, 0, 0],
        },
        emphasis: { focus: "series" },
        data: activeSeries.map((point) => Number(point.consumptionDecimal)),
      });
    }

    if (visibleKeys.cardPayment) {
      builtSeries.push({
        name: dict.charts.cardPayments,
        type: isArea ? "line" : "bar",
        smooth: isArea ? 0.36 : undefined,
        symbolSize: 8,
        barMaxWidth: 28,
        lineStyle: isArea ? { width: 2.8, type: "dashed", color: palette.cardPayment } : undefined,
        itemStyle: {
          color: palette.cardPayment,
          borderRadius: isArea ? undefined : [7, 7, 0, 0],
        },
        emphasis: { focus: "series" },
        data: activeSeries.map((point) => Number(point.cardPaymentDecimal)),
      });
    }

    chart.setOption(
      {
        backgroundColor: "transparent",
        animationDuration: 620,
        animationEasing: "cubicOut",
        tooltip: {
          trigger: "axis",
          axisPointer: {
            type: isArea ? "line" : "shadow",
            shadowStyle: { color: effectiveTheme === "dark" ? "rgba(255,255,255,0.04)" : "rgba(21,94,75,0.05)" },
          },
          backgroundColor: palette.tooltipBg,
          borderColor: palette.tooltipBorder,
          borderWidth: 1,
          padding: [10, 14],
          textStyle: { color: palette.tooltipText, fontSize: 12 },
          formatter: (params: unknown) => {
            const list = Array.isArray(params) ? params : [];
            const first = list[0] as { dataIndex?: number } | undefined;
            const idx = first?.dataIndex ?? 0;
            const point = activeSeries[idx];
            if (!point) return "";
            const rows = list
              .map((entry: { marker?: string; seriesName?: string; value?: number }) => {
                const val = typeof entry.value === "number" ? formatNumberMxn(entry.value) : "$0.00";
                return `<div style="display:flex;justify-content:space-between;gap:16px;margin-top:4px;"><span>${entry.marker ?? ""} ${entry.seriesName ?? ""}</span><strong style="font-family:monospace;">${val}</strong></div>`;
              })
              .join("");
            return `<div style="font-weight:700;margin-bottom:4px;">${formatMonthLong(point.month, locale)}</div>${rows}`;
          },
        },
        grid: { left: 8, right: 12, top: 18, bottom: 12, containLabel: true },
        xAxis: {
          type: "category",
          data: activeSeries.map((point) => formatMonthShort(point.month, locale)),
          axisLine: { lineStyle: { color: palette.axisLine } },
          axisTick: { show: false },
          axisLabel: { color: palette.axisLabel, fontSize: 12, fontWeight: 600, margin: 12 },
        },
        yAxis: {
          type: "value",
          splitNumber: 4,
          splitLine: { lineStyle: { color: palette.splitLine, type: "dashed" } },
          axisLabel: {
            color: palette.axisLabel,
            fontSize: 11,
            fontWeight: 600,
            formatter: (val: number) => formatAxisMxn(val),
          },
        },
        series: builtSeries,
      },
      true,
    );

    chart.on("click", (params) => {
      if (typeof params.dataIndex === "number") {
        setSelectedIndex(params.dataIndex);
      }
    });

    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(node);

    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [activeSeries, effectiveTheme, chartType, visibleKeys, locale, dict.charts.income, dict.charts.netSpend, dict.charts.cardPayments]);

  function toggleSeriesKey(key: "income" | "consumption" | "cardPayment") {
    setVisibleKeys((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!next.income && !next.consumption && !next.cardPayment) return prev;
      return next;
    });
  }

  if (series.length === 0 && !showDemo) {
    return (
      <div className="flex h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#d3cec2] bg-[#f7f6f2] p-6 text-center">
        <BarChart3 aria-hidden="true" className="size-8 text-[#155e4b]" />
        <div>
          <p className="text-sm font-bold text-[#181816]">{dict.charts.monthlyEmptyTitle}</p>
          <p className="mt-1 max-w-sm text-xs text-[#5e5b52]">
            {dict.charts.monthlyEmptyDesc}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowDemo(true)}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white transition hover:bg-[#0f493a]"
        >
          <Eye aria-hidden="true" className="size-4" />
          {dict.charts.viewDemo}
        </button>
      </div>
    );
  }

  const netBalance =
    inspectedPoint
      ? Number(inspectedPoint.incomeDecimal) - Number(inspectedPoint.consumptionDecimal)
      : 0;

  return (
    <div className="space-y-4">
      {series.length === 0 && showDemo ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#ebd9a7] bg-[#fef8e7] px-3.5 py-2 text-xs font-semibold text-[#6b4800]">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles aria-hidden="true" className="size-3.5" />
            {dict.charts.demoBanner}
          </span>
          <button
            type="button"
            onClick={() => setShowDemo(false)}
            className="underline underline-offset-4 hover:text-[#181816]"
          >
            {dict.charts.hideDemo}
          </button>
        </div>
      ) : null}

      {/* Interactive Toolbar: Series toggles + Bars vs Area Curve switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5" aria-label={dict.charts.visibleSeriesAria}>
          {[
            { key: "income" as const, label: dict.charts.income, dot: "bg-[#155e4b]" },
            { key: "consumption" as const, label: dict.charts.netSpend, dot: "bg-[#c24129]" },
            { key: "cardPayment" as const, label: dict.charts.cardPayments, dot: "bg-[#2b5592]" },
          ].map((item) => {
            const active = visibleKeys[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleSeriesKey(item.key)}
                aria-pressed={active}
                className={`inline-flex min-h-8 items-center gap-2 rounded-lg border px-2.5 text-xs font-semibold transition ${
                  active
                    ? "border-[#d3cec2] bg-white text-[#181816] shadow-2xs"
                    : "border-[#e5e1d8] bg-[#f7f6f2] text-[#858074] opacity-65"
                }`}
              >
                <span className={`size-2.5 rounded-full ${item.dot}`} />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-1">
          <button
            type="button"
            onClick={() => setChartType("bar")}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition ${
              chartType === "bar"
                ? "bg-[#155e4b] text-white"
                : "text-[#5e5b52] hover:text-[#181816]"
            }`}
          >
            <BarChart3 aria-hidden="true" className="size-3.5" />
            {dict.charts.bars}
          </button>
          <button
            type="button"
            onClick={() => setChartType("area")}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition ${
              chartType === "area"
                ? "bg-[#155e4b] text-white"
                : "text-[#5e5b52] hover:text-[#181816]"
            }`}
          >
            <TrendingUp aria-hidden="true" className="size-3.5" />
            {dict.charts.curve}
          </button>
        </div>
      </div>

      {/* High-visibility Canvas */}
      <div
        ref={containerRef}
        className="h-72 w-full sm:h-80"
        aria-label="Gráfica interactiva mensual de ingresos, gasto neto y pagos de tarjeta"
      />

      {/* Interactive Month Selector & Live Summary Strip */}
      {inspectedPoint ? (
        <div className="rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e1d8] pb-2.5">
            <span className="text-xs font-bold text-[#181816]">
              {dict.charts.monthDetailPrefix} {formatMonthLong(inspectedPoint.month, locale)} {dict.charts.monthDetailHint}
            </span>
            <div className="flex flex-wrap gap-1">
              {activeSeries.slice(-6).map((pt) => {
                const realIdx = activeSeries.findIndex((item) => item.month === pt.month);
                const selected = inspectedPoint.month === pt.month;
                return (
                  <button
                    key={pt.month}
                    type="button"
                    onClick={() => setSelectedIndex(realIdx)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                      selected
                        ? "bg-[#155e4b] text-white"
                        : "bg-white text-[#5e5b52] hover:text-[#181816]"
                    }`}
                  >
                    {formatMonthShort(pt.month, locale)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <p className="text-[11px] text-[#5e5b52]">{dict.charts.income}</p>
              <p data-private-money="true" className="mt-0.5 font-mono text-sm font-bold text-[#155e4b]">
                <AnimatedMoneyFlip value={inspectedPoint.incomeFormatted} />
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#5e5b52]">{dict.charts.netSpend}</p>
              <p data-private-money="true" className="mt-0.5 font-mono text-sm font-bold text-[#b4432c]">
                <AnimatedMoneyFlip value={inspectedPoint.consumptionFormatted} />
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#5e5b52]">{dict.charts.cardPayments}</p>
              <p data-private-money="true" className="mt-0.5 font-mono text-sm font-bold text-[#2b4c7e]">
                <AnimatedMoneyFlip value={inspectedPoint.cardPaymentFormatted} />
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#5e5b52]">{dict.charts.diffLabel}</p>
              <p
                data-private-money="true"
                className={`mt-0.5 font-mono text-sm font-bold ${
                  netBalance >= 0 ? "text-[#155e4b]" : "text-[#b4432c]"
                }`}
              >
                <AnimatedMoneyFlip value={formatNumberMxn(netBalance)} />
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <details className="rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] px-4 py-2.5 text-xs">
        <summary className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#5e5b52] hover:text-[#181816]">
          <Table2 aria-hidden="true" className="size-3.5 text-[#155e4b]" />
          {dict.charts.monthlyTableSummary}
        </summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <caption className="sr-only">
              {dict.charts.monthlyTableSummary}
            </caption>
            <thead>
              <tr className="border-b border-[#e5e1d8] text-[#5e5b52]">
                <th scope="col" className="py-2 pr-3 font-semibold">{dict.charts.colMonth}</th>
                <th scope="col" className="px-3 py-2 font-semibold">{dict.charts.income}</th>
                <th scope="col" className="px-3 py-2 font-semibold">{dict.charts.netSpend}</th>
                <th scope="col" className="py-2 pl-3 font-semibold">{dict.charts.cardPayments}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e1d8]">
              {activeSeries.map((point) => (
                <tr key={point.month}>
                  <th scope="row" className="py-2 pr-3 font-semibold text-[#181816]">
                    {formatMonthLong(point.month, locale)}
                  </th>
                  <td data-private-money="true" className="px-3 py-2 font-mono tabular-nums text-[#155e4b]">
                    {point.incomeFormatted}
                  </td>
                  <td data-private-money="true" className="px-3 py-2 font-mono tabular-nums text-[#b4432c]">
                    {point.consumptionFormatted}
                  </td>
                  <td data-private-money="true" className="py-2 pl-3 font-mono tabular-nums text-[#2b4c7e]">
                    {point.cardPaymentFormatted}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. INTERACTIVE CATEGORY DONUT + CLICKABLE LIVE RANKING BARS                */
/* -------------------------------------------------------------------------- */
export function CategoryDonutChart({ breakdown }: { breakdown: CategoryBreakdownPoint[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartInstanceRef = useRef<echarts.ECharts | null>(null);
  const { dict } = useLocale();
  const { effectiveTheme } = useThemePreference();
  const [showDemo, setShowDemo] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const activeBreakdown = useMemo(
    () => (breakdown.length > 0 ? breakdown : showDemo ? DEMO_CATEGORY_BREAKDOWN : []),
    [breakdown, showDemo],
  );
  const palette = getChartTheme(effectiveTheme === "dark");
  const safeIndex = activeIndex >= 0 && activeIndex < activeBreakdown.length ? activeIndex : 0;
  const focusedItem = activeBreakdown[safeIndex] ?? null;

  useEffect(() => {
    const node = containerRef.current;
    if (!node || activeBreakdown.length === 0) return;

    const themeColors = getChartTheme(effectiveTheme === "dark");
    const chart = echarts.init(node, undefined, { renderer: "canvas" });
    chartInstanceRef.current = chart;

    chart.setOption({
      backgroundColor: "transparent",
      animationDuration: 650,
      animationEasing: "cubicOut",
      color: themeColors.donutColors,
      tooltip: {
        trigger: "item",
        backgroundColor: themeColors.tooltipBg,
        borderColor: themeColors.tooltipBorder,
        borderWidth: 1,
        textStyle: { color: themeColors.tooltipText, fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as { dataIndex?: number };
          const item = activeBreakdown[p.dataIndex ?? 0];
          if (!item) return "";
          return `<div style="font-weight:700;">${item.name}</div><div style="font-family:monospace;margin-top:2px;">${item.formatted} (${item.sharePercent}%)</div>`;
        },
      },
      series: [
        {
          name: "Categorías",
          type: "pie",
          radius: ["58%", "84%"],
          center: ["50%", "50%"],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 8,
            borderColor: themeColors.pieBorder,
            borderWidth: 3,
          },
          label: { show: false },
          emphasis: {
            scale: true,
            scaleSize: 7,
          },
          data: activeBreakdown.map((item) => ({
            name: item.name,
            value: item.sharePercent,
          })),
        },
      ],
    });

    chart.on("mouseover", (params) => {
      if (typeof params.dataIndex === "number") {
        setActiveIndex(params.dataIndex);
      }
    });
    chart.on("click", (params) => {
      if (typeof params.dataIndex === "number") {
        setActiveIndex(params.dataIndex);
      }
    });

    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(node);

    return () => {
      observer.disconnect();
      chartInstanceRef.current = null;
      chart.dispose();
    };
  }, [activeBreakdown, effectiveTheme]);

  function focusSlice(index: number) {
    setActiveIndex(index);
    const chart = chartInstanceRef.current;
    if (!chart) return;
    chart.dispatchAction({ type: "downplay", seriesIndex: 0 });
    chart.dispatchAction({ type: "highlight", seriesIndex: 0, dataIndex: index });
  }

  if (breakdown.length === 0 && !showDemo) {
    return (
      <div className="flex h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#d3cec2] bg-[#f7f6f2] p-6 text-center">
        <Sparkles aria-hidden="true" className="size-8 text-[#155e4b]" />
        <div>
          <p className="text-sm font-bold text-[#181816]">{dict.charts.categoryEmptyTitle}</p>
          <p className="mt-1 max-w-sm text-xs text-[#5e5b52]">
            {dict.charts.categoryEmptyDesc}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowDemo(true)}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white transition hover:bg-[#0f493a]"
        >
          <Eye aria-hidden="true" className="size-4" />
          {dict.charts.viewDemo}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {breakdown.length === 0 && showDemo ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#ebd9a7] bg-[#fef8e7] px-3.5 py-2 text-xs font-semibold text-[#6b4800]">
          <span>{dict.charts.categoryDemoBanner}</span>
          <button
            type="button"
            onClick={() => setShowDemo(false)}
            className="underline underline-offset-4 hover:text-[#181816]"
          >
            {dict.charts.hideDemo}
          </button>
        </div>
      ) : null}

      <div className="grid items-center gap-5 lg:grid-cols-[0.95fr_1.05fr]">
        {/* Donut Canvas with Live Center Readout */}
        <div className="relative mx-auto h-68 w-full max-w-[300px]">
          <div
            ref={containerRef}
            className="size-full"
            aria-label="Gráfica circular interactiva de categorías de gasto"
          />
          {focusedItem ? (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-10 text-center">
              <span className="line-clamp-2 text-[11px] font-semibold leading-tight text-[#5e5b52]">
                {focusedItem.name}
              </span>
              <span
                data-private-money="true"
                className="mt-1 font-mono text-base font-bold tabular-nums text-[#181816] sm:text-lg"
              >
                <AnimatedMoneyFlip value={focusedItem.formatted} />
              </span>
              <span className="mt-0.5 rounded-full bg-[#eaf3ef] px-2 py-0.5 font-mono text-[11px] font-bold text-[#155e4b]">
                {focusedItem.sharePercent}%
              </span>
            </div>
          ) : null}
        </div>

        {/* Clickable High-Visibility Category Ranking Bars */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#5e5b52]">
            {dict.charts.tapCategoryHint}
          </p>
          {activeBreakdown.slice(0, 7).map((item, idx) => {
            const color = palette.donutColors[idx % palette.donutColors.length];
            const selected = idx === safeIndex;
            return (
              <motion.button
                key={item.name}
                type="button"
                whileTap={{ scale: 0.985 }}
                onMouseEnter={() => focusSlice(idx)}
                onClick={() => focusSlice(idx)}
                className={`block w-full rounded-xl border p-3 text-left transition ${
                  selected
                    ? "border-[#155e4b] bg-[#eaf3ef]"
                    : "border-[#e5e1d8] bg-[#f7f6f2] hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex min-w-0 items-center gap-2 font-bold text-[#181816]">
                    <span
                      className="size-3 shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="shrink-0 font-mono font-bold text-[#181816]">
                    <span data-private-money="true">{item.formatted}</span>{" "}
                    <span className="text-[#5e5b52]">({item.sharePercent}%)</span>
                  </span>
                </div>
                <div className="mt-2">
                  <AnimatedProgressBar percent={item.sharePercent} color={color} className="h-1.5" />
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      <details className="rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] px-4 py-2.5 text-xs">
        <summary className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#5e5b52] hover:text-[#181816]">
          <Table2 aria-hidden="true" className="size-3.5 text-[#155e4b]" />
          {dict.charts.categoryTableSummary}
        </summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <caption className="sr-only">
              {dict.charts.categoryTableSummary}
            </caption>
            <thead>
              <tr className="border-b border-[#e5e1d8] text-[#5e5b52]">
                <th scope="col" className="py-2 pr-3 font-semibold">{dict.charts.colCategory}</th>
                <th scope="col" className="px-3 py-2 font-semibold">{dict.charts.colAmount}</th>
                <th scope="col" className="py-2 pl-3 font-semibold">{dict.charts.colShare}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e1d8]">
              {activeBreakdown.map((item) => (
                <tr key={item.name}>
                  <th scope="row" className="py-2 pr-3 font-semibold text-[#181816]">
                    {item.name}
                  </th>
                  <td data-private-money="true" className="px-3 py-2 font-mono tabular-nums text-[#181816]">
                    {item.formatted}
                  </td>
                  <td className="py-2 pl-3 font-mono tabular-nums text-[#5e5b52]">
                    {item.sharePercent}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. INTERACTIVE 6-MONTH OXYGEN FORECAST CHART + MONTH INSPECTOR             */
/* -------------------------------------------------------------------------- */
export function OxygenCurveChart({ curve }: { curve: OxygenMonthDto[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { locale, dict } = useLocale();
  const { effectiveTheme } = useThemePreference();
  const [selectedIndex, setSelectedIndex] = useState(0);

  const safeIndex = selectedIndex >= 0 && selectedIndex < curve.length ? selectedIndex : 0;
  const activeMonth = curve[safeIndex] ?? null;

  useEffect(() => {
    const node = containerRef.current;
    if (!node || curve.length === 0) return;

    const palette = getChartTheme(effectiveTheme === "dark");
    const chart = echarts.init(node, undefined, { renderer: "canvas" });

    chart.setOption({
      backgroundColor: "transparent",
      animationDuration: 600,
      animationEasing: "cubicOut",
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        borderWidth: 1,
        padding: [10, 14],
        textStyle: { color: palette.tooltipText, fontSize: 12 },
      },
      legend: {
        top: 0,
        textStyle: { color: palette.legendText, fontSize: 12, fontWeight: 600 },
      },
      grid: { left: 8, right: 12, top: 42, bottom: 12, containLabel: true },
      xAxis: {
        type: "category",
        data: curve.map((item) => formatMonthShort(item.month, locale)),
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisTick: { show: false },
        axisLabel: { color: palette.axisLabel, fontSize: 12, fontWeight: 600, margin: 12 },
      },
      yAxis: {
        type: "value",
        splitNumber: 4,
        splitLine: { lineStyle: { color: palette.splitLine, type: "dashed" } },
        axisLabel: {
          color: palette.axisLabel,
          fontSize: 11,
          fontWeight: 600,
          formatter: (val: number) => formatAxisMxn(val),
        },
      },
      series: [
        {
          name: dict.charts.msiSeries,
          type: "bar",
          stack: "oxygen",
          barMaxWidth: 34,
          itemStyle: { color: palette.cardPayment },
          data: curve.map((item) => Number(item.msiDecimal)),
        },
        {
          name: dict.charts.fixedSeries,
          type: "bar",
          stack: "oxygen",
          barMaxWidth: 34,
          itemStyle: { color: palette.consumption },
          data: curve.map((item) => Number(item.subscriptionsDecimal)),
        },
        {
          name: dict.charts.freeCashSeries,
          type: "bar",
          stack: "oxygen",
          barMaxWidth: 34,
          itemStyle: { color: palette.income, borderRadius: [7, 7, 0, 0] },
          data: curve.map((item) => Number(item.freeIncomeDecimal)),
        },
      ],
    });

    chart.on("click", (params) => {
      if (typeof params.dataIndex === "number") {
        setSelectedIndex(params.dataIndex);
      }
    });

    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(node);

    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [curve, effectiveTheme, locale, dict.charts.msiSeries, dict.charts.fixedSeries, dict.charts.freeCashSeries]);

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        className="h-72 w-full"
        aria-label="Curva interactiva de dinero libre vs compromisos a 6 meses"
      />

      {activeMonth ? (
        <div className="rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e1d8] pb-2.5">
            <span className="text-xs font-bold text-[#181816]">
              {dict.charts.projectionPrefix} {formatMonthLong(activeMonth.month, locale)}:
            </span>
            <div className="flex flex-wrap gap-1">
              {curve.map((item, idx) => (
                <button
                  key={item.month}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    idx === safeIndex
                      ? "bg-[#155e4b] text-white"
                      : "bg-white text-[#5e5b52] hover:text-[#181816]"
                  }`}
                >
                  {formatMonthShort(item.month, locale)}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <p className="text-[11px] text-[#5e5b52]">{dict.charts.msiSeries}</p>
              <p data-private-money="true" className="mt-0.5 font-mono text-sm font-bold text-[#2b4c7e]">
                <AnimatedMoneyFlip value={activeMonth.msiFormatted} />
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#5e5b52]">{dict.charts.fixedMonthLabel}</p>
              <p data-private-money="true" className="mt-0.5 font-mono text-sm font-bold text-[#b4432c]">
                <AnimatedMoneyFlip value={activeMonth.subscriptionsFormatted} />
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#5e5b52]">{dict.charts.committedLabel}</p>
              <p data-private-money="true" className="mt-0.5 font-mono text-sm font-bold text-[#181816]">
                <AnimatedMoneyFlip value={activeMonth.committedFormatted} />{" "}
                <span className="text-xs font-normal text-[#5e5b52]">({activeMonth.committedPercent}%)</span>
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#5e5b52]">{dict.charts.estimatedFreeLabel}</p>
              <p data-private-money="true" className="mt-0.5 font-mono text-sm font-bold text-[#155e4b]">
                <AnimatedMoneyFlip value={activeMonth.freeIncomeFormatted} />
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {curve.length > 0 ? (
        <details className="rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] px-4 py-2.5 text-xs">
          <summary className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#5e5b52] hover:text-[#181816]">
            <Table2 aria-hidden="true" className="size-3.5 text-[#155e4b]" />
            {dict.charts.oxygenTableSummary}
          </summary>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <caption className="sr-only">
                {dict.charts.oxygenTableSummary}
              </caption>
              <thead>
                <tr className="border-b border-[#e5e1d8] text-[#5e5b52]">
                  <th scope="col" className="py-2 pr-3 font-semibold">{dict.charts.colMonth}</th>
                  <th scope="col" className="px-3 py-2 font-semibold">{dict.charts.msiSeries}</th>
                  <th scope="col" className="px-3 py-2 font-semibold">{dict.charts.fixedMonthLabel}</th>
                  <th scope="col" className="px-3 py-2 font-semibold">{dict.charts.colCommitted}</th>
                  <th scope="col" className="py-2 pl-3 font-semibold">{dict.charts.freeCashSeries}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e1d8]">
                {curve.map((item) => (
                  <tr key={item.month}>
                    <th scope="row" className="py-2 pr-3 font-semibold text-[#181816]">
                      {formatMonthLong(item.month, locale)}
                    </th>
                    <td data-private-money="true" className="px-3 py-2 font-mono tabular-nums text-[#2b4c7e]">
                      {item.msiFormatted}
                    </td>
                    <td data-private-money="true" className="px-3 py-2 font-mono tabular-nums text-[#b4432c]">
                      {item.subscriptionsFormatted}
                    </td>
                    <td data-private-money="true" className="px-3 py-2 font-mono tabular-nums text-[#181816]">
                      {item.committedFormatted} ({item.committedPercent}%)
                    </td>
                    <td data-private-money="true" className="py-2 pl-3 font-mono tabular-nums text-[#155e4b]">
                      {item.freeIncomeFormatted}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : null}
    </div>
  );
}
