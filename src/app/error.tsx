"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f6f2] px-5 text-[#181816]">
      <section className="w-full max-w-md rounded-2xl border border-[#e5e1d8] bg-white p-7 text-center shadow-[0_1px_3px_rgba(24,24,22,0.05)]">
        <span className="mx-auto grid size-11 place-items-center rounded-xl bg-[#fef8e7] text-[#9a6700]">
          <AlertTriangle aria-hidden="true" className="size-5" />
        </span>
        <h1 className="mt-5 text-xl font-semibold tracking-tight text-[#181816]">
          No pudimos confirmar esta solicitud
        </h1>
        <p className="mt-2.5 text-sm leading-6 text-[#5e5b52]">
          Ocurrió un error al responder o actualizar la vista. Antes de repetir un registro o pago, revisa tu historial para evitar duplicados.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#155e4b] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f493a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b]"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Reintentar
        </button>
      </section>
    </main>
  );
}
