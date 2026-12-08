"use client";

import { Archive, CreditCard, Landmark, Pencil, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useActionState, useState } from "react";

import type { FinancialAccountDto } from "@/data/financial-accounts";

import { initialFormState } from "@/lib/form-state";

import { Field, inputClass } from "./account-form";
import {
  archiveAccountAction,
  updateAccountAction,
} from "./actions";

const typeLabels = {
  CASH: "Efectivo",
  CHECKING: "Cuenta bancaria",
  SAVINGS: "Ahorro",
  CREDIT_CARD: "Tarjeta de crédito",
  INVESTMENT: "Inversión",
} as const;

type AccountCardProps = {
  account: FinancialAccountDto;
  editRequestId: string;
  archiveRequestId: string;
};

export function AccountCard({ account, editRequestId, archiveRequestId }: AccountCardProps) {
  const [mode, setMode] = useState<"idle" | "edit" | "confirm">("idle");
  const [selectedType, setSelectedType] = useState(account.type);
  const [editState, editAction, editPending] = useActionState(updateAccountAction, initialFormState);
  const [archiveState, archiveAction, archivePending] = useActionState(archiveAccountAction, initialFormState);

  const archived = account.status === "ARCHIVED";
  const Icon = account.type === "CREDIT_CARD" ? CreditCard : Landmark;
  const showCardFields = selectedType === "CREDIT_CARD" && selectedType !== account.type;

  return (
    <motion.article
      layout
      whileHover={{ y: -2 }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      className="rounded-3xl border border-white/10 bg-white/[0.045] p-5 transition-colors hover:border-white/20"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate font-semibold text-white">{account.name}</p>
          <p className="mt-1 text-xs text-zinc-400">{typeLabels[account.type]}{account.lastFour ? ` · •••• ${account.lastFour}` : ""}</p>
          {account.institution ? <p className="mt-1 truncate text-xs text-zinc-500">{account.institution}</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {archived ? (
            <span className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-300">Archivada</span>
          ) : null}
          <Icon aria-hidden="true" className="size-5 text-emerald-300" />
        </div>
      </div>

      <p className="mt-6 text-xs text-zinc-400">Saldo actual</p>
      <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-white">{account.currentBalance}</p>
      <p className="mt-2 text-xs text-zinc-500">Saldo inicial: {account.openingBalance}</p>
      {account.creditLimit ? <p className="mt-1 text-xs text-zinc-400">Límite: {account.creditLimit}</p> : null}

      {!archived ? (
        <div className="mt-5 flex flex-wrap gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => setMode((current) => current === "edit" ? "idle" : "edit")}
            aria-expanded={mode === "edit"}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 text-sm font-medium text-zinc-100 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300"
          >
            <Pencil aria-hidden="true" className="size-4" />
            Editar
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => setMode((current) => current === "confirm" ? "idle" : "confirm")}
            aria-expanded={mode === "confirm"}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 text-sm font-medium text-amber-100 transition hover:bg-amber-400/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
          >
            <Archive aria-hidden="true" className="size-4" />
            Archivar
          </motion.button>
        </div>
      ) : null}

      <AnimatePresence initial={false}>
        {mode === "edit" ? (
          <motion.form
            key="edit-form"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            action={editAction}
            className="mt-5 overflow-hidden"
          >
            <div className="space-y-4 rounded-2xl border border-white/10 bg-black/20 p-4">
              <input type="hidden" name="requestId" value={editRequestId} />
              <input type="hidden" name="accountId" value={account.id} />
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">Editar cuenta</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nombre" error={editState.errors?.name?.[0]}>
                  <input name="name" required minLength={2} maxLength={80} defaultValue={account.name} className={inputClass} />
                </Field>
                <Field label="Tipo" error={editState.errors?.type?.[0]}>
                  <select
                    name="type"
                    value={selectedType}
                    onChange={(event) => setSelectedType(event.target.value as typeof account.type)}
                    className={inputClass}
                  >
                    <option value="CASH">Efectivo</option>
                    <option value="CHECKING">Cuenta bancaria</option>
                    <option value="SAVINGS">Ahorro</option>
                    <option value="CREDIT_CARD">Tarjeta de crédito</option>
                    <option value="INVESTMENT">Inversión</option>
                  </select>
                </Field>
                <Field label="Institución" error={editState.errors?.institution?.[0]}>
                  <input name="institution" maxLength={80} defaultValue={account.institution ?? ""} placeholder="Opcional" className={inputClass} />
                </Field>
                <Field label="Últimos cuatro" error={editState.errors?.lastFour?.[0]}>
                  <input
                    name="lastFour"
                    inputMode="numeric"
                    pattern="[0-9]{4}"
                    maxLength={4}
                    required={selectedType === "CREDIT_CARD"}
                    defaultValue={account.lastFour ?? ""}
                    placeholder="1234"
                    className={inputClass}
                  />
                </Field>
              </div>

              <AnimatePresence initial={false}>
                {showCardFields ? (
                  <motion.fieldset
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="grid gap-4 overflow-hidden rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.04] p-4 sm:grid-cols-3"
                  >
                    <legend className="px-2 text-sm font-medium text-emerald-200">Configuración de la nueva tarjeta</legend>
                    <Field label="Día de corte" error={editState.errors?.statementDay?.[0]}>
                      <input name="statementDay" type="number" min={1} max={31} required className={inputClass} />
                    </Field>
                    <Field label="Día límite" error={editState.errors?.paymentDueDay?.[0]}>
                      <input name="paymentDueDay" type="number" min={1} max={31} required className={inputClass} />
                    </Field>
                    <Field label="Límite (MXN)" error={editState.errors?.creditLimit?.[0]}>
                      <input name="creditLimit" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" placeholder="50000.00" className={inputClass} />
                    </Field>
                  </motion.fieldset>
                ) : null}
              </AnimatePresence>

              {editState.message ? <p role="alert" className="text-sm leading-6 text-amber-200">{editState.message}</p> : null}

              <div className="flex flex-wrap gap-2">
                <motion.button
                  type="submit"
                  disabled={editPending}
                  whileTap={{ scale: 0.96 }}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 disabled:cursor-wait disabled:opacity-60"
                >
                  {editPending ? "Guardando…" : "Guardar cambios"}
                </motion.button>
                <button
                  type="button"
                  onClick={() => setMode("idle")}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-medium text-zinc-200 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300"
                >
                  <X aria-hidden="true" className="size-4" />
                  Cancelar
                </button>
              </div>
            </div>
          </motion.form>
        ) : null}

        {mode === "confirm" ? (
          <motion.form
            key="archive-form"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            action={archiveAction}
            className="mt-5 overflow-hidden"
          >
            <div className="space-y-4 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] p-4">
              <input type="hidden" name="requestId" value={archiveRequestId} />
              <input type="hidden" name="accountId" value={account.id} />
              <div>
                <p className="text-sm font-semibold text-amber-100">¿Archivar esta cuenta?</p>
                <p className="mt-1 text-sm leading-6 text-amber-100/80">
                  Conserva todo su historial, pero deja de aceptar operaciones y cambios nuevos.
                </p>
              </div>
              {archiveState.message ? <p role="alert" className="text-sm leading-6 text-amber-200">{archiveState.message}</p> : null}
              <div className="flex flex-wrap gap-2">
                <motion.button
                  type="submit"
                  disabled={archivePending}
                  whileTap={{ scale: 0.96 }}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 text-sm font-semibold text-amber-950 transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300 disabled:cursor-wait disabled:opacity-60"
                >
                  <Archive aria-hidden="true" className="size-4" />
                  {archivePending ? "Archivando…" : "Sí, archivar"}
                </motion.button>
                <button
                  type="button"
                  onClick={() => setMode("idle")}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-medium text-zinc-200 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300"
                >
                  <X aria-hidden="true" className="size-4" />
                  Cancelar
                </button>
              </div>
            </div>
          </motion.form>
        ) : null}
      </AnimatePresence>
    </motion.article>
  );
}
