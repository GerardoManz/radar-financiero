import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { RadarEmblem } from "@/components/motion-primitives";
import { getUserAnalytics } from "@/data/analytics";
import { listFinancialAccounts } from "@/data/financial-accounts";
import { listUserPlanning } from "@/data/planning";
import { getPrivateOverview } from "@/data/private-overview";
import { getUserRadarWorkspace } from "@/data/radar-insights";
import { requireCurrentUser } from "@/data/session";
import { ensureUserOnboarding } from "@/data/user-onboarding";

import { DashboardExperience } from "./dashboard-experience";
import { SignOutButton } from "./sign-out-button";

async function PrivateDashboard() {
  const user = await requireCurrentUser();
  await ensureUserOnboarding(user.id);
  const [overview, radar, analytics, accounts, planning] = await Promise.all([
    getPrivateOverview(user.id),
    getUserRadarWorkspace(user.id),
    getUserAnalytics(user.id),
    listFinancialAccounts(user.id),
    listUserPlanning(user.id),
  ]);

  return (
    <AppShell
      title="Resumen"
      subtitle={`Hola, ${user.name} · Tu dinero separado por efectivo, tarjetas y consumo`}
      headerRight={<SignOutButton />}
    >
      <DashboardExperience
        overview={overview}
        radarItemCount={radar.realItems.length}
        perspectives={analytics.perspectives}
        categoryBreakdown={analytics.categoryBreakdown}
        accounts={accounts}
        budgets={planning.budgets}
      />
    </AppShell>
  );
}

export default function AppPage() {
  return (
    <Suspense fallback={<PrivateLoading />}>
      <PrivateDashboard />
    </Suspense>
  );
}

function PrivateLoading() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f6f2] px-5 text-[#181816]">
      <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-[#5e5b52]">
        <RadarEmblem size="sm" />
        Cargando tu resumen…
      </div>
    </main>
  );
}
