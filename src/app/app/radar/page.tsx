import { randomUUID } from "node:crypto";

import { Temporal } from "@js-temporal/polyfill";
import { Suspense } from "react";

import { RadarEmblem } from "@/components/motion-primitives";
import { listFinancialAccounts } from "@/data/financial-accounts";
import { getUserRadarWorkspace } from "@/data/radar-insights";
import { requireCurrentUser } from "@/data/session";
import { listUserSubscriptions } from "@/data/subscriptions";
import { getUserTimezone } from "@/data/user-settings";

import { RadarWorkspaceTabs } from "./radar-workspace-tabs";

async function RadarContent() {
  const user = await requireCurrentUser();

  const [workspace, subscriptions, accounts, userTimezone] = await Promise.all([
    getUserRadarWorkspace(user.id),
    listUserSubscriptions(user.id),
    listFinancialAccounts(user.id),
    getUserTimezone(user.id),
  ]);

  const today = Temporal.Now.plainDateISO(userTimezone);
  const todayDate = today.toString();
  const defaultNextChargeDate = today.add({ months: 1 }).toString();

  const rowRequestIds: Record<string, { status: string; cancel: string; price: string; pay: string }> = {};
  for (const sub of subscriptions) {
    rowRequestIds[sub.id] = {
      status: randomUUID(),
      cancel: randomUUID(),
      price: randomUUID(),
      pay: randomUUID(),
    };
  }

  return (
    <RadarWorkspaceTabs
      workspace={workspace}
      subscriptions={subscriptions}
      accounts={accounts.map(({ id, name, type, lastFour }) => ({ id, name, type, lastFour }))}
      defaultNextChargeDate={defaultNextChargeDate}
      todayDate={todayDate}
      createRequestId={randomUUID()}
      rowRequestIds={rowRequestIds}
    />
  );
}

export default function RadarPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-[40vh] place-items-center py-16 text-[#181816]">
          <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-[#5e5b52]">
            <RadarEmblem size="sm" />
            Cargando suscripciones y gastos hormiga…
          </div>
        </div>
      }
    >
      <RadarContent />
    </Suspense>
  );
}
