import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { RadarEmblem } from "@/components/motion-primitives";
import { getPrivateOverview } from "@/data/private-overview";
import { getUserRadarWorkspace } from "@/data/radar-insights";
import { requireCurrentUser } from "@/data/session";
import { ensureUserOnboarding } from "@/data/user-onboarding";

import { DashboardExperience } from "./dashboard-experience";
import { SignOutButton } from "./sign-out-button";

async function PrivateDashboard() {
  const user = await requireCurrentUser();
  await ensureUserOnboarding(user.id);
  const [overview, radar] = await Promise.all([
    getPrivateOverview(user.id),
    getUserRadarWorkspace(user.id),
  ]);

  return (
    <AppShell
      title="Radar Financiero"
      subtitle={user.email}
      headerRight={<SignOutButton />}
    >
      <DashboardExperience
        userName={user.name}
        overview={overview}
        radarItemCount={radar.realItems.length}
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
    <main className="grid min-h-screen place-items-center bg-[#080b0f] px-5 text-zinc-100">
      <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-zinc-300">
        <RadarEmblem size="sm" />
        Abriendo tu radar…
      </div>
    </main>
  );
}
