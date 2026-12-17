"use client";

import { Flame, Repeat, SlidersHorizontal } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import type { RadarWorkspaceData } from "@/data/radar-insights";
import type { UserSubscriptionDto } from "@/data/subscriptions";

import { AntExpensesPanel } from "./ant-expenses-panel";
import { RadarExperience } from "./radar-experience";
import { SubscriptionManager, type SubscriptionRowRequestIds } from "./subscription-manager";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };
type WorkspaceTab = "ant" | "subscriptions" | "simulator";

export function RadarWorkspaceTabs({
  workspace,
  subscriptions,
  accounts,
  defaultNextChargeDate,
  todayDate,
  createRequestId,
  rowRequestIds,
}: {
  workspace: RadarWorkspaceData;
  subscriptions: UserSubscriptionDto[];
  accounts: AccountOption[];
  defaultNextChargeDate: string;
  todayDate: string;
  createRequestId: string;
  rowRequestIds: SubscriptionRowRequestIds;
}) {
  const [tab, setTab] = useState<WorkspaceTab>("ant");
  const detectedAntItems = workspace.realItems.filter((item) => item.category === "ant");

  const tabs: Array<{ key: WorkspaceTab; label: string; count?: number; icon: typeof Flame }> = [
    { key: "ant", label: "Gastos hormiga", count: detectedAntItems.length || undefined, icon: Flame },
    { key: "subscriptions", label: "Suscripciones fijas", count: subscriptions.length || undefined, icon: Repeat },
    { key: "simulator", label: "Simulador y análisis", icon: SlidersHorizontal },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#e5e1d8] bg-white p-1.5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
        {tabs.map(({ key, label, count, icon: Icon }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`relative flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center text-xs font-semibold transition sm:flex-row sm:gap-2 ${
                active
                  ? "text-white"
                  : "text-[#5e5b52] hover:bg-[#f7f6f2] hover:text-[#181816]"
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="radar-tab-active-pill"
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

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          {tab === "ant" ? (
        <AntExpensesPanel
          accounts={accounts}
          todayDate={todayDate}
          antThresholdFormatted={workspace.antThresholdFormatted}
          detectedAntItems={detectedAntItems}
        />
      ) : tab === "subscriptions" ? (
        <SubscriptionManager
          subscriptions={subscriptions}
          accounts={accounts}
          defaultDate={defaultNextChargeDate}
          defaultPriceEffectiveDate={todayDate}
          createRequestId={createRequestId}
          rowRequestIds={rowRequestIds}
        />
      ) : (
        <RadarExperience workspace={workspace} />
      )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
