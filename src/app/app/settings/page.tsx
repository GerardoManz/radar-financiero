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
      subtitle="Preferencias personales, contraseña, sesiones y respaldo"
      headerRight={<SignOutButton />}
    >
      <SettingsExperience settings={settings} />
      <div className="mt-6 lg:hidden">
        <div className="rounded-2xl border border-[#e5e1d8] bg-white p-4">
          <p className="mb-3 text-xs font-medium text-[#5e5b52]">Sesión en este dispositivo</p>
          <SignOutButton />
        </div>
      </div>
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
    <main className="grid min-h-screen place-items-center bg-[#f7f6f2] px-5 text-[#181816]">
      <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-[#5e5b52]">
        <RadarEmblem size="sm" />
        Cargando ajustes…
      </div>
    </main>
  );
}
