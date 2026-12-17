import { randomUUID } from "node:crypto";

import { Temporal } from "@js-temporal/polyfill";
import Link from "next/link";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { FadeInUp, RadarEmblem } from "@/components/motion-primitives";
import { listFinancialAccounts } from "@/data/financial-accounts";
import {
  countUserOperations,
  listRecentOperations,
  listUserInstallmentPlans,
} from "@/data/financial-operations";
import { listUserOperationFingerprints } from "@/data/monthly-closes";
import { getUserRadarWorkspace } from "@/data/radar-insights";
import { requireCurrentUser } from "@/data/session";
import { getUserTimezone } from "@/data/user-settings";

import { SignOutButton } from "../sign-out-button";
import { type ActivityView, ActivityWorkspace } from "./activity-workspace";

type OperationsSearchParams = Promise<{
  presetConcept?: string | string[];
  presetAmount?: string | string[];
  tab?: string | string[];
  view?: string | string[];
  created?: string | string[];
  msiCreated?: string | string[];
  imported?: string | string[];
  reversed?: string | string[];
  replaced?: string | string[];
  refunded?: string | string[];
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

  const [accounts, operations, totalOperationsCount, msiPlans, existingFingerprints, userTimezone, radarWorkspace] =
    await Promise.all([
      listFinancialAccounts(user.id),
      listRecentOperations(user.id),
      countUserOperations(user.id),
      listUserInstallmentPlans(user.id),
      listUserOperationFingerprints(user.id),
      getUserTimezone(user.id),
      getUserRadarWorkspace(user.id),
    ]);

  const accountOptions = accounts.map(({ id, name, type, lastFour }) => ({ id, name, type, lastFour }));
  const nonCreditAccounts = accounts
    .filter((account) => account.type !== "CREDIT_CARD")
    .map(({ id, name, lastFour }) => ({ id, name, lastFour }));
  const creditAccounts = accounts
    .filter((account) => account.type === "CREDIT_CARD")
    .map(({ id, name, lastFour }) => ({ id, name, lastFour }));

  const defaultDate = Temporal.Now.plainDateISO(userTimezone).toString();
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

  const requestedView = firstParam(resolvedSearchParams.view);
  const justReversed = firstParam(resolvedSearchParams.reversed) === "1";
  const justReplaced = firstParam(resolvedSearchParams.replaced) === "1";
  const justRefunded = firstParam(resolvedSearchParams.refunded) === "1";
  const justCreated =
    firstParam(resolvedSearchParams.created) === "1" ||
    firstParam(resolvedSearchParams.msiCreated) === "1" ||
    firstParam(resolvedSearchParams.imported) === "1";

  const initialView: ActivityView =
    requestedView === "ant"
      ? "ant"
      : requestedView === "history" || justReversed || justReplaced || justRefunded
        ? "history"
        : "capture";

  const statusBanner = justReversed
    ? "Operación cancelada: se movió al apartado «Canceladas y reversos» para no saturar tu lista."
    : justReplaced
      ? "Operación corregida y reemplazada en tu historial."
      : justRefunded
        ? "Devolución registrada correctamente."
        : justCreated
          ? "Operación guardada correctamente."
          : null;

  const detectedAntItems = radarWorkspace.realItems.filter((item) => item.category === "ant");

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
      title="Actividad"
      subtitle="Registra gastos o tickets, consulta tu historial limpio y anota gastos hormiga"
      headerRight={<SignOutButton />}
    >
      <div className="space-y-5 pb-8">
        {accounts.length === 0 ? (
          <FadeInUp>
            <div className="rounded-xl border border-[#9a6700]/25 bg-[#fef8e7] p-4 text-sm text-[#6b4800]">
              Primero <Link href="/app/accounts" className="font-semibold underline underline-offset-4">crea una cuenta en Cartera</Link> para registrar movimientos o escanear tickets.
            </div>
          </FadeInUp>
        ) : null}

        <ActivityWorkspace
          key={`${initialView}:${initialTab}:${statusBanner ?? ""}`}
          initialView={initialView}
          initialTab={initialTab}
          statusBanner={statusBanner}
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
          operations={operations}
          totalOperationsCount={totalOperationsCount}
          rowRequestIds={rowRequestIds}
          msiPlansCount={msiPlans.length}
          antThresholdFormatted={radarWorkspace.antThresholdFormatted}
          detectedAntItems={detectedAntItems}
        />
      </div>
    </AppShell>
  );
}

export default function OperationsPage({ searchParams }: { searchParams: OperationsSearchParams }) {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-[#f7f6f2] text-sm text-[#5e5b52]">
          <div role="status" aria-live="polite" className="flex items-center gap-3">
            <RadarEmblem size="sm" />
            Cargando actividad…
          </div>
        </main>
      }
    >
      <OperationsContent searchParams={searchParams} />
    </Suspense>
  );
}
