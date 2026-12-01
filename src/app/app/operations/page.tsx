import { randomUUID } from "node:crypto";

import { Temporal } from "@js-temporal/polyfill";
import { ArrowDownToLine, ArrowLeft, CreditCard, Repeat2, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { product } from "@/config/product";
import { listFinancialAccounts } from "@/data/financial-accounts";
import { listRecentOperations } from "@/data/financial-operations";
import { requireCurrentUser } from "@/data/session";

import { OperationForm } from "./operation-form";
import { TransferForm } from "./transfer-form";
import { CardPaymentForm } from "./card-payment-form";

async function OperationsContent() {
  const user = await requireCurrentUser();
  const [accounts, operations] = await Promise.all([
    listFinancialAccounts(user.id),
    listRecentOperations(user.id),
  ]);

  return (
    <main className="min-h-screen bg-[#080b0f] px-5 py-7 text-zinc-100 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center gap-3 border-b border-white/10 pb-5">
          <Link href="/app" aria-label="Volver al resumen" className="grid size-11 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300">
            <ArrowLeft aria-hidden="true" className="size-5" />
          </Link>
          <div>
            <p className="text-xs text-zinc-400">Consumo y flujo</p>
            <h1 className="text-2xl font-semibold tracking-tight text-white">Operaciones</h1>
          </div>
        </header>

        <section className="py-8">
          {operations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center text-sm text-zinc-400">No hay operaciones personales todavía.</div>
          ) : (
            <div className="space-y-2">
              {operations.map((operation) => {
                const purchase = operation.type === "PURCHASE";
                const transfer = operation.type === "TRANSFER";
                const cardPayment = operation.type === "CARD_PAYMENT";
                const Icon = purchase ? ShoppingBag : transfer ? Repeat2 : cardPayment ? CreditCard : ArrowDownToLine;
                return (
                  <article key={operation.id} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-black/25 text-emerald-300"><Icon aria-hidden="true" className="size-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-white">{operation.concept}</p>
                      <p className="mt-1 truncate text-xs text-zinc-400">{operation.civilDate} · {operation.accountName}</p>
                    </div>
                    <p className="shrink-0 font-mono text-sm font-semibold tabular-nums text-white">{purchase || cardPayment ? "−" : transfer ? "" : "+"}{operation.amount}</p>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {accounts.length === 0 ? (
          <div className="mb-5 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4 text-sm text-amber-100">
            Primero <Link href="/app/accounts" className="font-semibold underline underline-offset-4">crea una cuenta</Link> para registrar operaciones.
          </div>
        ) : null}
        <OperationForm
          requestId={randomUUID()}
          defaultDate={Temporal.Now.plainDateISO(product.timezone).toString()}
          accounts={accounts.map(({ id, name, type, lastFour }) => ({ id, name, type, lastFour }))}
        />
        <TransferForm
          requestId={randomUUID()}
          defaultDate={Temporal.Now.plainDateISO(product.timezone).toString()}
          accounts={accounts.filter((account) => account.type !== "CREDIT_CARD").map(({ id, name, lastFour }) => ({ id, name, lastFour }))}
        />
        <CardPaymentForm
          requestId={randomUUID()}
          defaultDate={Temporal.Now.plainDateISO(product.timezone).toString()}
          sources={accounts.filter((account) => account.type !== "CREDIT_CARD").map(({ id, name, lastFour }) => ({ id, name, lastFour }))}
          cards={accounts.filter((account) => account.type === "CREDIT_CARD").map(({ id, name, lastFour }) => ({ id, name, lastFour }))}
        />
      </div>
    </main>
  );
}

export default function OperationsPage() {
  return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-[#080b0f] text-sm text-zinc-300">Cargando operaciones…</main>}><OperationsContent /></Suspense>;
}
