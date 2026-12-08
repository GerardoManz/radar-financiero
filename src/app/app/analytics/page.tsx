import { randomUUID } from "node:crypto";

import { Temporal } from "@js-temporal/polyfill";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { RadarEmblem } from "@/components/motion-primitives";
import { product } from "@/config/product";
import { getUserAnalytics } from "@/data/analytics";
import { listUserMonthlyCloses } from "@/data/monthly-closes";
import { getUserOxygenWorkspace } from "@/data/oxygen-forecast";
import { listUserPlanning } from "@/data/planning";
import { requireCurrentUser } from "@/data/session";
import { ensureUserOnboarding } from "@/data/user-onboarding";

import { SignOutButton } from "../sign-out-button";
import { AnalyticsExperience } from "./analytics-experience";

async function AnalyticsContent() {
  const user = await requireCurrentUser();
  await ensureUserOnboarding(user.id);

  const [analytics, oxygen, monthlyCloses, planning] = await Promise.all([
    getUserAnalytics(user.id),
    getUserOxygenWorkspace(user.id),
    listUserMonthlyCloses(user.id),
    listUserPlanning(user.id),
  ]);

  const nowDate = Temporal.Now.plainDateISO(product.timezone);
  const defaultDate = nowDate.with({ day: 1 }).toString();
  const defaultPeriodKey = nowDate.toPlainYearMonth().toString();
  const contributeRequestIds: Record<string, string> = {};
  for (const goal of planning.goals) {
    contributeRequestIds[goal.id] = randomUUID();
  }

  return (
    <AppShell
      title="Analítica y Planeación"
      subtitle="Consumo · Oxígeno · Corte · Cierres"
      headerRight={<SignOutButton />}
    >
      <AnalyticsExperience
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
      />
    </AppShell>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-[#080b0f] text-sm text-zinc-300">
          <div role="status" aria-live="polite" className="flex items-center gap-3">
            <RadarEmblem size="sm" />
            Calculando perspectivas financieras…
          </div>
        </main>
      }
    >
      <AnalyticsContent />
    </Suspense>
  );
}
