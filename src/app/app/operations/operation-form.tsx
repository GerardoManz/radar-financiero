"use client";

import { ArrowDownToLine, ShoppingBag } from "lucide-react";
import { useActionState, useState } from "react";

import { BrandLogo } from "@/components/brand-logos";
import { useLocale } from "@/components/locale-provider";
import { initialFormState } from "@/lib/form-state";

import { createOperationAction } from "./actions";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };

const QUICK_PRESETS = [
  { label: "Gasolina", amount: "850.00", category: "essentials" },
  { label: "CFE (Luz)", amount: "650.00", category: "essentials" },
  { label: "Supermercado", amount: "1200.00", category: "essentials" },
  { label: "Internet", amount: "599.00", category: "essentials" },
  { label: "Farmacia", amount: "320.00", category: "essentials" },
  { label: "Spotify", amount: "129.00", category: "music" },
  { label: "Netflix", amount: "249.00", category: "streaming" },
  { label: "ChatGPT Plus", amount: "399.00", category: "ai" },
  { label: "Café diario", amount: "75.00", category: "ant" },
  { label: "OXXO", amount: "58.00", category: "ant" },
  { label: "Tacos / Antojos", amount: "85.00", category: "ant" },
] as const;

export function OperationForm({
  requestId,
  defaultDate,
  accounts,
  presetConcept,
  presetAmount,
}: {
  requestId: string;
  defaultDate: string;
  accounts: AccountOption[];
  presetConcept?: string;
  presetAmount?: string;
}) {
  const { dict } = useLocale();
  const [state, formAction, isPending] = useActionState(createOperationAction, initialFormState);
  const [type, setType] = useState<"PURCHASE" | "INCOME">("PURCHASE");
  const [concept, setConcept] = useState(presetConcept ?? "");
  const [amount, setAmount] = useState(presetAmount ?? "");
  const fieldError = (name: string) => state.errors?.[name]?.[0];

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-7"
    >
      <input type="hidden" name="requestId" value={requestId} />
      <h2 className="text-lg font-bold tracking-tight text-[#181816]">{dict.opForms.opTitle}</h2>
      <p className="mt-1 text-xs text-[#5e5b52]">
        {dict.opForms.opSubtitle}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <label
          className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition ${
            type === "PURCHASE"
              ? "border-[#155e4b] bg-[#eaf3ef] text-[#155e4b]"
              : "border-[#e5e1d8] bg-[#f7f6f2] text-[#5e5b52] hover:border-[#d3cec2]"
          }`}
        >
          <input type="radio" name="type" value="PURCHASE" checked={type === "PURCHASE"} onChange={() => setType("PURCHASE")} className="sr-only" />
          <ShoppingBag aria-hidden="true" className="size-4 shrink-0" />
          <span className="text-sm font-semibold">{dict.opForms.purchaseOption}</span>
        </label>
        <label
          className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition ${
            type === "INCOME"
              ? "border-[#155e4b] bg-[#eaf3ef] text-[#155e4b]"
              : "border-[#e5e1d8] bg-[#f7f6f2] text-[#5e5b52] hover:border-[#d3cec2]"
          }`}
        >
          <input type="radio" name="type" value="INCOME" checked={type === "INCOME"} onChange={() => setType("INCOME")} className="sr-only" />
          <ArrowDownToLine aria-hidden="true" className="size-4 shrink-0" />
          <span className="text-sm font-semibold">{dict.opForms.incomeOption}</span>
        </label>
      </div>

      {type === "PURCHASE" ? (
        <div className="mt-4">
          <p className="text-xs font-medium text-[#5e5b52]">{dict.opForms.quickShortcuts}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_PRESETS.map(({ label, amount: presetValue, category }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setConcept(label);
                  setAmount(presetValue);
                }}
                className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] pl-1.5 pr-3 text-xs font-medium text-[#181816] transition hover:border-[#155e4b]/40 hover:bg-[#eaf3ef]/50"
              >
                <BrandLogo name={label} category={category} size="sm" active />
                {label} · ${presetValue}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label={dict.opForms.conceptLabel} error={fieldError("concept")}>
          <input
            name="concept"
            required
            minLength={2}
            maxLength={120}
            value={concept}
            onChange={(event) => setConcept(event.target.value)}
            placeholder={type === "PURCHASE" ? dict.opForms.purchasePlaceholder : dict.opForms.incomePlaceholder}
            className={inputClass}
          />
        </Field>
        <Field label={dict.opForms.amountLabel} error={fieldError("amount")}>
          <input
            name="amount"
            inputMode="decimal"
            required
            pattern="[0-9]+([.][0-9]+)?"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0.00"
            className={inputClass}
          />
        </Field>
        <Field label={dict.opForms.dateLabel} error={fieldError("civilDate")}>
          <input name="civilDate" type="date" required defaultValue={defaultDate} className={inputClass} />
        </Field>
        <Field label={dict.opForms.accountLabel} error={fieldError("accountId")}>
          <select name="accountId" required defaultValue="" className={inputClass}>
            <option value="" disabled>{dict.opForms.selectAccount}</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id} disabled={type === "INCOME" && account.type === "CREDIT_CARD"}>
                {account.name}{account.lastFour ? ` · ${account.lastFour}` : ""}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {state.message ? (
        <p role="alert" className="mt-4 rounded-xl border border-[#9a6700]/25 bg-[#fef8e7] px-3.5 py-2.5 text-xs font-medium text-[#6b4800]">
          {state.message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={isPending || accounts.length === 0}
        className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#155e4b] px-5 text-sm font-semibold text-white transition hover:bg-[#0f493a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        {isPending ? dict.common.saving : dict.opForms.saveOperation}
      </button>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-semibold text-[#181816]">
      {label}
      <span className="mt-1.5 block">{children}</span>
      {error ? <span className="mt-1 block text-xs font-normal text-[#b4432c]">{error}</span> : null}
    </label>
  );
}

const inputClass =
  "min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none transition placeholder:text-[#858074] focus:border-[#155e4b] focus:ring-2 focus:ring-[#155e4b]/15";
