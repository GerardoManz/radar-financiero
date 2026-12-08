"use client";

import { Plus, Wifi } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useActionState, useState } from "react";

import { FadeInUp, SpotlightCard } from "@/components/motion-primitives";
import { initialFormState } from "@/lib/form-state";

import { createAccountAction } from "./actions";

export function AccountForm({ requestId }: { requestId: string }) {
  const [state, formAction, isPending] = useActionState(createAccountAction, initialFormState);
  const [type, setType] = useState("CHECKING");
  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [lastFour, setLastFour] = useState("");
  const [statementDay, setStatementDay] = useState("");
  const [paymentDueDay, setPaymentDueDay] = useState("");
  const [creditLimit, setCreditLimit] = useState("");
  const isCreditCard = type === "CREDIT_CARD";

  const fieldError = (field: string) => state.errors?.[field]?.[0];

  return (
    <FadeInUp delay={0.08}>
      <form action={formAction} className="rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 sm:p-7">
        <input type="hidden" name="requestId" value={requestId} />
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">Nueva cuenta</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Agrega dónde vive tu dinero</h2>
        </div>

        {/* Live 3D Credit Card Preview when CREDIT_CARD is selected */}
        <AnimatePresence initial={false}>
          {isCreditCard ? (
            <motion.div
              key="card-3d-preview"
              initial={{ opacity: 0, height: 0, rotateX: -18, scale: 0.94 }}
              animate={{ opacity: 1, height: "auto", rotateX: 0, scale: 1 }}
              exit={{ opacity: 0, height: 0, rotateX: 12, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 280, damping: 24 }}
              className="mt-6 overflow-hidden"
            >
              <SpotlightCard
                accent="#34D399"
                className="mx-auto max-w-md rounded-3xl border border-emerald-300/30 bg-gradient-to-br from-[#0e2620] via-[#0b1520] to-[#1d1430] p-5 shadow-2xl shadow-emerald-950/50"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-300">
                      {institution.trim() || "Institución financiera"}
                    </p>
                    <p className="mt-1 text-base font-semibold text-white">
                      {name.trim() || "Mi Tarjeta de Crédito"}
                    </p>
                  </div>
                  <Wifi aria-hidden="true" className="size-5 rotate-90 text-emerald-300/80" />
                </div>

                {/* Metallic chip */}
                <div className="mt-5 flex items-center gap-3">
                  <div className="h-7 w-10 rounded-md border border-amber-300/45 bg-gradient-to-br from-amber-200/70 to-amber-500/40" />
                  <p className="font-mono text-base tracking-[0.22em] text-zinc-100">
                    •••• •••• •••• {lastFour.padEnd(4, "•").slice(0, 4)}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-end justify-between gap-2 border-t border-white/10 pt-3 text-xs">
                  <div className="flex gap-4 text-zinc-300">
                    <span>Corte: <strong className="font-mono text-white">{statementDay || "—"}</strong></span>
                    <span>Pago: <strong className="font-mono text-white">{paymentDueDay || "—"}</strong></span>
                  </div>
                  <span className="font-mono text-emerald-200">
                    Límite: {creditLimit ? `$${creditLimit} MXN` : "Sin definir"}
                  </span>
                </div>
              </SpotlightCard>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <Field label="Nombre" error={fieldError("name")}>
            <input
              name="name"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={isCreditCard ? "Ej. Tarjeta Nu / BBVA" : "Cuenta principal"}
              className={inputClass}
            />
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
            <input
              name="institution"
              maxLength={80}
              value={institution}
              onChange={(event) => setInstitution(event.target.value)}
              placeholder="Ej. BBVA, Nu, Banamex (opcional)"
              className={inputClass}
            />
          </Field>
          <Field label="Últimos cuatro" error={fieldError("lastFour")}>
            <input
              name="lastFour"
              inputMode="numeric"
              pattern="[0-9]{4}"
              maxLength={4}
              required={isCreditCard}
              value={lastFour}
              onChange={(event) => setLastFour(event.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="1234"
              className={inputClass}
            />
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
              transition={{ type: "spring", stiffness: 280, damping: 26 }}
              className="mt-6 grid gap-5 overflow-hidden rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.05] p-4 sm:grid-cols-3"
            >
              <legend className="px-2 text-sm font-medium text-emerald-200">Configuración de tarjeta</legend>
              <Field label="Día de corte (1-31)" error={fieldError("statementDay")}>
                <input
                  name="statementDay"
                  type="number"
                  min={1}
                  max={31}
                  required
                  value={statementDay}
                  onChange={(event) => setStatementDay(event.target.value)}
                  placeholder="8"
                  className={inputClass}
                />
              </Field>
              <Field label="Día límite de pago (1-31)" error={fieldError("paymentDueDay")}>
                <input
                  name="paymentDueDay"
                  type="number"
                  min={1}
                  max={31}
                  required
                  value={paymentDueDay}
                  onChange={(event) => setPaymentDueDay(event.target.value)}
                  placeholder="28"
                  className={inputClass}
                />
              </Field>
              <Field label="Límite de crédito (MXN)" error={fieldError("creditLimit")}>
                <input
                  name="creditLimit"
                  inputMode="decimal"
                  required
                  pattern="[0-9]+([.][0-9]+)?"
                  value={creditLimit}
                  onChange={(event) => setCreditLimit(event.target.value)}
                  placeholder="35000.00"
                  className={inputClass}
                />
              </Field>
            </motion.fieldset>
          ) : null}
        </AnimatePresence>

        {state.message ? <p role="alert" className="mt-5 text-sm leading-6 text-amber-200">{state.message}</p> : null}

        <motion.button
          type="submit"
          disabled={isPending}
          whileHover={{ scale: isPending ? 1 : 1.02 }}
          whileTap={{ scale: isPending ? 1 : 0.96 }}
          className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 shadow-[0_0_24px_rgba(52,211,153,0.28)] transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
        >
          <Plus aria-hidden="true" className="size-4" />
          {isPending ? "Guardando…" : isCreditCard ? "Guardar tarjeta de crédito" : "Guardar cuenta"}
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
