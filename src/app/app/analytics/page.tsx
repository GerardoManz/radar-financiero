import { randomUUID } from "node:crypto";

import { Temporal } from "@js-temporal/polyfill";
import { Suspense } from "react";

import { RadarEmblem } from "@/components/motion-primitives";
import { getUserAnalytics } from "@/data/analytics";
import { listUserMonthlyCloses } from "@/data/monthly-closes";
import { getUserOxygenWorkspace } from "@/data/oxygen-forecast";
import { listUserPlanning } from "@/data/planning";
import { getUserRadarWorkspace } from "@/data/radar-insights";
import { requireCurrentUser } from "@/data/session";
import { getUserTimezone } from "@/data/user-settings";

import { type AnalysisView, AnalysisWorkspace } from "./analysis-workspace";

type AnalyticsSearchParams = Promise<{
  view?: string | string[];
}>;

function resolveAnalysisView(value: string | string[] | undefined): AnalysisView {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === "simulator" || raw === "forecast" || raw === "goals") return raw;
  return "charts";
}

async function AnalyticsContent({ searchParams }: { searchParams: AnalyticsSearchParams }) {
  const [user, resolvedSearchParams] = await Promise.all([
    requireCurrentUser(),
    searchParams,
  ]);

  const [analytics, oxygen, monthlyCloses, planning, userTimezone, radarWorkspace] = await Promise.all([
    getUserAnalytics(user.id),
    getUserOxygenWorkspace(user.id),
    listUserMonthlyCloses(user.id),
    listUserPlanning(user.id),
    getUserTimezone(user.id),
    getUserRadarWorkspace(user.id),
  ]);

  const nowDate = Temporal.Now.plainDateISO(userTimezone);
  const defaultDate = nowDate.with({ day: 1 }).toString();
  const defaultPeriodKey = nowDate.toPlainYearMonth().toString();
  const contributeRequestIds: Record<string, string> = {};
  for (const goal of planning.goals) {
    contributeRequestIds[goal.id] = randomUUID();
  }

  const initialView = resolveAnalysisView(resolvedSearchParams.view);

  return (
    <AnalysisWorkspace
      key={initialView}
      initialView={initialView}
      analytics={analytics}
      oxygen={oxygen}
      monthlyCloses={monthlyCloses}
      goals={planning.goals}
      budgets={planning.budgets}
      defaultDate={defaultDate}
      defaultPeriodKey={defaultPeriodKey}
      goalRequestId={randomUUID()}
      budgetRequestId={randomUUID()}
      closeRequestId={randomUUID()}
      contributeRequestIds={contributeRequestIds}
      radarWorkspace={radarWorkspace}
    />
  );
}

export default function AnalyticsPage({ searchParams }: { searchParams: AnalyticsSearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-[40vh] place-items-center py-16 text-sm text-[#5e5b52]">
          <div role="status" aria-live="polite" className="flex items-center gap-3">
            <RadarEmblem size="sm" />
            Cargando análisis…
          </div>
        </div>
      }
    >
      <AnalyticsContent searchParams={searchParams} />
    </Suspense>
  );
}
