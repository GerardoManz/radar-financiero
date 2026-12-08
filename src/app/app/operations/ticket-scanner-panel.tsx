"use client";

import {
  Camera,
  CheckCircle2,
  ImageUp,
  ScanLine,
  Sparkles,
  Split,
  Wand2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { ChangeEvent, useActionState, useState } from "react";

import { BrandLogo } from "@/components/brand-logos";
import { AnimatedProgressBar } from "@/components/motion-primitives";
import { initialFormState } from "@/lib/form-state";
import { decimalToMinor, sumMinor } from "@/lib/money";
import {
  parseMexicanTicketText,
  SAMPLE_TICKETS,
  type ParsedTicketResult,
} from "@/lib/ticket-parser";

import { createOperationAction } from "./actions";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };

export function TicketScannerPanel({
  requestId,
  defaultDate,
  accounts,
}: {
  requestId: string;
  defaultDate: string;
  accounts: AccountOption[];
}) {
  const [state, formAction, isPending] = useActionState(createOperationAction, initialFormState);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scanStatus, setScanStatus] = useState("");
  const [parsed, setParsed] = useState<ParsedTicketResult | null>(null);

  const [concept, setConcept] = useState("");
  const [amount, setAmount] = useState("");
  const [civilDate, setCivilDate] = useState(defaultDate);
  const [includeSplits, setIncludeSplits] = useState(false);

  function applyParsedResult(result: ParsedTicketResult) {
    setParsed(result);
    setConcept(result.concept);
    setAmount(result.amount ?? "");
    setCivilDate(result.civilDate ?? defaultDate);

    // Enable auto-splits only if extracted items reconcile cleanly with the total
    if (result.lineItems.length >= 2 && result.amountMinor) {
      const itemsSum = sumMinor(result.lineItems.map((i) => decimalToMinor(i.amount)));
      setIncludeSplits(itemsSum.toString() === result.amountMinor);
    } else {
      setIncludeSplits(false);
    }
  }

  async function handleImageSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setScanning(true);
    setProgress(12);
    setScanStatus("Iniciando motor OCR local en tu dispositivo…");

    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("spa", 1, {
        logger: (message) => {
          if (message.status === "recognizing text" && typeof message.progress === "number") {
            setProgress(Math.max(18, Math.round(message.progress * 100)));
            setScanStatus("Leyendo comercio, fecha, total y artículos…");
          }
        },
      });

      const { data } = await worker.recognize(file);
      await worker.terminate();

      const result = parseMexicanTicketText(data.text, defaultDate);
      applyParsedResult(result);
      setProgress(100);
      setScanStatus("Lectura completada localmente (100% privada).");
    } catch {
      setScanStatus("No fue posible leer la foto automáticamente; puedes capturar o probar un ticket de muestra.");
    } finally {
      setScanning(false);
    }
  }

  function runSampleTicket(text: string) {
    setPreviewUrl(null);
    setScanning(true);
    setProgress(35);
    setScanStatus("Analizando ticket con inteligencia de recibos MX…");

    window.setTimeout(() => {
      const result = parseMexicanTicketText(text, defaultDate);
      applyParsedResult(result);
      setProgress(100);
      setScanStatus("Ticket analizado en vivo.");
      setScanning(false);
    }, 420);
  }

  const splitsJson =
    includeSplits && parsed && parsed.lineItems.length >= 2
      ? JSON.stringify(
          parsed.lineItems.map((item) => ({
            description: item.description,
            amount: item.amount,
          })),
        )
      : "";

  return (
    <div className="space-y-5 rounded-[2rem] border border-emerald-400/25 bg-gradient-to-br from-emerald-400/[0.07] via-black/30 to-violet-500/[0.06] p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl border border-emerald-400/35 bg-emerald-400/15 text-emerald-300 shadow-[0_0_24px_rgba(52,211,153,0.28)]">
            <ScanLine aria-hidden="true" className="size-5" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
              OCR local 100% privado
            </p>
            <h2 className="mt-0.5 text-xl font-semibold text-white">
              Escáner inteligente de tickets y recibos
            </h2>
          </div>
        </div>
        <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium text-emerald-200">
          Supermercados · Gas · CFE · Cine · Ticketmaster
        </span>
      </div>

      {/* Camera & Photo upload buttons */}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="group flex min-h-14 cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 shadow-[0_0_26px_rgba(52,211,153,0.3)] transition hover:bg-emerald-300">
          <Camera aria-hidden="true" className="size-5" />
          Tomar foto del ticket (celular)
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleImageSelected}
            className="sr-only"
          />
        </label>

        <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.06] px-5 text-sm font-semibold text-white transition hover:border-emerald-400/45 hover:bg-white/10">
          <ImageUp aria-hidden="true" className="size-5 text-emerald-300" />
          Subir imagen o captura
          <input
            type="file"
            accept="image/*"
            onChange={handleImageSelected}
            className="sr-only"
          />
        </label>
      </div>

      {/* Instant Demo Tickets so user can try immediately */}
      <div>
        <p className="flex items-center gap-1.5 text-xs text-zinc-400">
          <Wand2 aria-hidden="true" className="size-3.5 text-emerald-300" />
          ¿Quieres probar la detección ya mismo? Toca un ticket de muestra:
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {SAMPLE_TICKETS.map((sample) => (
            <motion.button
              key={sample.id}
              type="button"
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => runSampleTicket(sample.text)}
              className="inline-flex min-h-10 items-center gap-2 rounded-2xl border border-white/10 bg-black/30 pl-1.5 pr-3.5 text-xs font-medium text-zinc-200 transition hover:border-emerald-400/45 hover:text-white"
            >
              <BrandLogo name={sample.brand} size="sm" active />
              {sample.label}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Animated Laser Scanner Preview */}
      <AnimatePresence>
        {(previewUrl || scanning) ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="relative overflow-hidden rounded-2xl border border-emerald-400/30 bg-black/45 p-4"
          >
            {previewUrl ? (
              <div className="relative mx-auto max-h-64 w-full max-w-xs overflow-hidden rounded-xl border border-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Vista previa del ticket escaneado"
                  className="max-h-64 w-full object-contain"
                />
                {scanning ? (
                  <motion.div
                    aria-hidden="true"
                    animate={{ top: ["0%", "96%", "0%"] }}
                    transition={{ duration: 1.9, repeat: Infinity, ease: "easeInOut" }}
                    className="pointer-events-none absolute inset-x-0 h-1 bg-emerald-300 shadow-[0_0_24px_6px_rgba(52,211,153,0.85)]"
                  />
                ) : null}
              </div>
            ) : null}

            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-emerald-200">{scanStatus}</span>
                <span className="font-mono text-emerald-300">{progress}%</span>
              </div>
              <AnimatedProgressBar percent={progress} color="#34d399" className="h-1.5" />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Extracted Receipt Confirmation Form */}
      <AnimatePresence>
        {parsed ? (
          <motion.form
            key={`${parsed.merchant}-${parsed.amountMinor ?? "none"}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            action={formAction}
            className="space-y-4 rounded-3xl border border-white/15 bg-black/35 p-4 sm:p-5"
          >
            <input type="hidden" name="requestId" value={requestId} />
            <input type="hidden" name="type" value="PURCHASE" />
            {splitsJson ? <input type="hidden" name="splitsJson" value={splitsJson} /> : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <BrandLogo name={parsed.merchant} size="md" active />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-white">{parsed.merchant}</p>
                    <span className="rounded-full border border-emerald-400/35 bg-emerald-400/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
                      {parsed.kindLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Confianza {parsed.confidence} · Auto-clasificación lista al guardar
                  </p>
                </div>
              </div>
              {parsed.amountFormatted ? (
                <p className="font-mono text-xl font-semibold tabular-nums text-emerald-200">
                  {parsed.amountFormatted}
                </p>
              ) : null}
            </div>

            {parsed.highlights.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {parsed.highlights.map((chip) => (
                  <span
                    key={chip}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs text-zinc-200"
                  >
                    <Sparkles aria-hidden="true" className="size-3 text-emerald-300" />
                    {chip}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium text-zinc-300">
                Concepto detectado (editable)
                <input
                  name="concept"
                  required
                  minLength={2}
                  maxLength={120}
                  value={concept}
                  onChange={(event) => setConcept(event.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block text-xs font-medium text-zinc-300">
                Total detectado (MXN)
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
              </label>
              <label className="block text-xs font-medium text-zinc-300">
                Fecha del ticket
                <input
                  name="civilDate"
                  type="date"
                  required
                  value={civilDate}
                  onChange={(event) => setCivilDate(event.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block text-xs font-medium text-zinc-300">
                ¿Con qué cuenta pagaste?
                <select name="accountId" required defaultValue="" className={inputClass}>
                  <option value="" disabled>Selecciona una cuenta activa</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}{account.lastFour ? ` · ${account.lastFour}` : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {parsed.lineItems.length >= 2 ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                <label className="flex cursor-pointer items-center justify-between gap-3 text-xs font-medium text-zinc-200">
                  <span className="inline-flex items-center gap-2">
                    <Split aria-hidden="true" className="size-4 text-emerald-300" />
                    Guardar desglose de {parsed.lineItems.length} artículos detectados
                  </span>
                  <input
                    type="checkbox"
                    checked={includeSplits}
                    onChange={(event) => setIncludeSplits(event.target.checked)}
                    className="size-4 accent-emerald-400"
                  />
                </label>
                <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                  {parsed.lineItems.map((item, idx) => (
                    <div key={`${item.description}-${idx}`} className="flex justify-between gap-2 rounded-lg bg-black/30 px-2.5 py-1.5 text-[11px]">
                      <span className="truncate text-zinc-300">{item.description}</span>
                      <span className="shrink-0 font-mono text-zinc-100">{item.amountFormatted}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {state.message ? <p role="alert" className="text-xs text-amber-200">{state.message}</p> : null}

            <motion.button
              type="submit"
              disabled={isPending || accounts.length === 0}
              whileHover={{ scale: isPending ? 1 : 1.015 }}
              whileTap={{ scale: isPending ? 1 : 0.96 }}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 shadow-[0_0_24px_rgba(52,211,153,0.28)] transition hover:bg-emerald-300 disabled:opacity-50 sm:w-auto"
            >
              <CheckCircle2 aria-hidden="true" className="size-4" />
              {isPending ? "Guardando ticket…" : "Confirmar y guardar ticket"}
            </motion.button>
          </motion.form>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

const inputClass = "mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/35 px-3.5 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-400/60";
