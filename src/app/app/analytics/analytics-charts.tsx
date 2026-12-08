"use client";

import * as echarts from "echarts";
import { useEffect, useRef } from "react";

import type { CategoryBreakdownPoint, MonthlyPerspectivePoint } from "@/data/analytics";
import type { OxygenMonthDto } from "@/lib/oxygen-forecast";

const DONUT_COLORS = [
  "#34d399",
  "#8b5cf6",
  "#fb7185",
  "#fbbf24",
  "#38bdf8",
  "#fb923c",
  "#a3e635",
  "#c084fc",
];

export function MonthlyPerspectiveChart({ series }: { series: MonthlyPerspectivePoint[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || series.length === 0) return;

    const chart = echarts.init(node, undefined, { renderer: "canvas" });

    chart.setOption({
      backgroundColor: "transparent",
      animationDuration: 750,
      animationEasing: "cubicOut",
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(11, 16, 22, 0.94)",
        borderColor: "rgba(255,255,255,0.12)",
        textStyle: { color: "#f4f4f5", fontSize: 12 },
      },
      legend: {
        top: 0,
        textStyle: { color: "#a1a1aa", fontSize: 11 },
      },
      grid: { left: 12, right: 12, top: 38, bottom: 16, containLabel: true },
      xAxis: {
        type: "category",
        data: series.map((point) => point.month),
        axisLine: { lineStyle: { color: "rgba(255,255,255,0.12)" } },
        axisLabel: { color: "#a1a1aa", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: "rgba(255,255,255,0.06)" } },
        axisLabel: { color: "#71717a", fontSize: 11 },
      },
      series: [
        {
          name: "Ingresos",
          type: "bar",
          barMaxWidth: 20,
          itemStyle: { color: "#34d399", borderRadius: [6, 6, 0, 0] },
          data: series.map((point) => point.incomeDecimal),
        },
        {
          name: "Consumo neto",
          type: "bar",
          barMaxWidth: 20,
          itemStyle: { color: "#fb7185", borderRadius: [6, 6, 0, 0] },
          data: series.map((point) => point.consumptionDecimal),
        },
        {
          name: "Pagos tarjeta",
          type: "bar",
          barMaxWidth: 20,
          itemStyle: { color: "#fbbf24", borderRadius: [6, 6, 0, 0] },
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
  }, [series]);

  if (series.length === 0) {
    return (
      <div className="grid h-64 place-items-center rounded-2xl border border-dashed border-white/10 text-xs text-zinc-400">
        Registra tus primeras operaciones para activar la gráfica mensual interactiva.
      </div>
    );
  }

  return <div ref={containerRef} className="h-64 w-full" aria-label="Gráfica mensual de ingresos, consumo y pagos" />;
}

export function CategoryDonutChart({ breakdown }: { breakdown: CategoryBreakdownPoint[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || breakdown.length === 0) return;

    const chart = echarts.init(node, undefined, { renderer: "canvas" });

    chart.setOption({
      backgroundColor: "transparent",
      animationDuration: 850,
      color: DONUT_COLORS,
      tooltip: {
        trigger: "item",
        backgroundColor: "rgba(11, 16, 22, 0.94)",
        borderColor: "rgba(255,255,255,0.12)",
        textStyle: { color: "#f4f4f5", fontSize: 12 },
        formatter: "{b}: {c}%",
      },
      series: [
        {
          name: "Participación",
          type: "pie",
          radius: ["52%", "78%"],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 8, borderColor: "#080b0f", borderWidth: 3 },
          label: { color: "#d4d4d8", fontSize: 11 },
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
  }, [breakdown]);

  if (breakdown.length === 0) {
    return (
      <div className="grid h-64 place-items-center rounded-2xl border border-dashed border-white/10 text-xs text-zinc-400">
        Tus categorías de consumo aparecerán aquí automáticamente.
      </div>
    );
  }

  return <div ref={containerRef} className="h-64 w-full" aria-label="Gráfica de distribución de consumo por categoría" />;
}

export function OxygenCurveChart({ curve }: { curve: OxygenMonthDto[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || curve.length === 0) return;

    const chart = echarts.init(node, undefined, { renderer: "canvas" });

    chart.setOption({
      backgroundColor: "transparent",
      animationDuration: 800,
      animationEasing: "cubicOut",
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: "rgba(11, 16, 22, 0.94)",
        borderColor: "rgba(255,255,255,0.12)",
        textStyle: { color: "#f4f4f5", fontSize: 12 },
      },
      legend: {
        top: 0,
        textStyle: { color: "#a1a1aa", fontSize: 11 },
      },
      grid: { left: 12, right: 12, top: 38, bottom: 16, containLabel: true },
      xAxis: {
        type: "category",
        data: curve.map((item) => item.month),
        axisLine: { lineStyle: { color: "rgba(255,255,255,0.12)" } },
        axisLabel: { color: "#a1a1aa", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: "rgba(255,255,255,0.06)" } },
        axisLabel: { color: "#71717a", fontSize: 11 },
      },
      series: [
        {
          name: "Cuotas MSI",
          type: "bar",
          stack: "oxygen",
          barMaxWidth: 28,
          itemStyle: { color: "#a78bfa" },
          data: curve.map((item) => item.msiDecimal),
        },
        {
          name: "Suscripciones",
          type: "bar",
          stack: "oxygen",
          barMaxWidth: 28,
          itemStyle: { color: "#fb7185" },
          data: curve.map((item) => item.subscriptionsDecimal),
        },
        {
          name: "Oxígeno libre",
          type: "bar",
          stack: "oxygen",
          barMaxWidth: 28,
          itemStyle: { color: "#34d399", borderRadius: [6, 6, 0, 0] },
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
  }, [curve]);

  return <div ref={containerRef} className="h-64 w-full" aria-label="Curva de oxígeno financiero a 6 meses" />;
}
