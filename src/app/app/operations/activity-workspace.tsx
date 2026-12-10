"use client";

import { ArrowLeftRight, Flame, Layers } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import type { FinancialOperationDto } from "@/data/financial-operations";
import type { RadarItemDto } from "@/lib/radar-insights";

import { AntExpensesPanel } from "../radar/ant-expenses-panel";
import { OperationCaptureTabs } from "./operation-capture-tabs";
import { OperationsExplorer } from "./operations-explorer";

export type ActivityView = "movements" | "ant";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };
type SimpleAccountOption = { id: string; name: string; lastFour: string | null };

export function ActivityWorkspace({
  initialView,
  initialTab,
  defaultDate,
  basicRequestId,
  ticketRequestId,
  msiRequestId,
  transferRequestId,
  paymentRequestId,
  csvRequestId,
  accounts,
  nonCreditAccounts,
  creditAccounts,
  existingFingerprints,
  presetConcept,
  presetAmount,
  operations,
  totalOperationsCount,
  rowRequestIds,
  msiPlansCount,
  antThresholdFormatted,
  detectedAntItems,
}: {
  initialView: ActivityView;
  initialTab: "basic" | "ticket" | "msi" | "transfer" | "payment" | "csv";
  defaultDate: string;
  basicRequestId: string;
  ticketRequestId: string;
  msiRequestId: string;
  transferRequestId: string;
  paymentRequestId: string;
  csvRequestId: string;
  accounts: AccountOption[];
  nonCreditAccounts: SimpleAccountOption[];
  creditAccounts: SimpleAccountOption[];
  existingFingerprints: string[];
  presetConcept?: string;
  presetAmount?: string;
  operations: FinancialOperationDto[];
  totalOperationsCount: number;
  rowRequestIds: Record<string, { reverse: string; replace: string; refund: string; split: string }>;
  msiPlansCount: number;
  antThresholdFormatted: string;
  detectedAntItems: RadarItemDto[];
}) {
  const [view, setView] = useState<ActivityView>(initialView);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#e5e1d8] bg-white p-1.5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
        <button
          type="button"
          onClick={() => setView("movements")}
          className={`relative flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition sm:text-sm ${
            view === "movements"
              ? "text-white"
              : "text-[#5e5b52] hover:bg-[#f7f6f2] hover:text-[#181816]"
          }`}
        >
          {view === "movements" ? (
            <motion.span
              layoutId="activity-tab-active-pill"
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              className="absolute inset-0 rounded-xl bg-[#155e4b]"
            />
          ) : null}
          <ArrowLeftRight aria-hidden="true" className="relative z-10 size-4 shrink-0" />
          <span className="relative z-10">Movimientos y captura</span>
        </button>

        <button
          type="button"
          onClick={() => setView("ant")}
          className={`relative flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition sm:text-sm ${
            view === "ant"
              ? "text-white"
              : "text-[#5e5b52] hover:bg-[#f7f6f2] hover:text-[#181816]"
          }`}
        >
          {view === "ant" ? (
            <motion.span
              layoutId="activity-tab-active-pill"
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              className="absolute inset-0 rounded-xl bg-[#155e4b]"
            />
          ) : null}
          <Flame aria-hidden="true" className="relative z-10 size-4 shrink-0" />
          <span className="relative z-10">
            Gastos hormiga{detectedAntItems.length > 0 ? ` (${detectedAntItems.length})` : ""}
          </span>
        </button>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          {view === "movements" ? (
        <div className="space-y-6">
          <OperationCaptureTabs
            defaultDate={defaultDate}
            basicRequestId={basicRequestId}
            ticketRequestId={ticketRequestId}
            msiRequestId={msiRequestId}
            transferRequestId={transferRequestId}
            paymentRequestId={paymentRequestId}
            csvRequestId={csvRequestId}
            accounts={accounts}
            nonCreditAccounts={nonCreditAccounts}
            creditAccounts={creditAccounts}
            existingFingerprints={existingFingerprints}
            presetConcept={presetConcept}
            presetAmount={presetAmount}
            initialTab={initialTab}
          />

          <OperationsExplorer
            operations={operations}
            totalOperationsCount={totalOperationsCount}
            accounts={accounts}
            rowRequestIds={rowRequestIds}
          />

          {msiPlansCount > 0 ? (
            <Link
              href="/app/accounts?view=cards"
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#e5e1d8] bg-white px-4 py-3.5 text-xs font-semibold text-[#181816] transition hover:border-[#2b4c7e]/40"
            >
              <span className="flex items-center gap-2.5">
                <Layers aria-hidden="true" className="size-4 text-[#2b4c7e]" />
                Tienes {msiPlansCount} {msiPlansCount === 1 ? "plan activo" : "planes activos"} a MSI
              </span>
              <span className="text-[#2b4c7e]">Ver en Cartera →</span>
            </Link>
          ) : null}
        </div>
      ) : (
        <AntExpensesPanel
          accounts={accounts}
          todayDate={defaultDate}
          antThresholdFormatted={antThresholdFormatted}
          detectedAntItems={detectedAntItems}
        />
      )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
