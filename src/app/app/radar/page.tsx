import { randomUUID } from "node:crypto";

import { Temporal } from "@js-temporal/polyfill";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { RadarEmblem } from "@/components/motion-primitives";
import { product } from "@/config/product";
import { listFinancialAccounts } from "@/data/financial-accounts";
import { getUserRadarWorkspace } from "@/data/radar-insights";
import { requireCurrentUser } from "@/data/session";
import { listUserSubscriptions } from "@/data/subscriptions";
import { ensureUserOnboarding } from "@/data/user-onboarding";

import { SignOutButton } from "../sign-out-button";
import { RadarExperience } from "./radar-experience";
import { SubscriptionManager } from "./subscription-manager";

async function RadarContent() {
  const user = await requireCurrentUser();
  await ensureUserOnboarding(user.id);

  const [workspace, subscriptions, accounts] = await Promise.all([
    getUserRadarWorkspace(user.id),
    listUserSubscriptions(user.id),
    listFinancialAccounts(user.id),
  ]);

  const defaultDate = Temporal.Now.plainDateISO(product.timezone).add({ months: 1 }).toString();
  const rowRequestIds: Record<string, { status: string; cancel: string; price: string }> = {};
  for (const sub of subscriptions) {
    rowRequestIds[sub.id] = { status: randomUUID(), cancel: randomUUID(), price: randomUUID() };
  }

  return (
    <AppShell
      title="Radar de Gastos y Suscripciones"
      subtitle="Música · Streaming · IA · Hormiga · Cotidianos"
      headerRight={<SignOutButton />}
    >
      <div className="space-y-6 pt-6 sm:pt-8">
        <SubscriptionManager
          subscriptions={subscriptions}
          accounts={accounts.map(({ id, name, type, lastFour }) => ({ id, name, type, lastFour }))}
          defaultDate={defaultDate}
          createRequestId={randomUUID()}
          rowRequestIds={rowRequestIds}
        />
        <RadarExperience workspace={workspace} />
      </div>
    </AppShell>
  );
}

export default function RadarPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-[#080b0f] px-5 text-zinc-100">
          <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-zinc-300">
            <RadarEmblem size="sm" />
            Cargando tu radar interactivo…
          </div>
        </main>
      }
    >
      <RadarContent />
    </Suspense>
  );
}
