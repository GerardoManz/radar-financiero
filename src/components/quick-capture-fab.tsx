"use client";

import { ArrowRight, Plus, Sparkles, X, Zap } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";

import { parseQuickExpenseText } from "@/lib/quick-capture";

const EXAMPLES = [
  "Gasolina 850",
  "CFE 650",
  "Supermercado 1200",
  "Café OXXO 75",
  "Tacos 85",
  "Spotify 129",
];

export function QuickCaptureFab() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  const parsed = useMemo(() => parseQuickExpenseText(text), [text]);

  function handleContinue(event: FormEvent) {
    event.preventDefault();
    if (!parsed) return;
    setOpen(false);
    setText("");
    router.push(
      `/app/operations?presetConcept=${encodeURIComponent(parsed.concept)}&presetAmount=${encodeURIComponent(parsed.amount)}`,
    );
  }

  return (
    <>
      <motion.button
        type="button"
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => setOpen(true)}
        aria-label="Captura relámpago de gasto"
        title="Captura relámpago (3s)"
        className="fixed bottom-20 right-4 z-40 grid size-14 place-items-center rounded-2xl bg-emerald-400 text-emerald-950 shadow-[0_8px_32px_rgba(52,211,153,0.45)] transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 sm:bottom-7 sm:right-7"
      >
        <Plus aria-hidden="true" className="size-6 stroke-[2.5]" />
      </motion.button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 36, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-md rounded-[2rem] border border-white/15 bg-[#0e141c] p-5 shadow-2xl sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-emerald-300">
                  <Zap aria-hidden="true" className="size-4" />
                  <p className="text-xs font-semibold uppercase tracking-[0.18em]">Captura relámpago</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar captura relámpago"
                  className="grid size-8 place-items-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>

              <h2 className="mt-2 text-xl font-semibold text-white">Escribe como hablas</h2>
              <p className="mt-1 text-xs text-zinc-400">
                Ej. &ldquo;Café OXXO 75&rdquo; o &ldquo;Netflix 249&rdquo; y precargamos la operación auditada en 1 toque.
              </p>

              <form onSubmit={handleContinue} className="mt-4 space-y-4">
                <input
                  autoFocus
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="Ej. Café OXXO 75.50"
                  className="min-h-12 w-full rounded-xl border border-emerald-400/35 bg-black/35 px-4 text-base text-white outline-none placeholder:text-zinc-500 focus:border-emerald-400"
                />

                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLES.map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => setText(example)}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-zinc-300 hover:border-emerald-400/40 hover:text-white"
                    >
                      {example}
                    </button>
                  ))}
                </div>

                {parsed ? (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.07] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-200">
                        <Sparkles aria-hidden="true" className="size-3.5" />
                        {parsed.concept}
                      </span>
                      <span className="font-mono text-sm font-semibold tabular-nums text-white">
                        {parsed.amountFormatted}
                      </span>
                    </div>
                  </motion.div>
                ) : null}

                <motion.button
                  type="submit"
                  disabled={!parsed}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Continuar y guardar
                  <ArrowRight aria-hidden="true" className="size-4" />
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
