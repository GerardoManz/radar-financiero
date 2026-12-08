"use client";

import { CreditCard } from "lucide-react";
import { motion } from "motion/react";
import { useActionState } from "react";

import { initialFormState } from "@/lib/form-state";

import { createCardPaymentAction } from "./actions";

type AccountOption = { id: string; name: string; lastFour: string | null };

export function CardPaymentForm({ requestId, defaultDate, sources, cards }: {
  requestId: string;
  defaultDate: string;
  sources: AccountOption[];
  cards: AccountOption[];
}) {
  const [state, formAction, isPending] = useActionState(createCardPaymentAction, initialFormState);
  const error = (name: string) => state.errors?.[name]?.[0];
  return (
    <form action={formAction} className="rounded-[2rem] border border-amber-400/15 bg-amber-400/[0.04] p-5 sm:p-7">
      <input type="hidden" name="requestId" value={requestId} />
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-amber-400/10 text-amber-300"><CreditCard aria-hidden="true" className="size-5" /></span>
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">Reducción de deuda</p><h2 className="mt-1 text-xl font-semibold text-white">Pagar tarjeta</h2></div>
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Field label="Concepto" error={error("concept")}><input name="concept" required defaultValue="Pago de tarjeta" className={inputClass} /></Field>
        <Field label="Importe (MXN)" error={error("amount")}><input name="amount" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" placeholder="0.00" className={inputClass} /></Field>
        <Field label="Pagar desde" error={error("sourceAccountId")}><Select name="sourceAccountId" accounts={sources} /></Field>
        <Field label="Tarjeta" error={error("creditAccountId")}><Select name="creditAccountId" accounts={cards} /></Field>
        <Field label="Fecha" error={error("civilDate")}><input name="civilDate" type="date" required defaultValue={defaultDate} className={inputClass} /></Field>
      </div>
      <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-xs text-amber-100/90">
        <input type="checkbox" name="applyToInstallments" value="true" defaultChecked className="size-4 accent-amber-300" />
        Aplicar automáticamente a las cuotas MSI abiertas de esta tarjeta (orden FIFO)
      </label>
      {state.message ? <p role="alert" className="mt-5 text-sm text-amber-200">{state.message}</p> : null}
      <motion.button type="submit" disabled={isPending || sources.length === 0 || cards.length === 0} whileHover={{ scale: isPending || sources.length === 0 || cards.length === 0 ? 1 : 1.015 }} whileTap={{ scale: isPending || sources.length === 0 || cards.length === 0 ? 1 : 0.97 }} className="mt-6 min-h-12 w-full rounded-xl bg-amber-300 px-5 text-sm font-semibold text-amber-950 transition hover:bg-amber-200 disabled:opacity-50 sm:w-auto">{isPending ? "Pagando…" : "Guardar pago"}</motion.button>
    </form>
  );
}

function Select({ name, accounts }: { name: string; accounts: AccountOption[] }) {
  return <select name={name} required defaultValue="" className={inputClass}><option value="" disabled>Selecciona una cuenta</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}{account.lastFour ? ` · ${account.lastFour}` : ""}</option>)}</select>;
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-zinc-200">{label}<span className="mt-2 block">{children}</span>{error ? <span className="mt-1 block text-xs font-normal text-amber-200">{error}</span> : null}</label>;
}

const inputClass = "min-h-12 w-full rounded-xl border border-white/10 bg-black/25 px-4 text-base text-white outline-none focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/15";
