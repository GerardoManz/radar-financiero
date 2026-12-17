import { randomUUID } from "node:crypto";

import { Temporal } from "@js-temporal/polyfill";
import { Suspense } from "react";

import { RadarEmblem } from "@/components/motion-primitives";
import { listFinancialAccounts } from "@/data/financial-accounts";
import { listUserInstallmentPlans } from "@/data/financial-operations";
import { requireCurrentUser } from "@/data/session";
import { listUserSubscriptions } from "@/data/subscriptions";
import { getUserTimezone } from "@/data/user-settings";

import { type WalletView, WalletWorkspace } from "./wallet-workspace";

type AccountsSearchParams = Promise<{
  view?: string | string[];
  subPaid?: string | string[];
}>;

function resolveWalletView(value: string | string[] | undefined): WalletView {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === "cards" || raw === "bills") return raw;
  return "cash";
}

async function AccountsContent({ searchParams }: { searchParams: AccountsSearchParams }) {
  const [user, resolvedSearchParams] = await Promise.all([
    requireCurrentUser(),
    searchParams,
  ]);

  const [accounts, msiPlans, subscriptions, userTimezone] = await Promise.all([
    listFinancialAccounts(user.id, { includeArchived: true }),
    listUserInstallmentPlans(user.id),
    listUserSubscriptions(user.id),
    getUserTimezone(user.id),
  ]);

  const activeAccounts = accounts.filter((account) => account.status === "ACTIVE");
  const archivedAccounts = accounts
    .filter((account) => account.status === "ARCHIVED")
    .map((account) => ({
      account,
      editRequestId: randomUUID(),
      archiveRequestId: randomUUID(),
    }));

  const liquidAccounts = activeAccounts
    .filter((account) => account.type !== "CREDIT_CARD")
    .map((account) => ({
      account,
      editRequestId: randomUUID(),
      archiveRequestId: randomUUID(),
    }));

  const creditCards = activeAccounts
    .filter((account) => account.type === "CREDIT_CARD")
    .map((account) => ({
      account,
      editRequestId: randomUUID(),
      archiveRequestId: randomUUID(),
    }));

  const todayDate = Temporal.Now.plainDateISO(userTimezone);
  const defaultNextChargeDate = todayDate.add({ months: 1 }).toString();
  const subRowRequestIds: Record<string, { status: string; cancel: string; price: string; pay: string }> = {};
  for (const sub of subscriptions) {
    subRowRequestIds[sub.id] = {
      status: randomUUID(),
      cancel: randomUUID(),
      price: randomUUID(),
      pay: randomUUID(),
    };
  }

  const initialView = resolveWalletView(resolvedSearchParams.view);
  const subPaidParam = Array.isArray(resolvedSearchParams.subPaid)
    ? resolvedSearchParams.subPaid[0]
    : resolvedSearchParams.subPaid;
  const showSubPaidNotice = subPaidParam === "1";

  return (
    <WalletWorkspace
      key={initialView}
      initialView={initialView}
      liquidAccounts={liquidAccounts}
      creditCards={creditCards}
      archivedAccounts={archivedAccounts}
      allAccountOptions={activeAccounts.map(({ id, name, type, lastFour }) => ({
        id,
        name,
        type,
        lastFour,
      }))}
      msiPlans={msiPlans}
      subscriptions={subscriptions}
      defaultNextChargeDate={defaultNextChargeDate}
      todayDate={todayDate.toString()}
      createAccountRequestId={randomUUID()}
      createSubRequestId={randomUUID()}
      subRowRequestIds={subRowRequestIds}
      showSubPaidNotice={showSubPaidNotice}
    />
  );
}

export default function AccountsPage({ searchParams }: { searchParams: AccountsSearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-[40vh] place-items-center py-16 text-sm text-[#5e5b52]">
          <div role="status" aria-live="polite" className="flex items-center gap-3">
            <RadarEmblem size="sm" />
            Cargando tu cartera…
          </div>
        </div>
      }
    >
      <AccountsContent searchParams={searchParams} />
    </Suspense>
  );
}
