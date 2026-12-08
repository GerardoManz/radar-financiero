import { randomUUID } from "node:crypto";

import { WalletCards } from "lucide-react";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { FadeInUp, RadarEmblem, StaggerGrid, StaggerItem } from "@/components/motion-primitives";
import { listFinancialAccounts } from "@/data/financial-accounts";
import { requireCurrentUser } from "@/data/session";

import { SignOutButton } from "../sign-out-button";
import { AccountCard } from "./account-card";
import { AccountForm } from "./account-form";

async function AccountsContent() {
  const user = await requireCurrentUser();
  const accounts = await listFinancialAccounts(user.id, { includeArchived: true });
  const activeAccounts = accounts.filter((account) => account.status === "ACTIVE");
  const archivedAccounts = accounts.filter((account) => account.status === "ARCHIVED");
  const requestId = randomUUID();

  return (
    <AppShell
      title="Cuentas"
      subtitle="Patrimonio operativo"
      headerRight={<SignOutButton />}
    >
      <section className="py-8">
        {activeAccounts.length === 0 ? (
          <FadeInUp>
            <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.03] p-8 text-center">
              <WalletCards aria-hidden="true" className="mx-auto size-7 text-emerald-300" />
              <p className="mt-3 font-medium text-white">Todavía no hay cuentas activas</p>
              <p className="mt-1 text-sm text-zinc-400">El usuario demo permanece separado de tu información.</p>
            </div>
          </FadeInUp>
        ) : (
          <StaggerGrid className="grid gap-3 sm:grid-cols-2">
            {activeAccounts.map((account) => {
              const editRequestId = randomUUID();
              return (
                <StaggerItem key={`${account.id}:${editRequestId}`}>
                  <AccountCard
                    account={account}
                    editRequestId={editRequestId}
                    archiveRequestId={randomUUID()}
                  />
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        )}
      </section>

      {archivedAccounts.length > 0 ? (
        <section aria-labelledby="archived-accounts-title" className="border-t border-white/10 py-8">
          <FadeInUp>
            <h2 id="archived-accounts-title" className="text-lg font-semibold text-white">Cuentas archivadas</h2>
            <p className="mt-1 text-sm text-zinc-400">Conservan su historial completo y ya no aceptan operaciones nuevas.</p>
          </FadeInUp>
          <StaggerGrid className="mt-4 grid gap-3 sm:grid-cols-2">
            {archivedAccounts.map((account) => (
              <StaggerItem key={account.id}>
                <AccountCard
                  account={account}
                  editRequestId={randomUUID()}
                  archiveRequestId={randomUUID()}
                />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </section>
      ) : null}

      <AccountForm requestId={requestId} />
    </AppShell>
  );
}

export default function AccountsPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-[#080b0f] text-sm text-zinc-300">
          <div role="status" aria-live="polite" className="flex items-center gap-3">
            <RadarEmblem size="sm" />
            Cargando cuentas…
          </div>
        </main>
      }
    >
      <AccountsContent />
    </Suspense>
  );
}
