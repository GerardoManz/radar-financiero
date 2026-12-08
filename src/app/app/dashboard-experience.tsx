"use client";

import {
  ArrowRight,
  CreditCard,
  Landmark,
  ReceiptText,
  Repeat2,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";

import { BrandLogo } from "@/components/brand-logos";
import {
  EqualizerBars,
  FadeInUp,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
} from "@/components/motion-primitives";
import type { PrivateOverview } from "@/data/private-overview";

type DashboardExperienceProps = {
  userName: string;
  overview: PrivateOverview;
  radarItemCount: number;
};

const FEATURED_BRANDS = [
  { name: "Gasolina", category: "essentials" },
  { name: "CFE", category: "essentials" },
  { name: "Supermercado", category: "essentials" },
  { name: "Spotify", category: "music" },
  { name: "Netflix", category: "streaming" },
  { name: "ChatGPT", category: "ai" },
  { name: "OXXO", category: "ant" },
  { name: "Tacos", category: "ant" },
] as const;

export function DashboardExperience({
  userName,
  overview,
  radarItemCount,
}: DashboardExperienceProps) {
  const metrics = [
    { label: "Cuentas activas", value: overview.accounts, icon: Landmark, href: "/app/accounts", accent: "#34d399", tone: "text-emerald-300" },
    { label: "Operaciones", value: overview.operations, icon: ReceiptText, href: "/app/operations", accent: "#38bdf8", tone: "text-sky-300" },
    { label: "Suscripciones", value: overview.activeSubscriptions, icon: Repeat2, href: "/app/radar", accent: "#a78bfa", tone: "text-violet-300" },
    { label: "Cuotas abiertas", value: overview.openInstallments, icon: CreditCard, href: "/app/operations", accent: "#fbbf24", tone: "text-amber-300" },
  ];

  return (
    <section className="space-y-7 py-7 sm:py-10">
      <FadeInUp>
        <p className="text-sm font-medium text-emerald-300">Resumen privado</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-white sm:text-5xl">
          Hola, {userName}.
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-300 sm:text-base">
          Tu sesión está aislada por propietario. Controla tus cuentas, operaciones MSI y tu radar interactivo desde web o celular.
        </p>
      </FadeInUp>

      <StaggerGrid className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon, href, accent, tone }) => (
          <StaggerItem key={label}>
            <Link href={href} className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300">
              <SpotlightCard
                accent={accent}
                className="rounded-3xl border border-white/10 bg-white/[0.045] p-4 transition-colors hover:border-white/25"
              >
                <Icon aria-hidden="true" className={`size-4 ${tone}`} />
                <p className="mt-5 text-2xl font-semibold tabular-nums text-white">{value}</p>
                <p className="mt-1 text-xs leading-5 text-zinc-400">{label}</p>
              </SpotlightCard>
            </Link>
          </StaggerItem>
        ))}
      </StaggerGrid>

      {/* Featured interactive radar card with real brand logos */}
      <FadeInUp delay={0.1}>
        <SpotlightCard
          accent="#10B981"
          className="rounded-[2rem] border border-emerald-400/25 bg-gradient-to-br from-emerald-400/[0.09] via-violet-500/[0.06] to-amber-400/[0.06] p-5 sm:p-7"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
                <EqualizerBars active color="#1DB954" />
                Radar interactivo en vivo
              </div>
              <h3 className="mt-2.5 text-2xl font-semibold tracking-tight text-white">
                Música, Streaming, IA y Gastos Hormiga
              </h3>
              <p className="mt-2 text-sm leading-6 text-zinc-300">
                {radarItemCount > 0
                  ? `Tienes ${radarItemCount} conceptos detectados. Simula recortes, mide costo por uso y traduce fugas a horas de vida.`
                  : "Gestiona tus suscripciones reales o explora el simulador MX con logos y animaciones reactivas."}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {FEATURED_BRANDS.map((brand) => (
                  <BrandLogo key={brand.name} name={brand.name} category={brand.category} size="sm" active />
                ))}
              </div>
            </div>

            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} className="shrink-0">
              <Link
                href="/app/radar"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-6 text-sm font-semibold text-emerald-950 shadow-[0_0_28px_rgba(52,211,153,0.34)] transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 sm:w-auto"
              >
                Abrir radar interactivo
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </motion.div>
          </div>
        </SpotlightCard>
      </FadeInUp>

      {/* Quick actions */}
      <FadeInUp delay={0.16}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Link href="/app/analytics" className="block">
            <SpotlightCard
              accent="#8B5CF6"
              className="rounded-2xl border border-violet-400/20 bg-violet-400/[0.05] px-5 py-4 transition hover:border-violet-400/45"
            >
              <div className="flex min-h-10 items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-white">Analítica y Oxígeno</p>
                  <p className="mt-0.5 text-xs text-zinc-400">ECharts, fecha de corte, metas y cierre</p>
                </div>
                <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-violet-300" />
              </div>
            </SpotlightCard>
          </Link>

          <Link href="/app/accounts" className="block">
            <SpotlightCard
              accent="#34D399"
              className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 transition hover:border-emerald-400/35"
            >
              <div className="flex min-h-10 items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-white">Administrar cuentas</p>
                  <p className="mt-0.5 text-xs text-zinc-400">Efectivo, débito, ahorro y tarjetas 3D</p>
                </div>
                <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-emerald-300" />
              </div>
            </SpotlightCard>
          </Link>

          <Link href="/app/operations" className="block">
            <SpotlightCard
              accent="#38BDF8"
              className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 transition hover:border-sky-400/35"
            >
              <div className="flex min-h-10 items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-white">Registrar operación</p>
                  <p className="mt-0.5 text-xs text-zinc-400">Compras, MSI, CSV, pagos y reversos</p>
                </div>
                <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-sky-300" />
              </div>
            </SpotlightCard>
          </Link>
        </div>
      </FadeInUp>
    </section>
  );
}
