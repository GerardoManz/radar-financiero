import { connection } from "next/server";
import { Activity, Database, Landmark, Radar, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { product } from "@/config/product";
import { getFoundationStatus } from "@/data/foundation";

async function FoundationContent() {
  await connection();
  const status = await getFoundationStatus();

  const metrics = status.databaseAvailable && status.seedAvailable
    ? [
        ["Operaciones demo", status.operations.toLocaleString("es-MX")],
        ["Cuentas", status.accounts.toLocaleString("es-MX")],
        ["Categorías", status.categories.toLocaleString("es-MX")],
        ["Planes MSI", status.installmentPlans.toLocaleString("es-MX")],
      ]
    : [];

  return (
    <main className="min-h-screen overflow-hidden bg-[#080b0f] text-zinc-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(16,185,129,0.14),transparent_34%),radial-gradient(circle_at_90%_20%,rgba(245,158,11,0.08),transparent_28%)]" />
      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-8 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between border-b border-white/10 pb-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl border border-emerald-400/30 bg-emerald-400/10 text-emerald-300">
              <Radar aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="font-semibold tracking-tight">{product.name}</p>
              <p className="text-xs uppercase tracking-[0.18em] text-zinc-400">Fundación técnica</p>
            </div>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-400">Fase 1</span>
        </header>

        <section className="grid flex-1 items-center gap-12 py-16 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="mb-5 flex items-center gap-2 text-sm font-medium text-emerald-300">
              <ShieldCheck aria-hidden="true" className="size-4" />
              Datos trazables, importes exactos
            </p>
            <h1 className="max-w-3xl text-5xl font-semibold leading-[0.98] tracking-[-0.055em] text-white sm:text-6xl lg:text-7xl">
              Tu dinero, bajo una luz más clara.
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg">
              La base financiera distingue consumo, flujo de efectivo y deuda. Esta vista verifica directamente la disponibilidad del modelo persistente.
            </p>

            <div className="mt-10 flex items-center gap-3">
              <span className={`size-2.5 rounded-full ${status.databaseAvailable && status.seedAvailable ? "bg-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.8)]" : "bg-amber-400"}`} />
              <span className="text-sm font-medium text-zinc-200">
                {!status.databaseAvailable
                  ? "PostgreSQL pendiente de configuración"
                  : status.seedAvailable
                    ? "PostgreSQL conectado y seed verificado"
                    : "PostgreSQL conectado; seed pendiente"}
              </span>
            </div>
            <Link
              href="/app"
              className="mt-7 inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300"
            >
              Abrir mi radar
            </Link>
          </div>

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
                <div className="mt-7 grid grid-cols-2 gap-3">
                  {metrics.map(([label, value]) => (
                    <div key={label} className="rounded-2xl border border-white/8 bg-black/20 p-4">
                      <p className="text-2xl font-semibold tabular-nums text-white">{value}</p>
                      <p className="mt-1 text-xs text-zinc-400">{label}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.06] p-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs text-emerald-200/70">Consumo neto de control</span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-emerald-200">{status.netConsumption}</span>
                  </div>
                  <p className="mt-3 text-xs text-zinc-400">Referencia reproducible: {status.referenceDate}</p>
                </div>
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
        </section>
      </div>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-[#080b0f] text-zinc-100">
          <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-zinc-300">
            <Radar aria-hidden="true" className="size-5 animate-pulse text-emerald-300" />
            Verificando la fundación de datos…
          </div>
        </main>
      }
    >
      <FoundationContent />
    </Suspense>
  );
}
