"use client";

import { CalendarRange, Layers, Store } from "lucide-react";
import { useActionState, useMemo, useState } from "react";

import { BrandLogo } from "@/components/brand-logos";
import { useLocale } from "@/components/locale-provider";
import { MSI_INSTALLMENT_COUNTS } from "@/lib/financial-operation";
import { initialFormState } from "@/lib/form-state";
import { allocateMinorUnits, decimalToMinor, formatMxn } from "@/lib/money";

import { createMsiPurchaseAction } from "./actions";

type CardOption = { id: string; name: string; lastFour: string | null };

const MSI_MERCHANTS = [
  { key: "Amazon", label: "Amazon" },
  { key: "Mercado Libre", label: "Mercado Libre" },
  { key: "Liverpool", label: "Liverpool" },
  { key: "Walmart", label: "Walmart" },
  { key: "Bodega Aurrera", label: "Aurrera" },
  { key: "Sam's Club", label: "Sam's Club" },
] as const;

type MerchantSelection = (typeof MSI_MERCHANTS)[number]["key"] | "OTHER";

export function MsiPurchaseForm({
  requestId,
  defaultDate,
  cards,
}: {
  requestId: string;
  defaultDate: string;
  cards: CardOption[];
}) {
  const { dict } = useLocale();
  const [state, formAction, isPending] = useActionState(createMsiPurchaseAction, initialFormState);
  const [merchantSelection, setMerchantSelection] = useState<MerchantSelection>("Amazon");
  const [customMerchant, setCustomMerchant] = useState("");
  const [itemDetail, setItemDetail] = useState("");
  const [amount, setAmount] = useState("");
  const [months, setMonths] = useState<number>(6);
  const error = (name: string) => state.errors?.[name]?.[0];

  const effectiveMerchant =
    merchantSelection === "OTHER" ? customMerchant.trim() : merchantSelection;

  const finalConcept = useMemo(() => {
    const detail = itemDetail.trim();
    if (effectiveMerchant && detail) return `${effectiveMerchant} · ${detail}`.slice(0, 120);
    if (effectiveMerchant) return effectiveMerchant.slice(0, 120);
    return detail.slice(0, 120);
  }, [effectiveMerchant, itemDetail]);

  const preview = useMemo(() => {
    const clean = amount.trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(clean)) return null;
    try {
      const principalMinor = decimalToMinor(clean);
      if (principalMinor <= 0n) return null;
      const parts = allocateMinorUnits(principalMinor, months);
      return {
        first: formatMxn(parts[0]),
        last: formatMxn(parts[parts.length - 1]),
        hasResidual: parts[0] !== parts[parts.length - 1],
      };
    } catch {
      return null;
    }
  }, [amount, months]);

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-7"
    >
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="installmentCount" value={months} />
      <input type="hidden" name="concept" value={finalConcept} />

      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eef3fa] text-[#2b4c7e]">
          <Layers aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-[#181816]">{dict.opForms.msiTitle}</h2>
          <p className="text-xs text-[#5e5b52]">
            {dict.opForms.msiSubtitle}
          </p>
        </div>
      </div>

      {/* Common MX MSI Merchants + Custom "Otra" */}
      <div className="mt-5">
        <p className="text-xs font-semibold text-[#181816]">{dict.opForms.msiWhereQuestion}</p>
        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MSI_MERCHANTS.map((merchant) => {
            const selected = merchantSelection === merchant.key;
            return (
              <button
                key={merchant.key}
                type="button"
                onClick={() => setMerchantSelection(merchant.key)}
                className={`flex min-h-11 items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition ${
                  selected
                    ? "border-[#2b4c7e] bg-[#eef3fa] text-[#2b4c7e]"
                    : "border-[#e5e1d8] bg-[#f7f6f2] text-[#181816] hover:border-[#d3cec2]"
                }`}
              >
                <BrandLogo name={merchant.key} size="sm" active={selected} />
                <span className="truncate">{merchant.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMerchantSelection("OTHER")}
            className={`flex min-h-11 items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition ${
              merchantSelection === "OTHER"
                ? "border-[#2b4c7e] bg-[#eef3fa] text-[#2b4c7e]"
                : "border-[#e5e1d8] bg-[#f7f6f2] text-[#5e5b52] hover:border-[#d3cec2] hover:text-[#181816]"
            }`}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#e5e1d8] text-[#181816]">
              <Store aria-hidden="true" className="size-4" />
            </span>
            <span className="truncate">{dict.opForms.msiOtherStore}</span>
          </button>
        </div>

        {merchantSelection === "OTHER" ? (
          <label className="mt-3 block text-xs font-semibold text-[#181816]">
            {dict.opForms.msiCustomStoreLabel}
            <input
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={customMerchant}
              onChange={(event) => setCustomMerchant(event.target.value)}
              placeholder={dict.opForms.msiCustomStorePlaceholder}
              className={inputClass}
            />
          </label>
        ) : null}
      </div>

      {/* Plazo MSI */}
      <div className="mt-5">
        <p className="text-xs font-semibold text-[#181816]">{dict.opForms.msiTermLabel}</p>
        <div className="mt-2 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
          {MSI_INSTALLMENT_COUNTS.map((count) => {
            const active = months === count;
            return (
              <button
                key={count}
                type="button"
                onClick={() => setMonths(count)}
                className={`min-h-10 rounded-xl border px-4 font-mono text-xs font-semibold transition ${
                  active
                    ? "border-[#2b4c7e] bg-[#2b4c7e] text-white"
                    : "border-[#d3cec2] bg-[#f7f6f2] text-[#5e5b52] hover:text-[#181816]"
                }`}
              >
                {count} MSI
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-[#181816]">
          {dict.opForms.msiWhatLabel}
          <input
            type="text"
            maxLength={60}
            value={itemDetail}
            onChange={(event) => setItemDetail(event.target.value)}
            placeholder={dict.opForms.msiWhatPlaceholder}
            className={inputClass}
          />
          {finalConcept ? (
            <span className="mt-1 block text-[11px] font-normal text-[#5e5b52]">
              {dict.opForms.msiSavedAs} <strong className="text-[#181816]">{finalConcept}</strong>
            </span>
          ) : null}
          {error("concept") ? <span className="mt-1 block text-xs font-normal text-[#b4432c]">{error("concept")}</span> : null}
        </label>

        <label className="block text-xs font-semibold text-[#181816]">
          {dict.opForms.msiTotalLabel}
          <input
            name="amount"
            inputMode="decimal"
            required
            pattern="[0-9]+([.][0-9]+)?"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="6000.00"
            className={inputClass}
          />
          {error("amount") ? <span className="mt-1 block text-xs font-normal text-[#b4432c]">{error("amount")}</span> : null}
        </label>

        <label className="block text-xs font-semibold text-[#181816]">
          {dict.opForms.msiCardLabel}
          <select name="creditAccountId" required defaultValue="" className={inputClass}>
            <option value="" disabled>{dict.opForms.selectCard}</option>
            {cards.map((card) => (
              <option key={card.id} value={card.id}>
                {card.name}{card.lastFour ? ` · ${card.lastFour}` : ""}
              </option>
            ))}
          </select>
          {error("creditAccountId") ? <span className="mt-1 block text-xs font-normal text-[#b4432c]">{error("creditAccountId")}</span> : null}
        </label>

        <label className="block text-xs font-semibold text-[#181816]">
          {dict.opForms.msiDateLabel}
          <input name="civilDate" type="date" required defaultValue={defaultDate} className={inputClass} />
        </label>
      </div>

      {preview ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d6e0f0] bg-[#eef3fa] p-3.5 text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-[#2b4c7e]">
            <CalendarRange aria-hidden="true" className="size-4" />
            {months} {dict.opForms.msiExactInstallments}
          </span>
          <span className="font-mono font-bold text-[#181816]">
            {preview.hasResidual
              ? `${preview.first} (${dict.opForms.msiFirstLabel}) · ${preview.last} (${dict.opForms.msiRestLabel})`
              : `${preview.first} ${dict.opForms.msiPerMonth}`}
          </span>
        </div>
      ) : null}

      {state.message ? (
        <p role="alert" className="mt-4 rounded-xl border border-[#9a6700]/25 bg-[#fef8e7] px-3.5 py-2.5 text-xs font-medium text-[#6b4800]">
          {state.message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending || cards.length === 0 || finalConcept.length < 2}
        className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2b4c7e] px-5 text-sm font-semibold text-white transition hover:bg-[#223d66] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        <Layers aria-hidden="true" className="size-4" />
        {isPending
          ? dict.opForms.msiSaving
          : `${dict.opForms.msiSavePrefix} ${effectiveMerchant || "MSI"} ${dict.opForms.msiSaveMid} ${months} MSI`}
      </button>
    </form>
  );
}

const inputClass =
  "mt-1.5 min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none transition placeholder:text-[#858074] focus:border-[#2b4c7e] focus:ring-2 focus:ring-[#2b4c7e]/15";
