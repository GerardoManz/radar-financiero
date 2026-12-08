import { randomUUID } from "node:crypto";

import { Temporal } from "@js-temporal/polyfill";
import Link from "next/link";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { FadeInUp, RadarEmblem, StaggerGrid, StaggerItem } from "@/components/motion-primitives";
import { product } from "@/config/product";
import { listFinancialAccounts } from "@/data/financial-accounts";
import { listRecentOperations, listUserInstallmentPlans } from "@/data/financial-operations";
import { listUserOperationFingerprints } from "@/data/monthly-closes";
import { requireCurrentUser } from "@/data/session";

import { SignOutButton } from "../sign-out-button";
import { MsiPlansPanel } from "./msi-plans-panel";
import { OperationCaptureTabs } from "./operation-capture-tabs";
import { OperationRow } from "./operation-row";

type OperationsSearchParams = Promise<{
  presetConcept?: string | string[];
  presetAmount?: string | string[];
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

  return (
    <AppShell
      title="Operaciones"
      subtitle="Consumo, flujo, MSI y trazabilidad"
      headerRight={<SignOutButton />}
    >
      <section className="py-7 sm:py-8">
        {operations.length === 0 ? (
          <FadeInUp>
            <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.03] p-6 text-center text-sm text-zinc-400">
              No hay operaciones personales todavía. Usa los atajos rápidos o registra tu primer movimiento abajo.
            </div>
          </FadeInUp>
        ) : (
          <StaggerGrid className="space-y-2.5">
            {operations.map((operation) => (
              <StaggerItem key={operation.id}>
                <OperationRow
                  operation={operation}
                  accounts={accountOptions}
                  defaultDate={operation.civilDate}
                  reverseRequestId={randomUUID()}
                  replaceRequestId={randomUUID()}
                />
              </StaggerItem>
            ))}
          </StaggerGrid>
        )}

        <MsiPlansPanel plans={msiPlans} />
      </section>

      {accounts.length === 0 ? (
        <FadeInUp>
          <div className="mb-5 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4 text-sm text-amber-100">
            Primero <Link href="/app/accounts" className="font-semibold underline underline-offset-4">crea una cuenta</Link> para registrar operaciones.
          </div>
        </FadeInUp>
      ) : null}

      <OperationCaptureTabs
        defaultDate={defaultDate}
        basicRequestId={randomUUID()}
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
      />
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
