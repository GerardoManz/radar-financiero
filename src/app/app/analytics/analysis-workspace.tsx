"use client";

import { BarChart3, SlidersHorizontal } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import type { UserAnalyticsDto } from "@/data/analytics";
import type { MonthlyCloseDto } from "@/data/monthly-closes";
import type { OxygenWorkspaceDto } from "@/data/oxygen-forecast";
import type { BudgetDto, GoalDto } from "@/data/planning";
import type { RadarWorkspaceData } from "@/data/radar-insights";

import { RadarExperience } from "../radar/radar-experience";
import { AnalyticsExperience } from "./analytics-experience";

export type AnalysisView = "reports" | "simulator";

export function AnalysisWorkspace({
  initialView,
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
  radarWorkspace,
}: {
  initialView: AnalysisView;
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
  radarWorkspace: RadarWorkspaceData;
}) {
  const [view, setView] = useState<AnalysisView>(initialView);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#e5e1d8] bg-white p-1.5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
        <button
          type="button"
          onClick={() => setView("reports")}
          className={`relative flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition sm:text-sm ${
            view === "reports"
              ? "text-white"
              : "text-[#5e5b52] hover:bg-[#f7f6f2] hover:text-[#181816]"
          }`}
        >
          {view === "reports" ? (
            <motion.span
              layoutId="analysis-tab-active-pill"
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              className="absolute inset-0 rounded-xl bg-[#155e4b]"
            />
          ) : null}
          <BarChart3 aria-hidden="true" className="relative z-10 size-4 shrink-0" />
          <span className="relative z-10">Gráficas, metas y cierre</span>
        </button>

        <button
          type="button"
          onClick={() => setView("simulator")}
          className={`relative flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition sm:text-sm ${
            view === "simulator"
              ? "text-white"
              : "text-[#5e5b52] hover:bg-[#f7f6f2] hover:text-[#181816]"
          }`}
        >
          {view === "simulator" ? (
            <motion.span
              layoutId="analysis-tab-active-pill"
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              className="absolute inset-0 rounded-xl bg-[#155e4b]"
            />
          ) : null}
          <SlidersHorizontal aria-hidden="true" className="relative z-10 size-4 shrink-0" />
          <span className="relative z-10">Simulador de ahorro</span>
        </button>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          {view === "reports" ? (
        <AnalyticsExperience
          analytics={analytics}
          oxygen={oxygen}
          monthlyCloses={monthlyCloses}
          goals={goals}
          budgets={budgets}
          defaultDate={defaultDate}
          defaultPeriodKey={defaultPeriodKey}
          goalRequestId={goalRequestId}
          budgetRequestId={budgetRequestId}
          closeRequestId={closeRequestId}
          contributeRequestIds={contributeRequestIds}
        />
      ) : (
        <RadarExperience workspace={radarWorkspace} />
      )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
