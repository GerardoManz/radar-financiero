"use client";

import { Temporal } from "@js-temporal/polyfill";
import { ArrowRight, CheckCircle2, Plus, Sparkles, X, Zap } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState, useTransition } from "react";

import { createQuickOperationAction } from "@/app/app/operations/actions";
import { BrandLogo } from "@/components/brand-logos";
import { product } from "@/config/product";
import { addBrowserOfflineOperation } from "@/lib/offline-queue";
import { parseQuickExpenseText } from "@/lib/quick-capture";

const ACCOUNTS_CACHE_KEY = "radar-financiero:quick-accounts:v1";

type QuickAccount = { id: string; name: string; type: string; lastFour: string | null };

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
  const [accounts, setAccounts] = useState<QuickAccount[]>([]);
  const [accountId, setAccountId] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!open || accounts.length > 0) return;
    let canceled = false;
    fetch("/api/accounts-summary", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { accounts?: QuickAccount[] } | null) => {
        if (canceled || !data?.accounts) return;
        setAccounts(data.accounts);
        try {
          window.localStorage.setItem(ACCOUNTS_CACHE_KEY, JSON.stringify(data.accounts));
        } catch {
          // Ignore storage quota issues
        }
      })
      .catch(() => {
        if (canceled) return;
        try {
          const cached = window.localStorage.getItem(ACCOUNTS_CACHE_KEY);
          if (cached) {
            const parsedCached = JSON.parse(cached) as QuickAccount[];
            if (Array.isArray(parsedCached) && parsedCached.length > 0) {
              setAccounts(parsedCached);
            }
          }
        } catch {
          // Ignore corrupted cache
        }
      });
    return () => {
      canceled = true;
    };
  }, [open, accounts.length]);

  const parsed = useMemo(() => parseQuickExpenseText(text, accounts), [text, accounts]);
  const effectiveAccountId = accountId || parsed?.matchedAccountId || accounts[0]?.id || "";

  function handleSaveDirect(event: FormEvent) {
    event.preventDefault();
    if (!parsed) return;
    setFeedback(null);

    if (!effectiveAccountId) {
      setOpen(false);
      router.push(
        `/app/operations?presetConcept=${encodeURIComponent(parsed.concept)}&presetAmount=${encodeURIComponent(parsed.amount)}`,
      );
      return;
    }

    const payload = {
      requestId: crypto.randomUUID(),
      type: parsed.type,
      concept: parsed.concept,
      amount: parsed.amount,
      civilDate: Temporal.Now.plainDateISO(product.timezone).toString(),
      accountId: effectiveAccountId,
    } as const;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      addBrowserOfflineOperation({
        ...payload,
        queuedAtIso: new Date().toISOString(),
      });
      setFeedback({
        ok: true,
        message: "Sin conexión: guardado en cola offline. Se sincronizará al volver tu red.",
      });
      setText("");
      window.setTimeout(() => {
        setOpen(false);
        setFeedback(null);
      }, 1100);
      return;
    }

    startTransition(async () => {
      try {
        const result = await createQuickOperationAction(payload);

        setFeedback(result);
        if (result.ok) {
          setText("");
          router.refresh();
          window.setTimeout(() => {
            setOpen(false);
            setFeedback(null);
          }, 700);
        }
      } catch {
        addBrowserOfflineOperation({
          ...payload,
          queuedAtIso: new Date().toISOString(),
        });
        setFeedback({
          ok: true,
          message: "Sin red temporal: guardado en cola offline para sincronizar automáticamente.",
        });
        setText("");
      }
    });
  }

  return (
    <>
      <motion.button
        type="button"
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => {
          setFeedback(null);
          setOpen(true);
        }}
        aria-label="Captura relámpago de gasto"
        title="Captura relámpago (2s)"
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
                  <p className="text-xs font-semibold uppercase tracking-[0.18em]">Captura relámpago (2s)</p>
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

              <h2 className="mt-2 text-xl font-semibold text-white">Guarda sin salir de aquí</h2>
              <p className="mt-1 text-xs text-zinc-400">
                Ej. &ldquo;Gasolina 850 tarjeta&rdquo;, &ldquo;CFE 650&rdquo; o &ldquo;Café OXXO 75 efectivo&rdquo;.
              </p>

              <form onSubmit={handleSaveDirect} className="mt-4 space-y-4">
                <input
                  autoFocus
                  value={text}
                  disabled={isPending}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="Ej. Gasolina 850 tarjeta"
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

                {accounts.length > 0 ? (
                  <label className="block text-xs font-medium text-zinc-300">
                    Cuenta
                    <select
                      value={effectiveAccountId}
                      onChange={(event) => setAccountId(event.target.value)}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/35 px-3.5 text-sm text-white outline-none focus:border-emerald-400/60"
                    >
                      {accounts.map((account) => (
                        <option
                          key={account.id}
                          value={account.id}
                          disabled={parsed?.type === "INCOME" && account.type === "CREDIT_CARD"}
                        >
                          {account.name}{account.lastFour ? ` · ${account.lastFour}` : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}

                {parsed ? (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.07] p-3 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <BrandLogo name={parsed.concept} size="sm" active />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-emerald-100">{parsed.concept}</p>
                        <p className="text-[11px] text-emerald-200/70">
                          {parsed.type === "INCOME" ? "Ingreso" : "Compra auto-clasificada"}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-white">
                      {parsed.amountFormatted}
                    </span>
                  </motion.div>
                ) : null}

                {feedback ? (
                  <p
                    role="status"
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
                      feedback.ok
                        ? "border border-emerald-400/35 bg-emerald-400/15 text-emerald-200"
                        : "border border-amber-400/35 bg-amber-400/15 text-amber-200"
                    }`}
                  >
                    {feedback.ok ? <CheckCircle2 aria-hidden="true" className="size-4" /> : <Sparkles aria-hidden="true" className="size-4" />}
                    {feedback.message}
                  </p>
                ) : null}

                <motion.button
                  type="submit"
                  disabled={!parsed || isPending}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {isPending
                    ? "Guardando…"
                    : accounts.length > 0
                      ? "Guardar ahora"
                      : "Continuar en Operaciones"}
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
