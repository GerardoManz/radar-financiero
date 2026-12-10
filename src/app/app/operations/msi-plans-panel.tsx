"use client";

import { ChevronDown, Layers } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import { BankLogo } from "@/components/bank-logos";
import { AnimatedProgressBar, FadeInUp } from "@/components/motion-primitives";
import type { InstallmentPlanDto } from "@/data/financial-operations";

export function MsiPlansPanel({ plans }: { plans: InstallmentPlanDto[] }) {
  const [openId, setOpenId] = useState<string | null>(null);

  if (plans.length === 0) return null;

  return (
    <FadeInUp delay={0.04}>
      <section aria-labelledby="msi-plans-heading" className="mt-8 space-y-3">
        <div className="flex items-center gap-2">
          <Layers aria-hidden="true" className="size-4 text-[#2b4c7e]" />
          <h2 id="msi-plans-heading" className="text-base font-bold text-[#181816]">
            Compras a meses sin intereses ({plans.length})
          </h2>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          {plans.map((plan) => {
            const expanded = openId === plan.id;
            return (
              <article
                key={plan.id}
                className="rounded-2xl border border-[#e5e1d8] bg-white p-4 shadow-[0_1px_2px_rgba(24,24,22,0.04)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <BankLogo accountName={plan.creditAccountName} accountType="CREDIT_CARD" size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#181816]">{plan.concept}</p>
                      <p className="mt-0.5 text-xs text-[#5e5b52]">
                        {plan.creditAccountName} · {plan.paidInstallments}/{plan.installmentCount} cuotas pagadas
                      </p>
                    </div>
                  </div>
                  <p data-private-money="true" className="shrink-0 font-mono text-sm font-bold tabular-nums text-[#2b4c7e]">
                    {plan.principalFormatted}
                  </p>
                </div>

                <div className="mt-3">
                  <AnimatedProgressBar percent={plan.progressPercent} color="#2b4c7e" className="h-1.5" />
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-[#5e5b52]">
                  <span>
                    Por pagar: <strong data-private-money="true" className="font-mono text-[#181816]">{plan.remainingFormatted}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpenId((prev) => (prev === plan.id ? null : plan.id))}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-[#2b4c7e] hover:bg-[#eef3fa]"
                  >
                    Ver cuotas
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
                      className="mt-3 space-y-1.5 overflow-hidden border-t border-[#e5e1d8] pt-3"
                    >
                      {plan.installments.map((item) => (
                        <div key={item.id} className="flex items-center justify-between rounded-lg bg-[#f7f6f2] px-3 py-1.5 text-xs">
                          <span className="text-[#5e5b52]">
                            Cuota {item.installmentNo} · {item.dueDate}
                            {item.status === "PAID" ? " · Pagada" : item.status === "PARTIALLY_PAID" ? " · Parcial" : ""}
                          </span>
                          <span data-private-money="true" className="font-mono font-semibold text-[#181816]">{item.principalFormatted}</span>
                        </div>
                      ))}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </article>
            );
          })}
        </div>
      </section>
    </FadeInUp>
  );
}
