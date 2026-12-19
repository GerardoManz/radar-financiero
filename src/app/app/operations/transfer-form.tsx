"use client";

import { Repeat2 } from "lucide-react";
import { useActionState } from "react";

import { useLocale } from "@/components/locale-provider";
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
  const { dict } = useLocale();
  const [state, formAction, isPending] = useActionState(createTransferAction, initialFormState);
  const fieldError = (name: string) => state.errors?.[name]?.[0];

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-7"
    >
      <input type="hidden" name="requestId" value={requestId} />
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-[#eef3fa] text-[#2b4c7e]">
          <Repeat2 aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-[#181816]">{dict.opForms.transferTitle}</h2>
          <p className="text-xs text-[#5e5b52]">{dict.opForms.transferSubtitle}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label={dict.opForms.conceptLabel} error={fieldError("concept")}>
          <input name="concept" required minLength={2} maxLength={120} defaultValue={dict.opForms.transferDefaultConcept} className={inputClass} />
        </Field>
        <Field label={dict.opForms.amountLabel} error={fieldError("amount")}>
          <input name="amount" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" placeholder="0.00" className={inputClass} />
        </Field>
        <Field label={dict.opForms.transferFromLabel} error={fieldError("sourceAccountId")}>
          <AccountSelect name="sourceAccountId" accounts={accounts} placeholder={dict.opForms.selectAccount} />
        </Field>
        <Field label={dict.opForms.transferToLabel} error={fieldError("destinationAccountId")}>
          <AccountSelect name="destinationAccountId" accounts={accounts} placeholder={dict.opForms.selectAccount} />
        </Field>
        <Field label={dict.opForms.dateLabel} error={fieldError("civilDate")}>
          <input name="civilDate" type="date" required defaultValue={defaultDate} className={inputClass} />
        </Field>
      </div>

      {state.message ? (
        <p role="alert" className="mt-4 rounded-xl border border-[#9a6700]/25 bg-[#fef8e7] px-3.5 py-2.5 text-xs font-medium text-[#6b4800]">
          {state.message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={isPending || accounts.length < 2}
        className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2b4c7e] px-5 text-sm font-semibold text-white transition hover:bg-[#223d66] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        <Repeat2 aria-hidden="true" className="size-4" />
        {isPending ? dict.opForms.transferSaving : dict.opForms.transferSave}
      </button>
    </form>
  );
}

function AccountSelect({ name, accounts, placeholder }: { name: string; accounts: AccountOption[]; placeholder: string }) {
  return (
    <select name={name} required defaultValue="" className={inputClass}>
      <option value="" disabled>{placeholder}</option>
      {accounts.map((account) => (
        <option key={account.id} value={account.id}>
          {account.name}{account.lastFour ? ` · ${account.lastFour}` : ""}
        </option>
      ))}
    </select>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-semibold text-[#181816]">
      {label}<span className="mt-1.5 block">{children}</span>
      {error ? <span className="mt-1 block text-xs font-normal text-[#b4432c]">{error}</span> : null}
    </label>
  );
}

const inputClass =
  "min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none transition placeholder:text-[#858074] focus:border-[#2b4c7e] focus:ring-2 focus:ring-[#2b4c7e]/15";
