"use client";

import { ArrowRight, Camera, CheckCircle2, CreditCard, ShieldCheck, Wallet } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { BrandLogo } from "@/components/brand-logos";
import { FadeInUp, RadarEmblem } from "@/components/motion-primitives";
import { ThemeToggle } from "@/components/theme-mode";
import type { FoundationStatus } from "@/data/foundation";

const CATEGORIES = [
  {
    key: "essentials",
    label: "Gastos del mes",
    brands: ["Gasolina", "CFE", "Supermercado", "Internet", "Farmacia"],
    summary: "Lleva el pulso de luz, gasolina, despensa, internet y renta sin perderte entre cuentas.",
    sample: "$7,529.00 / mes",
  },
  {
    key: "ant",
    label: "Gastos hormiga",
    brands: ["Café", "OXXO", "Tacos", "Uber Eats", "Uber"],
    summary: "Identifica qué tan rápido suman el café, el OXXO y los envíos antes de que cierre el mes.",
    sample: "$2,840.00 / mes",
  },
  {
    key: "streaming",
    label: "Streaming y música",
    brands: ["Spotify", "Netflix", "Prime Video", "Disney+", "Max"],
    summary: "Mira todas tus suscripciones activas juntas, detecta cobros olvidados y calcula cuánto ahorras si pausas una.",
    sample: "$477.00 / mes",
  },
  {
    key: "ai",
    label: "Apps e IA",
    brands: ["ChatGPT", "Claude", "Google One", "iCloud", "GitHub Copilot"],
    summary: "Controla suscripciones de software y nube en pesos mexicanos sin cargos sorpresa.",
    sample: "$794.00 / mes",
  },
] as const;

type HomeExperienceProps = {
  productName: string;
  status: FoundationStatus;
};

export function HomeExperience({ productName, status }: HomeExperienceProps) {
  const [selected, setSelected] = useState<(typeof CATEGORIES)[number]["key"]>("essentials");
  const current = CATEGORIES.find((item) => item.key === selected) ?? CATEGORIES[0];

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#181816]">
      <header className="border-b border-[#e5e1d8] bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <RadarEmblem size="sm" />
            <span className="text-base font-bold tracking-tight text-[#181816]">{productName}</span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link
              href="/login"
              className="inline-flex min-h-9 items-center rounded-xl border border-[#e5e1d8] bg-white px-3 text-xs font-medium text-[#181816] transition hover:border-[#d3cec2] hover:bg-[#f7f6f2] sm:min-h-10 sm:px-4 sm:text-sm"
            >
              Entrar
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-9 items-center rounded-xl bg-[#155e4b] px-3 text-xs font-semibold text-white transition hover:bg-[#0f493a] sm:min-h-10 sm:px-4 sm:text-sm"
            >
              Crear cuenta
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 lg:py-16">
        <section className="grid items-start gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <FadeInUp>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#d6e7df] bg-[#eaf3ef] px-3 py-1 text-xs font-semibold text-[#155e4b]">
              <ShieldCheck aria-hidden="true" className="size-3.5" />
              Finanzas personales en MXN · 100% privadas
            </p>

            <h1 className="mt-5 max-w-xl text-4xl font-bold leading-[1.08] tracking-[-0.03em] text-[#181816] sm:text-5xl">
              Sabe exactamente cuánto tienes hoy y a dónde se fue tu quincena.
            </h1>

            <p className="mt-4 max-w-lg text-base leading-7 text-[#5e5b52]">
              Registra tus compras en segundos, escanea tus tickets con la cámara y separa lo que tienes en efectivo de lo que debes en tus tarjetas y meses sin intereses.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#155e4b] px-6 text-sm font-semibold text-white transition hover:bg-[#0f493a]"
              >
                Entrar a mi cuenta
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-12 items-center rounded-xl border border-[#d3cec2] bg-white px-6 text-sm font-semibold text-[#181816] transition hover:bg-[#f0eee8]"
              >
                Crear cuenta gratis
              </Link>
            </div>

            <dl className="mt-10 grid gap-4 border-t border-[#e5e1d8] pt-7 sm:grid-cols-3">
              <div>
                <dt className="flex items-center gap-2 text-sm font-semibold text-[#181816]">
                  <Wallet aria-hidden="true" className="size-4 text-[#155e4b]" />
                  Cuentas claras
                </dt>
                <dd className="mt-1 text-xs leading-5 text-[#5e5b52]">
                  Efectivo, débito, ahorro y tarjetas separados para no confundir saldo con deuda.
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-2 text-sm font-semibold text-[#181816]">
                  <Camera aria-hidden="true" className="size-4 text-[#155e4b]" />
                  Tickets con foto
                </dt>
                <dd className="mt-1 text-xs leading-5 text-[#5e5b52]">
                  Lee tickets de súper, gasolina, CFE y cine en tu propio teléfono sin subir fotos a terceros.
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-2 text-sm font-semibold text-[#181816]">
                  <CreditCard aria-hidden="true" className="size-4 text-[#155e4b]" />
                  MSI y cortes
                </dt>
                <dd className="mt-1 text-xs leading-5 text-[#5e5b52]">
                  Controla mensualidades sin intereses y fechas de corte para pagar sin intereses.
                </dd>
              </div>
            </dl>
          </FadeInUp>

          {/* Realistic preview panel */}
          <FadeInUp delay={0.08}>
            <div className="rounded-2xl border border-[#e5e1d8] bg-white p-6 shadow-[0_2px_10px_rgba(24,24,22,0.04)]">
              <div className="flex items-center justify-between border-b border-[#e5e1d8] pb-4">
                <div>
                  <p className="text-xs font-medium text-[#5e5b52]">Vista previa de tus rubros</p>
                  <p className="mt-0.5 text-base font-bold text-[#181816]">¿Qué puedes controlar aquí?</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf3ef] px-2.5 py-1 text-[11px] font-semibold text-[#155e4b]">
                  <CheckCircle2 aria-hidden="true" className="size-3.5" />
                  {status.databaseAvailable ? "En línea" : "Local"}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {CATEGORIES.map((item) => {
                  const active = item.key === selected;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setSelected(item.key)}
                      className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition ${
                        active
                          ? "bg-[#181816] text-white"
                          : "bg-[#f0eee8] text-[#5e5b52] hover:text-[#181816]"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-[#181816]">{current.label}</p>
                  <p className="font-mono text-sm font-bold tabular-nums text-[#155e4b]">
                    Ej. {current.sample}
                  </p>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-[#5e5b52]">{current.summary}</p>
                <div className="mt-3.5 flex flex-wrap gap-2">
                  {current.brands.map((brand) => (
                    <span
                      key={brand}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#e5e1d8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#181816]"
                    >
                      <BrandLogo name={brand} size="sm" active />
                      {brand}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-[#f7f6f2] px-4 py-3 text-xs text-[#5e5b52]">
                <span>Importes exactos en centavos MXN · Exportación JSON/CSV</span>
                <Link href="/login" className="font-semibold text-[#155e4b] hover:underline">
                  Probar →
                </Link>
              </div>
            </div>
          </FadeInUp>
        </section>
      </div>
    </main>
  );
}
