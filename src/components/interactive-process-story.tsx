"use client";

import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  CreditCard,
  Flame,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Sparkles,
  Wallet,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

import { BankLogo } from "@/components/bank-logos";
import { BrandLogo } from "@/components/brand-logos";

const STEP_DURATION_MS = 7800;
const TICK_MS = 100;

type StoryStep = {
  id: string;
  badge: string;
  title: string;
  points: [string, string];
  takeaway: string;
};

const STORY_STEPS: ReadonlyArray<StoryStep> = [
  {
    id: "intro",
    badge: "Paso 1 de 5 · ¿De qué trata?",
    title: "Tu dinero separado en 3 partes simples",
    points: [
      "Ves cuánto efectivo y débito tienes realmente libre hoy.",
      "Separa lo que debes en tarjetas de lo que has gastado en el mes.",
    ],
    takeaway: "Sin palabras complicadas: lo que tienes, lo que debes y lo que gastaste.",
  },
  {
    id: "banks",
    badge: "Paso 2 de 5 · Tu cartera",
    title: "Tus bancos de México, efectivo y tarjetas",
    points: [
      "Elige entre los 15 bancos más comunes (BBVA, Nu, Banorte, Santander y más) o efectivo.",
      "Controla tus días de corte y cuántas cuotas llevas en compras a MSI.",
    ],
    takeaway: "Sin pedirte contraseñas bancarias ni números completos de tarjeta.",
  },
  {
    id: "ant",
    badge: "Paso 3 de 5 · Gastos hormiga",
    title: "Detecta los gastos chiquitos del día a día",
    points: [
      "Café, OXXO, tacos o envíos parecen poco hoy, pero juntos suman miles al mes.",
      "Toca cualquiera de los 20 gastos cotidianos para anotarlo en un segundo.",
    ],
    takeaway: "Ver cuánto suman al mes y al año te muestra de inmediato dónde ahorrar.",
  },
  {
    id: "fixed",
    badge: "Paso 4 de 5 · Gastos fijos",
    title: "Recibos del hogar y suscripciones al día",
    points: [
      "Registra luz (CFE), agua, gas, internet o apps en pago semanal, quincenal, mensual, bimestral o anual.",
      "Simula cuánto dinero recuperas al año si pausas lo que casi no usas.",
    ],
    takeaway: "Ningún recibo ni renovación te vuelve a tomar desprevenido.",
  },
  {
    id: "ticket",
    badge: "Paso 5 de 5 · Foto y gráficas",
    title: "Escanea tus tickets y mira gráficas vivas",
    points: [
      "Tómale foto al ticket del súper, gasolina o luz y la app llena el total y la fecha.",
      "Tus gastos se ordenan solos en gráficas dinámicas fáciles de entender.",
    ],
    takeaway: "Tus fotos se leen dentro de tu propio teléfono (100% privado).",
  },
];

export function InteractiveProcessStory({
  onFinishToAccess,
}: {
  onFinishToAccess: () => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [elapsedMs, setElapsedMs] = useState(0);

  const currentStep = STORY_STEPS[stepIndex] ?? STORY_STEPS[0];
  const isLastStep = stepIndex === STORY_STEPS.length - 1;
  // Sub-beat phase inside each step: phase 0 = initial setup, phase 1 = animated reveal after a calm pause!
  const beatPhase = elapsedMs >= 1600 ? 1 : 0;
  const progressPercent = Math.min(100, Math.round((elapsedMs / STEP_DURATION_MS) * 100));

  useEffect(() => {
    if (!playing) return;

    if (elapsedMs >= STEP_DURATION_MS) {
      const advanceTimer = window.setTimeout(() => {
        if (stepIndex < STORY_STEPS.length - 1) {
          setStepIndex((s) => s + 1);
          setElapsedMs(0);
        } else {
          setPlaying(false);
          onFinishToAccess();
        }
      }, 150);
      return () => window.clearTimeout(advanceTimer);
    }

    const tickTimer = window.setTimeout(() => {
      setElapsedMs((prev) => Math.min(STEP_DURATION_MS, prev + TICK_MS));
    }, TICK_MS);

    return () => window.clearTimeout(tickTimer);
  }, [playing, elapsedMs, stepIndex, onFinishToAccess]);

  function goToStep(nextIndex: number) {
    const clamped = Math.max(0, Math.min(STORY_STEPS.length - 1, nextIndex));
    setStepIndex(clamped);
    setElapsedMs(0);
    setPlaying(true);
  }

  function handleNext() {
    if (isLastStep) {
      setPlaying(false);
      onFinishToAccess();
      return;
    }
    goToStep(stepIndex + 1);
  }

  function handlePrev() {
    if (stepIndex === 0) {
      setElapsedMs(0);
      return;
    }
    goToStep(stepIndex - 1);
  }

  function handleReplay() {
    setStepIndex(0);
    setElapsedMs(0);
    setPlaying(true);
  }

  return (
    <div className="rounded-3xl border border-[#e5e1d8] bg-white p-5 shadow-[0_6px_28px_rgba(24,24,22,0.06)] sm:p-8">
      {/* Top Story Segmented Progress Bars + Play/Pause Control */}
      <div className="space-y-3">
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2" aria-label="Progreso de la explicación">
          {STORY_STEPS.map((step, idx) => {
            const fill =
              idx < stepIndex ? 100 : idx === stepIndex ? progressPercent : 0;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => goToStep(idx)}
                aria-label={`Ir al paso ${idx + 1}: ${step.title}`}
                className="group py-1.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b]"
              >
                <span className="block h-2 w-full overflow-hidden rounded-full bg-[#eae6dc]">
                  <span
                    className="block h-full rounded-full bg-[#155e4b] transition-[width] duration-100 ease-linear"
                    style={{ width: `${fill}%` }}
                  />
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf3ef] px-3 py-1 text-xs font-bold text-[#155e4b]">
            <Sparkles aria-hidden="true" className="size-3.5" />
            {currentStep.badge}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (!playing && isLastStep && elapsedMs >= STEP_DURATION_MS) {
                  handleReplay();
                } else {
                  setPlaying((prev) => !prev);
                }
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] px-3 text-xs font-semibold text-[#181816] transition hover:bg-[#eae6dc]"
            >
              {playing ? (
                <>
                  <Pause aria-hidden="true" className="size-3.5 text-[#155e4b]" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play aria-hidden="true" className="size-3.5 text-[#155e4b]" />
                  <span>{isLastStep && elapsedMs >= STEP_DURATION_MS ? "Repetir" : "Continuar"}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReplay}
              aria-label="Reiniciar explicación desde el paso 1"
              title="Reiniciar desde el paso 1"
              className="grid size-9 place-items-center rounded-xl border border-[#e5e1d8] bg-white text-[#5e5b52] transition hover:bg-[#f7f6f2] hover:text-[#181816]"
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Step Body: Clear Human Explanation + Live Illustrative Scene */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="mt-5 grid items-center gap-6 lg:grid-cols-[1fr_1.08fr] lg:gap-8"
        >
          {/* Left: Separated, scannable 2-bullet explanation for both older adults & youth */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold leading-snug tracking-tight text-[#181816] sm:text-3xl">
              {currentStep.title}
            </h2>

            <ol className="space-y-2.5">
              {currentStep.points.map((pt, idx) => (
                <motion.li
                  key={pt}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.14 }}
                  className="flex items-start gap-3 rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-3.5"
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#155e4b] text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <span className="text-sm font-medium leading-6 text-[#181816] sm:text-[15px]">
                    {pt}
                  </span>
                </motion.li>
              ))}
            </ol>

            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="flex items-start gap-3 rounded-2xl border border-[#c7dfd4] bg-[#eaf3ef] p-4"
            >
              <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[#155e4b]" />
              <p className="text-sm font-bold leading-5 text-[#181816]">
                {currentStep.takeaway}
              </p>
            </motion.div>
          </div>

          {/* Right: Illustrative Animated Stage showing the exact process step-by-step */}
          <div className="min-h-[270px] rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-4 sm:min-h-[300px] sm:p-5">
            {currentStep.id === "intro" ? <SceneOneMoneySplit beatPhase={beatPhase} /> : null}
            {currentStep.id === "banks" ? <SceneTwoMexicanWallet beatPhase={beatPhase} /> : null}
            {currentStep.id === "ant" ? <SceneThreeAntExpenses beatPhase={beatPhase} /> : null}
            {currentStep.id === "fixed" ? <SceneFourFixedBills beatPhase={beatPhase} /> : null}
            {currentStep.id === "ticket" ? <SceneFiveTicketScan beatPhase={beatPhase} /> : null}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Bottom Easy Navigation Controls (Large touch targets for mobile & older adults) */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e1d8] pt-5">
        <button
          type="button"
          onClick={handlePrev}
          disabled={stepIndex === 0}
          className="inline-flex min-h-12 items-center gap-2 rounded-2xl border border-[#d3cec2] bg-white px-4 text-sm font-semibold text-[#181816] transition hover:bg-[#f0eee8] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Anterior
        </button>

        <div className="flex items-center gap-2">
          {!isLastStep ? (
            <button
              type="button"
              onClick={onFinishToAccess}
              className="min-h-12 rounded-2xl px-3 text-xs font-semibold text-[#5e5b52] underline-offset-4 hover:text-[#181816] hover:underline sm:text-sm"
            >
              Ir directo a entrar
            </button>
          ) : null}

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-[#155e4b] px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0f493a]"
          >
            <span>{isLastStep ? "Listo, quiero empezar" : "Siguiente paso"}</span>
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SCENE 1: Quincena -> pauses -> separates into Efectivo, Deuda TDC, Consumo  */
/* -------------------------------------------------------------------------- */
function SceneOneMoneySplit({ beatPhase }: { beatPhase: 0 | 1 }) {
  return (
    <div className="flex h-full flex-col justify-between gap-3">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="flex items-center justify-between rounded-2xl border border-[#d6e7df] bg-white px-4 py-3 shadow-2xs"
      >
        <div>
          <p className="text-[11px] font-semibold text-[#5e5b52]">Ejemplo de tu quincena</p>
          <p className="text-sm font-bold text-[#181816]">Dinero que entró a tu cuenta</p>
        </div>
        <span className="font-mono text-lg font-bold text-[#155e4b]">$12,000</span>
      </motion.div>

      <div className="text-center text-xs font-semibold text-[#5e5b52]">
        {beatPhase === 0 ? "Separando tu dinero con claridad…" : "↓ Así lo separa Radar Financiero ↓"}
      </div>

      <div className="grid gap-2.5 sm:grid-cols-3">
        {[
          {
            label: "Efectivo y débito",
            amount: "$8,450",
            note: "Sí está libre",
            color: "text-[#155e4b]",
            bg: "bg-[#eaf3ef]",
            icon: Wallet,
            delay: 0,
          },
          {
            label: "Deuda en tarjeta",
            amount: "$2,100",
            note: "Apartado al banco",
            color: "text-[#2b4c7e]",
            bg: "bg-[#eef3fa]",
            icon: CreditCard,
            delay: 0.14,
          },
          {
            label: "Gastado del mes",
            amount: "$3,550",
            note: "Tus compras reales",
            color: "text-[#b4432c]",
            bg: "bg-[#fdf1ee]",
            icon: Flame,
            delay: 0.28,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={
                beatPhase === 1
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: 10, scale: 0.96 }
              }
              transition={{ duration: 0.32, delay: card.delay }}
              className="rounded-2xl border border-[#e5e1d8] bg-white p-3.5 shadow-2xs"
            >
              <span className={`inline-grid size-8 place-items-center rounded-xl ${card.bg} ${card.color}`}>
                <Icon aria-hidden="true" className="size-4" />
              </span>
              <p className="mt-2 text-xs font-bold text-[#181816]">{card.label}</p>
              <p className={`mt-0.5 font-mono text-base font-bold ${card.color}`}>{card.amount}</p>
              <p className="mt-0.5 text-[11px] text-[#5e5b52]">{card.note}</p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SCENE 2: Mexican Banks pop in -> pauses -> Credit card cut date + MSI bar  */
/* -------------------------------------------------------------------------- */
function SceneTwoMexicanWallet({ beatPhase }: { beatPhase: 0 | 1 }) {
  const sampleBanks = [
    { key: "bbva" as const, label: "Nómina BBVA", balance: "$6,200" },
    { key: "nu" as const, label: "Cuenta Nu", balance: "$2,250" },
    { key: "banorte" as const, label: "Débito Banorte", balance: "$1,800" },
  ];

  return (
    <div className="flex h-full flex-col justify-between gap-3">
      <div className="space-y-2">
        <p className="text-xs font-bold text-[#181816]">1. Tus cuentas con el logo de su banco</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {sampleBanks.map((b, idx) => (
            <motion.div
              key={b.key}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.14 }}
              className="flex items-center gap-2.5 rounded-xl border border-[#e5e1d8] bg-white p-2.5"
            >
              <BankLogo bankKey={b.key} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#181816]">{b.label}</p>
                <p className="font-mono text-xs font-semibold text-[#155e4b]">{b.balance}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={beatPhase === 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
        transition={{ duration: 0.35 }}
        className="rounded-2xl border border-[#cbd9ed] bg-white p-4 shadow-2xs"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <BankLogo bankKey="santander" size="sm" />
            <div>
              <p className="text-xs font-bold text-[#181816]">Tarjeta Santander · •••• 4821</p>
              <p className="text-[11px] text-[#5e5b52]">Día de corte: 15 · Límite de pago: 5</p>
            </div>
          </div>
          <span className="rounded-full bg-[#eef3fa] px-2.5 py-0.5 text-[11px] font-bold text-[#2b4c7e]">
            6 MSI activos
          </span>
        </div>

        <div className="mt-3 rounded-xl bg-[#f7f6f2] p-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#181816]">Amazon · Licuadora a 6 meses</span>
            <span className="font-mono font-bold text-[#2b4c7e]">2 de 6 pagadas</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e5e1d8]">
            <motion.div
              initial={{ width: "0%" }}
              animate={{ width: beatPhase === 1 ? "34%" : "8%" }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="h-full rounded-full bg-[#2b4c7e]"
            />
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SCENE 3: Ant expenses appear 1-by-1 -> pauses -> reveals monthly/yearly sum */
/* -------------------------------------------------------------------------- */
function SceneThreeAntExpenses({ beatPhase }: { beatPhase: 0 | 1 }) {
  const items = [
    { name: "Café de la mañana", freq: "4 veces / sem", cost: "$65" },
    { name: "OXXO / Refresco y botana", freq: "4 veces / sem", cost: "$58" },
    { name: "Tacos o antojo", freq: "3 veces / sem", cost: "$85" },
  ];

  return (
    <div className="flex h-full flex-col justify-between gap-3">
      <div className="space-y-2">
        {items.map((item, idx) => (
          <motion.div
            key={item.name}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.22 }}
            className="flex items-center justify-between gap-3 rounded-xl border border-[#e5e1d8] bg-white px-3.5 py-2.5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <BrandLogo name={item.name} category="ant" size="sm" active />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#181816]">{item.name}</p>
                <p className="text-[11px] text-[#5e5b52]">{item.freq}</p>
              </div>
            </div>
            <span className="font-mono text-sm font-bold text-[#9a6700]">{item.cost}</span>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={
          beatPhase === 1
            ? { scale: 1, opacity: 1 }
            : { scale: 0.96, opacity: 0 }
        }
        transition={{ type: "spring", stiffness: 360, damping: 28 }}
        className="rounded-2xl border border-[#ebd9a7] bg-[#fef8e7] p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[#6b4800]">Lo que parecía poquito en realidad suma:</p>
            <p className="mt-0.5 text-sm font-bold text-[#181816]">
              $3,237 al mes · <span className="text-[#b4432c]">$38,844 al año</span>
            </p>
          </div>
          <span className="rounded-xl border border-[#ebd9a7] bg-white px-3 py-1.5 text-xs font-bold text-[#9a6700] shadow-2xs">
            ¡Fuga detectada!
          </span>
        </div>
      </motion.div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SCENE 4: Fixed household bills & streaming -> pauses -> pauses 1 app saving */
/* -------------------------------------------------------------------------- */
function SceneFourFixedBills({ beatPhase }: { beatPhase: 0 | 1 }) {
  return (
    <div className="flex h-full flex-col justify-between gap-3">
      <div className="grid grid-cols-2 gap-2">
        {[
          { name: "CFE (Electricidad)", amount: "$650/mes", tag: "Hogar" },
          { name: "Agua potable", amount: "$250/mes", tag: "Hogar" },
          { name: "Internet en casa", amount: "$550/mes", tag: "Cualquier compañía" },
          { name: "Spotify Premium", amount: "$129/mes", tag: "Música" },
        ].map((bill, idx) => (
          <motion.div
            key={bill.name}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.12 }}
            className="rounded-xl border border-[#e5e1d8] bg-white p-2.5"
          >
            <div className="flex items-center gap-2">
              <BrandLogo name={bill.name} category="essentials" size="sm" active />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#181816]">{bill.name}</p>
                <p className="font-mono text-[11px] font-semibold text-[#5e5b52]">{bill.amount}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Interactive pause simulation card */}
      <motion.div
        initial={{ scale: 0.98 }}
        animate={{ scale: beatPhase === 1 ? 1 : 0.99 }}
        className={`rounded-2xl border border-[#c7dfd4] p-3.5 transition-colors duration-300 ${
          beatPhase === 1 ? "bg-[#eaf3ef]" : "bg-white"
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BrandLogo name="Netflix" category="streaming" size="sm" active={beatPhase === 0} />
            <div>
              <p className="text-xs font-bold text-[#181816]">Netflix Estándar · $249/mes</p>
              <p className="text-[11px] text-[#5e5b52]">
                {beatPhase === 0 ? "Suscripción activa…" : "Simulación: ¿qué pasa si la pausas?"}
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
              beatPhase === 1
                ? "bg-[#155e4b] text-white"
                : "bg-[#f0eee8] text-[#5e5b52]"
            }`}
          >
            {beatPhase === 1 ? "Pausada · Ahorras $2,988/año" : "Activa"}
          </span>
        </div>
      </motion.div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SCENE 5: Camera scans Mexican receipt -> pauses -> auto-fills fields       */
/* -------------------------------------------------------------------------- */
function SceneFiveTicketScan({ beatPhase }: { beatPhase: 0 | 1 }) {
  return (
    <div className="flex h-full flex-col justify-between gap-3">
      <div className="relative overflow-hidden rounded-2xl border border-[#d3cec2] bg-white p-4">
        <div className="flex items-center justify-between border-b border-dashed border-[#d3cec2] pb-2 text-xs">
          <span className="font-mono font-bold text-[#181816]">SUPERMERCADO MX</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#155e4b]">
            <Camera aria-hidden="true" className="size-3.5" />
            Foto de ticket
          </span>
        </div>

        <div className="mt-2.5 space-y-1 font-mono text-xs text-[#5e5b52]">
          <div className="flex justify-between">
            <span>LECHE Y DESPENSA</span>
            <span>$486.00</span>
          </div>
          <div className="flex justify-between">
            <span>FRUTAS Y VERDURAS</span>
            <span>$260.00</span>
          </div>
          <div className="flex justify-between border-t border-dashed border-[#d3cec2] pt-1.5 font-bold text-[#181816]">
            <span>TOTAL A PAGAR</span>
            <span>$746.00</span>
          </div>
        </div>

        {/* Animated green laser scanner bar */}
        <motion.div
          aria-hidden="true"
          animate={{ top: ["8%", "88%", "8%"] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute inset-x-0 h-1 bg-[#155e4b] shadow-[0_0_12px_rgba(21,94,75,0.5)]"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={beatPhase === 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
        transition={{ duration: 0.32 }}
        className="flex items-center justify-between gap-3 rounded-2xl border border-[#c7dfd4] bg-[#eaf3ef] px-4 py-3"
      >
        <div className="flex items-center gap-2.5">
          <Repeat aria-hidden="true" className="hidden" />
          <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-[#155e4b]" />
          <div>
            <p className="text-xs font-bold text-[#181816]">¡Leído automáticamente!</p>
            <p className="text-xs font-medium text-[#5e5b52]">Despensa · Hoy · Total $746.00 MXN</p>
          </div>
        </div>
        <span className="rounded-xl bg-[#155e4b] px-3 py-1.5 text-xs font-bold text-white">
          Guardar
        </span>
      </motion.div>
    </div>
  );
}
