"use client";

import { CreditCard } from "lucide-react";
import { useActionState } from "react";

import { useLocale } from "@/components/locale-provider";
import { initialFormState } from "@/lib/form-state";

import { createCardPaymentAction } from "./actions";

type AccountOption = { id: string; name: string; lastFour: string | null };

export function CardPaymentForm({ requestId, defaultDate, sources, cards }: {
  requestId: string;
  defaultDate: string;
  sources: AccountOption[];
  cards: AccountOption[];
}) {
  const { dict } = useLocale();
  const [state, formAction, isPending] = useActionState(createCardPaymentAction, initialFormState);
  const error = (name: string) => state.errors?.[name]?.[0];

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-7"
    >
      <input type="hidden" name="requestId" value={requestId} />
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-[#fef8e7] text-[#9a6700]">
          <CreditCard aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-[#181816]">{dict.opForms.paymentTitle}</h2>
          <p className="text-xs text-[#5e5b52]">{dict.opForms.paymentSubtitle}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label={dict.opForms.conceptLabel} error={error("concept")}>
          <input name="concept" required defaultValue={dict.opForms.paymentDefaultConcept} className={inputClass} />
        </Field>
        <Field label={dict.opForms.amountLabel} error={error("amount")}>
          <input name="amount" inputMode="decimal" required pattern="[0-9]+([.][0-9]+)?" placeholder="0.00" className={inputClass} />
        </Field>
        <Field label={dict.opForms.paymentFromLabel} error={error("sourceAccountId")}>
          <Select name="sourceAccountId" accounts={sources} placeholder={dict.opForms.selectAccount} />
        </Field>
        <Field label={dict.opForms.paymentCardLabel} error={error("creditAccountId")}>
          <Select name="creditAccountId" accounts={cards} placeholder={dict.opForms.selectCard} />
        </Field>
        <Field label={dict.opForms.dateLabel} error={error("civilDate")}>
          <input name="civilDate" type="date" required defaultValue={defaultDate} className={inputClass} />
        </Field>
      </div>

      <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#5e5b52]">
        <input type="checkbox" name="applyToInstallments" value="true" defaultChecked className="size-4 accent-[#155e4b]" />
        {dict.opForms.paymentFifoLabel}
      </label>

      {state.message ? (
        <p role="alert" className="mt-4 rounded-xl border border-[#9a6700]/25 bg-[#fef8e7] px-3.5 py-2.5 text-xs font-medium text-[#6b4800]">
          {state.message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending || sources.length === 0 || cards.length === 0}
        className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#155e4b] px-5 text-sm font-semibold text-white transition hover:bg-[#0f493a] disabled:opacity-50 sm:w-auto"
      >
        {isPending ? dict.opForms.paymentSaving : dict.opForms.paymentSave}
      </button>
    </form>
  );
}

function Select({ name, accounts, placeholder }: { name: string; accounts: AccountOption[]; placeholder: string }) {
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
  "min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none focus:border-[#155e4b] focus:ring-2 focus:ring-[#155e4b]/15";
