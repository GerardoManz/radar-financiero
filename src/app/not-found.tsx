import { ArrowLeft, Radar } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#080b0f] px-5 text-zinc-100">
      <section className="w-full max-w-md text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
          <Radar aria-hidden="true" className="size-6" />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-300">
          Error 404
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">
          Esta ruta está fuera del radar
        </h1>
        <p className="mt-3 text-sm leading-6 text-zinc-300">
          La dirección no existe o todavía no forma parte de esta fase del producto.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Volver al inicio
        </Link>
      </section>
    </main>
  );
}
