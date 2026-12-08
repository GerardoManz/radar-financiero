"use client";

import { Repeat2 } from "lucide-react";
import { motion } from "motion/react";
import { useActionState } from "react";

import { initialFormState } from "@/lib/form-state";

import { createTransferAction } from "./actions";

type AccountOption = { id: string; name: string; lastFour: string | null };

export function TransferForm({
  requestId,
  defaultDate,
  accounts,
}: {
  requestId: string;
  defaultDate: string;
  accounts: AccountOption[];
}) {
  const [state, formAction, isPending] = useActionState(createTransferAction, initialFormState);
  const fieldError = (name: string) => state.errors?.[name]?.[0];

  return (
    <form action={formAction} className="rounded-[2rem] border border-sky-400/15 bg-sky-400/[0.04] p-5 sm:p-7">
      <input type="hidden" name="requestId" value={requestId} />
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-sky-400/10 text-sky-300"><Repeat2 aria-hidden="true" className="size-5" /></span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">Movimiento propio</p>
          <h2 className="mt-1 text-xl font-semibold text-white">Transferir entre cuentas</h2>
        </div>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Field label="Concepto" error={fieldError("concept")}>
          <input name="concept" required minLength={2} maxLength={120} defaultValue="Transferencia propia" className={inputClass} />
        </Field>
        <Field label="Importe (MXN)" error={fieldError("amount")}>
          <input name="amount" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" placeholder="0.00" className={inputClass} />
        </Field>
        <Field label="Origen" error={fieldError("sourceAccountId")}>
          <AccountSelect name="sourceAccountId" accounts={accounts} />
        </Field>
        <Field label="Destino" error={fieldError("destinationAccountId")}>
          <AccountSelect name="destinationAccountId" accounts={accounts} />
        </Field>
        <Field label="Fecha" error={fieldError("civilDate")}>
          <input name="civilDate" type="date" required defaultValue={defaultDate} className={inputClass} />
        </Field>
      </div>

      {state.message ? <p role="alert" className="mt-5 text-sm leading-6 text-amber-200">{state.message}</p> : null}
      <motion.button type="submit" disabled={isPending || accounts.length < 2} whileHover={{ scale: isPending || accounts.length < 2 ? 1 : 1.015 }} whileTap={{ scale: isPending || accounts.length < 2 ? 1 : 0.97 }} className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-sky-300 px-5 text-sm font-semibold text-sky-950 transition hover:bg-sky-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
        <Repeat2 aria-hidden="true" className="size-4" />
        {isPending ? "Transfiriendo…" : "Guardar transferencia"}
      </motion.button>
    </form>
  );
}

function AccountSelect({ name, accounts }: { name: string; accounts: AccountOption[] }) {
  return (
    <select name={name} required defaultValue="" className={inputClass}>
      <option value="" disabled>Selecciona una cuenta</option>
      {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}{account.lastFour ? ` · ${account.lastFour}` : ""}</option>)}
    </select>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-zinc-200">
      {label}<span className="mt-2 block">{children}</span>
      {error ? <span className="mt-1 block text-xs font-normal text-amber-200">{error}</span> : null}
    </label>
  );
}

const inputClass = "min-h-12 w-full rounded-xl border border-white/10 bg-black/25 px-4 text-base text-white outline-none transition placeholder:text-zinc-500 focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/15";
