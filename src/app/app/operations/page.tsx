import { randomUUID } from "node:crypto";

import { Temporal } from "@js-temporal/polyfill";
import Link from "next/link";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { FadeInUp, RadarEmblem } from "@/components/motion-primitives";
import { product } from "@/config/product";
import { listFinancialAccounts } from "@/data/financial-accounts";
import { listRecentOperations, listUserInstallmentPlans } from "@/data/financial-operations";
import { listUserOperationFingerprints } from "@/data/monthly-closes";
import { requireCurrentUser } from "@/data/session";

import { SignOutButton } from "../sign-out-button";
import { MsiPlansPanel } from "./msi-plans-panel";
import { OperationCaptureTabs } from "./operation-capture-tabs";
import { OperationsExplorer } from "./operations-explorer";

type OperationsSearchParams = Promise<{
  presetConcept?: string | string[];
  presetAmount?: string | string[];
  tab?: string | string[];
}>;

function firstParam(value: string | string[] | undefined): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0];
  return undefined;
}

async function OperationsContent({ searchParams }: { searchParams: OperationsSearchParams }) {
  const [user, resolvedSearchParams] = await Promise.all([
    requireCurrentUser(),
    searchParams,
  ]);

  const [accounts, operations, msiPlans, existingFingerprints] = await Promise.all([
    listFinancialAccounts(user.id),
    listRecentOperations(user.id),
    listUserInstallmentPlans(user.id),
    listUserOperationFingerprints(user.id),
  ]);

  const accountOptions = accounts.map(({ id, name, type, lastFour }) => ({ id, name, type, lastFour }));
  const nonCreditAccounts = accounts
    .filter((account) => account.type !== "CREDIT_CARD")
    .map(({ id, name, lastFour }) => ({ id, name, lastFour }));
  const creditAccounts = accounts
    .filter((account) => account.type === "CREDIT_CARD")
    .map(({ id, name, lastFour }) => ({ id, name, lastFour }));

  const defaultDate = Temporal.Now.plainDateISO(product.timezone).toString();
  const presetConcept = firstParam(resolvedSearchParams.presetConcept)?.slice(0, 120);
  const rawPresetAmount = firstParam(resolvedSearchParams.presetAmount);
  const presetAmount = rawPresetAmount && /^\d+(?:\.\d{1,2})?$/.test(rawPresetAmount)
    ? rawPresetAmount
    : undefined;
  const requestedTab = firstParam(resolvedSearchParams.tab);
  const initialTab =
    requestedTab === "ticket" ||
    requestedTab === "msi" ||
    requestedTab === "transfer" ||
    requestedTab === "payment" ||
    requestedTab === "csv"
      ? requestedTab
      : "basic";

  const rowRequestIds: Record<string, { reverse: string; replace: string; refund: string; split: string }> = {};
  for (const op of operations) {
    rowRequestIds[op.id] = {
      reverse: randomUUID(),
      replace: randomUUID(),
      refund: randomUUID(),
      split: randomUUID(),
    };
  }

  return (
    <AppShell
      title="Operaciones"
      subtitle="Tickets OCR · MSI · Devoluciones · Filtros"
      headerRight={<SignOutButton />}
    >
      <section className="py-6 sm:py-7">
        {accounts.length === 0 ? (
          <FadeInUp>
            <div className="mb-5 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4 text-sm text-amber-100">
              Primero <Link href="/app/accounts" className="font-semibold underline underline-offset-4">crea una cuenta</Link> para registrar operaciones o escanear tickets.
            </div>
          </FadeInUp>
        ) : null}

        <OperationCaptureTabs
          defaultDate={defaultDate}
          basicRequestId={randomUUID()}
          ticketRequestId={randomUUID()}
          msiRequestId={randomUUID()}
          transferRequestId={randomUUID()}
          paymentRequestId={randomUUID()}
          csvRequestId={randomUUID()}
          accounts={accountOptions}
          nonCreditAccounts={nonCreditAccounts}
          creditAccounts={creditAccounts}
          existingFingerprints={existingFingerprints}
          presetConcept={presetConcept}
          presetAmount={presetAmount}
          initialTab={initialTab}
        />
      </section>

      <section className="pb-8 pt-2">
        <OperationsExplorer
          operations={operations}
          accounts={accountOptions}
          rowRequestIds={rowRequestIds}
        />

        <MsiPlansPanel plans={msiPlans} />
      </section>
    </AppShell>
  );
}

export default function OperationsPage({ searchParams }: { searchParams: OperationsSearchParams }) {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-[#080b0f] text-sm text-zinc-300">
          <div role="status" aria-live="polite" className="flex items-center gap-3">
            <RadarEmblem size="sm" />
            Cargando operaciones…
          </div>
        </main>
      }
    >
      <OperationsContent searchParams={searchParams} />
    </Suspense>
  );
}
