import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f6f2] px-5 text-[#181816]">
      <section className="w-full max-w-md rounded-2xl border border-[#e5e1d8] bg-white p-8 text-center shadow-[0_1px_3px_rgba(24,24,22,0.05)]">
        <p className="text-xs font-semibold text-[#155e4b]">Error 404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#181816]">
          No encontramos esta página
        </h1>
        <p className="mt-2.5 text-sm leading-6 text-[#5e5b52]">
          La dirección que abriste no existe o ya cambió de lugar.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#155e4b] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f493a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b]"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Volver al inicio
        </Link>
      </section>
    </main>
  );
}
