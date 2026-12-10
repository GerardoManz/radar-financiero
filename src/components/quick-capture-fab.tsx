"use client";

import { Temporal } from "@js-temporal/polyfill";
import { ArrowRight, CheckCircle2, Plus, Sparkles, X, Zap } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useRef, useState, useTransition } from "react";

import { createQuickOperationAction } from "@/app/app/operations/actions";
import { BrandLogo } from "@/components/brand-logos";
import { product } from "@/config/product";
import {
  accountsCacheStorageKey,
  addBrowserOfflineOperation,
  getActiveOfflineOwnerScope,
  setActiveOfflineOwnerScope,
} from "@/lib/offline-queue";
import { parseQuickExpenseText } from "@/lib/quick-capture";

type QuickAccount = { id: string; name: string; type: string; lastFour: string | null };

export const OPEN_QUICK_CAPTURE_EVENT = "radar:open-quick-capture";

const EXAMPLES = [
  "Gasolina 850",
  "CFE 650",
  "Agua potable 250",
  "Gas LP 450",
  "Internet 550",
  "Supermercado 1200",
  "Café OXXO 75",
];

export function QuickCaptureFab() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [accounts, setAccounts] = useState<QuickAccount[]>([]);
  const [ownerScope, setOwnerScope] = useState<string | null>(null);
  const [userTimezone, setUserTimezone] = useState<string>(product.timezone);
  const [accountId, setAccountId] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const onOpenRequest = () => {
      setFeedback(null);
      setOpen(true);
    };
    window.addEventListener(OPEN_QUICK_CAPTURE_EVENT, onOpenRequest);
    return () => window.removeEventListener(OPEN_QUICK_CAPTURE_EVENT, onOpenRequest);
  }, []);

  // A11Y-01: Focus management, Escape to close, and keyboard focus trap inside dialog
  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const focusTimer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          setOpen(false);
          return;
        }
        if (event.key === "Tab" && dialogRef.current) {
          const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          );
          if (focusables.length === 0) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      };

      document.addEventListener("keydown", handleKeyDown);
      return () => {
        window.clearTimeout(focusTimer);
        document.removeEventListener("keydown", handleKeyDown);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open || accounts.length > 0) return;
    let canceled = false;
    fetch("/api/accounts-summary", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ownerScope?: string; timezone?: string; accounts?: QuickAccount[] } | null) => {
        if (canceled || !data?.accounts) return;
        setAccounts(data.accounts);
        if (data.timezone) setUserTimezone(data.timezone);
        if (data.ownerScope) {
          setOwnerScope(data.ownerScope);
          setActiveOfflineOwnerScope(data.ownerScope);
          try {
            window.localStorage.setItem(
              accountsCacheStorageKey(data.ownerScope),
              JSON.stringify(data.accounts),
            );
          } catch {
            // Ignore storage quota issues
          }
        }
      })
      .catch(() => {
        if (canceled) return;
        const activeOwner = getActiveOfflineOwnerScope();
        if (!activeOwner) return;
        setOwnerScope(activeOwner);
        try {
          const cached = window.localStorage.getItem(accountsCacheStorageKey(activeOwner));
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
      civilDate: Temporal.Now.plainDateISO(userTimezone).toString(),
      accountId: effectiveAccountId,
    } as const;
    const activeOwner = ownerScope ?? getActiveOfflineOwnerScope();

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      if (!activeOwner) {
        setFeedback({
          ok: false,
          message: "Sin sesión verificada para cola offline. Vuelve a intentar con red.",
        });
        return;
      }
      addBrowserOfflineOperation({
        ...payload,
        ownerScope: activeOwner,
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
        if (!activeOwner) {
          setFeedback({
            ok: false,
            message: "No fue posible guardar sin conexión. Reintenta al recuperar red.",
          });
          return;
        }
        addBrowserOfflineOperation({
          ...payload,
          ownerScope: activeOwner,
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
        ref={triggerRef}
        type="button"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => {
          setFeedback(null);
          setOpen(true);
        }}
        aria-label="Registrar gasto rápido"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Registrar gasto rápido"
        className="fixed bottom-7 right-7 z-40 hidden size-13 place-items-center rounded-2xl bg-[#155e4b] text-white shadow-lg shadow-[#155e4b]/25 transition hover:bg-[#0f493a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b] lg:grid"
      >
        <Plus aria-hidden="true" className="size-6 stroke-[2.25]" />
      </motion.button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#181816]/45 p-4 backdrop-blur-[2px] sm:items-center"
            onClick={() => setOpen(false)}
          >
            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="quick-capture-title"
              aria-describedby="quick-capture-desc"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-2xl sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-[#155e4b]">
                  <Zap aria-hidden="true" className="size-4" />
                  <p className="text-xs font-semibold">Registro rápido</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar registro rápido"
                  className="grid size-8 place-items-center rounded-lg text-[#5e5b52] hover:bg-[#f0eee8] hover:text-[#181816] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b]"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>

              <h2 id="quick-capture-title" className="mt-2 text-lg font-bold text-[#181816]">Anota un gasto en segundos</h2>
              <p id="quick-capture-desc" className="mt-1 text-xs text-[#5e5b52]">
                Escribe comercio y monto, por ejemplo &ldquo;Gasolina 850&rdquo; o &ldquo;Café OXXO 75&rdquo;.
              </p>

              <form onSubmit={handleSaveDirect} className="mt-4 space-y-4">
                <input
                  ref={inputRef}
                  value={text}
                  disabled={isPending}
                  onChange={(event) => setText(event.target.value)}
                  aria-label="Texto de captura rápida"
                  placeholder="Ej. Gasolina 850 tarjeta"
                  className="min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none placeholder:text-[#858074] focus:border-[#155e4b] focus:ring-2 focus:ring-[#155e4b]/15"
                />

                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLES.map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => setText(example)}
                      className="rounded-lg border border-[#e5e1d8] bg-[#f7f6f2] px-2.5 py-1 text-xs font-medium text-[#5e5b52] hover:border-[#155e4b]/40 hover:text-[#181816]"
                    >
                      {example}
                    </button>
                  ))}
                </div>

                {accounts.length > 0 ? (
                  <label className="block text-xs font-semibold text-[#181816]">
                    Cuenta
                    <select
                      value={effectiveAccountId}
                      onChange={(event) => setAccountId(event.target.value)}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none focus:border-[#155e4b]"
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
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#d6e7df] bg-[#eaf3ef] p-3 text-xs">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <BrandLogo name={parsed.concept} size="sm" active />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#181816]">{parsed.concept}</p>
                        <p className="text-[11px] text-[#2c5347]">
                          {parsed.type === "INCOME" ? "Ingreso" : "Compra auto-clasificada"}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-[#155e4b]">
                      {parsed.amountFormatted}
                    </span>
                  </div>
                ) : null}

                {feedback ? (
                  <p
                    role="status"
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
                      feedback.ok
                        ? "border border-[#d6e7df] bg-[#eaf3ef] text-[#155e4b]"
                        : "border border-[#9a6700]/25 bg-[#fef8e7] text-[#6b4800]"
                    }`}
                  >
                    {feedback.ok ? <CheckCircle2 aria-hidden="true" className="size-4" /> : <Sparkles aria-hidden="true" className="size-4" />}
                    {feedback.message}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={!parsed || isPending}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#155e4b] px-5 text-sm font-semibold text-white transition hover:bg-[#0f493a] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {isPending
                    ? "Guardando…"
                    : accounts.length > 0
                      ? "Guardar ahora"
                      : "Continuar en Movimientos"}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </button>
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
