import { Suspense } from "react";

import { RadarEmblem } from "@/components/motion-primitives";
import { requireCurrentUser } from "@/data/session";
import { getUserSettingsDto } from "@/data/user-settings";

import { SignOutButton } from "../sign-out-button";
import { SettingsExperience } from "./settings-experience";

async function SettingsContent() {
  const user = await requireCurrentUser();
  const settings = await getUserSettingsDto(user.id);

  return (
    <>
      <SettingsExperience settings={settings} />
      <div className="mt-6 lg:hidden">
        <div className="rounded-2xl border border-[#e5e1d8] bg-white p-4">
          <p className="mb-3 text-xs font-medium text-[#5e5b52]">Sesión en este dispositivo</p>
          <SignOutButton />
        </div>
      </div>
    </>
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
    <div className="grid min-h-[40vh] place-items-center py-16 text-[#181816]">
      <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-[#5e5b52]">
        <RadarEmblem size="sm" />
        Cargando ajustes…
      </div>
    </div>
  );
}
