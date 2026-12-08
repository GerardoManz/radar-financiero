"use client";

import { CalendarRange, Layers } from "lucide-react";
import { motion } from "motion/react";
import { useActionState, useMemo, useState } from "react";

import { MSI_INSTALLMENT_COUNTS } from "@/lib/financial-operation";
import { initialFormState } from "@/lib/form-state";
import { allocateMinorUnits, decimalToMinor, formatMxn } from "@/lib/money";

import { createMsiPurchaseAction } from "./actions";

type CardOption = { id: string; name: string; lastFour: string | null };

export function MsiPurchaseForm({
  requestId,
  defaultDate,
  cards,
}: {
  requestId: string;
  defaultDate: string;
  cards: CardOption[];
}) {
  const [state, formAction, isPending] = useActionState(createMsiPurchaseAction, initialFormState);
  const [amount, setAmount] = useState("");
  const [months, setMonths] = useState<number>(6);
  const error = (name: string) => state.errors?.[name]?.[0];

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
    <form action={formAction} className="rounded-[2rem] border border-violet-400/20 bg-violet-400/[0.05] p-5 sm:p-7">
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="installmentCount" value={months} />

      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-violet-400/15 text-violet-300">
          <Layers aria-hidden="true" className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">Meses sin intereses</p>
          <h2 className="mt-1 text-xl font-semibold text-white">Compra a MSI con cuotas exactas</h2>
        </div>
      </div>

      <p className="mt-3 text-xs leading-5 text-zinc-400">
        Reconoce el consumo y la deuda total hoy; las cuotas programan el calendario con residuos asignados centavo a centavo en las primeras mensualidades.
      </p>

      <div className="mt-5">
        <p className="text-xs font-medium text-zinc-300">Plazo (meses)</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {MSI_INSTALLMENT_COUNTS.map((count) => {
            const active = months === count;
            return (
              <motion.button
                key={count}
                type="button"
                whileTap={{ scale: 0.93 }}
                onClick={() => setMonths(count)}
                className={`min-h-10 rounded-xl border px-4 font-mono text-xs font-semibold transition ${
                  active
                    ? "border-violet-300/60 bg-violet-400 text-violet-950"
                    : "border-white/10 bg-black/25 text-zinc-300 hover:border-violet-400/40"
                }`}
              >
                {count} MSI
              </motion.button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium text-zinc-200">
          Concepto
          <span className="mt-2 block">
            <input name="concept" required minLength={2} maxLength={120} placeholder="Ej. Laptop o vuelo" className={inputClass} />
          </span>
          {error("concept") ? <span className="mt-1 block text-xs text-amber-200">{error("concept")}</span> : null}
        </label>

        <label className="block text-sm font-medium text-zinc-200">
          Importe total (MXN)
          <span className="mt-2 block">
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
          </span>
          {error("amount") ? <span className="mt-1 block text-xs text-amber-200">{error("amount")}</span> : null}
        </label>

        <label className="block text-sm font-medium text-zinc-200">
          Tarjeta de crédito
          <span className="mt-2 block">
            <select name="creditAccountId" required defaultValue="" className={inputClass}>
              <option value="" disabled>Selecciona una tarjeta</option>
              {cards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.name}{card.lastFour ? ` · ${card.lastFour}` : ""}
                </option>
              ))}
            </select>
          </span>
          {error("creditAccountId") ? <span className="mt-1 block text-xs text-amber-200">{error("creditAccountId")}</span> : null}
        </label>

        <label className="block text-sm font-medium text-zinc-200">
          Fecha de compra
          <span className="mt-2 block">
            <input name="civilDate" type="date" required defaultValue={defaultDate} className={inputClass} />
          </span>
        </label>
      </div>

      {preview ? (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-400/25 bg-black/30 p-4 text-xs"
        >
          <span className="inline-flex items-center gap-2 text-violet-200">
            <CalendarRange aria-hidden="true" className="size-4" />
            {months} cuotas mensuales exactas
          </span>
          <span className="font-mono font-semibold text-white">
            {preview.hasResidual ? `${preview.first} (primeras) · ${preview.last} (resto)` : `${preview.first} / mes`}
          </span>
        </motion.div>
      ) : null}

      {state.message ? <p role="alert" className="mt-5 text-sm text-amber-200">{state.message}</p> : null}

      <motion.button
        type="submit"
        disabled={isPending || cards.length === 0}
        whileHover={{ scale: isPending || cards.length === 0 ? 1 : 1.015 }}
        whileTap={{ scale: isPending || cards.length === 0 ? 1 : 0.97 }}
        className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-400 px-5 text-sm font-semibold text-violet-950 transition hover:bg-violet-300 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        <Layers aria-hidden="true" className="size-4" />
        {isPending ? "Programando MSI…" : `Guardar a ${months} MSI`}
      </motion.button>
    </form>
  );
}

const inputClass = "min-h-12 w-full rounded-xl border border-white/10 bg-black/25 px-4 text-base text-white outline-none transition placeholder:text-zinc-500 focus:border-violet-400/60 focus:ring-2 focus:ring-violet-400/15";
