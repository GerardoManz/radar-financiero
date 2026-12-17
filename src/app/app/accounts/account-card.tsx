"use client";

import { Archive, Pencil, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useActionState, useState } from "react";

import { BankLogo } from "@/components/bank-logos";
import { useLocale } from "@/components/locale-provider";
import type { FinancialAccountDto } from "@/data/financial-accounts";
import { initialFormState } from "@/lib/form-state";
import { resolveAccountInstitutionLabel } from "@/lib/mexican-banks";

import { Field, inputClass } from "./account-form";
import { archiveAccountAction, updateAccountAction } from "./actions";
import { BankPicker } from "./bank-picker";

type AccountCardProps = {
  account: FinancialAccountDto;
  editRequestId: string;
  archiveRequestId: string;
};

export function AccountCard({ account, editRequestId, archiveRequestId }: AccountCardProps) {
  const { dict } = useLocale();
  const [mode, setMode] = useState<"idle" | "edit" | "confirm">("idle");
  const [selectedType, setSelectedType] = useState(account.type);
  const [editInstitution, setEditInstitution] = useState(account.institution ?? "");
  const [editState, editAction, editPending] = useActionState(updateAccountAction, initialFormState);
  const [archiveState, archiveAction, archivePending] = useActionState(archiveAccountAction, initialFormState);

  const archived = account.status === "ARCHIVED";
  const showCardFields = selectedType === "CREDIT_CARD" && selectedType !== account.type;
  const resolvedInstitution = resolveAccountInstitutionLabel({
    institution: account.institution,
    accountName: account.name,
    accountType: account.type,
  });

  return (
    <article className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] transition-colors hover:border-[#d3cec2]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <BankLogo
            bankKey={resolvedInstitution.bank?.key}
            institution={account.institution}
            accountName={account.name}
            accountType={account.type}
            size="lg"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-base font-bold text-[#181816]">{account.name}</p>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  resolvedInstitution.bank || account.institution
                    ? "bg-[#eaf3ef] text-[#155e4b]"
                    : resolvedInstitution.isCashFallback
                      ? "bg-[#f0eee8] text-[#181816]"
                      : "bg-[#f0eee8] text-[#858074]"
                }`}
              >
                {resolvedInstitution.displayLabel}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#5e5b52]">
              {dict.accountsUi.types[account.type]}
              {account.lastFour ? ` · •••• ${account.lastFour}` : ""}
            </p>
          </div>
        </div>

        {archived ? (
          <span className="shrink-0 rounded-full bg-[#f0eee8] px-2.5 py-0.5 text-[11px] font-semibold text-[#5e5b52]">
            {dict.accountsUi.archivedBadge}
          </span>
        ) : null}
      </div>

      <p className="mt-5 text-xs font-medium text-[#5e5b52]">{dict.accountsUi.currentBalance}</p>
      <p data-private-money="true" className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#181816]">
        {account.currentBalance}
      </p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#5e5b52]">
        <span>
          {dict.accountsUi.initialBalance} <span data-private-money="true" className="font-mono">{account.openingBalance}</span>
        </span>
        {account.creditLimit ? (
          <span>
            {dict.accountsUi.limitPrefix} <span data-private-money="true" className="font-mono">{account.creditLimit}</span>
          </span>
        ) : null}
      </div>

      {!archived ? (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#e5e1d8] pt-4">
          <button
            type="button"
            onClick={() => setMode((current) => (current === "edit" ? "idle" : "edit"))}
            aria-expanded={mode === "edit"}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#e5e1d8] bg-[#f7f6f2] px-3 text-xs font-semibold text-[#181816] transition hover:bg-[#eae6dc]"
          >
            <Pencil aria-hidden="true" className="size-3.5" />
            {dict.accountsUi.editButton}
          </button>
          <button
            type="button"
            onClick={() => setMode((current) => (current === "confirm" ? "idle" : "confirm"))}
            aria-expanded={mode === "confirm"}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#e5e1d8] bg-white px-3 text-xs font-medium text-[#5e5b52] transition hover:border-[#9a6700]/40 hover:text-[#9a6700]"
          >
            <Archive aria-hidden="true" className="size-3.5" />
            {dict.accountsUi.archiveButton}
          </button>
        </div>
      ) : null}

      <AnimatePresence initial={false}>
        {mode === "edit" ? (
          <motion.form
            key="edit-form"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            action={editAction}
            className="mt-4 overflow-hidden"
          >
            <div className="space-y-4 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-4">
              <input type="hidden" name="requestId" value={editRequestId} />
              <input type="hidden" name="accountId" value={account.id} />
              <p className="text-xs font-bold text-[#181816]">{dict.accountsUi.editHeading}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={dict.accountsUi.nameLabel} error={editState.errors?.name?.[0]}>
                  <input name="name" required minLength={2} maxLength={80} defaultValue={account.name} className={inputClass} />
                </Field>
                <Field label={dict.accountsUi.typeLabel} error={editState.errors?.type?.[0]}>
                  <select
                    name="type"
                    value={selectedType}
                    onChange={(event) => {
                      const next = event.target.value as typeof account.type;
                      setSelectedType(next);
                      if (next === "CASH") setEditInstitution("");
                    }}
                    className={inputClass}
                  >
                    <option value="CASH">{dict.accountsUi.types.CASH}</option>
                    <option value="CHECKING">{dict.accountsUi.types.CHECKING}</option>
                    <option value="SAVINGS">{dict.accountsUi.types.SAVINGS}</option>
                    <option value="CREDIT_CARD">{dict.accountsUi.types.CREDIT_CARD}</option>
                    <option value="INVESTMENT">{dict.accountsUi.types.INVESTMENT}</option>
                  </select>
                </Field>
              </div>

              {selectedType !== "CASH" ? (
                <BankPicker
                  value={editInstitution}
                  onChange={setEditInstitution}
                  error={editState.errors?.institution?.[0]}
                />
              ) : (
                <input type="hidden" name="institution" value="" />
              )}

              {selectedType !== "CASH" ? (
                <Field label={dict.accountsUi.lastFourLabel} error={editState.errors?.lastFour?.[0]}>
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
              ) : (
                <input type="hidden" name="lastFour" value="" />
              )}

              {showCardFields ? (
                <fieldset className="grid gap-3 rounded-xl border border-[#d6e7df] bg-white p-3.5 sm:grid-cols-3">
                  <legend className="px-1 text-xs font-semibold text-[#155e4b]">{dict.accountsUi.cardDetailsLegend}</legend>
                  <Field label={dict.accountsUi.statementDayLabel} error={editState.errors?.statementDay?.[0]}>
                    <input name="statementDay" type="number" min={1} max={31} required className={inputClass} />
                  </Field>
                  <Field label={dict.accountsUi.paymentDueDayLabel} error={editState.errors?.paymentDueDay?.[0]}>
                    <input name="paymentDueDay" type="number" min={1} max={31} required className={inputClass} />
                  </Field>
                  <Field label={dict.accountsUi.creditLimitLabel} error={editState.errors?.creditLimit?.[0]}>
                    <input name="creditLimit" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" placeholder="50000.00" className={inputClass} />
                  </Field>
                </fieldset>
              ) : null}

              {editState.message ? <p role="alert" className="text-xs font-medium text-[#b4432c]">{editState.message}</p> : null}

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={editPending}
                  className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white transition hover:bg-[#0f493a] disabled:opacity-60"
                >
                  {editPending ? dict.common.saving : dict.accountsUi.saveChanges}
                </button>
                <button
                  type="button"
                  onClick={() => setMode("idle")}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#d3cec2] bg-white px-3.5 text-xs font-medium text-[#5e5b52] hover:text-[#181816]"
                >
                  <X aria-hidden="true" className="size-3.5" />
                  {dict.accountsUi.cancel}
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
            transition={{ duration: 0.2 }}
            action={archiveAction}
            className="mt-4 overflow-hidden"
          >
            <div className="space-y-3 rounded-xl border border-[#9a6700]/25 bg-[#fef8e7] p-4">
              <input type="hidden" name="requestId" value={archiveRequestId} />
              <input type="hidden" name="accountId" value={account.id} />
              <div>
                <p className="text-sm font-semibold text-[#6b4800]">{dict.accountsUi.archiveConfirmTitle}</p>
                <p className="mt-1 text-xs leading-5 text-[#7a5a14]">
                  {dict.accountsUi.archiveConfirmDesc}
                </p>
              </div>
              {archiveState.message ? <p role="alert" className="text-xs text-[#b4432c]">{archiveState.message}</p> : null}
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={archivePending}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#9a6700] px-4 text-xs font-semibold text-white transition hover:bg-[#7d5300] disabled:opacity-60"
                >
                  <Archive aria-hidden="true" className="size-3.5" />
                  {archivePending ? dict.accountsUi.archiving : dict.accountsUi.confirmArchive}
                </button>
                <button
                  type="button"
                  onClick={() => setMode("idle")}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#d3cec2] bg-white px-3.5 text-xs font-medium text-[#5e5b52]"
                >
                  <X aria-hidden="true" className="size-3.5" />
                  {dict.accountsUi.cancel}
                </button>
              </div>
            </div>
          </motion.form>
        ) : null}
      </AnimatePresence>
    </article>
  );
}
