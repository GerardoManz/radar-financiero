"use client";

import { Building2, X } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";

import { BankLogo } from "@/components/bank-logos";
import { detectMexicanBank, MEXICAN_BANKS } from "@/lib/mexican-banks";

export function BankPicker({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (nextValue: string) => void;
  error?: string;
}) {
  const matchedPreset = detectMexicanBank(value, null);
  const hasInitialCustom = Boolean(value.trim()) && !matchedPreset;
  const [customMode, setCustomMode] = useState<boolean>(hasInitialCustom);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#181816]">
          Banco o institución financiera (15 más comunes en México)
        </span>
        {value ? (
          <button
            type="button"
            onClick={() => {
              setCustomMode(false);
              onChange("");
            }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5e5b52] hover:text-[#181816]"
          >
            <X aria-hidden="true" className="size-3" />
            Quitar selección
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4">
        {MEXICAN_BANKS.map((bank) => {
          const selected = !customMode && matchedPreset?.key === bank.key;
          return (
            <motion.button
              key={bank.key}
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setCustomMode(false);
                onChange(bank.name);
              }}
              aria-pressed={selected}
              className={`flex min-h-10 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                selected
                  ? "border-[#155e4b] bg-[#eaf3ef] text-[#155e4b] ring-1 ring-[#155e4b]/30"
                  : "border-[#e5e1d8] bg-[#f7f6f2] text-[#181816] hover:border-[#d3cec2] hover:bg-white"
              }`}
            >
              <BankLogo bankKey={bank.key} size="xs" />
              <span className="truncate">{bank.shortName}</span>
            </motion.button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            setCustomMode(true);
            if (matchedPreset) onChange("");
          }}
          aria-pressed={customMode}
          className={`flex min-h-10 items-center gap-2 rounded-xl border border-dashed px-2.5 py-1.5 text-left text-xs font-semibold transition ${
            customMode
              ? "border-[#155e4b] bg-[#eaf3ef] text-[#155e4b]"
              : "border-[#d3cec2] bg-white text-[#5e5b52] hover:border-[#155e4b] hover:text-[#155e4b]"
          }`}
        >
          <Building2 aria-hidden="true" className="size-4 shrink-0" />
          <span className="truncate">+ Otro banco</span>
        </button>
      </div>

      {customMode ? (
        <input
          name="institution"
          maxLength={80}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Escribe el nombre (ej. Klar, Stori, Spin, GBM, Caja Popular…)"
          className="min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none transition placeholder:text-[#858074] focus:border-[#155e4b] focus:ring-2 focus:ring-[#155e4b]/15"
        />
      ) : (
        <input type="hidden" name="institution" value={value} />
      )}

      {error ? <p className="text-xs font-normal text-[#b4432c]">{error}</p> : null}
    </div>
  );
}
