"use client";

import {
  ArrowDownToLine,
  CornerUpLeft,
  CreditCard,
  Plus,
  Repeat2,
  RotateCcw,
  ShoppingBag,
  Split,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useActionState, useState } from "react";

import { BrandLogo, detectBrandKey } from "@/components/brand-logos";
import type { FinancialOperationDto } from "@/data/financial-operations";
import { initialFormState } from "@/lib/form-state";

import {
  createRefundAction,
  replaceOperationAction,
  reverseOperationAction,
  saveSplitsAction,
} from "./actions";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };

type OperationRowProps = {
  operation: FinancialOperationDto;
  accounts: AccountOption[];
  defaultDate: string;
  reverseRequestId: string;
  replaceRequestId: string;
  refundRequestId: string;
  splitRequestId: string;
};

const inputClass = "min-h-11 w-full rounded-xl border border-white/10 bg-black/25 px-4 text-base text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/15";

export function OperationRow({
  operation,
  accounts,
  defaultDate,
  reverseRequestId,
  replaceRequestId,
  refundRequestId,
  splitRequestId,
}: OperationRowProps) {
  const [panel, setPanel] = useState<"none" | "replace" | "refund" | "split">("none");
  const [type, setType] = useState<"PURCHASE" | "INCOME">(
    operation.type === "INCOME" ? "INCOME" : "PURCHASE",
  );
  const [splitRows, setSplitRows] = useState<Array<{ description: string; amount: string }>>([
    { description: "Partida 1", amount: "" },
    { description: "Partida 2", amount: "" },
  ]);

  const [reverseState, reverseAction, reversePending] = useActionState(reverseOperationAction, initialFormState);
  const [replaceState, replaceAction, replacePending] = useActionState(replaceOperationAction, initialFormState);
  const [refundState, refundAction, refundPending] = useActionState(createRefundAction, initialFormState);
  const [splitState, splitAction, splitPending] = useActionState(saveSplitsAction, initialFormState);

  const isReversal = operation.type === "REVERSAL";
  const isRefund = operation.type === "REFUND";
  const hasReplacement = operation.replacementId !== null;
  const canReverse = operation.status === "POSTED" && !isReversal;
  const canReplace = operation.status === "REVERSED" && !isReversal && !hasReplacement;
  const canRefund = operation.type === "PURCHASE" && operation.status === "POSTED" && operation.remainingRefundableDecimal !== null;
  const canSplit = operation.type === "PURCHASE" && operation.status === "POSTED";

  const Icon = isReversal
    ? RotateCcw
    : isRefund
      ? CornerUpLeft
      : operation.type === "PURCHASE"
        ? ShoppingBag
        : operation.type === "TRANSFER"
          ? Repeat2
          : operation.type === "CARD_PAYMENT"
            ? CreditCard
            : ArrowDownToLine;

  const sign = isReversal || operation.type === "TRANSFER"
    ? ""
    : operation.type === "PURCHASE" || operation.type === "CARD_PAYMENT"
      ? "−"
      : "+";

  return (
    <motion.article
      layout
      whileHover={{ y: -1.5 }}
      transition={{ type: "spring", stiffness: 340, damping: 28 }}
      className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition-colors hover:border-white/20"
    >
      <div className="flex items-center gap-4">
        {detectBrandKey(operation.concept) !== "generic" && !isReversal && !isRefund ? (
          <BrandLogo name={operation.concept} size="sm" active={operation.status === "POSTED"} />
        ) : (
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-black/25 text-emerald-300">
            <Icon aria-hidden="true" className="size-4" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate font-medium text-white">{operation.concept}</p>
            {operation.categoryName ? (
              <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                {operation.categoryName}
              </span>
            ) : null}
            {operation.isAntExpense ? (
              <span className="rounded-full border border-amber-400/35 bg-amber-400/12 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-200">
                Hormiga
              </span>
            ) : null}
            {isRefund ? (
              <span className="rounded-full border border-sky-400/35 bg-sky-400/12 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-200">
                Devolución
              </span>
            ) : null}
            {operation.stateLabel ? (
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${badgeClass(operation.stateLabel)}`}>
                {operation.stateLabel}
              </span>
            ) : null}
          </div>
          <p className="mt-1 truncate text-xs text-zinc-400">
            {operation.civilDate} · {operation.accountName}
            {operation.refundedFormatted ? ` · Devuelto: ${operation.refundedFormatted}` : ""}
          </p>
          {operation.stateNote ? <p className="mt-1 truncate text-xs text-zinc-500">{operation.stateNote}</p> : null}
        </div>
        <p className="shrink-0 font-mono text-sm font-semibold tabular-nums text-white">{sign}{operation.amount}</p>
      </div>

      {/* Existing Splits Display */}
      {operation.splits.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/8 pt-2.5">
          {operation.splits.map((split) => (
            <span
              key={split.id}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/25 px-2.5 py-1 text-[11px] text-zinc-300"
            >
              <span>{split.description}</span>
              <span className="font-mono text-zinc-100">{split.amountFormatted}</span>
            </span>
          ))}
        </div>
      ) : null}

      {(canReverse || canReplace || canRefund || canSplit) ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {canReverse ? (
            <form action={reverseAction}>
              <input type="hidden" name="requestId" value={reverseRequestId} />
              <input type="hidden" name="operationId" value={operation.id} />
              <motion.button
                type="submit"
                disabled={reversePending}
                whileTap={{ scale: 0.94 }}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 text-xs font-medium text-amber-100 transition hover:bg-amber-400/20 disabled:opacity-60"
              >
                <Undo2 aria-hidden="true" className="size-3.5" />
                {reversePending ? "Revirtiendo…" : "Revertir"}
              </motion.button>
            </form>
          ) : null}

          {canRefund ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setPanel((prev) => (prev === "refund" ? "none" : "refund"))}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-400/10 px-3 text-xs font-medium text-sky-100 transition hover:bg-sky-400/20"
            >
              <CornerUpLeft aria-hidden="true" className="size-3.5" />
              Devolución
            </motion.button>
          ) : null}

          {canSplit ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setPanel((prev) => (prev === "split" ? "none" : "split"))}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-violet-400/30 bg-violet-400/10 px-3 text-xs font-medium text-violet-100 transition hover:bg-violet-400/20"
            >
              <Split aria-hidden="true" className="size-3.5" />
              Desglosar
            </motion.button>
          ) : null}

          {canReplace ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setPanel((prev) => (prev === "replace" ? "none" : "replace"))}
              aria-expanded={panel === "replace"}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3 text-xs font-medium text-zinc-100 transition hover:bg-white/10"
            >
              {panel === "replace" ? <X aria-hidden="true" className="size-3.5" /> : <ShoppingBag aria-hidden="true" className="size-3.5" />}
              {panel === "replace" ? "Cancelar" : "Crear reemplazo"}
            </motion.button>
          ) : null}
        </div>
      ) : null}

      {reverseState.message && panel === "none" ? (
        <p role="alert" className="mt-3 text-xs leading-5 text-amber-200">{reverseState.message}</p>
      ) : null}

      <AnimatePresence initial={false}>
        {panel === "refund" && canRefund ? (
          <motion.form
            key="refund-form"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            action={refundAction}
            className="mt-4 overflow-hidden"
          >
            <div className="space-y-3 rounded-2xl border border-sky-400/25 bg-sky-400/[0.06] p-4">
              <input type="hidden" name="requestId" value={refundRequestId} />
              <input type="hidden" name="originalOperationId" value={operation.id} />
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-300">
                Registrar devolución (parcial o total)
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Concepto">
                  <input name="concept" required minLength={2} maxLength={120} defaultValue={`Devolución ${operation.concept}`.slice(0, 120)} className={inputClass} />
                </Field>
                <Field label={`Importe (máx. $${operation.remainingRefundableDecimal})`}>
                  <input name="amount" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" defaultValue={operation.remainingRefundableDecimal ?? ""} className={inputClass} />
                </Field>
                <Field label="Fecha">
                  <input name="civilDate" type="date" required defaultValue={defaultDate} className={inputClass} />
                </Field>
              </div>
              {refundState.message ? <p role="alert" className="text-xs text-amber-200">{refundState.message}</p> : null}
              <div className="flex gap-2">
                <button type="submit" disabled={refundPending} className="min-h-10 rounded-xl bg-sky-300 px-4 text-xs font-semibold text-sky-950 hover:bg-sky-200 disabled:opacity-60">
                  {refundPending ? "Guardando…" : "Guardar devolución"}
                </button>
                <button type="button" onClick={() => setPanel("none")} className="min-h-10 rounded-xl border border-white/15 px-3 text-xs text-zinc-200">
                  Cancelar
                </button>
              </div>
            </div>
          </motion.form>
        ) : null}

        {panel === "split" && canSplit ? (
          <motion.form
            key="split-form"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            action={splitAction}
            className="mt-4 overflow-hidden"
          >
            <div className="space-y-3 rounded-2xl border border-violet-400/25 bg-violet-400/[0.06] p-4">
              <input type="hidden" name="requestId" value={splitRequestId} />
              <input type="hidden" name="operationId" value={operation.id} />
              <input type="hidden" name="splitsJson" value={JSON.stringify(splitRows)} />
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-300">
                  Desglosar ticket ({operation.amount})
                </p>
                <button
                  type="button"
                  onClick={() => setSplitRows((prev) => [...prev, { description: `Partida ${prev.length + 1}`, amount: "" }])}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/25 px-2.5 py-1 text-[11px] text-zinc-200"
                >
                  <Plus aria-hidden="true" className="size-3" />
                  Partida
                </button>
              </div>
              <div className="space-y-2">
                {splitRows.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      value={row.description}
                      onChange={(event) =>
                        setSplitRows((prev) => prev.map((r, i) => (i === idx ? { ...r, description: event.target.value } : r)))
                      }
                      placeholder="Ej. Despensa"
                      className="min-h-10 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 text-xs text-white outline-none"
                    />
                    <input
                      value={row.amount}
                      inputMode="decimal"
                      onChange={(event) =>
                        setSplitRows((prev) => prev.map((r, i) => (i === idx ? { ...r, amount: event.target.value } : r)))
                      }
                      placeholder="0.00"
                      className="min-h-10 w-28 rounded-xl border border-white/10 bg-black/30 px-3 font-mono text-xs text-white outline-none"
                    />
                    {splitRows.length > 2 ? (
                      <button
                        type="button"
                        onClick={() => setSplitRows((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Eliminar partida"
                        className="grid size-9 place-items-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
                      >
                        <Trash2 aria-hidden="true" className="size-3.5" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
              {splitState.message ? <p role="alert" className="text-xs text-amber-200">{splitState.message}</p> : null}
              <div className="flex gap-2">
                <button type="submit" disabled={splitPending} className="min-h-10 rounded-xl bg-violet-400 px-4 text-xs font-semibold text-violet-950 hover:bg-violet-300 disabled:opacity-60">
                  {splitPending ? "Guardando…" : "Guardar desglose"}
                </button>
                <button type="button" onClick={() => setPanel("none")} className="min-h-10 rounded-xl border border-white/15 px-3 text-xs text-zinc-200">
                  Cancelar
                </button>
              </div>
            </div>
          </motion.form>
        ) : null}

        {panel === "replace" && !hasReplacement ? (
          <motion.form
            key="replace-form"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            action={replaceAction}
            className="mt-4 overflow-hidden"
          >
            <div className="space-y-4 rounded-2xl border border-white/10 bg-black/20 p-4">
              <input type="hidden" name="requestId" value={replaceRequestId} />
              <input type="hidden" name="operationId" value={operation.id} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">Crear reemplazo</p>
                <p className="mt-1 text-xs text-zinc-400">El hecho original queda revertido y este lo sustituye con el mismo enlace.</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className={`cursor-pointer rounded-xl border p-3 transition ${type === "PURCHASE" ? "border-emerald-400/40 bg-emerald-400/10" : "border-white/10 bg-black/20"}`}>
                  <input type="radio" name="type" value="PURCHASE" checked={type === "PURCHASE"} onChange={() => setType("PURCHASE")} className="sr-only" />
                  <ShoppingBag aria-hidden="true" className="size-4 text-emerald-300" />
                  <span className="mt-2 block text-sm font-semibold text-white">Compra</span>
                </label>
                <label className={`cursor-pointer rounded-xl border p-3 transition ${type === "INCOME" ? "border-emerald-400/40 bg-emerald-400/10" : "border-white/10 bg-black/20"}`}>
                  <input type="radio" name="type" value="INCOME" checked={type === "INCOME"} onChange={() => setType("INCOME")} className="sr-only" />
                  <ArrowDownToLine aria-hidden="true" className="size-4 text-emerald-300" />
                  <span className="mt-2 block text-sm font-semibold text-white">Ingreso</span>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Concepto" error={replaceState.errors?.concept?.[0]}>
                  <input name="concept" required minLength={2} maxLength={120} defaultValue={operation.concept} className={inputClass} />
                </Field>
                <Field label="Importe (MXN)" error={replaceState.errors?.amount?.[0]}>
                  <input name="amount" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" defaultValue={operation.amount.replace(/[^0-9.]/g, "")} className={inputClass} />
                </Field>
                <Field label="Fecha" error={replaceState.errors?.civilDate?.[0]}>
                  <input name="civilDate" type="date" required defaultValue={defaultDate} className={inputClass} />
                </Field>
                <Field label="Cuenta" error={replaceState.errors?.accountId?.[0]}>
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

              {replaceState.message ? <p role="alert" className="text-xs leading-5 text-amber-200">{replaceState.message}</p> : null}

              <motion.button
                type="submit"
                disabled={replacePending || accounts.length === 0}
                whileTap={{ scale: 0.96 }}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 disabled:opacity-60"
              >
                {replacePending ? "Guardando…" : "Guardar reemplazo"}
              </motion.button>
            </div>
          </motion.form>
        ) : null}
      </AnimatePresence>
    </motion.article>
  );
}

function badgeClass(label: string): string {
  if (label === "Anulada" || label === "Revertida" || label === "Pendiente") {
    return "border-amber-400/30 bg-amber-400/10 text-amber-100";
  }
  return "border-emerald-400/30 bg-emerald-400/10 text-emerald-100";
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-medium text-zinc-200">
      {label}
      <span className="mt-1.5 block">{children}</span>
      {error ? <span className="mt-1 block text-xs font-normal text-amber-200">{error}</span> : null}
    </label>
  );
}
