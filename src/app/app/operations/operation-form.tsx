"use client";

import { ArrowDownToLine, ShoppingBag } from "lucide-react";
import { useActionState, useState } from "react";

import { createOperationAction, initialOperationFormState } from "./actions";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };

export function OperationForm({
  requestId,
  defaultDate,
  accounts,
}: {
  requestId: string;
  defaultDate: string;
  accounts: AccountOption[];
}) {
  const [state, formAction, isPending] = useActionState(createOperationAction, initialOperationFormState);
  const [type, setType] = useState("PURCHASE");
  const fieldError = (name: string) => state.errors?.[name]?.[0];

  return (
    <form action={formAction} className="rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 sm:p-7">
      <input type="hidden" name="requestId" value={requestId} />
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">Nueva operación</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Registra un hecho, no una suposición</h2>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <label className={`cursor-pointer rounded-2xl border p-4 transition ${type === "PURCHASE" ? "border-emerald-400/40 bg-emerald-400/10" : "border-white/10 bg-black/20"}`}>
          <input type="radio" name="type" value="PURCHASE" checked={type === "PURCHASE"} onChange={() => setType("PURCHASE")} className="sr-only" />
          <ShoppingBag aria-hidden="true" className="size-5 text-emerald-300" />
          <span className="mt-3 block text-sm font-semibold text-white">Compra</span>
        </label>
        <label className={`cursor-pointer rounded-2xl border p-4 transition ${type === "INCOME" ? "border-emerald-400/40 bg-emerald-400/10" : "border-white/10 bg-black/20"}`}>
          <input type="radio" name="type" value="INCOME" checked={type === "INCOME"} onChange={() => setType("INCOME")} className="sr-only" />
          <ArrowDownToLine aria-hidden="true" className="size-5 text-emerald-300" />
          <span className="mt-3 block text-sm font-semibold text-white">Ingreso</span>
        </label>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Field label="Concepto" error={fieldError("concept")}>
          <input name="concept" required minLength={2} maxLength={120} placeholder={type === "PURCHASE" ? "Supermercado" : "Nómina"} className={inputClass} />
        </Field>
        <Field label="Importe (MXN)" error={fieldError("amount")}>
          <input name="amount" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" placeholder="0.00" className={inputClass} />
        </Field>
        <Field label="Fecha" error={fieldError("civilDate")}>
          <input name="civilDate" type="date" required defaultValue={defaultDate} className={inputClass} />
        </Field>
        <Field label="Cuenta" error={fieldError("accountId")}>
          <select name="accountId" required defaultValue="" className={inputClass}>
            <option value="" disabled>Selecciona una cuenta</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id} disabled={type === "INCOME" && account.type === "CREDIT_CARD"}>
                {account.name}{account.lastFour ? ` · ${account.lastFour}` : ""}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {state.message ? <p role="alert" className="mt-5 text-sm leading-6 text-amber-200">{state.message}</p> : null}
      <button type="submit" disabled={isPending || accounts.length === 0} className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
        {isPending ? "Guardando…" : "Guardar operación"}
      </button>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-zinc-200">
      {label}
      <span className="mt-2 block">{children}</span>
      {error ? <span className="mt-1 block text-xs font-normal text-amber-200">{error}</span> : null}
    </label>
  );
}

const inputClass = "min-h-12 w-full rounded-xl border border-white/10 bg-black/25 px-4 text-base text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/15";
