"use client";

import { Camera, CreditCard, FileSpreadsheet, Layers, Repeat2, ShoppingBag } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import { CardPaymentForm } from "./card-payment-form";
import { CsvImportPanel } from "./csv-import-panel";
import { MsiPurchaseForm } from "./msi-purchase-form";
import { OperationForm } from "./operation-form";
import { TicketScannerPanel } from "./ticket-scanner-panel";
import { TransferForm } from "./transfer-form";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };
type SimpleAccountOption = { id: string; name: string; lastFour: string | null };

type CaptureTab = "basic" | "ticket" | "msi" | "transfer" | "payment" | "csv";

const TABS: Array<{ key: CaptureTab; label: string; icon: typeof ShoppingBag }> = [
  { key: "basic", label: "Compra / Ingreso", icon: ShoppingBag },
  { key: "ticket", label: "Escanear ticket", icon: Camera },
  { key: "msi", label: "Compra MSI", icon: Layers },
  { key: "transfer", label: "Transferencia", icon: Repeat2 },
  { key: "payment", label: "Pagar tarjeta", icon: CreditCard },
  { key: "csv", label: "Importar CSV", icon: FileSpreadsheet },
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
  const [activeTab, setActiveTab] = useState<CaptureTab>(initialTab ?? "basic");

  return (
    <section aria-label="Captura de operaciones" className="space-y-4">
      <div className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.04] p-1.5 backdrop-blur-md">
        {TABS.map(({ key, label, icon: Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`relative inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 sm:flex-1 sm:text-sm ${
                active ? "text-emerald-950" : "text-zinc-300 hover:text-white"
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="operation-capture-tab"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-emerald-400"
                />
              ) : null}
              <Icon aria-hidden="true" className="relative z-10 size-4" />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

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
    </section>
  );
}
