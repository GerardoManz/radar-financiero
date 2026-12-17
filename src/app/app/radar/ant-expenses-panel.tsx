"use client";

import {
  CheckCircle2,
  Coffee,
  Flame,
  Minus,
  PenLine,
  Plus,
  ShoppingBag,
  Sparkles,
  Truck,
  Utensils,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState, useTransition } from "react";

import { createQuickOperationAction } from "@/app/app/operations/actions";
import { BrandLogo } from "@/components/brand-logos";
import { useLocale } from "@/components/locale-provider";
import { AnimatedMoneyFlip } from "@/components/motion-primitives";
import { decimalToMinor, formatMxn } from "@/lib/money";
import { projectAntHabitMinor, type RadarItemDto } from "@/lib/radar-insights";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };
type AntGroupKey = "all" | "drinks" | "food" | "mobility" | "impulse";

type AntPreset = {
  id: string;
  label: string;
  amount: string;
  defaultFreq: number;
  group: Exclude<AntGroupKey, "all">;
};

const ANT_GROUP_ICONS: Array<{ key: AntGroupKey; icon: typeof Coffee }> = [
  { key: "all", icon: Flame },
  { key: "drinks", icon: Coffee },
  { key: "food", icon: Utensils },
  { key: "mobility", icon: Truck },
  { key: "impulse", icon: ShoppingBag },
];

const ANT_PRESETS: ReadonlyArray<AntPreset> = [
  // Bebidas y café
  { id: "cafe", label: "Café de la mañana", amount: "65.00", defaultFreq: 4, group: "drinks" },
  { id: "agua", label: "Agua embotellada", amount: "22.00", defaultFreq: 5, group: "drinks" },
  { id: "refresco", label: "Refresco o jugo", amount: "28.00", defaultFreq: 4, group: "drinks" },
  { id: "energetica", label: "Bebida energética / té", amount: "45.00", defaultFreq: 3, group: "drinks" },

  // Comida y antojos
  { id: "tacos", label: "Tacos / garnachas", amount: "85.00", defaultFreq: 3, group: "food" },
  { id: "pan-tamal", label: "Pan dulce / tamal / atole", amount: "45.00", defaultFreq: 3, group: "food" },
  { id: "oxxo", label: "OXXO / 7-Eleven", amount: "65.00", defaultFreq: 4, group: "food" },
  { id: "botana", label: "Botanas / papitas / dulces", amount: "40.00", defaultFreq: 3, group: "food" },
  { id: "postre", label: "Helado / postre / nieve", amount: "55.00", defaultFreq: 2, group: "food" },
  { id: "comida-fuera", label: "Comida fuera / antojo", amount: "120.00", defaultFreq: 3, group: "food" },

  // Traslados y envíos
  { id: "delivery", label: "Uber Eats / Rappi / DiDi Food", amount: "155.00", defaultFreq: 2, group: "mobility" },
  { id: "uber", label: "Viaje corto Uber / DiDi", amount: "95.00", defaultFreq: 2, group: "mobility" },
  { id: "estacionamiento", label: "Estacionamiento / parquímetro", amount: "45.00", defaultFreq: 3, group: "mobility" },
  { id: "transporte", label: "Transporte extra / caseta", amount: "35.00", defaultFreq: 4, group: "mobility" },
  { id: "propina", label: "Propinas / viene-viene", amount: "30.00", defaultFreq: 4, group: "mobility" },

  // Compras rápidas
  { id: "recarga", label: "Recarga celular / datos", amount: "100.00", defaultFreq: 1, group: "impulse" },
  { id: "cigarros", label: "Cigarros / vape", amount: "95.00", defaultFreq: 2, group: "impulse" },
  { id: "comision", label: "Comisión de cajero / tienda", amount: "35.00", defaultFreq: 2, group: "impulse" },
  { id: "farmacia-suelta", label: "Farmacia / compra rápida", amount: "60.00", defaultFreq: 1, group: "impulse" },
  { id: "impulsiva", label: "Compra impulsiva / tiendita", amount: "110.00", defaultFreq: 2, group: "impulse" },
];

export function AntExpensesPanel({
  accounts,
  todayDate,
  antThresholdFormatted,
  detectedAntItems,
}: {
  accounts: AccountOption[];
  todayDate: string;
  antThresholdFormatted: string;
  detectedAntItems: RadarItemDto[];
}) {
  const router = useRouter();
  const { dict } = useLocale();
  const [group, setGroup] = useState<AntGroupKey>("all");
  const [mode, setMode] = useState<"preset" | "custom">("preset");
  const [selectedPresetId, setSelectedPresetId] = useState<string>(ANT_PRESETS[0].id);

  const [concept, setConcept] = useState<string>(ANT_PRESETS[0].label);
  const [amount, setAmount] = useState<string>(ANT_PRESETS[0].amount);
  const [weeklyCount, setWeeklyCount] = useState<number>(ANT_PRESETS[0].defaultFreq);
  const [accountId, setAccountId] = useState<string>(accounts[0]?.id ?? "");
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const visiblePresets = useMemo(
    () => (group === "all" ? ANT_PRESETS : ANT_PRESETS.filter((item) => item.group === group)),
    [group],
  );

  const projection = useMemo(() => {
    const clean = amount.trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(clean)) return null;
    try {
      const unitMinor = decimalToMinor(clean);
      if (unitMinor <= 0n) return null;
      return { unitMinor, ...projectAntHabitMinor(unitMinor, weeklyCount) };
    } catch {
      return null;
    }
  }, [amount, weeklyCount]);

  function selectPreset(preset: AntPreset) {
    setMode("preset");
    setSelectedPresetId(preset.id);
    setConcept(preset.label);
    setAmount(preset.amount);
    setWeeklyCount(preset.defaultFreq);
    setFeedback(null);
  }

  function startCustomMode() {
    setMode("custom");
    setSelectedPresetId("");
    setConcept("");
    setAmount("");
    setWeeklyCount(3);
    setFeedback(null);
  }

  function handleSaveReal(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);

    const trimmedConcept = concept.trim();
    const trimmedAmount = amount.trim();
    if (trimmedConcept.length < 2) {
      setFeedback({ ok: false, message: dict.antPanel.errConcept });
      return;
    }
    if (!/^\d+(?:\.\d{1,2})?$/.test(trimmedAmount)) {
      setFeedback({ ok: false, message: dict.antPanel.errAmount });
      return;
    }
    if (!accountId) {
      setFeedback({ ok: false, message: dict.antPanel.errAccount });
      return;
    }

    startTransition(async () => {
      const result = await createQuickOperationAction({
        requestId: crypto.randomUUID(),
        type: "PURCHASE",
        concept: trimmedConcept,
        amount: trimmedAmount,
        civilDate: todayDate,
        accountId,
      });
      setFeedback(result);
      if (result.ok) {
        if (mode === "custom") {
          setConcept("");
          setAmount("");
        }
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Left: Organized catalog of 20 everyday MX ant expenses + clear "+ Crear otro" button */}
        <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#181816]">{dict.antPanel.catalogTitle}</h2>
              <p className="mt-0.5 text-xs text-[#5e5b52]">
                {dict.antPanel.catalogSubtitlePrefix} {antThresholdFormatted}.
              </p>
            </div>

            <button
              type="button"
              onClick={startCustomMode}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition ${
                mode === "custom"
                  ? "bg-[#155e4b] text-white"
                  : "border border-[#155e4b] bg-[#eaf3ef] text-[#155e4b] hover:bg-[#dcece4]"
              }`}
            >
              <PenLine aria-hidden="true" className="size-3.5" />
              {dict.antPanel.createCustom}
            </button>
          </div>

          {/* 4 logical category tabs */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {ANT_GROUP_ICONS.map(({ key, icon: Icon }) => {
              const active = group === key;
              const label =
                key === "all"
                  ? dict.antPanel.groupAll
                  : key === "drinks"
                    ? dict.antPanel.groupDrinks
                    : key === "food"
                      ? dict.antPanel.groupFood
                      : key === "mobility"
                        ? dict.antPanel.groupMobility
                        : dict.antPanel.groupImpulse;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setGroup(key)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
                    active
                      ? "border-[#181816] bg-[#181816] text-white"
                      : "border-[#e5e1d8] bg-[#f7f6f2] text-[#5e5b52] hover:text-[#181816]"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Clean responsive grid with full names (no truncation bug) */}
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {visiblePresets.map((preset) => {
              const selected = mode === "preset" && selectedPresetId === preset.id;
              return (
                <motion.button
                  key={preset.id}
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => selectPreset(preset)}
                  className={`flex min-h-12 items-center justify-between gap-2.5 rounded-xl border p-2.5 text-left transition ${
                    selected
                      ? "border-[#9a6700] bg-[#fef8e7]"
                      : "border-[#e5e1d8] bg-[#f7f6f2] hover:border-[#d3cec2]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <BrandLogo name={preset.label} category="ant" size="sm" active={selected} />
                    <span className="text-xs font-semibold leading-snug text-[#181816]">
                      {preset.label}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#9a6700]">
                    ${preset.amount}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Right: Unified Direct Save + Annual Impact Calculator */}
        <section className="flex flex-col justify-between rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6">
          <form onSubmit={handleSaveReal} className="space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#e5e1d8] pb-3.5">
              <div>
                <p className="text-xs font-semibold text-[#9a6700]">
                  {mode === "custom" ? dict.antPanel.customBadge : dict.antPanel.selectedBadge}
                </p>
                <h3 className="mt-0.5 text-base font-bold text-[#181816]">
                  {mode === "custom" ? dict.antPanel.customHeading : concept || dict.antPanel.customizeHeading}
                </h3>
              </div>
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#fef8e7] text-[#9a6700]">
                <Flame aria-hidden="true" className="size-4" />
              </span>
            </div>

            <label className="block text-xs font-semibold text-[#181816]">
              {dict.antPanel.whatLabel}
              <input
                required
                minLength={2}
                maxLength={80}
                value={concept}
                onChange={(event) => setConcept(event.target.value)}
                placeholder={dict.antPanel.whatPlaceholder}
                className={inputClass}
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-[#181816]">
                {dict.antPanel.costLabel}
                <input
                  required
                  inputMode="decimal"
                  pattern="[0-9]+([.][0-9]+)?"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="50.00"
                  className={`${inputClass} font-mono`}
                />
              </label>

              <div>
                <p className="text-xs font-semibold text-[#181816]">{dict.antPanel.weeklyFreqLabel}</p>
                <div className="mt-1.5 flex min-h-11 items-center justify-between rounded-xl border border-[#d3cec2] bg-white px-1.5">
                  <button
                    type="button"
                    aria-label={dict.antPanel.lessWeeklyAria}
                    onClick={() => setWeeklyCount((v) => Math.max(1, v - 1))}
                    className="grid size-8 place-items-center rounded-lg bg-[#f0eee8] text-[#181816]"
                  >
                    <Minus aria-hidden="true" className="size-3.5" />
                  </button>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#9a6700]">
                    {weeklyCount}{dict.antPanel.perWeekSuffix}
                  </span>
                  <button
                    type="button"
                    aria-label={dict.antPanel.moreWeeklyAria}
                    onClick={() => setWeeklyCount((v) => Math.min(21, v + 1))}
                    className="grid size-8 place-items-center rounded-lg bg-[#f0eee8] text-[#181816]"
                  >
                    <Plus aria-hidden="true" className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {projection ? (
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#ebd9a7] bg-[#fef8e7] p-3 text-center">
                <div>
                  <p className="text-[10px] font-medium text-[#6b4800]">{dict.antPanel.weekCol}</p>
                  <p data-private-money="true" className="mt-0.5 font-mono text-xs font-bold text-[#181816]">
                    <AnimatedMoneyFlip value={formatMxn(projection.weeklyMinor)} />
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-medium text-[#6b4800]">{dict.antPanel.monthCol}</p>
                  <p data-private-money="true" className="mt-0.5 font-mono text-xs font-bold text-[#9a6700]">
                    <AnimatedMoneyFlip value={formatMxn(projection.monthlyMinor)} />
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-medium text-[#6b4800]">{dict.antPanel.yearCol}</p>
                  <p data-private-money="true" className="mt-0.5 font-mono text-xs font-bold text-[#b4432c]">
                    <AnimatedMoneyFlip value={formatMxn(projection.annualMinor)} />
                  </p>
                </div>
              </div>
            ) : null}

            {accounts.length > 0 ? (
              <label className="block text-xs font-semibold text-[#181816]">
                {dict.antPanel.paidWithLabel}
                <select
                  value={accountId}
                  onChange={(event) => setAccountId(event.target.value)}
                  className={inputClass}
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}{acc.lastFour ? ` · ${acc.lastFour}` : ""}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="rounded-xl border border-[#9a6700]/25 bg-[#fef8e7] p-3 text-xs text-[#6b4800]">
                {dict.antPanel.firstCreatePrefix}{" "}
                <Link href="/app/accounts" className="font-semibold underline">
                  {dict.antPanel.createAccountLink}
                </Link>{" "}
                {dict.antPanel.firstCreateSuffix}
              </p>
            )}

            {feedback ? (
              <p
                role="status"
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
                  feedback.ok
                    ? "border border-[#d6e7df] bg-[#eaf3ef] text-[#155e4b]"
                    : "border border-[#b4432c]/25 bg-[#fdf1ee] text-[#b4432c]"
                }`}
              >
                {feedback.ok ? <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" /> : <Sparkles aria-hidden="true" className="size-4 shrink-0" />}
                {feedback.message}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isPending || accounts.length === 0 || concept.trim().length < 2 || !amount.trim()}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#155e4b] px-4 text-sm font-semibold text-white transition hover:bg-[#0f493a] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus aria-hidden="true" className="size-4" />
              {isPending ? dict.antPanel.savingExpense : dict.antPanel.saveTodayButton}
            </button>
          </form>
        </section>
      </div>

      {/* Real detected ant-expenses from user's history */}
      {detectedAntItems.length > 0 ? (
        <section className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
          <h3 className="text-sm font-bold text-[#181816]">
            {dict.antPanel.detectedHeading} ({detectedAntItems.length})
          </h3>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {detectedAntItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <BrandLogo name={item.name} category="ant" size="sm" active />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#181816]">{item.name}</p>
                    <p className="truncate text-[11px] text-[#5e5b52]">{item.subtitle}</p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p data-private-money="true" className="font-mono text-xs font-bold text-[#b4432c]">
                    {item.formattedMonthly}
                  </p>
                  <p className="text-[10px] text-[#5e5b52]">{dict.antPanel.perMonthSuffix}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

const inputClass =
  "mt-1.5 min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none transition placeholder:text-[#858074] focus:border-[#155e4b]";
