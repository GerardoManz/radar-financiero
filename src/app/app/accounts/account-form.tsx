"use client";

import { Plus, Wifi } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useActionState, useState } from "react";

import { BankLogo } from "@/components/bank-logos";
import { useLocale } from "@/components/locale-provider";
import { FadeInUp } from "@/components/motion-primitives";
import { initialFormState } from "@/lib/form-state";
import { detectMexicanBank } from "@/lib/mexican-banks";

import { createAccountAction } from "./actions";
import { BankPicker } from "./bank-picker";

export function AccountForm({
  requestId,
  defaultType = "CHECKING",
}: {
  requestId: string;
  defaultType?: "CASH" | "CHECKING" | "SAVINGS" | "CREDIT_CARD" | "INVESTMENT";
}) {
  const { dict } = useLocale();
  const [state, formAction, isPending] = useActionState(createAccountAction, initialFormState);
  const [type, setType] = useState<string>(defaultType);
  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [lastFour, setLastFour] = useState("");
  const [statementDay, setStatementDay] = useState("");
  const [paymentDueDay, setPaymentDueDay] = useState("");
  const [creditLimit, setCreditLimit] = useState("");
  const isCreditCard = type === "CREDIT_CARD";
  const isCash = type === "CASH";
  const detectedBank = detectMexicanBank(institution, name);

  const fieldError = (field: string) => state.errors?.[field]?.[0];

  return (
    <FadeInUp delay={0.04}>
      <form
        action={formAction}
        className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-7"
      >
        <input type="hidden" name="requestId" value={requestId} />
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#181816]">{dict.accountsUi.formTitle}</h2>
          <p className="mt-1 text-xs text-[#5e5b52]">
            {dict.accountsUi.formSubtitle}
          </p>
        </div>

        {/* Dynamic bank-themed credit card preview when CREDIT_CARD is selected */}
        <AnimatePresence initial={false}>
          {isCreditCard ? (
            <motion.div
              key="card-preview"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="mt-5 overflow-hidden"
            >
              <motion.div
                key={detectedBank?.key ?? "default-card"}
                initial={{ scale: 0.975, opacity: 0.88 }}
                animate={{ scale: 1, opacity: 1 }}
                whileHover={{ y: -2, scale: 1.01 }}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                className={`relative mx-auto max-w-md overflow-hidden rounded-2xl bg-gradient-to-br ${
                  detectedBank?.cardGradient ?? "from-[#155e4b] to-[#0f362c]"
                } p-5 text-white shadow-md`}
              >
                <motion.span
                  aria-hidden="true"
                  initial={{ x: "-120%" }}
                  animate={{ x: "220%" }}
                  transition={{ duration: 0.85, ease: "easeOut" }}
                  className="pointer-events-none absolute inset-y-0 w-24 -skew-x-12 bg-gradient-to-r from-transparent via-white/18 to-transparent"
                />
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <BankLogo
                      bankKey={detectedBank?.key}
                      institution={institution}
                      accountName={name}
                      accountType="CREDIT_CARD"
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-medium text-white/80">
                        {institution.trim() || detectedBank?.name || dict.accountsUi.selectBankBelow}
                      </p>
                      <p className="mt-0.5 truncate text-base font-semibold text-white">
                        {name.trim() || (detectedBank ? `${detectedBank.shortName}` : dict.accountsUi.defaultCardTitle)}
                      </p>
                    </div>
                  </div>
                  <Wifi aria-hidden="true" className="size-5 shrink-0 rotate-90 text-white/75" />
                </div>

                <div className="mt-5 flex items-center gap-3">
                  <div className="h-6 w-9 rounded border border-[#e5c98a]/60 bg-[#d4b06a]/80" />
                  <p className="font-mono text-sm tracking-[0.2em] text-white/95">
                    •••• •••• •••• {lastFour.padEnd(4, "•").slice(0, 4)}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-end justify-between gap-2 border-t border-white/15 pt-3 text-xs text-white/85">
                  <div className="flex gap-4">
                    <span>{dict.accountsUi.cutoffLabel} <strong className="font-mono text-white">{statementDay || "—"}</strong></span>
                    <span>{dict.accountsUi.dueLabel} <strong className="font-mono text-white">{paymentDueDay || "—"}</strong></span>
                  </div>
                  <span className="font-mono">
                    {dict.accountsUi.limitLabel} {creditLimit ? `$${creditLimit} MXN` : dict.accountsUi.undefinedLimit}
                  </span>
                </div>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label={dict.accountsUi.accountTypeLabel} error={fieldError("type")}>
            <select
              name="type"
              value={type}
              onChange={(event) => {
                const nextType = event.target.value;
                setType(nextType);
                if (nextType === "CASH") setInstitution("");
              }}
              className={inputClass}
            >
              <option value="CASH">{dict.accountsUi.types.CASH}</option>
              <option value="CHECKING">{dict.accountsUi.types.CHECKING}</option>
              <option value="SAVINGS">{dict.accountsUi.types.SAVINGS}</option>
              <option value="CREDIT_CARD">{dict.accountsUi.types.CREDIT_CARD}</option>
              <option value="INVESTMENT">{dict.accountsUi.types.INVESTMENT}</option>
            </select>
          </Field>

          <Field label={dict.accountsUi.accountNameLabel} error={fieldError("name")}>
            <input
              name="name"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={
                isCash
                  ? "Ej. Cartera o Efectivo casa"
                  : isCreditCard
                    ? `Ej. Tarjeta ${detectedBank?.shortName ?? "Oro / Azul"}`
                    : `Ej. Nómina ${detectedBank?.shortName ?? "principal"}`
              }
              className={inputClass}
            />
          </Field>
        </div>

        {!isCash ? (
          <div className="mt-5">
            <BankPicker
              value={institution}
              onChange={setInstitution}
              error={fieldError("institution")}
            />
          </div>
        ) : (
          <input type="hidden" name="institution" value="" />
        )}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {!isCash ? (
            <Field label={isCreditCard ? dict.accountsUi.lastFourRequired : dict.accountsUi.lastFourOptional} error={fieldError("lastFour")}>
              <input
                name="lastFour"
                inputMode="numeric"
                pattern="[0-9]{4}"
                maxLength={4}
                required={isCreditCard}
                value={lastFour}
                onChange={(event) => setLastFour(event.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder={isCreditCard ? "4821" : dict.accountsUi.optionalPlaceholder}
                className={inputClass}
              />
            </Field>
          ) : (
            <input type="hidden" name="lastFour" value="" />
          )}

          <Field label={isCreditCard ? dict.accountsUi.openingDebtLabel : dict.accountsUi.openingBalanceLabel} error={fieldError("openingBalance")}>
            <input
              name="openingBalance"
              inputMode="decimal"
              required
              defaultValue="0.00"
              pattern="-?[0-9]+([.][0-9]+)?"
              className={inputClass}
            />
          </Field>
        </div>

        <AnimatePresence initial={false}>
          {isCreditCard ? (
            <motion.fieldset
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="mt-5 grid gap-4 overflow-hidden rounded-xl border border-[#d6e7df] bg-[#f7faf8] p-4 sm:grid-cols-3"
            >
              <legend className="px-1.5 text-xs font-semibold text-[#155e4b]">{dict.accountsUi.cardDetailsLegend}</legend>
              <Field label={dict.accountsUi.statementDayLabel} error={fieldError("statementDay")}>
                <input
                  name="statementDay"
                  type="number"
                  min={1}
                  max={31}
                  required
                  value={statementDay}
                  onChange={(event) => setStatementDay(event.target.value)}
                  placeholder="8"
                  className={inputClass}
                />
              </Field>
              <Field label={dict.accountsUi.paymentDueDayLabel} error={fieldError("paymentDueDay")}>
                <input
                  name="paymentDueDay"
                  type="number"
                  min={1}
                  max={31}
                  required
                  value={paymentDueDay}
                  onChange={(event) => setPaymentDueDay(event.target.value)}
                  placeholder="28"
                  className={inputClass}
                />
              </Field>
              <Field label={dict.accountsUi.creditLimitLabel} error={fieldError("creditLimit")}>
                <input
                  name="creditLimit"
                  inputMode="decimal"
                  required
                  pattern="[0-9]+([.][0-9]+)?"
                  value={creditLimit}
                  onChange={(event) => setCreditLimit(event.target.value)}
                  placeholder="35000.00"
                  className={inputClass}
                />
              </Field>
            </motion.fieldset>
          ) : null}
        </AnimatePresence>

        {state.message ? (
          <p role="alert" className="mt-4 rounded-xl border border-[#9a6700]/25 bg-[#fef8e7] px-3.5 py-2.5 text-xs font-medium text-[#6b4800]">
            {state.message}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isPending}
          className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#155e4b] px-5 text-sm font-semibold text-white transition hover:bg-[#0f493a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b] disabled:cursor-wait disabled:opacity-60 sm:w-auto"
        >
          <Plus aria-hidden="true" className="size-4" />
          {isPending ? dict.common.saving : isCreditCard ? dict.accountsUi.saveCardButton : dict.accountsUi.saveAccountButton}
        </button>
      </form>
    </FadeInUp>
  );
}

export function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-semibold text-[#181816]">
      {label}
      <span className="mt-1.5 block">{children}</span>
      {error ? <span className="mt-1 block text-xs font-normal text-[#b4432c]">{error}</span> : null}
    </label>
  );
}

export const inputClass =
  "min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none transition placeholder:text-[#858074] focus:border-[#155e4b] focus:ring-2 focus:ring-[#155e4b]/15";
