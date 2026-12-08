import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { RadarEmblem } from "@/components/motion-primitives";
import { requireCurrentUser } from "@/data/session";
import { ensureUserOnboarding } from "@/data/user-onboarding";
import { getUserSettingsDto } from "@/data/user-settings";

import { SignOutButton } from "../sign-out-button";
import { SettingsExperience } from "./settings-experience";

async function SettingsContent() {
  const user = await requireCurrentUser();
  await ensureUserOnboarding(user.id);
  const settings = await getUserSettingsDto(user.id);

  return (
    <AppShell
      title="Ajustes y seguridad"
      subtitle={user.email}
      headerRight={<SignOutButton />}
    >
      <SettingsExperience settings={settings} />
    </AppShell>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsLoading />}>
      <SettingsContent />
    </Suspense>
  );
}

function SettingsLoading() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#080b0f] px-5 text-zinc-100">
      <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-zinc-300">
        <RadarEmblem size="sm" />
        Cargando ajustes…
      </div>
    </main>
  );
}
