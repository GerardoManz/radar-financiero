import { randomUUID } from "node:crypto";

import { ArrowLeft, CreditCard, Landmark, WalletCards } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { listFinancialAccounts } from "@/data/financial-accounts";
import { requireCurrentUser } from "@/data/session";

import { AccountForm } from "./account-form";

const typeLabels = {
  CASH: "Efectivo",
  CHECKING: "Cuenta bancaria",
  SAVINGS: "Ahorro",
  CREDIT_CARD: "Tarjeta de crédito",
  INVESTMENT: "Inversión",
} as const;

async function AccountsContent() {
  const user = await requireCurrentUser();
  const accounts = await listFinancialAccounts(user.id);
  const requestId = randomUUID();

  return (
    <main className="min-h-screen bg-[#080b0f] px-5 py-7 text-zinc-100 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center gap-3 border-b border-white/10 pb-5">
          <Link href="/app" aria-label="Volver al resumen" className="grid size-11 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300">
            <ArrowLeft aria-hidden="true" className="size-5" />
          </Link>
          <div>
            <p className="text-xs text-zinc-400">Patrimonio operativo</p>
            <h1 className="text-2xl font-semibold tracking-tight text-white">Cuentas</h1>
          </div>
        </header>

        <section className="py-8">
          {accounts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center">
              <WalletCards aria-hidden="true" className="mx-auto size-7 text-emerald-300" />
              <p className="mt-3 font-medium text-white">Todavía no hay cuentas personales</p>
              <p className="mt-1 text-sm text-zinc-400">El usuario demo permanece separado de tu información.</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {accounts.map((account) => {
                const Icon = account.type === "CREDIT_CARD" ? CreditCard : Landmark;
                return (
                  <article key={account.id} className="rounded-2xl border border-white/10 bg-white/[0.045] p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-white">{account.name}</p>
                        <p className="mt-1 text-xs text-zinc-400">{typeLabels[account.type]}{account.lastFour ? ` · •••• ${account.lastFour}` : ""}</p>
                      </div>
                      <Icon aria-hidden="true" className="size-5 shrink-0 text-emerald-300" />
                    </div>
                    <p className="mt-6 font-mono text-lg font-semibold tabular-nums text-white">{account.openingBalance}</p>
                    {account.creditLimit ? <p className="mt-1 text-xs text-zinc-400">Límite: {account.creditLimit}</p> : null}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <AccountForm requestId={requestId} />
      </div>
    </main>
  );
}

export default function AccountsPage() {
  return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-[#080b0f] text-sm text-zinc-300">Cargando cuentas…</main>}><AccountsContent /></Suspense>;
}
