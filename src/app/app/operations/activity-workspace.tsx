"use client";

import { ArrowRight, CheckCircle2, ClipboardList, Flame, Layers, PlusCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { useLocale } from "@/components/locale-provider";
import type { FinancialOperationDto } from "@/data/financial-operations";
import type { RadarItemDto } from "@/lib/radar-insights";

import { AntExpensesPanel } from "../radar/ant-expenses-panel";
import { OperationCaptureTabs } from "./operation-capture-tabs";
import { OperationsExplorer } from "./operations-explorer";

export type ActivityView = "capture" | "history" | "ant";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };
type SimpleAccountOption = { id: string; name: string; lastFour: string | null };

export function ActivityWorkspace({
  initialView,
  initialTab,
  statusBanner,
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
  statusBanner?: string | null;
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
  const { dict } = useLocale();
  const a = dict.activity;
  const [view, setView] = useState<ActivityView>(initialView);
  const activeOpsCount = operations.filter(
    (op) => op.status !== "REVERSED" && op.status !== "VOIDED" && op.type !== "REVERSAL",
  ).length;

  const tabs: Array<{ key: ActivityView; label: string; count?: number; icon: typeof PlusCircle }> = [
    { key: "capture", label: a.tabCapture, icon: PlusCircle },
    { key: "history", label: a.tabHistory, count: activeOpsCount || undefined, icon: ClipboardList },
    { key: "ant", label: a.tabAnt, count: detectedAntItems.length || undefined, icon: Flame },
  ];

  return (
    <div className="space-y-5">
      {/* 3 clean spaces so Capture, Performed Operations History, and Ant Expenses never saturate one screen */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#e5e1d8] bg-white p-1.5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
        {tabs.map(({ key, label, count, icon: Icon }) => {
          const active = view === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              className={`relative flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center text-xs font-semibold transition sm:flex-row sm:gap-2 sm:text-sm ${
                active
                  ? "text-white"
                  : "text-[#5e5b52] hover:bg-[#f7f6f2] hover:text-[#181816]"
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="activity-tab-active-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-[#155e4b]"
                />
              ) : null}
              <Icon aria-hidden="true" className="relative z-10 size-4 shrink-0" />
              <span className="relative z-10 leading-tight">
                {label}
                {count !== undefined ? ` (${count})` : ""}
              </span>
            </button>
          );
        })}
      </div>

      {statusBanner ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#c7dfd4] bg-[#eaf3ef] px-4 py-3 text-xs font-semibold text-[#155e4b]">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
            {statusBanner}
          </span>
          {view !== "history" ? (
            <button
              type="button"
              onClick={() => setView("history")}
              className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[#0f493a]"
            >
              {a.viewInHistory}
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          {view === "capture" ? (
            <div className="space-y-5">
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

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e5e1d8] bg-white px-4 py-3.5 text-xs">
                <span className="text-[#5e5b52]">
                  {a.historyNoticePrefix}{" "}
                  <strong className="text-[#181816]">
                    {a.tabHistory} ({operations.length})
                  </strong>{" "}
                  {a.historyNoticeSuffix}
                </span>
                <button
                  type="button"
                  onClick={() => setView("history")}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#155e4b] hover:underline"
                >
                  {a.openHistory}
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </button>
              </div>

              {msiPlansCount > 0 ? (
                <Link
                  href="/app/accounts?view=cards"
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#e5e1d8] bg-white px-4 py-3.5 text-xs font-semibold text-[#181816] transition hover:border-[#2b4c7e]/40"
                >
                  <span className="flex items-center gap-2.5">
                    <Layers aria-hidden="true" className="size-4 text-[#2b4c7e]" />
                    {a.msiBannerPrefix} {msiPlansCount}{" "}
                    {msiPlansCount === 1 ? a.msiPlanSingular : a.msiPlanPlural} {a.msiBannerSuffix}
                  </span>
                  <span className="text-[#2b4c7e]">{a.viewInWallet}</span>
                </Link>
              ) : null}
            </div>
          ) : view === "history" ? (
            <OperationsExplorer
              operations={operations}
              totalOperationsCount={totalOperationsCount}
              accounts={accounts}
              rowRequestIds={rowRequestIds}
            />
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
