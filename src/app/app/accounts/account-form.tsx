"use client";

import { Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useActionState, useState } from "react";

import { FadeInUp } from "@/components/motion-primitives";

import { createAccountAction, initialAccountFormState } from "./actions";

export function AccountForm({ requestId }: { requestId: string }) {
  const [state, formAction, isPending] = useActionState(createAccountAction, initialAccountFormState);
  const [type, setType] = useState("CHECKING");
  const isCreditCard = type === "CREDIT_CARD";

  const fieldError = (name: string) => state.errors?.[name]?.[0];

  return (
    <FadeInUp delay={0.08}>
      <form action={formAction} className="rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 sm:p-7">
        <input type="hidden" name="requestId" value={requestId} />
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">Nueva cuenta</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Agrega dónde vive tu dinero</h2>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <Field label="Nombre" error={fieldError("name")}>
            <input name="name" required minLength={2} maxLength={80} placeholder="Cuenta principal" className={inputClass} />
          </Field>
          <Field label="Tipo" error={fieldError("type")}>
            <select name="type" value={type} onChange={(event) => setType(event.target.value)} className={inputClass}>
              <option value="CASH">Efectivo</option>
              <option value="CHECKING">Cuenta bancaria</option>
              <option value="SAVINGS">Ahorro</option>
              <option value="CREDIT_CARD">Tarjeta de crédito</option>
              <option value="INVESTMENT">Inversión</option>
            </select>
          </Field>
          <Field label="Institución" error={fieldError("institution")}>
            <input name="institution" maxLength={80} placeholder="Opcional" className={inputClass} />
          </Field>
          <Field label="Últimos cuatro" error={fieldError("lastFour")}>
            <input name="lastFour" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required={isCreditCard} placeholder="1234" className={inputClass} />
          </Field>
          <Field label="Saldo inicial (MXN)" error={fieldError("openingBalance")}>
            <input name="openingBalance" inputMode="decimal" required defaultValue="0.00" pattern="-?[0-9]+([.][0-9]+)?" className={inputClass} />
          </Field>
        </div>

        <AnimatePresence initial={false}>
          {isCreditCard ? (
            <motion.fieldset
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 grid gap-5 overflow-hidden rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.04] p-4 sm:grid-cols-3"
            >
              <legend className="px-2 text-sm font-medium text-emerald-200">Configuración de tarjeta</legend>
              <Field label="Día de corte" error={fieldError("statementDay")}>
                <input name="statementDay" type="number" min={1} max={31} required className={inputClass} />
              </Field>
              <Field label="Día límite" error={fieldError("paymentDueDay")}>
                <input name="paymentDueDay" type="number" min={1} max={31} required className={inputClass} />
              </Field>
              <Field label="Límite (MXN)" error={fieldError("creditLimit")}>
                <input name="creditLimit" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" className={inputClass} />
              </Field>
            </motion.fieldset>
          ) : null}
        </AnimatePresence>

        {state.message ? <p role="alert" className="mt-5 text-sm leading-6 text-amber-200">{state.message}</p> : null}

        <motion.button
          type="submit"
          disabled={isPending}
          whileHover={{ scale: isPending ? 1 : 1.015 }}
          whileTap={{ scale: isPending ? 1 : 0.97 }}
          className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
        >
          <Plus aria-hidden="true" className="size-4" />
          {isPending ? "Guardando…" : "Guardar cuenta"}
        </motion.button>
      </form>
    </FadeInUp>
  );
}

export function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-zinc-200">
      {label}
      <span className="mt-2 block">{children}</span>
      {error ? <span className="mt-1 block text-xs font-normal text-amber-200">{error}</span> : null}
    </label>
  );
}

export const inputClass = "min-h-12 w-full rounded-xl border border-white/10 bg-black/25 px-4 text-base text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/15";
