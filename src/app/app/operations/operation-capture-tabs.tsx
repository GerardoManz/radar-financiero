"use client";

import { Camera, ChevronDown, CreditCard, FileSpreadsheet, Layers, Repeat2, ShoppingBag } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import { useLocale } from "@/components/locale-provider";

import { CardPaymentForm } from "./card-payment-form";
import { CsvImportPanel } from "./csv-import-panel";
import { MsiPurchaseForm } from "./msi-purchase-form";
import { OperationForm } from "./operation-form";
import { TicketScannerPanel } from "./ticket-scanner-panel";
import { TransferForm } from "./transfer-form";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };
type SimpleAccountOption = { id: string; name: string; lastFour: string | null };

type CaptureTab = "basic" | "ticket" | "msi" | "transfer" | "payment" | "csv";

const TAB_ICONS: Array<{ key: CaptureTab; icon: typeof ShoppingBag }> = [
  { key: "basic", icon: ShoppingBag },
  { key: "ticket", icon: Camera },
  { key: "msi", icon: Layers },
  { key: "transfer", icon: Repeat2 },
  { key: "payment", icon: CreditCard },
  { key: "csv", icon: FileSpreadsheet },
];

export function OperationCaptureTabs({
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
  initialTab,
}: {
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
  initialTab?: CaptureTab;
}) {
  const { dict } = useLocale();
  const [activeTab, setActiveTab] = useState<CaptureTab>(initialTab ?? "basic");
  const [mobileExpanded, setMobileExpanded] = useState<boolean>(
    Boolean(initialTab && initialTab !== "basic") || Boolean(presetConcept) || Boolean(presetAmount),
  );
  const tabs = TAB_ICONS.map((t) => ({ ...t, label: dict.captureTabs[t.key] }));
  const activeTabInfo = tabs.find((t) => t.key === activeTab) ?? tabs[0];

  return (
    <section aria-label={dict.captureTabs.sectionAria} className="space-y-3.5">
      {/* Mobile-first 3x2 clear action grid (no hidden horizontal scroll) */}
      <div className="space-y-2 sm:hidden">
        <div className="grid grid-cols-3 gap-2">
          {tabs.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key && mobileExpanded;
            return (
              <motion.button
                key={key}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  if (activeTab === key && mobileExpanded) {
                    setMobileExpanded(false);
                  } else {
                    setActiveTab(key);
                    setMobileExpanded(true);
                  }
                }}
                className={`flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-2.5 text-center transition ${
                  active
                    ? "border-[#155e4b] bg-[#155e4b] text-white"
                    : "border-[#e5e1d8] bg-white text-[#181816]"
                }`}
              >
                <Icon aria-hidden="true" className="size-4" />
                <span className="text-[11px] font-semibold leading-tight">{label}</span>
              </motion.button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setMobileExpanded((prev) => !prev)}
          className="flex min-h-9 w-full items-center justify-between rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] px-3.5 text-xs font-medium text-[#5e5b52]"
        >
          <span>
            {mobileExpanded
              ? `${dict.captureTabs.hideFormPrefix} (${activeTabInfo.label})`
              : `${dict.captureTabs.openFormPrefix} (${activeTabInfo.label})`}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`size-4 transition-transform ${mobileExpanded ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {/* Desktop horizontal segmented tabs */}
      <div className="hidden items-center gap-1 rounded-2xl border border-[#e5e1d8] bg-white p-1.5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:flex">
        {tabs.map(({ key, label, icon: Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`relative inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b] ${
                active
                  ? "text-white"
                  : "text-[#5e5b52] hover:bg-[#f7f6f2] hover:text-[#181816]"
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="capture-tab-desktop-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-[#155e4b]"
                />
              ) : null}
              <Icon aria-hidden="true" className="relative z-10 size-4" />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

      <div className={mobileExpanded ? "block" : "hidden sm:block"}>
        <AnimatePresence mode="wait">
        {activeTab === "basic" ? (
          <motion.div
            key="basic"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <OperationForm
              requestId={basicRequestId}
              defaultDate={defaultDate}
              accounts={accounts}
              presetConcept={presetConcept}
              presetAmount={presetAmount}
            />
          </motion.div>
        ) : activeTab === "ticket" ? (
          <motion.div
            key="ticket"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <TicketScannerPanel
              requestId={ticketRequestId}
              defaultDate={defaultDate}
              accounts={accounts}
            />
          </motion.div>
        ) : activeTab === "msi" ? (
          <motion.div
            key="msi"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <MsiPurchaseForm
              requestId={msiRequestId}
              defaultDate={defaultDate}
              cards={creditAccounts}
            />
          </motion.div>
        ) : activeTab === "transfer" ? (
          <motion.div
            key="transfer"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <TransferForm
              requestId={transferRequestId}
              defaultDate={defaultDate}
              accounts={nonCreditAccounts}
            />
          </motion.div>
        ) : activeTab === "payment" ? (
          <motion.div
            key="payment"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <CardPaymentForm
              requestId={paymentRequestId}
              defaultDate={defaultDate}
              sources={nonCreditAccounts}
              cards={creditAccounts}
            />
          </motion.div>
        ) : (
          <motion.div
            key="csv"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <CsvImportPanel
              requestId={csvRequestId}
              accounts={accounts}
              existingFingerprints={existingFingerprints}
            />
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </section>
  );
}
