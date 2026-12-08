"use client";

import { ChevronDown, Layers } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import { AnimatedProgressBar, FadeInUp } from "@/components/motion-primitives";
import type { InstallmentPlanDto } from "@/data/financial-operations";

export function MsiPlansPanel({ plans }: { plans: InstallmentPlanDto[] }) {
  const [openId, setOpenId] = useState<string | null>(null);

  if (plans.length === 0) return null;

  return (
    <FadeInUp delay={0.08}>
      <section aria-labelledby="msi-plans-heading" className="mt-8 space-y-3">
        <div className="flex items-center gap-2">
          <Layers aria-hidden="true" className="size-4 text-violet-300" />
          <h2 id="msi-plans-heading" className="text-base font-semibold text-white">
            Planes MSI activos ({plans.length})
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {plans.map((plan) => {
            const expanded = openId === plan.id;
            return (
              <motion.article
                key={plan.id}
                layout
                whileHover={{ y: -2 }}
                className="rounded-2xl border border-violet-400/20 bg-violet-400/[0.04] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{plan.concept}</p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {plan.creditAccountName} · {plan.paidInstallments}/{plan.installmentCount} cuotas
                    </p>
                  </div>
                  <p className="shrink-0 font-mono text-sm font-semibold tabular-nums text-violet-200">
                    {plan.principalFormatted}
                  </p>
                </div>

                <div className="mt-3">
                  <AnimatedProgressBar percent={plan.progressPercent} color="#a78bfa" className="h-1.5" />
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-zinc-400">
                  <span>Restante: <strong className="font-mono text-zinc-200">{plan.remainingFormatted}</strong></span>
                  <button
                    type="button"
                    onClick={() => setOpenId((prev) => (prev === plan.id ? null : plan.id))}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-violet-200 hover:bg-white/[0.06]"
                  >
                    Calendario
                    <motion.span animate={{ rotate: expanded ? 180 : 0 }}>
                      <ChevronDown aria-hidden="true" className="size-3.5" />
                    </motion.span>
                  </button>
                </div>

                <AnimatePresence initial={false}>
                  {expanded ? (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="mt-3 space-y-1.5 overflow-hidden border-t border-white/10 pt-3"
                    >
                      {plan.installments.map((item) => (
                        <div key={item.id} className="flex items-center justify-between rounded-lg bg-black/25 px-3 py-1.5 text-xs">
                          <span className="text-zinc-300">Cuota {item.installmentNo} · {item.dueDate}</span>
                          <span className="font-mono text-zinc-100">{item.principalFormatted}</span>
                        </div>
                      ))}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </motion.article>
            );
          })}
        </div>
      </section>
    </FadeInUp>
  );
}
