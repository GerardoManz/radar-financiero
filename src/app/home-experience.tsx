"use client";

import {
  Activity,
  ArrowRight,
  Coffee,
  Database,
  Film,
  Landmark,
  Music2,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import {
  AnimatedProgressBar,
  EqualizerBars,
  FadeInUp,
  NeuralPulseDot,
  RadarEmblem,
  StaggerGrid,
  StaggerItem,
} from "@/components/motion-primitives";
import type { FoundationStatus } from "@/data/foundation";

const PILLARS = [
  {
    key: "music",
    label: "Música",
    icon: Music2,
    color: "#1DB954",
    headline: "Spotify, Apple Music, YouTube Music y Amazon Music",
    detail: "Detecta planes duplicados, compara costo mensual vs. anual y mide su peso exacto en MXN.",
    sampleMetric: "$129.00 / mes",
    share: 18,
  },
  {
    key: "streaming",
    label: "Streaming",
    icon: Film,
    color: "#E50914",
    headline: "Netflix, Prime Video, Disney+, Max y Crunchyroll",
    detail: "Simula pausar plataformas sin tocar tu historial real y descubre cuánto recuperas en 12 meses.",
    sampleMetric: "$348.00 / mes",
    share: 34,
  },
  {
    key: "ai",
    label: "IA y Nube",
    icon: Sparkles,
    color: "#8B5CF6",
    headline: "ChatGPT, Claude, Google One AI y GitHub Copilot",
    detail: "Controla tu stack de inteligencia artificial y almacenamiento cloud en una sola vista animada.",
    sampleMetric: "$794.00 / mes",
    share: 52,
  },
  {
    key: "ant",
    label: "Hormiga",
    icon: Coffee,
    color: "#F59E0B",
    headline: "Cafés, OXXO, snacks, propinas y envíos impulsivos",
    detail: "Evalúa compras no esenciales bajo tu umbral configurable y proyecta su fuga anual exacta.",
    sampleMetric: "$975.00 / mes",
    share: 68,
  },
] as const;

type HomeExperienceProps = {
  productName: string;
  status: FoundationStatus;
};

export function HomeExperience({ productName, status }: HomeExperienceProps) {
  const [selectedPillar, setSelectedPillar] = useState<(typeof PILLARS)[number]["key"]>("music");
  const activePillar = PILLARS.find((pillar) => pillar.key === selectedPillar) ?? PILLARS[0];

  const metrics = status.databaseAvailable && status.seedAvailable
    ? [
        ["Operaciones demo", status.operations.toLocaleString("es-MX")],
        ["Cuentas", status.accounts.toLocaleString("es-MX")],
        ["Categorías", status.categories.toLocaleString("es-MX")],
        ["Planes MSI", status.installmentPlans.toLocaleString("es-MX")],
      ]
    : [];

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#080b0f] text-zinc-100">
      <motion.div
        aria-hidden="true"
        animate={{ opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_0%,rgba(16,185,129,0.16),transparent_36%),radial-gradient(circle_at_88%_18%,rgba(139,92,246,0.11),transparent_32%),radial-gradient(circle_at_60%_92%,rgba(245,158,11,0.09),transparent_34%)]"
      />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-7 sm:px-8 lg:px-12">
        <FadeInUp>
          <header className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div className="flex items-center gap-3">
              <RadarEmblem />
              <div>
                <p className="font-semibold tracking-tight">{productName}</p>
                <p className="text-xs uppercase tracking-[0.18em] text-zinc-400">Web · Móvil PWA</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-200">
              <Smartphone aria-hidden="true" className="size-3.5" />
              Interactivo
            </span>
          </header>
        </FadeInUp>

        <section className="grid flex-1 items-center gap-10 py-12 lg:grid-cols-[1.15fr_0.85fr] lg:py-16">
          <div>
            <FadeInUp delay={0.04}>
              <p className="mb-4 flex items-center gap-2 text-sm font-medium text-emerald-300">
                <ShieldCheck aria-hidden="true" className="size-4" />
                Datos trazables, importes exactos en centavos MXN
              </p>
              <h1 className="max-w-3xl text-4xl font-semibold leading-[1.01] tracking-[-0.05em] text-white sm:text-6xl lg:text-7xl">
                Tu dinero, bajo una luz más clara.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg">
                Separa consumo, flujo de efectivo y deuda con precisión auditable. Explora tus plataformas de música, streaming, IA y gastos hormiga desde web o celular.
              </p>
            </FadeInUp>

            {/* Interactive 4-pillar preview */}
            <FadeInUp delay={0.1}>
              <div className="mt-7 rounded-3xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md">
                <div className="flex flex-wrap gap-2">
                  {PILLARS.map((pillar) => {
                    const active = pillar.key === selectedPillar;
                    const Icon = pillar.icon;
                    return (
                      <motion.button
                        key={pillar.key}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => setSelectedPillar(pillar.key)}
                        className={`relative inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 ${
                          active
                            ? "border-white/25 text-white"
                            : "border-white/10 bg-black/25 text-zinc-400 hover:text-white"
                        }`}
                      >
                        {active ? (
                          <motion.span
                            layoutId="home-pillar-pill"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-full"
                            style={{ backgroundColor: `${pillar.color}28`, border: `1px solid ${pillar.color}66` }}
                          />
                        ) : null}
                        <Icon aria-hidden="true" className="relative z-10 size-3.5" style={{ color: pillar.color }} />
                        <span className="relative z-10">{pillar.label}</span>
                      </motion.button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activePillar.key}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22 }}
                    className="mt-4 rounded-2xl border border-white/8 bg-black/25 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        {activePillar.key === "music" ? (
                          <EqualizerBars active color={activePillar.color} />
                        ) : activePillar.key === "ai" ? (
                          <NeuralPulseDot active color={activePillar.color} />
                        ) : (
                          <span className="size-2.5 rounded-full" style={{ backgroundColor: activePillar.color }} />
                        )}
                        <p className="text-sm font-semibold text-white">{activePillar.headline}</p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-zinc-200">
                        {activePillar.sampleMetric}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-zinc-400">{activePillar.detail}</p>
                    <div className="mt-3">
                      <AnimatedProgressBar percent={activePillar.share} color={activePillar.color} className="h-1.5" />
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </FadeInUp>

            <FadeInUp delay={0.16}>
              <div className="mt-8 flex items-center gap-3">
                <span className="relative flex size-3 items-center justify-center">
                  {status.databaseAvailable && status.seedAvailable ? (
                    <motion.span
                      animate={{ scale: [1, 2.2], opacity: [0.7, 0] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
                      className="absolute inset-0 rounded-full bg-emerald-400"
                    />
                  ) : null}
                  <span
                    className={`relative size-2.5 rounded-full ${
                      status.databaseAvailable && status.seedAvailable
                        ? "bg-emerald-400"
                        : "bg-amber-400"
                    }`}
                  />
                </span>
                <span className="text-sm font-medium text-zinc-200">
                  {!status.databaseAvailable
                    ? "PostgreSQL pendiente de configuración"
                    : status.seedAvailable
                      ? "PostgreSQL conectado y seed verificado"
                      : "PostgreSQL conectado; seed pendiente"}
                </span>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    href="/register"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-6 text-sm font-semibold text-emerald-950 shadow-[0_0_28px_rgba(52,211,153,0.28)] transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300"
                  >
                    Crear cuenta
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </motion.div>
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    href="/login"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-5 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300"
                  >
                    Iniciar sesión
                  </Link>
                </motion.div>
              </div>
            </FadeInUp>
          </div>

          <FadeInUp delay={0.14}>
            <aside className="rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-7">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-zinc-400">Estado de la fundación</p>
                  <h2 className="mt-1 text-xl font-semibold text-white">Integridad operativa</h2>
                </div>
                <Database aria-hidden="true" className="size-5 text-emerald-300" />
              </div>

              {status.databaseAvailable && status.seedAvailable ? (
                <>
                  <StaggerGrid className="mt-7 grid grid-cols-2 gap-3">
                    {metrics.map(([label, value]) => (
                      <StaggerItem key={label}>
                        <motion.div
                          whileHover={{ y: -2, borderColor: "rgba(52,211,153,0.3)" }}
                          className="rounded-2xl border border-white/8 bg-black/20 p-4 transition-colors"
                        >
                          <p className="text-2xl font-semibold tabular-nums text-white">{value}</p>
                          <p className="mt-1 text-xs text-zinc-400">{label}</p>
                        </motion.div>
                      </StaggerItem>
                    ))}
                  </StaggerGrid>
                  <motion.div
                    whileHover={{ scale: 1.01 }}
                    className="mt-3 rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.06] p-4"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-xs text-emerald-200/70">Consumo neto de control</span>
                      <span className="font-mono text-sm font-semibold tabular-nums text-emerald-200">{status.netConsumption}</span>
                    </div>
                    <p className="mt-3 text-xs text-zinc-400">Referencia reproducible: {status.referenceDate}</p>
                  </motion.div>
                </>
              ) : (
                <div className="mt-7 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-5">
                  <div className="flex items-center gap-2 text-amber-200">
                    <Activity aria-hidden="true" className="size-4" />
                    <p className="text-sm font-medium">Configuración incompleta</p>
                  </div>
                  <p className="mt-3 break-words text-sm leading-6 text-zinc-300">
                    {status.databaseAvailable
                      ? "Ejecuta el seed demo para completar la verificación de integridad."
                      : status.reason}
                  </p>
                </div>
              )}

              <div className="mt-6 flex items-center gap-2 border-t border-white/8 pt-5 text-xs text-zinc-400">
                <Landmark aria-hidden="true" className="size-4" />
                MXN en centavos enteros · America/Mexico_City
              </div>
            </aside>
          </FadeInUp>
        </section>
      </div>
    </main>
  );
}
