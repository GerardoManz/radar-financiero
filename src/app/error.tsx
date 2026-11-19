"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#080b0f] px-5 text-zinc-100">
      <section className="w-full max-w-md rounded-[2rem] border border-white/10 bg-white/[0.045] p-7 text-center shadow-2xl shadow-black/30">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-amber-400/20 bg-amber-400/10 text-amber-300">
          <AlertTriangle aria-hidden="true" className="size-6" />
        </span>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight text-white">
          No pudimos completar la consulta
        </h1>
        <p className="mt-3 text-sm leading-6 text-zinc-300">
          Tus datos no fueron modificados. Intenta nuevamente cuando la conexión esté disponible.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Reintentar
        </button>
      </section>
    </main>
  );
}
