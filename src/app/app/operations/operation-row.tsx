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

const inputClass =
  "min-h-10 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none transition placeholder:text-[#858074] focus:border-[#155e4b] focus:ring-2 focus:ring-[#155e4b]/15";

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
    <article className="rounded-2xl border border-[#e5e1d8] bg-white p-4 shadow-[0_1px_2px_rgba(24,24,22,0.03)] transition-colors hover:border-[#d3cec2]">
      <div className="flex items-center gap-3.5">
        {detectBrandKey(operation.concept) !== "generic" && !isReversal && !isRefund ? (
          <BrandLogo name={operation.concept} size="sm" active={operation.status === "POSTED"} />
        ) : (
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f0eee8] text-[#155e4b]">
            <Icon aria-hidden="true" className="size-4" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-sm font-semibold text-[#181816]">{operation.concept}</p>
            {operation.categoryName ? (
              <span className="rounded-full bg-[#f0eee8] px-2 py-0.5 text-[10px] font-medium text-[#5e5b52]">
                {operation.categoryName}
              </span>
            ) : null}
            {operation.isAntExpense ? (
              <span className="rounded-full bg-[#fef8e7] px-2 py-0.5 text-[10px] font-semibold text-[#9a6700]">
                Hormiga
              </span>
            ) : null}
            {isRefund ? (
              <span className="rounded-full bg-[#eef3fa] px-2 py-0.5 text-[10px] font-semibold text-[#2b4c7e]">
                Devolución
              </span>
            ) : null}
            {operation.stateLabel ? (
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeClass(operation.stateLabel)}`}>
                {operation.stateLabel}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 truncate text-xs text-[#5e5b52]">
            {operation.civilDate} · {operation.accountName}
            {operation.refundedFormatted ? (
              <>
                {" · Devuelto: "}
                <span data-private-money="true" className="font-mono">{operation.refundedFormatted}</span>
              </>
            ) : null}
          </p>
          {operation.stateNote ? <p className="mt-0.5 truncate text-xs text-[#858074]">{operation.stateNote}</p> : null}
        </div>
        <p
          data-private-money="true"
          className={`shrink-0 font-mono text-sm font-bold tabular-nums ${
            operation.type === "INCOME" || isRefund
              ? "text-[#155e4b]"
              : operation.type === "PURCHASE"
                ? "text-[#b4432c]"
                : "text-[#181816]"
          }`}
        >
          {sign}{operation.amount}
        </p>
      </div>

      {/* Existing Splits Display */}
      {operation.splits.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#e5e1d8] pt-2.5">
          {operation.splits.map((split) => (
            <span
              key={split.id}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e1d8] bg-[#f7f6f2] px-2.5 py-1 text-[11px] text-[#5e5b52]"
            >
              <span>{split.description}</span>
              <span data-private-money="true" className="font-mono font-semibold text-[#181816]">{split.amountFormatted}</span>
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
              <button
                type="submit"
                disabled={reversePending}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#e5e1d8] bg-[#f7f6f2] px-2.5 text-xs font-medium text-[#5e5b52] transition hover:border-[#9a6700]/40 hover:text-[#9a6700] disabled:opacity-60"
              >
                <Undo2 aria-hidden="true" className="size-3.5" />
                {reversePending ? "Revirtiendo…" : "Revertir"}
              </button>
            </form>
          ) : null}

          {canRefund ? (
            <button
              type="button"
              onClick={() => setPanel((prev) => (prev === "refund" ? "none" : "refund"))}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#d6e0f0] bg-[#eef3fa] px-2.5 text-xs font-medium text-[#2b4c7e] transition hover:bg-[#e1eaf7]"
            >
              <CornerUpLeft aria-hidden="true" className="size-3.5" />
              Devolución
            </button>
          ) : null}

          {canSplit ? (
            <button
              type="button"
              onClick={() => setPanel((prev) => (prev === "split" ? "none" : "split"))}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#d6e7df] bg-[#eaf3ef] px-2.5 text-xs font-medium text-[#155e4b] transition hover:bg-[#dcece4]"
            >
              <Split aria-hidden="true" className="size-3.5" />
              Desglosar
            </button>
          ) : null}

          {canReplace ? (
            <button
              type="button"
              onClick={() => setPanel((prev) => (prev === "replace" ? "none" : "replace"))}
              aria-expanded={panel === "replace"}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#d3cec2] bg-white px-2.5 text-xs font-medium text-[#181816] transition hover:bg-[#f0eee8]"
            >
              {panel === "replace" ? <X aria-hidden="true" className="size-3.5" /> : <ShoppingBag aria-hidden="true" className="size-3.5" />}
              {panel === "replace" ? "Cancelar" : "Crear reemplazo"}
            </button>
          ) : null}
        </div>
      ) : null}

      {reverseState.message && panel === "none" ? (
        <p role="alert" className="mt-3 text-xs font-medium text-[#b4432c]">{reverseState.message}</p>
      ) : null}

      <AnimatePresence initial={false}>
        {panel === "refund" && canRefund ? (
          <motion.form
            key="refund-form"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            action={refundAction}
            className="mt-3 overflow-hidden"
          >
            <div className="space-y-3 rounded-xl border border-[#d6e0f0] bg-[#f7f9fc] p-4">
              <input type="hidden" name="requestId" value={refundRequestId} />
              <input type="hidden" name="originalOperationId" value={operation.id} />
              <p className="text-xs font-bold text-[#2b4c7e]">Registrar devolución (parcial o total)</p>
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
              {refundState.message ? <p role="alert" className="text-xs font-medium text-[#b4432c]">{refundState.message}</p> : null}
              <div className="flex gap-2">
                <button type="submit" disabled={refundPending} className="min-h-9 rounded-xl bg-[#2b4c7e] px-4 text-xs font-semibold text-white hover:bg-[#223d66] disabled:opacity-60">
                  {refundPending ? "Guardando…" : "Guardar devolución"}
                </button>
                <button type="button" onClick={() => setPanel("none")} className="min-h-9 rounded-xl border border-[#d3cec2] bg-white px-3 text-xs text-[#5e5b52]">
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
            className="mt-3 overflow-hidden"
          >
            <div className="space-y-3 rounded-xl border border-[#d6e7df] bg-[#f7faf8] p-4">
              <input type="hidden" name="requestId" value={splitRequestId} />
              <input type="hidden" name="operationId" value={operation.id} />
              <input type="hidden" name="splitsJson" value={JSON.stringify(splitRows)} />
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#155e4b]">Desglosar ticket ({operation.amount})</p>
                <button
                  type="button"
                  onClick={() => setSplitRows((prev) => [...prev, { description: `Partida ${prev.length + 1}`, amount: "" }])}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d3cec2] bg-white px-2.5 py-1 text-[11px] font-medium text-[#181816]"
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
                      className="min-h-10 flex-1 rounded-xl border border-[#d3cec2] bg-white px-3 text-xs text-[#181816] outline-none"
                    />
                    <input
                      value={row.amount}
                      inputMode="decimal"
                      onChange={(event) =>
                        setSplitRows((prev) => prev.map((r, i) => (i === idx ? { ...r, amount: event.target.value } : r)))
                      }
                      placeholder="0.00"
                      className="min-h-10 w-28 rounded-xl border border-[#d3cec2] bg-white px-3 font-mono text-xs text-[#181816] outline-none"
                    />
                    {splitRows.length > 2 ? (
                      <button
                        type="button"
                        onClick={() => setSplitRows((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Eliminar partida"
                        className="grid size-9 place-items-center rounded-lg text-[#5e5b52] hover:bg-[#eae6dc]"
                      >
                        <Trash2 aria-hidden="true" className="size-3.5" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
              {splitState.message ? <p role="alert" className="text-xs font-medium text-[#b4432c]">{splitState.message}</p> : null}
              <div className="flex gap-2">
                <button type="submit" disabled={splitPending} className="min-h-9 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white hover:bg-[#0f493a] disabled:opacity-60">
                  {splitPending ? "Guardando…" : "Guardar desglose"}
                </button>
                <button type="button" onClick={() => setPanel("none")} className="min-h-9 rounded-xl border border-[#d3cec2] bg-white px-3 text-xs text-[#5e5b52]">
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
            transition={{ duration: 0.2 }}
            action={replaceAction}
            className="mt-3 overflow-hidden"
          >
            <div className="space-y-4 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-4">
              <input type="hidden" name="requestId" value={replaceRequestId} />
              <input type="hidden" name="operationId" value={operation.id} />
              <div>
                <p className="text-xs font-bold text-[#181816]">Crear reemplazo</p>
                <p className="mt-0.5 text-xs text-[#5e5b52]">El movimiento original queda revertido y este lo sustituye.</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-xs font-semibold transition ${type === "PURCHASE" ? "border-[#155e4b] bg-[#eaf3ef] text-[#155e4b]" : "border-[#d3cec2] bg-white text-[#5e5b52]"}`}>
                  <input type="radio" name="type" value="PURCHASE" checked={type === "PURCHASE"} onChange={() => setType("PURCHASE")} className="sr-only" />
                  <ShoppingBag aria-hidden="true" className="size-4" />
                  Compra
                </label>
                <label className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-xs font-semibold transition ${type === "INCOME" ? "border-[#155e4b] bg-[#eaf3ef] text-[#155e4b]" : "border-[#d3cec2] bg-white text-[#5e5b52]"}`}>
                  <input type="radio" name="type" value="INCOME" checked={type === "INCOME"} onChange={() => setType("INCOME")} className="sr-only" />
                  <ArrowDownToLine aria-hidden="true" className="size-4" />
                  Ingreso
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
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

              {replaceState.message ? <p role="alert" className="text-xs font-medium text-[#b4432c]">{replaceState.message}</p> : null}

              <button
                type="submit"
                disabled={replacePending || accounts.length === 0}
                className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white transition hover:bg-[#0f493a] disabled:opacity-60"
              >
                {replacePending ? "Guardando…" : "Guardar reemplazo"}
              </button>
            </div>
          </motion.form>
        ) : null}
      </AnimatePresence>
    </article>
  );
}

function badgeClass(label: string): string {
  if (label === "Anulada" || label === "Revertida" || label === "Pendiente") {
    return "border-[#9a6700]/25 bg-[#fef8e7] text-[#6b4800]";
  }
  return "border-[#d6e7df] bg-[#eaf3ef] text-[#155e4b]";
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-semibold text-[#181816]">
      {label}
      <span className="mt-1.5 block">{children}</span>
      {error ? <span className="mt-1 block text-xs font-normal text-amber-200">{error}</span> : null}
    </label>
  );
}
