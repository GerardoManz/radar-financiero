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
import { ChangeEvent, useActionState, useEffect, useRef, useState } from "react";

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
  const activeObjectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      }
    };
  }, []);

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
    event.target.value = "";
    if (!file) return;

    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
    }
    const objectUrl = URL.createObjectURL(file);
    activeObjectUrlRef.current = objectUrl;
    setPreviewUrl(objectUrl);
    setScanning(true);
    setProgress(10);
    setScanStatus("Optimizando foto de cámara para lectura rápida…");

    try {
      const optimizedBlob = await prepareImageForMobileOcr(file);
      setProgress(18);
      setScanStatus("Iniciando motor OCR local en tu dispositivo…");

      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("spa", 1, {
        logger: (message) => {
          if (message.status === "recognizing text" && typeof message.progress === "number") {
            setProgress(Math.max(22, Math.round(message.progress * 100)));
            setScanStatus("Leyendo comercio, fecha, total y artículos…");
          }
        },
      });

      const { data } = await worker.recognize(optimizedBlob);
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
    <div className="space-y-5 rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-[#eaf3ef] text-[#155e4b]">
            <ScanLine aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-[#181816]">Escanear ticket o recibo</h2>
            <p className="text-xs text-[#5e5b52]">
              Se lee en tu dispositivo (tus fotos nunca salen a servidores externos).
            </p>
          </div>
        </div>
        <span className="rounded-full border border-[#e5e1d8] bg-[#f7f6f2] px-3 py-1 text-[11px] font-medium text-[#5e5b52]">
          Súper · Gasolina · CFE · Cine · Boletos
        </span>
      </div>

      {/* Camera & Photo upload buttons */}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-[#155e4b] px-5 text-sm font-semibold text-white transition hover:bg-[#0f493a]">
          <Camera aria-hidden="true" className="size-4" />
          Tomar foto del ticket
          <input
            type="file"
            accept="image/*,.heic,.heif"
            capture="environment"
            onChange={handleImageSelected}
            className="sr-only"
          />
        </label>

        <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-[#d3cec2] bg-[#f7f6f2] px-5 text-sm font-semibold text-[#181816] transition hover:bg-[#eae6dc]">
          <ImageUp aria-hidden="true" className="size-4 text-[#155e4b]" />
          Subir de Fototeca o captura
          <input
            type="file"
            accept="image/*,.heic,.heif"
            onChange={handleImageSelected}
            className="sr-only"
          />
        </label>
      </div>

      {/* Instant Demo Tickets so user can try immediately */}
      <div>
        <p className="flex items-center gap-1.5 text-xs font-medium text-[#5e5b52]">
          <Wand2 aria-hidden="true" className="size-3.5 text-[#155e4b]" />
          O prueba con un ticket de ejemplo:
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SAMPLE_TICKETS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => runSampleTicket(sample.text)}
              className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] pl-1.5 pr-3 text-xs font-medium text-[#181816] transition hover:border-[#155e4b]/40 hover:bg-[#eaf3ef]/50"
            >
              <BrandLogo name={sample.brand} size="sm" active />
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scanner Preview */}
      <AnimatePresence>
        {(previewUrl || scanning) ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative overflow-hidden rounded-xl border border-[#d6e7df] bg-[#f7faf8] p-4"
          >
            {previewUrl ? (
              <div className="relative mx-auto max-h-64 w-full max-w-xs overflow-hidden rounded-lg border border-[#e5e1d8] bg-white">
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
                    className="pointer-events-none absolute inset-x-0 h-1 bg-[#155e4b]"
                  />
                ) : null}
              </div>
            ) : null}

            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#155e4b]">{scanStatus}</span>
                <span className="font-mono text-[#5e5b52]">{progress}%</span>
              </div>
              <AnimatedProgressBar percent={progress} color="#155e4b" className="h-1.5" />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Extracted Receipt Confirmation Form */}
      <AnimatePresence>
        {parsed ? (
          <motion.form
            key={`${parsed.merchant}-${parsed.amountMinor ?? "none"}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            action={formAction}
            className="space-y-4 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-4 sm:p-5"
          >
            <input type="hidden" name="requestId" value={requestId} />
            <input type="hidden" name="type" value="PURCHASE" />
            {splitsJson ? <input type="hidden" name="splitsJson" value={splitsJson} /> : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e1d8] pb-3.5">
              <div className="flex items-center gap-3">
                <BrandLogo name={parsed.merchant} size="md" active />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-[#181816]">{parsed.merchant}</p>
                    <span className="rounded-full bg-[#eaf3ef] px-2 py-0.5 text-[10px] font-semibold text-[#155e4b]">
                      {parsed.kindLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#5e5b52]">
                    Confianza {parsed.confidence} · Revisa los datos antes de guardar
                  </p>
                </div>
              </div>
              {parsed.amountFormatted ? (
                <p data-private-money="true" className="font-mono text-xl font-bold tabular-nums text-[#155e4b]">
                  {parsed.amountFormatted}
                </p>
              ) : null}
            </div>

            {parsed.highlights.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {parsed.highlights.map((chip) => (
                  <span
                    key={chip}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e1d8] bg-white px-2.5 py-1 text-xs text-[#5e5b52]"
                  >
                    <Sparkles aria-hidden="true" className="size-3 text-[#155e4b]" />
                    {chip}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[#181816]">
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
              <label className="block text-xs font-semibold text-[#181816]">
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
              <label className="block text-xs font-semibold text-[#181816]">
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
              <label className="block text-xs font-semibold text-[#181816]">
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
              <div className="rounded-xl border border-[#e5e1d8] bg-white p-3.5">
                <label className="flex cursor-pointer items-center justify-between gap-3 text-xs font-semibold text-[#181816]">
                  <span className="inline-flex items-center gap-2">
                    <Split aria-hidden="true" className="size-4 text-[#155e4b]" />
                    Guardar desglose de {parsed.lineItems.length} artículos detectados
                  </span>
                  <input
                    type="checkbox"
                    checked={includeSplits}
                    onChange={(event) => setIncludeSplits(event.target.checked)}
                    className="size-4 accent-[#155e4b]"
                  />
                </label>
                <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                  {parsed.lineItems.map((item, idx) => (
                    <div key={`${item.description}-${idx}`} className="flex justify-between gap-2 rounded-lg bg-[#f7f6f2] px-2.5 py-1.5 text-[11px]">
                      <span className="truncate text-[#5e5b52]">{item.description}</span>
                      <span data-private-money="true" className="shrink-0 font-mono font-semibold text-[#181816]">{item.amountFormatted}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {state.message ? <p role="alert" className="text-xs font-medium text-[#b4432c]">{state.message}</p> : null}

            <button
              type="submit"
              disabled={isPending || accounts.length === 0}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#155e4b] px-5 text-sm font-semibold text-white transition hover:bg-[#0f493a] disabled:opacity-50 sm:w-auto"
            >
              <CheckCircle2 aria-hidden="true" className="size-4" />
              {isPending ? "Guardando ticket…" : "Confirmar y guardar ticket"}
            </button>
          </motion.form>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

const inputClass =
  "mt-1.5 min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none transition placeholder:text-[#858074] focus:border-[#155e4b]";

/**
 * Downscales 12MP–48MP iPhone camera / HEIC photos to <=1800px on an offscreen canvas
 * so iOS Safari stays well under WebKit memory limits and Tesseract OCR runs 3x-5x faster.
 */
async function prepareImageForMobileOcr(file: File): Promise<Blob> {
  if (typeof window === "undefined") return file;

  const tempUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new window.Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("image-decode-failed"));
      element.src = tempUrl;
    });

    const maxEdge = 1800;
    const srcWidth = img.naturalWidth || img.width;
    const srcHeight = img.naturalHeight || img.height;
    if (!srcWidth || !srcHeight) return file;

    const scale = Math.min(1, maxEdge / Math.max(srcWidth, srcHeight));
    const targetWidth = Math.max(1, Math.round(srcWidth * scale));
    const targetHeight = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    if ("filter" in ctx) {
      ctx.filter = "grayscale(1) contrast(1.2)";
    }
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), "image/jpeg", 0.88);
    });
    canvas.width = 0;
    canvas.height = 0;

    return blob ?? file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(tempUrl);
  }
}
