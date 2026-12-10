"use client";

import * as echarts from "echarts";
import { useEffect, useRef } from "react";

import { useThemePreference } from "@/components/theme-mode";
import type { CategoryBreakdownPoint, MonthlyPerspectivePoint } from "@/data/analytics";
import type { OxygenMonthDto } from "@/lib/oxygen-forecast";

function getChartTheme(isDark: boolean) {
  return {
    tooltipBg: isDark ? "#1d1c1a" : "#ffffff",
    tooltipBorder: isDark ? "#3f3c36" : "#e5e1d8",
    tooltipText: isDark ? "#f2efe9" : "#181816",
    legendText: isDark ? "#b5b0a4" : "#5e5b52",
    axisLine: isDark ? "#2f2d29" : "#e5e1d8",
    splitLine: isDark ? "#262522" : "#f0eee8",
    axisLabel: isDark ? "#b5b0a4" : "#5e5b52",
    pieBorder: isDark ? "#1d1c1a" : "#ffffff",
    income: isDark ? "#43b592" : "#155e4b",
    consumption: isDark ? "#e0765e" : "#b4432c",
    cardPayment: isDark ? "#7da6e0" : "#2b4c7e",
    donutColors: isDark
      ? ["#43b592", "#7da6e0", "#e0765e", "#e0a83e", "#76b09c", "#b884a6", "#6bc4c9", "#de946f"]
      : ["#155e4b", "#2b4c7e", "#b4432c", "#9a6700", "#5a7d6c", "#7c4d6b", "#3d7c8a", "#c46d45"],
  };
}

export function MonthlyPerspectiveChart({ series }: { series: MonthlyPerspectivePoint[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { effectiveTheme } = useThemePreference();

  useEffect(() => {
    const node = containerRef.current;
    if (!node || series.length === 0) return;

    const palette = getChartTheme(effectiveTheme === "dark");
    const chart = echarts.init(node, undefined, { renderer: "canvas" });

    chart.setOption({
      backgroundColor: "transparent",
      animationDuration: 420,
      animationEasing: "cubicOut",
      tooltip: {
        trigger: "axis",
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        borderWidth: 1,
        textStyle: { color: palette.tooltipText, fontSize: 12 },
      },
      legend: {
        top: 0,
        textStyle: { color: palette.legendText, fontSize: 11 },
      },
      grid: { left: 10, right: 10, top: 38, bottom: 14, containLabel: true },
      xAxis: {
        type: "category",
        data: series.map((point) => point.month),
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.axisLabel, fontSize: 11 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: palette.splitLine } },
        axisLabel: { color: palette.axisLabel, fontSize: 11 },
      },
      series: [
        {
          name: "Ingresos",
          type: "bar",
          barMaxWidth: 20,
          itemStyle: { color: palette.income, borderRadius: [5, 5, 0, 0] },
          data: series.map((point) => point.incomeDecimal),
        },
        {
          name: "Consumo neto",
          type: "bar",
          barMaxWidth: 20,
          itemStyle: { color: palette.consumption, borderRadius: [5, 5, 0, 0] },
          data: series.map((point) => point.consumptionDecimal),
        },
        {
          name: "Pagos tarjeta",
          type: "bar",
          barMaxWidth: 20,
          itemStyle: { color: palette.cardPayment, borderRadius: [5, 5, 0, 0] },
          data: series.map((point) => point.cardPaymentDecimal),
        },
      ],
    });

    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(node);

    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [series, effectiveTheme]);

  if (series.length === 0) {
    return (
      <div className="grid h-64 place-items-center rounded-xl border border-dashed border-[#d3cec2] bg-[#f7f6f2] text-xs text-[#5e5b52]">
        Registra tus primeros movimientos para ver tu comparativo mensual.
      </div>
    );
  }

  return <div ref={containerRef} className="h-64 w-full" aria-label="Gráfica mensual de ingresos, consumo y pagos" />;
}

export function CategoryDonutChart({ breakdown }: { breakdown: CategoryBreakdownPoint[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { effectiveTheme } = useThemePreference();

  useEffect(() => {
    const node = containerRef.current;
    if (!node || breakdown.length === 0) return;

    const palette = getChartTheme(effectiveTheme === "dark");
    const chart = echarts.init(node, undefined, { renderer: "canvas" });

    chart.setOption({
      backgroundColor: "transparent",
      animationDuration: 450,
      color: palette.donutColors,
      tooltip: {
        trigger: "item",
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        borderWidth: 1,
        textStyle: { color: palette.tooltipText, fontSize: 12 },
        formatter: "{b}: {c}%",
      },
      series: [
        {
          name: "Participación",
          type: "pie",
          radius: ["50%", "76%"],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 6, borderColor: palette.pieBorder, borderWidth: 3 },
          label: { color: palette.axisLabel, fontSize: 11 },
          data: breakdown.map((item) => ({
            name: item.name,
            value: item.sharePercent,
          })),
        },
      ],
    });

    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(node);

    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [breakdown, effectiveTheme]);

  if (breakdown.length === 0) {
    return (
      <div className="grid h-64 place-items-center rounded-xl border border-dashed border-[#d3cec2] bg-[#f7f6f2] text-xs text-[#5e5b52]">
        Tus categorías de gasto aparecerán aquí automáticamente.
      </div>
    );
  }

  return <div ref={containerRef} className="h-64 w-full" aria-label="Gráfica de distribución de consumo por categoría" />;
}

export function OxygenCurveChart({ curve }: { curve: OxygenMonthDto[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { effectiveTheme } = useThemePreference();

  useEffect(() => {
    const node = containerRef.current;
    if (!node || curve.length === 0) return;

    const palette = getChartTheme(effectiveTheme === "dark");
    const chart = echarts.init(node, undefined, { renderer: "canvas" });

    chart.setOption({
      backgroundColor: "transparent",
      animationDuration: 420,
      animationEasing: "cubicOut",
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        borderWidth: 1,
        textStyle: { color: palette.tooltipText, fontSize: 12 },
      },
      legend: {
        top: 0,
        textStyle: { color: palette.legendText, fontSize: 11 },
      },
      grid: { left: 10, right: 10, top: 38, bottom: 14, containLabel: true },
      xAxis: {
        type: "category",
        data: curve.map((item) => item.month),
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.axisLabel, fontSize: 11 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: palette.splitLine } },
        axisLabel: { color: palette.axisLabel, fontSize: 11 },
      },
      series: [
        {
          name: "Cuotas MSI",
          type: "bar",
          stack: "oxygen",
          barMaxWidth: 28,
          itemStyle: { color: palette.cardPayment },
          data: curve.map((item) => item.msiDecimal),
        },
        {
          name: "Suscripciones",
          type: "bar",
          stack: "oxygen",
          barMaxWidth: 28,
          itemStyle: { color: palette.consumption },
          data: curve.map((item) => item.subscriptionsDecimal),
        },
        {
          name: "Ingreso libre",
          type: "bar",
          stack: "oxygen",
          barMaxWidth: 28,
          itemStyle: { color: palette.income, borderRadius: [5, 5, 0, 0] },
          data: curve.map((item) => item.freeIncomeDecimal),
        },
      ],
    });

    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(node);

    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [curve, effectiveTheme]);

  return <div ref={containerRef} className="h-64 w-full" aria-label="Curva de ingreso libre vs compromisos a 6 meses" />;
}
