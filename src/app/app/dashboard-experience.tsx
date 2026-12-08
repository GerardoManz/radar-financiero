"use client";

import {
  ArrowRight,
  Coffee,
  CreditCard,
  Film,
  Landmark,
  Music2,
  ReceiptText,
  Repeat2,
  Sparkles,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";

import {
  EqualizerBars,
  FadeInUp,
  NeuralPulseDot,
  StaggerGrid,
  StaggerItem,
} from "@/components/motion-primitives";
import type { PrivateOverview } from "@/data/private-overview";

type DashboardExperienceProps = {
  userName: string;
  overview: PrivateOverview;
  radarItemCount: number;
};

export function DashboardExperience({
  userName,
  overview,
  radarItemCount,
}: DashboardExperienceProps) {
  const metrics = [
    { label: "Cuentas activas", value: overview.accounts, icon: Landmark, href: "/app/accounts", tone: "text-emerald-300" },
    { label: "Operaciones", value: overview.operations, icon: ReceiptText, href: "/app/operations", tone: "text-sky-300" },
    { label: "Suscripciones", value: overview.activeSubscriptions, icon: Repeat2, href: "/app/radar", tone: "text-violet-300" },
    { label: "Cuotas abiertas", value: overview.openInstallments, icon: CreditCard, href: "/app/operations", tone: "text-amber-300" },
  ];

  const radarBadges = [
    { label: "Música", icon: Music2, color: "#1DB954", extra: "equalizer" as const },
    { label: "Streaming", icon: Film, color: "#E50914", extra: "none" as const },
    { label: "IA y Nube", icon: Sparkles, color: "#8B5CF6", extra: "pulse" as const },
    { label: "Hormiga", icon: Coffee, color: "#F59E0B", extra: "none" as const },
  ];

  return (
    <section className="space-y-8 py-7 sm:py-10">
      <FadeInUp>
        <p className="text-sm font-medium text-emerald-300">Resumen privado</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-white sm:text-5xl">
          Hola, {userName}.
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-300 sm:text-base">
          Tu sesión está aislada por propietario. Controla tus cuentas, operaciones inmutables y tu radar interactivo de suscripciones desde web o celular.
        </p>
      </FadeInUp>

      <StaggerGrid className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon, href, tone }) => (
          <StaggerItem key={label}>
            <Link href={href} className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300">
              <motion.article
                whileHover={{ y: -3, scale: 1.015 }}
                whileTap={{ scale: 0.97 }}
                className="rounded-2xl border border-white/10 bg-white/[0.045] p-4 transition-colors hover:border-white/20"
              >
                <Icon aria-hidden="true" className={`size-4 ${tone}`} />
                <p className="mt-5 text-2xl font-semibold tabular-nums text-white">{value}</p>
                <p className="mt-1 text-xs leading-5 text-zinc-400">{label}</p>
              </motion.article>
            </Link>
          </StaggerItem>
        ))}
      </StaggerGrid>

      {/* Featured interactive radar card */}
      <FadeInUp delay={0.12}>
        <motion.div
          whileHover={{ y: -2 }}
          className="relative overflow-hidden rounded-[2rem] border border-emerald-400/25 bg-gradient-to-br from-emerald-400/[0.09] via-violet-500/[0.06] to-amber-400/[0.06] p-5 sm:p-7"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
                Nuevo módulo interactivo
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white">
                Radar de Música, Streaming, IA y Gastos Hormiga
              </h3>
              <p className="mt-2 text-sm leading-6 text-zinc-300">
                {radarItemCount > 0
                  ? `Tienes ${radarItemCount} conceptos detectados en tus datos. Enciende, pausa o simula recortes anuales en vivo.`
                  : "Activa el simulador MX interactivo o registra tus compras para medir el impacto mensual y anual de cada plataforma y hábito."}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {radarBadges.map(({ label, icon: Icon, color, extra }) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-xs font-medium text-zinc-200"
                  >
                    {extra === "equalizer" ? (
                      <EqualizerBars active color={color} />
                    ) : extra === "pulse" ? (
                      <NeuralPulseDot active color={color} />
                    ) : (
                      <Icon aria-hidden="true" className="size-3.5" style={{ color }} />
                    )}
                    {label}
                  </span>
                ))}
              </div>
            </div>

            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} className="shrink-0">
              <Link
                href="/app/radar"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-6 text-sm font-semibold text-emerald-950 shadow-[0_0_28px_rgba(52,211,153,0.3)] transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 sm:w-auto"
              >
                Abrir radar interactivo
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </motion.div>
          </div>
        </motion.div>
      </FadeInUp>

      {/* Quick actions */}
      <FadeInUp delay={0.18}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Link href="/app/analytics" className="block">
            <motion.div
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="flex min-h-16 items-center justify-between rounded-2xl border border-violet-400/20 bg-violet-400/[0.05] px-5 py-4 transition hover:border-violet-400/40"
            >
              <div>
                <p className="font-semibold text-white">Analítica y Metas</p>
                <p className="mt-0.5 text-xs text-zinc-400">ECharts, presupuestos y exportación</p>
              </div>
              <ArrowRight aria-hidden="true" className="size-4 text-violet-300" />
            </motion.div>
          </Link>

          <Link href="/app/accounts" className="block">
            <motion.div
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="flex min-h-16 items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 transition hover:border-emerald-400/30"
            >
              <div>
                <p className="font-semibold text-white">Administrar cuentas</p>
                <p className="mt-0.5 text-xs text-zinc-400">Efectivo, débito, ahorro y tarjetas</p>
              </div>
              <ArrowRight aria-hidden="true" className="size-4 text-emerald-300" />
            </motion.div>
          </Link>

          <Link href="/app/operations" className="block">
            <motion.div
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="flex min-h-16 items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 transition hover:border-emerald-400/30"
            >
              <div>
                <p className="font-semibold text-white">Registrar operación</p>
                <p className="mt-0.5 text-xs text-zinc-400">Compras, MSI, pagos y reversos</p>
              </div>
              <ArrowRight aria-hidden="true" className="size-4 text-emerald-300" />
            </motion.div>
          </Link>
        </div>
      </FadeInUp>
    </section>
  );
}
