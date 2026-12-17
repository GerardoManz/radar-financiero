"use client";

import { CreditCard, Layers, Plus, Repeat, Wallet, WalletCards, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { useLocale } from "@/components/locale-provider";
import { FadeInUp, StaggerGrid, StaggerItem } from "@/components/motion-primitives";
import type { FinancialAccountDto } from "@/data/financial-accounts";
import type { InstallmentPlanDto } from "@/data/financial-operations";
import type { UserSubscriptionDto } from "@/data/subscriptions";

import { MsiPlansPanel } from "../operations/msi-plans-panel";
import { SubscriptionManager, type SubscriptionRowRequestIds } from "../radar/subscription-manager";
import { AccountCard } from "./account-card";
import { AccountForm } from "./account-form";

export type WalletView = "cash" | "cards" | "bills";

type AccountWithRequests = {
  account: FinancialAccountDto;
  editRequestId: string;
  archiveRequestId: string;
};

export function WalletWorkspace({
  initialView,
  liquidAccounts,
  creditCards,
  archivedAccounts,
  allAccountOptions,
  msiPlans,
  subscriptions,
  defaultNextChargeDate,
  todayDate,
  createAccountRequestId,
  createSubRequestId,
  subRowRequestIds,
  showSubPaidNotice = false,
}: {
  initialView: WalletView;
  liquidAccounts: AccountWithRequests[];
  creditCards: AccountWithRequests[];
  archivedAccounts: AccountWithRequests[];
  allAccountOptions: Array<{ id: string; name: string; type: string; lastFour: string | null }>;
  msiPlans: InstallmentPlanDto[];
  subscriptions: UserSubscriptionDto[];
  defaultNextChargeDate: string;
  todayDate: string;
  createAccountRequestId: string;
  createSubRequestId: string;
  subRowRequestIds: SubscriptionRowRequestIds;
  showSubPaidNotice?: boolean;
}) {
  const { dict } = useLocale();
  const w = dict.wallet;
  const [view, setView] = useState<WalletView>(initialView);
  const [showNewAccount, setShowNewAccount] = useState(
    liquidAccounts.length === 0 && creditCards.length === 0,
  );

  const activeSubsCount = subscriptions.filter((sub) => sub.status !== "CANCELED").length;
  const tabs: Array<{ key: WalletView; label: string; count: number; icon: typeof Wallet }> = [
    { key: "cash", label: w.tabCash, count: liquidAccounts.length, icon: Wallet },
    { key: "cards", label: w.tabCards, count: creditCards.length, icon: CreditCard },
    { key: "bills", label: w.tabBills, count: activeSubsCount, icon: Repeat },
  ];

  return (
    <div className="space-y-5">
      {/* Clean 3-tab selector by money type with iOS-like sliding spring pill */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#e5e1d8] bg-white p-1.5 shadow-[0_1px_2px_rgba(24,24,22,0.04)]">
        {tabs.map(({ key, label, count, icon: Icon }) => {
          const active = view === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              className={`relative flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center text-xs font-semibold transition sm:flex-row sm:gap-2 ${
                active
                  ? "text-white"
                  : "text-[#5e5b52] hover:bg-[#f7f6f2] hover:text-[#181816]"
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="wallet-tab-active-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-[#155e4b]"
                />
              ) : null}
              <Icon aria-hidden="true" className="relative z-10 size-4 shrink-0" />
              <span className="relative z-10 leading-tight">
                {label}
                {count > 0 ? ` (${count})` : ""}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          {view === "cash" ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#181816]">{w.cashTitle}</h2>
              <p className="text-xs text-[#5e5b52]">{w.cashSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewAccount((prev) => !prev)}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white transition hover:bg-[#0f493a]"
            >
              {showNewAccount ? <X aria-hidden="true" className="size-4" /> : <Plus aria-hidden="true" className="size-4" />}
              {showNewAccount ? w.closeForm : w.newAccount}
            </button>
          </div>

          {showNewAccount ? (
            <AccountForm key="new-cash" requestId={createAccountRequestId} defaultType="CHECKING" />
          ) : null}

          {liquidAccounts.length === 0 ? (
            <FadeInUp>
              <div className="rounded-2xl border border-dashed border-[#d3cec2] bg-white p-8 text-center">
                <WalletCards aria-hidden="true" className="mx-auto size-7 text-[#155e4b]" />
                <p className="mt-3 text-base font-semibold text-[#181816]">{w.cashEmptyTitle}</p>
                <p className="mt-1 text-xs text-[#5e5b52]">
                  {w.cashEmptyDesc}
                </p>
              </div>
            </FadeInUp>
          ) : (
            <StaggerGrid className="grid gap-4 sm:grid-cols-2">
              {liquidAccounts.map(({ account, editRequestId, archiveRequestId }) => (
                <StaggerItem key={`${account.id}:${editRequestId}`}>
                  <AccountCard
                    account={account}
                    editRequestId={editRequestId}
                    archiveRequestId={archiveRequestId}
                  />
                </StaggerItem>
              ))}
            </StaggerGrid>
          )}

          <ArchivedSection accounts={archivedAccounts} />
        </div>
      ) : view === "cards" ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#181816]">{w.cardsTitle}</h2>
              <p className="text-xs text-[#5e5b52]">{w.cardsSubtitle}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/app/operations?tab=msi"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#d3cec2] bg-white px-3.5 text-xs font-semibold text-[#181816] transition hover:bg-[#f0eee8]"
              >
                <Layers aria-hidden="true" className="size-3.5 text-[#2b4c7e]" />
                {w.msiPurchase}
              </Link>
              <Link
                href="/app/operations?tab=payment"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#d3cec2] bg-white px-3.5 text-xs font-semibold text-[#181816] transition hover:bg-[#f0eee8]"
              >
                <CreditCard aria-hidden="true" className="size-3.5 text-[#9a6700]" />
                {w.payCard}
              </Link>
              <button
                type="button"
                onClick={() => setShowNewAccount((prev) => !prev)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#155e4b] px-3.5 text-xs font-semibold text-white transition hover:bg-[#0f493a]"
              >
                {showNewAccount ? <X aria-hidden="true" className="size-4" /> : <Plus aria-hidden="true" className="size-4" />}
                {showNewAccount ? dict.common.close : w.addCard}
              </button>
            </div>
          </div>

          {showNewAccount ? (
            <AccountForm key="new-card" requestId={createAccountRequestId} defaultType="CREDIT_CARD" />
          ) : null}

          {creditCards.length === 0 ? (
            <FadeInUp>
              <div className="rounded-2xl border border-dashed border-[#d3cec2] bg-white p-8 text-center">
                <CreditCard aria-hidden="true" className="mx-auto size-7 text-[#2b4c7e]" />
                <p className="mt-3 text-base font-semibold text-[#181816]">{w.cardsEmptyTitle}</p>
                <p className="mt-1 text-xs text-[#5e5b52]">
                  {w.cardsEmptyDesc}
                </p>
                {!showNewAccount ? (
                  <button
                    type="button"
                    onClick={() => setShowNewAccount(true)}
                    className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white hover:bg-[#0f493a]"
                  >
                    <Plus aria-hidden="true" className="size-4" />
                    {w.addFirstCard}
                  </button>
                ) : null}
              </div>
            </FadeInUp>
          ) : (
            <StaggerGrid className="grid gap-4 sm:grid-cols-2">
              {creditCards.map(({ account, editRequestId, archiveRequestId }) => (
                <StaggerItem key={`${account.id}:${editRequestId}`}>
                  <AccountCard
                    account={account}
                    editRequestId={editRequestId}
                    archiveRequestId={archiveRequestId}
                  />
                </StaggerItem>
              ))}
            </StaggerGrid>
          )}

          <MsiPlansPanel plans={msiPlans} />

          <ArchivedSection accounts={archivedAccounts} />
        </div>
      ) : (
        <SubscriptionManager
          subscriptions={subscriptions}
          accounts={allAccountOptions}
          defaultDate={defaultNextChargeDate}
          defaultPriceEffectiveDate={todayDate}
          createRequestId={createSubRequestId}
          rowRequestIds={subRowRequestIds}
          showPaidNotice={showSubPaidNotice}
        />
      )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function ArchivedSection({ accounts }: { accounts: AccountWithRequests[] }) {
  const { dict } = useLocale();
  if (accounts.length === 0) return null;

  return (
    <details className="rounded-2xl border border-[#e5e1d8] bg-white p-4">
      <summary className="cursor-pointer text-xs font-semibold text-[#5e5b52]">
        {dict.wallet.archivedToggle} ({accounts.length})
      </summary>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {accounts.map(({ account, editRequestId, archiveRequestId }) => (
          <AccountCard
            key={account.id}
            account={account}
            editRequestId={editRequestId}
            archiveRequestId={archiveRequestId}
          />
        ))}
      </div>
    </details>
  );
}
