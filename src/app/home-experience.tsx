"use client";

import {
  Activity,
  ArrowRight,
  Database,
  Landmark,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { BrandLogo } from "@/components/brand-logos";
import {
  AnimatedProgressBar,
  AuroraBackdrop,
  EqualizerBars,
  FadeInUp,
  LiveRadarScanner,
  NeuralPulseDot,
  RadarEmblem,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
} from "@/components/motion-primitives";
import type { FoundationStatus } from "@/data/foundation";

const PILLARS = [
  {
    key: "music",
    label: "Música",
    color: "#1DB954",
    brands: ["Spotify", "Apple Music", "YouTube Music", "Amazon Music"],
    headline: "Spotify, Apple Music, YouTube Music y Amazon Music",
    detail: "Detecta planes duplicados, compara costo por uso y mide su peso exacto en MXN.",
    sampleMetric: "$129.00 / mes",
    share: 22,
  },
  {
    key: "streaming",
    label: "Streaming",
    color: "#E50914",
    brands: ["Netflix", "Prime Video", "Disney+", "Max", "Crunchyroll"],
    headline: "Netflix, Prime Video, Disney+, Max y Crunchyroll",
    detail: "Simula pausar o rotar plataformas sin alterar hechos reales y descubre tu ahorro anual.",
    sampleMetric: "$348.00 / mes",
    share: 38,
  },
  {
    key: "ai",
    label: "IA y Nube",
    color: "#8B5CF6",
    brands: ["ChatGPT", "Claude", "Google One", "GitHub Copilot", "iCloud"],
    headline: "ChatGPT, Claude, Google One AI y GitHub Copilot",
    detail: "Controla tu stack de inteligencia artificial y almacenamiento en la nube desde un solo radar.",
    sampleMetric: "$794.00 / mes",
    share: 56,
  },
  {
    key: "ant",
    label: "Hormiga",
    color: "#F59E0B",
    brands: ["Café", "OXXO", "Tacos", "Refresco", "Uber Eats", "Uber", "Estacionamiento", "Recarga"],
    headline: "Café, OXXO, tacos, refrescos, envíos, Uber y parquímetro",
    detail: "Traduce tus pequeñas fugas cotidianas a costo anual y horas de tu vida con precisión de centavos.",
    sampleMetric: "$2,840.00 / mes",
    share: 62,
  },
  {
    key: "essentials",
    label: "Cotidianos",
    color: "#0EA5E9",
    brands: ["Gasolina", "CFE", "Internet", "Supermercado", "Agua y Gas", "Farmacia", "Renta", "Gimnasio"],
    headline: "Gasolina, CFE, internet, despensa, agua, gas, farmacia y renta",
    detail: "Controla tus gastos esenciales del mes junto a tus suscripciones para ver tu oxígeno financiero real.",
    sampleMetric: "$7,529.00 / mes",
    share: 82,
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
      <AuroraBackdrop />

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

        <section className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.15fr_0.85fr] lg:py-14">
          <div>
            <FadeInUp delay={0.04}>
              <p className="mb-4 flex items-center gap-2 text-sm font-medium text-emerald-300">
                <ShieldCheck aria-hidden="true" className="size-4" />
                Datos trazables, importes exactos en centavos MXN
              </p>
              <h1 className="max-w-3xl text-4xl font-semibold leading-[1.01] tracking-[-0.05em] text-white sm:text-6xl lg:text-7xl">
                Tu dinero, bajo una luz más clara.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg">
                Separa consumo, flujo de efectivo y deuda con precisión auditable. Toca cualquier plataforma en el radar para explorar música, streaming, IA y gastos hormiga.
              </p>
            </FadeInUp>

            {/* Interactive 4-pillar preview with authentic brand logos */}
            <FadeInUp delay={0.1}>
              <SpotlightCard
                accent={activePillar.color}
                className="mt-7 rounded-3xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl sm:p-5"
              >
                <div className="flex flex-wrap gap-2">
                  {PILLARS.map((pillar) => {
                    const active = pillar.key === selectedPillar;
                    return (
                      <motion.button
                        key={pillar.key}
                        type="button"
                        whileHover={{ y: -1 }}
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
                            transition={{ type: "spring", stiffness: 420, damping: 28 }}
                            className="absolute inset-0 rounded-full"
                            style={{ backgroundColor: `${pillar.color}30`, border: `1px solid ${pillar.color}77` }}
                          />
                        ) : null}
                        <span className="relative z-10 size-2 rounded-full" style={{ backgroundColor: pillar.color }} />
                        <span className="relative z-10">{pillar.label}</span>
                      </motion.button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activePillar.key}
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.98 }}
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {activePillar.brands.map((brand) => (
                          <BrandLogo key={brand} name={brand} category={activePillar.key} size="sm" active />
                        ))}
                      </div>
                      <span className="flex items-center gap-2 font-mono text-xs font-semibold tabular-nums text-white">
                        {activePillar.key === "music" ? (
                          <EqualizerBars active color={activePillar.color} />
                        ) : activePillar.key === "ai" ? (
                          <NeuralPulseDot active color={activePillar.color} />
                        ) : null}
                        {activePillar.sampleMetric}
                      </span>
                    </div>

                    <p className="mt-3 text-sm font-semibold text-white">{activePillar.headline}</p>
                    <p className="mt-1 text-xs leading-5 text-zinc-400">{activePillar.detail}</p>
                    <div className="mt-3">
                      <AnimatedProgressBar percent={activePillar.share} color={activePillar.color} className="h-1.5" />
                    </div>
                  </motion.div>
                </AnimatePresence>
              </SpotlightCard>
            </FadeInUp>

            <FadeInUp delay={0.16}>
              <div className="mt-7 flex items-center gap-3">
                <span className="relative flex size-3 items-center justify-center">
                  {status.databaseAvailable && status.seedAvailable ? (
                    <motion.span
                      animate={{ scale: [1, 2.4], opacity: [0.75, 0] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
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
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}>
                  <Link
                    href="/register"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-6 text-sm font-semibold text-emerald-950 shadow-[0_0_32px_rgba(52,211,153,0.34)] transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300"
                  >
                    Crear cuenta
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </motion.div>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}>
                  <Link
                    href="/login"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 text-sm font-semibold text-white transition hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300"
                  >
                    Iniciar sesión
                  </Link>
                </motion.div>
              </div>
            </FadeInUp>
          </div>

          <FadeInUp delay={0.14} className="space-y-6">
            <LiveRadarScanner onSelectCategory={(cat) => setSelectedPillar(cat)} />

            <aside className="rounded-[2rem] border border-white/10 bg-white/[0.045] p-5 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-zinc-400">Estado de la fundación</p>
                  <h2 className="mt-0.5 text-lg font-semibold text-white">Integridad operativa</h2>
                </div>
                <Database aria-hidden="true" className="size-5 text-emerald-300" />
              </div>

              {status.databaseAvailable && status.seedAvailable ? (
                <>
                  <StaggerGrid className="mt-4 grid grid-cols-2 gap-2.5">
                    {metrics.map(([label, value]) => (
                      <StaggerItem key={label}>
                        <motion.div
                          whileHover={{ y: -2, borderColor: "rgba(52,211,153,0.35)" }}
                          className="rounded-2xl border border-white/8 bg-black/25 p-3.5 transition-colors"
                        >
                          <p className="text-xl font-semibold tabular-nums text-white">{value}</p>
                          <p className="mt-0.5 text-[11px] text-zinc-400">{label}</p>
                        </motion.div>
                      </StaggerItem>
                    ))}
                  </StaggerGrid>
                  <div className="mt-3 rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.06] p-3.5">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-xs text-emerald-200/70">Consumo neto de control</span>
                      <span className="font-mono text-sm font-semibold tabular-nums text-emerald-200">{status.netConsumption}</span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="mt-5 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4">
                  <div className="flex items-center gap-2 text-amber-200">
                    <Activity aria-hidden="true" className="size-4" />
                    <p className="text-sm font-medium">Configuración incompleta</p>
                  </div>
                  <p className="mt-2 break-words text-xs leading-5 text-zinc-300">
                    {status.databaseAvailable
                      ? "Ejecuta el seed demo para completar la verificación de integridad."
                      : status.reason}
                  </p>
                </div>
              )}

              <div className="mt-4 flex items-center gap-2 border-t border-white/8 pt-4 text-xs text-zinc-400">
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
