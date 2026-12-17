"use client";

import { BarChart3, CalendarClock, SlidersHorizontal, Target } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import { useLocale } from "@/components/locale-provider";
import type { UserAnalyticsDto } from "@/data/analytics";
import type { MonthlyCloseDto } from "@/data/monthly-closes";
import type { OxygenWorkspaceDto } from "@/data/oxygen-forecast";
import type { BudgetDto, GoalDto } from "@/data/planning";
import type { RadarWorkspaceData } from "@/data/radar-insights";

import { RadarExperience } from "../radar/radar-experience";
import { AnalyticsExperience } from "./analytics-experience";

export type AnalysisView = "charts" | "forecast" | "simulator" | "goals";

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
  const { dict } = useLocale();
  const [view, setView] = useState<AnalysisView>(initialView);

  const tabs: Array<{ key: AnalysisView; label: string; icon: typeof BarChart3 }> = [
    { key: "charts", label: dict.analysis.tabCharts, icon: BarChart3 },
    { key: "forecast", label: dict.analysis.tabForecast, icon: CalendarClock },
    { key: "simulator", label: dict.analysis.tabSimulator, icon: SlidersHorizontal },
    { key: "goals", label: dict.analysis.tabGoals, icon: Target },
  ];

  return (
    <div className="space-y-5">
      {/* 4 separated, focused tabs so charts, forecast, simulator, and goals never crowd one page */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#e5e1d8] bg-white p-1.5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:grid-cols-4">
        {tabs.map(({ key, label, icon: Icon }) => {
          const active = view === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              className={`relative flex min-h-11 items-center justify-center gap-2 rounded-xl px-2.5 text-xs font-semibold transition sm:text-sm ${
                active
                  ? "text-white"
                  : "text-[#5e5b52] hover:bg-[#f7f6f2] hover:text-[#181816]"
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="analysis-tab-active-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-[#155e4b]"
                />
              ) : null}
              <Icon aria-hidden="true" className="relative z-10 size-4 shrink-0" />
              <span className="relative z-10 truncate">{label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          {view === "simulator" ? (
            <RadarExperience workspace={radarWorkspace} />
          ) : (
            <AnalyticsExperience
              section={view}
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
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
