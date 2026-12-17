import { randomUUID } from "node:crypto";

import { Temporal } from "@js-temporal/polyfill";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { RadarEmblem } from "@/components/motion-primitives";
import { getUserAnalytics } from "@/data/analytics";
import { listUserMonthlyCloses } from "@/data/monthly-closes";
import { getUserOxygenWorkspace } from "@/data/oxygen-forecast";
import { listUserPlanning } from "@/data/planning";
import { getUserRadarWorkspace } from "@/data/radar-insights";
import { requireCurrentUser } from "@/data/session";
import { ensureUserOnboarding } from "@/data/user-onboarding";
import { getUserTimezone } from "@/data/user-settings";

import { SignOutButton } from "../sign-out-button";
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
  await ensureUserOnboarding(user.id);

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
    <AppShell
      title="Análisis"
      subtitle="Gráficas, fechas de corte, metas, cierres de mes y simulador de ahorro"
      headerRight={<SignOutButton />}
    >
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
    </AppShell>
  );
}

export default function AnalyticsPage({ searchParams }: { searchParams: AnalyticsSearchParams }) {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-[#f7f6f2] text-sm text-[#5e5b52]">
          <div role="status" aria-live="polite" className="flex items-center gap-3">
            <RadarEmblem size="sm" />
            Cargando análisis…
          </div>
        </main>
      }
    >
      <AnalyticsContent searchParams={searchParams} />
    </Suspense>
  );
}
