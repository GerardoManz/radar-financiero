"use client";

import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  CreditCard,
  Flame,
  HelpCircle,
  LayoutGrid,
  Pause,
  Play,
  RotateCcw,
  Wallet,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

import { BankLogo } from "./bank-logos";
import { BrandLogo } from "./brand-logos";
import { useLocale } from "./locale-provider";
import { AnimatedProgressBar } from "./motion-primitives";

export type TutorialTopicKey = "resumen" | "cartera" | "actividad" | "analisis";

export const OPEN_IN_APP_TUTORIALS_EVENT = "radar:open-in-app-tutorials";

const AUTO_ADVANCE_MS = 5500;

export function openInAppTutorials(options?: { topic?: TutorialTopicKey; autoPlay?: boolean }) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_IN_APP_TUTORIALS_EVENT, { detail: options ?? {} }));
}

const TOPIC_ICONS: ReadonlyArray<{
  key: TutorialTopicKey;
  icon: typeof LayoutGrid;
}> = [
  { key: "resumen", icon: LayoutGrid },
  { key: "cartera", icon: Wallet },
  { key: "actividad", icon: Camera },
  { key: "analisis", icon: BarChart3 },
];

export function resolveTopicFromPath(pathname: string): TutorialTopicKey {
  if (pathname.startsWith("/app/accounts")) return "cartera";
  if (pathname.startsWith("/app/operations")) return "actividad";
  if (pathname.startsWith("/app/analytics")) return "analisis";
  return "resumen";
}

export function InAppTutorialsButton({ pathname }: { pathname: string }) {
  const { dict } = useLocale();
  const [open, setOpen] = useState(false);
  const [topicKey, setTopicKey] = useState<TutorialTopicKey>(() => resolveTopicFromPath(pathname));
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  function openContextual(preferredTopic?: TutorialTopicKey, autoPlay = true) {
    setTopicKey(preferredTopic ?? resolveTopicFromPath(pathname));
    setStepIdx(0);
    setIsPlaying(autoPlay);
    setOpen(true);
  }

  useEffect(() => {
    const onOpenEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ topic?: TutorialTopicKey; autoPlay?: boolean }>).detail;
      setTopicKey(detail?.topic ?? resolveTopicFromPath(pathname));
      setStepIdx(0);
      setIsPlaying(detail?.autoPlay ?? true);
      setOpen(true);
    };
    window.addEventListener(OPEN_IN_APP_TUTORIALS_EVENT, onOpenEvent);
    return () => window.removeEventListener(OPEN_IN_APP_TUTORIALS_EVENT, onOpenEvent);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const activeTopic = dict.tutorials.topics[topicKey] ?? dict.tutorials.topics.resumen;
  const currentStep = activeTopic.steps[stepIdx] ?? activeTopic.steps[0];
  const isLastStep = stepIdx >= activeTopic.steps.length - 1;

  useEffect(() => {
    if (!open || !isPlaying || isLastStep) return;
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(activeTopic.steps.length - 1, prev + 1));
    }, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [open, isPlaying, isLastStep, stepIdx, topicKey, activeTopic.steps.length]);

  return (
    <>
      <button
        type="button"
        onClick={() => openContextual()}
        aria-label={dict.common.guideTitle}
        title={dict.common.guideTitle}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#d6e7df] bg-[#eaf3ef] px-2.5 text-xs font-bold text-[#155e4b] transition hover:bg-[#dcece4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b]"
      >
        <HelpCircle aria-hidden="true" className="size-4 shrink-0" />
        <span>{dict.common.guideButton}</span>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#181816]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={dict.tutorials.dialogAria}
              initial={{ opacity: 0, y: 28, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-xl rounded-t-3xl border border-[#e5e1d8] bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#155e4b]">
                    {dict.common.guideTitle}
                  </p>
                  <h2 className="text-lg font-bold text-[#181816]">{dict.common.guideSubtitle}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={dict.common.close}
                  className="grid size-9 place-items-center rounded-xl bg-[#f7f6f2] text-[#5e5b52] hover:text-[#181816]"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>

              {/* 4 Separated Topic Pills */}
              <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-1.5 sm:grid-cols-4">
                {TOPIC_ICONS.map(({ key, icon: Icon }) => {
                  const active = key === topicKey;
                  const label = dict.tutorials.topics[key].label;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setTopicKey(key);
                        setStepIdx(0);
                        setIsPlaying(true);
                      }}
                      className={`relative flex min-h-9 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition ${
                        active ? "text-white" : "text-[#5e5b52] hover:text-[#181816]"
                      }`}
                    >
                      {active ? (
                        <motion.span
                          layoutId="tutorial-topic-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                          className="absolute inset-0 rounded-xl bg-[#155e4b]"
                        />
                      ) : null}
                      <Icon aria-hidden="true" className="relative z-10 size-3.5 shrink-0" />
                      <span className="relative z-10 truncate">{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* 3 Animated Video-Style Progress Bars + Play/Pause */}
              <div className="mt-4 space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  {activeTopic.steps.map((st, idx) => (
                    <button
                      key={st.title}
                      type="button"
                      onClick={() => {
                        setStepIdx(idx);
                        setIsPlaying(false);
                      }}
                      aria-label={`${dict.tutorials.stepAriaPrefix} ${idx + 1}`}
                      className="py-1"
                    >
                      <span className="relative block h-1.5 overflow-hidden rounded-full bg-[#eae6dc]">
                        {idx < stepIdx ? (
                          <span className="absolute inset-0 rounded-full bg-[#155e4b]" />
                        ) : idx === stepIdx ? (
                          <motion.span
                            key={`${topicKey}-${stepIdx}-${isPlaying ? "play" : "pause"}`}
                            initial={{ width: isPlaying && !isLastStep ? "0%" : "100%" }}
                            animate={{ width: "100%" }}
                            transition={
                              isPlaying && !isLastStep
                                ? { duration: AUTO_ADVANCE_MS / 1000, ease: "linear" }
                                : { duration: 0.2 }
                            }
                            className="absolute inset-y-0 left-0 rounded-full bg-[#155e4b]"
                          />
                        ) : null}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#5e5b52]">
                  <span>{dict.tutorials.autoPlayHint}</span>
                  {isLastStep ? (
                    <button
                      type="button"
                      onClick={() => {
                        setStepIdx(0);
                        setIsPlaying(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#d6e7df] bg-[#eaf3ef] px-2 py-0.5 font-semibold text-[#155e4b] hover:bg-[#dcece4]"
                    >
                      <RotateCcw aria-hidden="true" className="size-3" />
                      {dict.tutorials.replay}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsPlaying((prev) => !prev)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#d6e7df] bg-[#eaf3ef] px-2 py-0.5 font-semibold text-[#155e4b] hover:bg-[#dcece4]"
                    >
                      {isPlaying ? (
                        <>
                          <Pause aria-hidden="true" className="size-3" />
                          {dict.tutorials.pause}
                        </>
                      ) : (
                        <>
                          <Play aria-hidden="true" className="size-3" />
                          {dict.tutorials.play}
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Animated Visual Illustration + Crisp 2-line Copy */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${topicKey}-${stepIdx}`}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="mt-3 space-y-4"
                >
                  <TutorialMiniScene topic={topicKey} step={stepIdx} />

                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-[#181816] sm:text-lg">{currentStep.title}</h3>
                    <p className="text-sm leading-6 text-[#5e5b52]">{currentStep.text}</p>
                    <div className="flex items-start gap-2.5 rounded-xl border border-[#c7dfd4] bg-[#eaf3ef] p-3">
                      <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#155e4b]" />
                      <p className="text-xs font-bold leading-5 text-[#181816]">{currentStep.tip}</p>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Step Controls */}
              <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#e5e1d8] pt-4">
                <button
                  type="button"
                  disabled={stepIdx === 0}
                  onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#d3cec2] bg-white px-3.5 text-xs font-semibold text-[#181816] disabled:opacity-40"
                >
                  <ArrowLeft aria-hidden="true" className="size-3.5" />
                  {dict.tutorials.prev}
                </button>

                <span className="text-xs font-semibold text-[#5e5b52]">
                  {dict.tutorials.stepOfPrefix} {stepIdx + 1} {dict.tutorials.stepOfMid} {activeTopic.steps.length}
                </span>

                {stepIdx < activeTopic.steps.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setStepIdx((s) => s + 1)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white hover:bg-[#0f493a]"
                  >
                    {dict.tutorials.next}
                    <ArrowRight aria-hidden="true" className="size-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white hover:bg-[#0f493a]"
                  >
                    {dict.tutorials.done}
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

function TutorialMiniScene({ topic, step }: { topic: TutorialTopicKey; step: number }) {
  if (topic === "resumen") {
    return (
      <div className="rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-4">
        {step === 0 ? (
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Efectivo", val: "$8,450", color: "text-[#155e4b]" },
              { label: "Deuda TDC", val: "$2,100", color: "text-[#2b4c7e]" },
              { label: "Consumo", val: "$3,550", color: "text-[#b4432c]" },
            ].map((item, i) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="rounded-xl border border-[#e5e1d8] bg-white p-2.5 text-center"
              >
                <p className="text-[11px] font-semibold text-[#5e5b52]">{item.label}</p>
                <p className={`mt-1 font-mono text-sm font-bold ${item.color}`}>{item.val}</p>
              </motion.div>
            ))}
          </div>
        ) : step === 1 ? (
          <div className="grid grid-cols-2 gap-2.5">
            <motion.div
              animate={{ scale: [1, 1.03, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="rounded-xl bg-[#155e4b] p-3 text-center text-xs font-bold text-white"
            >
              + Nuevo gasto
            </motion.div>
            <div className="rounded-xl border border-[#d3cec2] bg-white p-3 text-center text-xs font-bold text-[#181816]">
              Escanear ticket
            </div>
          </div>
        ) : (
          <div className="space-y-2 rounded-xl border border-[#e5e1d8] bg-white p-3">
            <div className="flex justify-between text-xs font-bold text-[#181816]">
              <span>Alimentos y despensa</span>
              <span className="font-mono">$4,850 (37%)</span>
            </div>
            <AnimatedProgressBar percent={37} color="#155e4b" className="h-2" />
          </div>
        )}
      </div>
    );
  }

  if (topic === "cartera") {
    return (
      <div className="rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-4">
        {step === 0 ? (
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {(["bbva", "nu", "banorte", "santander", "banamex", "mercadopago"] as const).map((key, idx) => (
              <motion.div
                key={key}
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: idx * 0.08 }}
                className="flex items-center gap-2 rounded-xl border border-[#e5e1d8] bg-white px-3 py-2 text-xs font-bold text-[#181816]"
              >
                <BankLogo bankKey={key} size="xs" />
                <span className="uppercase">{key}</span>
              </motion.div>
            ))}
          </div>
        ) : step === 1 ? (
          <div className="rounded-xl border border-[#cbd9ed] bg-white p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-bold text-[#181816]">
                <CreditCard aria-hidden="true" className="size-4 text-[#2b4c7e]" />
                Amazon · 6 Meses sin intereses
              </span>
              <span className="font-mono font-bold text-[#2b4c7e]">3/6 pagadas</span>
            </div>
            <div className="mt-2.5">
              <AnimatedProgressBar percent={50} color="#2b4c7e" className="h-2" />
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {["Semanal", "Quincenal", "Mensual", "Bimestral (CFE/Agua)", "Trimestral", "Semestral", "Anual"].map(
              (freq, i) => (
                <motion.span
                  key={freq}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="rounded-lg border border-[#c7dfd4] bg-white px-2.5 py-1 text-xs font-bold text-[#181816]"
                >
                  {freq}
                </motion.span>
              ),
            )}
          </div>
        )}
      </div>
    );
  }

  if (topic === "actividad") {
    return (
      <div className="rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-4">
        {step === 0 ? (
          <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
            <div className="rounded-xl bg-[#155e4b] py-2.5 text-white">1. Registrar</div>
            <div className="rounded-xl border border-[#e5e1d8] bg-white py-2.5 text-[#181816]">2. Historial</div>
            <div className="rounded-xl border border-[#e5e1d8] bg-white py-2.5 text-[#181816]">3. Hormiga</div>
          </div>
        ) : step === 1 ? (
          <div className="relative overflow-hidden rounded-xl border border-[#d3cec2] bg-white p-3 font-mono text-xs">
            <div className="flex justify-between font-bold text-[#181816]">
              <span>RECIBO CFE / SÚPER</span>
              <span className="text-[#155e4b]">$684.00</span>
            </div>
            <p className="mt-1 text-[11px] text-[#5e5b52]">Escaneando total y fecha en tu dispositivo…</p>
            <motion.div
              animate={{ top: ["10%", "88%", "10%"] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="absolute inset-x-0 h-0.5 bg-[#155e4b]"
            />
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#ebd9a7] bg-[#fef8e7] p-3">
            <div className="flex items-center gap-2">
              <BrandLogo name="Café" category="ant" size="sm" active />
              <span className="text-xs font-bold text-[#181816]">Café + OXXO + Tacos</span>
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#b4432c]">
              <Flame aria-hidden="true" className="size-3.5" />
              Detectado al año
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-4">
      {step === 0 ? (
        <div className="flex items-end justify-center gap-3 rounded-xl border border-[#e5e1d8] bg-white p-4">
          {[
            { label: "Sep", h: 36, c: "bg-[#155e4b]" },
            { label: "Oct", h: 52, c: "bg-[#c24129]" },
            { label: "Nov", h: 64, c: "bg-[#155e4b]" },
            { label: "Dic", h: 48, c: "bg-[#2b5592]" },
          ].map((bar, idx) => (
            <div key={bar.label} className="flex flex-col items-center gap-1.5">
              <motion.div
                initial={{ height: 6 }}
                animate={{ height: bar.h }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className={`w-8 rounded-t-lg ${bar.c}`}
              />
              <span className="text-[11px] font-bold text-[#5e5b52]">{bar.label}</span>
            </div>
          ))}
        </div>
      ) : step === 1 ? (
        <div className="flex items-center justify-between rounded-xl border border-[#c7dfd4] bg-[#eaf3ef] p-3.5 text-xs">
          <span className="font-bold text-[#181816]">Tarjeta · Corte día 15</span>
          <span className="rounded-full bg-[#155e4b] px-2.5 py-1 font-bold text-white">
            Buen momento (~45 días)
          </span>
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-xl border border-[#e5e1d8] bg-white p-3.5 text-xs">
          <span className="font-bold text-[#181816]">Pausar 2 suscripciones que casi no usas</span>
          <span className="font-mono font-bold text-[#155e4b]">+ $5,400 / año</span>
        </div>
      )}
    </div>
  );
}
