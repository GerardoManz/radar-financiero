"use client";

import {
  CalendarClock,
  CheckCircle2,
  DollarSign,
  Pause,
  Play,
  Plus,
  X,
  XCircle,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useActionState, useState } from "react";

import { BrandLogo, detectBrandKey, getBrandAccent } from "@/components/brand-logos";
import { FadeInUp, SpotlightCard } from "@/components/motion-primitives";
import type { UserSubscriptionDto } from "@/data/subscriptions";
import { initialFormState } from "@/lib/form-state";
import {
  SUBSCRIPTION_FREQUENCY_LABELS,
  type SubscriptionFrequencyKind,
  type SubscriptionPillar,
} from "@/lib/subscription";

import {
  createSubscriptionAction,
  recordSubscriptionPaymentAction,
  updateSubscriptionPriceAction,
  updateSubscriptionStatusAction,
} from "./actions";

export type SubscriptionRowRequestIds = Record<
  string,
  { status: string; cancel: string; price: string; pay: string }
>;

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };

type TemplateGroupKey = "home" | "life" | "music" | "streaming" | "ai";

const SUB_TEMPLATE_TABS: ReadonlyArray<{ key: TemplateGroupKey; label: string }> = [
  { key: "home", label: "Hogar y básicos" },
  { key: "life", label: "Auto, salud y familia" },
  { key: "music", label: "Música" },
  { key: "streaming", label: "Streaming" },
  { key: "ai", label: "IA y Nube" },
];

const QUICK_SUBS: ReadonlyArray<{
  name: string;
  group: TemplateGroupKey;
  pillar: SubscriptionPillar;
  amount: string;
  defaultFrequency?: SubscriptionFrequencyKind;
}> = [
  // Hogar y básicos (MX — sin casarse con una sola compañía)
  { name: "CFE (Electricidad)", group: "home", pillar: "essentials", amount: "650.00", defaultFrequency: "BIMONTHLY" },
  { name: "Agua potable", group: "home", pillar: "essentials", amount: "250.00", defaultFrequency: "BIMONTHLY" },
  { name: "Gas LP / Natural", group: "home", pillar: "essentials", amount: "450.00", defaultFrequency: "MONTHLY" },
  { name: "Internet en casa", group: "home", pillar: "essentials", amount: "550.00", defaultFrequency: "MONTHLY" },
  { name: "Plan celular", group: "home", pillar: "essentials", amount: "349.00", defaultFrequency: "MONTHLY" },
  { name: "Renta / Hipoteca", group: "home", pillar: "essentials", amount: "8500.00", defaultFrequency: "MONTHLY" },
  { name: "Mantenimiento / Condominio", group: "home", pillar: "essentials", amount: "900.00", defaultFrequency: "MONTHLY" },
  { name: "Garrafones de agua", group: "home", pillar: "essentials", amount: "110.00", defaultFrequency: "WEEKLY" },

  // Auto, salud y familia
  { name: "Seguro de auto", group: "life", pillar: "essentials", amount: "750.00" },
  { name: "Seguro gastos médicos", group: "life", pillar: "essentials", amount: "1200.00" },
  { name: "Gimnasio / Deporte", group: "life", pillar: "essentials", amount: "559.00" },
  { name: "Colegiatura / Cursos", group: "life", pillar: "essentials", amount: "2500.00" },
  { name: "Estacionamiento mensual", group: "life", pillar: "essentials", amount: "850.00" },
  { name: "Mascotas / Croquetas", group: "life", pillar: "essentials", amount: "650.00" },

  // Música
  { name: "Spotify Premium", group: "music", pillar: "music", amount: "129.00" },
  { name: "Apple Music", group: "music", pillar: "music", amount: "129.00" },
  { name: "YouTube Music", group: "music", pillar: "music", amount: "119.00" },
  { name: "Amazon Music", group: "music", pillar: "music", amount: "129.00" },

  // Streaming
  { name: "Netflix Estándar", group: "streaming", pillar: "streaming", amount: "249.00" },
  { name: "Prime Video", group: "streaming", pillar: "streaming", amount: "99.00" },
  { name: "Disney+", group: "streaming", pillar: "streaming", amount: "219.00" },
  { name: "Max", group: "streaming", pillar: "streaming", amount: "199.00" },
  { name: "ViX Premium", group: "streaming", pillar: "streaming", amount: "119.00" },

  // IA y Nube
  { name: "ChatGPT Plus", group: "ai", pillar: "ai", amount: "399.00" },
  { name: "Claude Pro", group: "ai", pillar: "ai", amount: "399.00" },
  { name: "Google One / Gemini", group: "ai", pillar: "ai", amount: "395.00" },
  { name: "iCloud+", group: "ai", pillar: "ai", amount: "49.00" },
];

export function SubscriptionManager({
  subscriptions,
  accounts,
  defaultDate,
  defaultPriceEffectiveDate,
  createRequestId,
  rowRequestIds,
  showPaidNotice = false,
}: {
  subscriptions: UserSubscriptionDto[];
  accounts: AccountOption[];
  defaultDate: string;
  defaultPriceEffectiveDate: string;
  createRequestId: string;
  rowRequestIds: SubscriptionRowRequestIds;
  showPaidNotice?: boolean;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [listTab, setListTab] = useState<"active" | "canceled">("active");
  const [templateTab, setTemplateTab] = useState<TemplateGroupKey>("home");
  const [name, setName] = useState("");
  const [pillar, setPillar] = useState<SubscriptionPillar>("essentials");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<SubscriptionFrequencyKind>("MONTHLY");
  const [createState, createAction, createPending] = useActionState(
    createSubscriptionAction,
    initialFormState,
  );
  const visibleTemplates = QUICK_SUBS.filter((preset) => preset.group === templateTab);
  const activeSubscriptions = subscriptions.filter((sub) => sub.status !== "CANCELED");
  const canceledSubscriptions = subscriptions.filter((sub) => sub.status === "CANCELED");
  const displayedSubscriptions = listTab === "active" ? activeSubscriptions : canceledSubscriptions;

  return (
    <FadeInUp delay={0.06}>
      <section
        aria-labelledby="real-subscriptions-heading"
        className="rounded-2xl border border-[#e5e1d8] bg-white p-5 shadow-[0_1px_2px_rgba(24,24,22,0.04)] sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="real-subscriptions-heading" className="text-lg font-bold text-[#181816]">
              Tus suscripciones y servicios fijos
            </h2>
            <p className="mt-0.5 text-xs text-[#5e5b52]">
              Registra pagos en 1 clic, o administra renovaciones, pausas y cambios de precio.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormOpen((prev) => !prev)}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white transition hover:bg-[#0f493a] sm:text-sm"
          >
            {formOpen ? <X aria-hidden="true" className="size-4" /> : <Plus aria-hidden="true" className="size-4" />}
            {formOpen ? "Cerrar formulario" : "Nueva suscripción"}
          </button>
        </div>

        {showPaidNotice ? (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#c7dfd4] bg-[#eaf3ef] px-4 py-3 text-xs font-semibold text-[#155e4b]"
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
              Pago registrado en tu cuenta y próxima fecha de cobro actualizada automáticamente.
            </span>
            <Link href="/app/operations?view=history" className="underline underline-offset-4">
              Ver en historial →
            </Link>
          </div>
        ) : null}

        <AnimatePresence initial={false}>
          {formOpen ? (
            <motion.div
              key="new-sub-drawer"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="mt-5 overflow-hidden"
            >
              {accounts.length === 0 ? (
                <div className="rounded-xl border border-[#9a6700]/25 bg-[#fef8e7] p-4 text-sm text-[#6b4800]">
                  Primero <Link href="/app/accounts" className="font-semibold underline underline-offset-4">crea una cuenta activa</Link> para vincular el cobro de tus suscripciones.
                </div>
              ) : (
                <form action={createAction} className="space-y-4 rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-4 sm:p-5">
                  <input type="hidden" name="requestId" value={createRequestId} />

                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium text-[#5e5b52]">Plantillas por categoría (opcional):</p>
                      <div className="flex flex-wrap gap-1">
                        {SUB_TEMPLATE_TABS.map((tabItem) => (
                          <button
                            key={tabItem.key}
                            type="button"
                            onClick={() => setTemplateTab(tabItem.key)}
                            className={`min-h-8 rounded-lg px-2.5 text-[11px] font-semibold transition ${
                              templateTab === tabItem.key
                                ? "bg-[#181816] text-white"
                                : "border border-[#e5e1d8] bg-white text-[#5e5b52] hover:text-[#181816]"
                            }`}
                          >
                            {tabItem.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {visibleTemplates.map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => {
                            setName(preset.name);
                            setPillar(preset.pillar);
                            setAmount(preset.amount);
                            setFrequency(preset.defaultFrequency ?? "MONTHLY");
                          }}
                          className={`inline-flex min-h-9 items-center gap-2 rounded-xl border pl-1.5 pr-3 text-xs font-medium transition ${
                            name === preset.name
                              ? "border-[#155e4b] bg-[#eaf3ef] text-[#155e4b]"
                              : "border-[#e5e1d8] bg-white text-[#181816] hover:border-[#155e4b]/40 hover:bg-[#eaf3ef]/50"
                          }`}
                        >
                          <BrandLogo name={preset.name} category={preset.pillar} size="sm" active />
                          <span className="whitespace-nowrap">{preset.name} · ${preset.amount}</span>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setName("");
                          setPillar("other");
                          setAmount("");
                          setFrequency("MONTHLY");
                        }}
                        className="inline-flex min-h-9 items-center rounded-xl border border-dashed border-[#d3cec2] bg-white px-3 text-xs font-semibold text-[#5e5b52] hover:border-[#155e4b] hover:text-[#155e4b]"
                      >
                        + Otra suscripción
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <label className="block text-xs font-semibold text-[#181816]">
                      Nombre (puedes escribir tu compañía)
                      <input
                        name="name"
                        required
                        minLength={2}
                        maxLength={80}
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Ej. Internet en casa, Agua potable, CFE, Spotify…"
                        className={inputClass}
                      />
                    </label>

                    <label className="block text-xs font-semibold text-[#181816]">
                      Categoría
                      <select
                        name="pillar"
                        value={pillar}
                        onChange={(event) => setPillar(event.target.value as SubscriptionPillar)}
                        className={inputClass}
                      >
                        <option value="essentials">Hogar y básicos (CFE, agua, gas, internet, renta, seguros)</option>
                        <option value="music">Música</option>
                        <option value="streaming">Streaming / Video</option>
                        <option value="ai">IA y Nube</option>
                        <option value="other">Otra suscripción o pago fijo</option>
                      </select>
                    </label>

                    <label className="block text-xs font-semibold text-[#181816]">
                      Importe (MXN)
                      <input
                        name="amount"
                        inputMode="decimal"
                        required
                        pattern="[0-9]+([.][0-9]+)?"
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        placeholder="129.00"
                        className={inputClass}
                      />
                    </label>

                    <label className="block text-xs font-semibold text-[#181816]">
                      Frecuencia de pago
                      <select
                        name="frequency"
                        value={frequency}
                        onChange={(event) => setFrequency(event.target.value as SubscriptionFrequencyKind)}
                        className={inputClass}
                      >
                        <option value="WEEKLY">Semanal (cada semana)</option>
                        <option value="BIWEEKLY">Quincenal (cada 15 días)</option>
                        <option value="MONTHLY">Mensual (cada mes)</option>
                        <option value="BIMONTHLY">Bimestral (cada 2 meses · ej. CFE / Agua)</option>
                        <option value="QUARTERLY">Trimestral (cada 3 meses)</option>
                        <option value="SEMIANNUAL">Semestral (cada 6 meses)</option>
                        <option value="ANNUAL">Anual (una vez al año)</option>
                      </select>
                    </label>

                    <label className="block text-xs font-semibold text-[#181816]">
                      Próximo cobro
                      <input
                        name="nextChargeDate"
                        type="date"
                        required
                        defaultValue={defaultDate}
                        className={inputClass}
                      />
                    </label>

                    <label className="block text-xs font-semibold text-[#181816]">
                      Cuenta de pago
                      <select name="paymentAccountId" required defaultValue="" className={inputClass}>
                        <option value="" disabled>Selecciona cuenta</option>
                        {accounts.map((account) => (
                          <option key={account.id} value={account.id}>
                            {account.name}{account.lastFour ? ` · ${account.lastFour}` : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {createState.message ? (
                    <p role="alert" className="text-xs font-medium text-[#b4432c]">{createState.message}</p>
                  ) : null}

                  <button
                    type="submit"
                    disabled={createPending}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#155e4b] px-5 text-sm font-semibold text-white transition hover:bg-[#0f493a] disabled:opacity-60"
                  >
                    <Plus aria-hidden="true" className="size-4" />
                    {createPending ? "Guardando…" : "Guardar suscripción"}
                  </button>
                </form>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Separate space for Active vs Canceled subscriptions so canceled items never saturate the active view */}
        {subscriptions.length > 0 ? (
          <div className="mt-5 space-y-4">
            <div className="inline-flex rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-1">
              <button
                type="button"
                onClick={() => setListTab("active")}
                className={`min-h-9 rounded-lg px-3.5 text-xs font-semibold transition ${
                  listTab === "active"
                    ? "bg-[#155e4b] text-white"
                    : "text-[#5e5b52] hover:text-[#181816]"
                }`}
              >
                Vigentes ({activeSubscriptions.length})
              </button>
              <button
                type="button"
                onClick={() => setListTab("canceled")}
                className={`min-h-9 rounded-lg px-3.5 text-xs font-semibold transition ${
                  listTab === "canceled"
                    ? "bg-[#181816] text-white"
                    : "text-[#5e5b52] hover:text-[#181816]"
                }`}
              >
                Historial canceladas ({canceledSubscriptions.length})
              </button>
            </div>

            {displayedSubscriptions.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {displayedSubscriptions.map((sub) => (
                  <SubscriptionRowCard
                    key={sub.id}
                    subscription={sub}
                    statusRequestId={rowRequestIds[sub.id]?.status ?? createRequestId}
                    cancelRequestId={rowRequestIds[sub.id]?.cancel ?? createRequestId}
                    priceRequestId={rowRequestIds[sub.id]?.price ?? createRequestId}
                    payRequestId={rowRequestIds[sub.id]?.pay ?? createRequestId}
                    defaultPriceEffectiveDate={defaultPriceEffectiveDate}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#d3cec2] bg-[#f7f6f2] p-6 text-center text-xs text-[#5e5b52]">
                {listTab === "active"
                  ? "No tienes suscripciones vigentes en este momento."
                  : "Aquí aparecerán aparte las suscripciones o servicios que canceles, sin saturar tu lista principal."}
              </div>
            )}
          </div>
        ) : !formOpen ? (
          <div className="mt-5 rounded-xl border border-dashed border-[#d3cec2] bg-[#f7f6f2] p-6 text-center">
            <p className="text-sm font-semibold text-[#181816]">Aún no tienes suscripciones registradas</p>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#5e5b52]">
              Agrega CFE, agua potable, gas, internet (de cualquier compañía), plan celular, seguros o streaming para ver su costo mensual y anual.
            </p>
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white transition hover:bg-[#0f493a]"
            >
              <Plus aria-hidden="true" className="size-4" />
              Agregar mi primera suscripción
            </button>
          </div>
        ) : null}
      </section>
    </FadeInUp>
  );
}

function SubscriptionRowCard({
  subscription,
  statusRequestId,
  cancelRequestId,
  priceRequestId,
  payRequestId,
  defaultPriceEffectiveDate,
}: {
  subscription: UserSubscriptionDto;
  statusRequestId: string;
  cancelRequestId: string;
  priceRequestId: string;
  payRequestId: string;
  defaultPriceEffectiveDate: string;
}) {
  const [editingPrice, setEditingPrice] = useState(false);
  const [payState, payAction, payPending] = useActionState(
    recordSubscriptionPaymentAction,
    initialFormState,
  );
  const [statusState, statusAction, statusPending] = useActionState(
    updateSubscriptionStatusAction,
    initialFormState,
  );
  const [priceState, priceAction, pricePending] = useActionState(
    updateSubscriptionPriceAction,
    initialFormState,
  );

  const isActive = subscription.status === "ACTIVE";
  const isPaused = subscription.status === "PAUSED";
  const isCanceled = subscription.status === "CANCELED";
  const brandAccent = getBrandAccent(detectBrandKey(subscription.name));

  return (
    <SpotlightCard
      accent={brandAccent}
      active={isActive}
      className={`p-4 ${isActive ? "bg-white" : "bg-[#f7f6f2] opacity-75"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <BrandLogo name={subscription.name} size="md" active={isActive} />
          <div className="min-w-0">
            <p className="truncate font-bold text-[#181816]">{subscription.name}</p>
            <p className="mt-0.5 truncate text-xs text-[#5e5b52]">
              {subscription.paymentAccountName} · {SUBSCRIPTION_FREQUENCY_LABELS[subscription.frequency]}
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
            isActive
              ? "bg-[#eaf3ef] text-[#155e4b]"
              : isPaused
                ? "bg-[#fef8e7] text-[#9a6700]"
                : "bg-[#eae6dc] text-[#5e5b52]"
          }`}
        >
          {isActive ? "Activa" : isPaused ? "Pausada" : "Cancelada"}
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <div>
          <p data-private-money="true" className="font-mono text-base font-bold tabular-nums text-[#181816]">{subscription.formattedAmount}</p>
          <p className="text-[11px] text-[#5e5b52]">
            {subscription.frequency !== "MONTHLY" ? (
              <>
                Al mes: <span data-private-money="true" className="font-mono">{subscription.formattedMonthly}</span> ·{" "}
              </>
            ) : null}
            Al año: <span data-private-money="true" className="font-mono">{subscription.formattedAnnual}</span>
          </p>
        </div>
        <p className="inline-flex items-center gap-1 text-xs text-[#5e5b52]">
          <CalendarClock aria-hidden="true" className="size-3.5" />
          {subscription.nextChargeDate}
        </p>
      </div>

      {!isCanceled ? (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#e5e1d8] pt-3">
          {isActive ? (
            <form action={payAction}>
              <input type="hidden" name="requestId" value={payRequestId} />
              <input type="hidden" name="subscriptionId" value={subscription.id} />
              <button
                type="submit"
                disabled={payPending}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-[#155e4b] px-3 text-xs font-semibold text-white transition hover:bg-[#0f493a] disabled:opacity-50"
              >
                <CheckCircle2 aria-hidden="true" className="size-3.5" />
                {payPending ? "Registrando…" : "Registrar pago hoy"}
              </button>
            </form>
          ) : null}

          <form action={statusAction}>
            <input type="hidden" name="requestId" value={statusRequestId} />
            <input type="hidden" name="subscriptionId" value={subscription.id} />
            <input type="hidden" name="nextStatus" value={isActive ? "PAUSED" : "ACTIVE"} />
            <button
              type="submit"
              disabled={statusPending}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#e5e1d8] bg-[#f7f6f2] px-2.5 text-xs font-medium text-[#181816] hover:bg-[#eae6dc] disabled:opacity-50"
            >
              {isActive ? <Pause aria-hidden="true" className="size-3.5" /> : <Play aria-hidden="true" className="size-3.5" />}
              {isActive ? "Pausar" : "Reanudar"}
            </button>
          </form>

          <button
            type="button"
            onClick={() => setEditingPrice((prev) => !prev)}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#cbd9ed] bg-[#eef3fa] px-2.5 text-xs font-medium text-[#2b4c7e] hover:bg-[#dfe9f7]"
          >
            <DollarSign aria-hidden="true" className="size-3.5" />
            Ajustar precio ({subscription.priceChangesCount})
          </button>

          <form action={statusAction}>
            <input type="hidden" name="requestId" value={cancelRequestId} />
            <input type="hidden" name="subscriptionId" value={subscription.id} />
            <input type="hidden" name="nextStatus" value="CANCELED" />
            <button
              type="submit"
              disabled={statusPending}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#f0cfc7] bg-[#fdf1ee] px-2.5 text-xs font-medium text-[#b4432c] hover:bg-[#fae2dc] disabled:opacity-50"
            >
              <XCircle aria-hidden="true" className="size-3.5" />
              Cancelar
            </button>
          </form>
        </div>
      ) : null}

      {payState.message ? <p role="alert" className="mt-2 text-xs font-medium text-[#b4432c]">{payState.message}</p> : null}
      {statusState.message ? <p role="alert" className="mt-2 text-xs font-medium text-[#b4432c]">{statusState.message}</p> : null}

      <AnimatePresence initial={false}>
        {editingPrice ? (
          <motion.form
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            action={priceAction}
            className="mt-3 flex flex-wrap items-center gap-2 overflow-hidden border-t border-[#e5e1d8] pt-3"
          >
            <input type="hidden" name="requestId" value={priceRequestId} />
            <input type="hidden" name="subscriptionId" value={subscription.id} />
            <input
              name="amount"
              inputMode="decimal"
              required
              pattern="[0-9]+([.][0-9]+)?"
              defaultValue={subscription.decimalAmount}
              aria-label="Nuevo precio en MXN"
              className="min-h-9 flex-1 rounded-lg border border-[#d3cec2] bg-white px-3 font-mono text-xs text-[#181816] outline-none focus:border-[#2b4c7e]"
            />
            <label className="flex min-w-36 flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#5e5b52]">
              Vigente desde
              <input
                type="date"
                name="effectiveDate"
                required
                defaultValue={defaultPriceEffectiveDate}
                className="min-h-9 rounded-lg border border-[#d3cec2] bg-white px-3 font-mono text-xs font-normal normal-case tracking-normal text-[#181816] outline-none focus:border-[#2b4c7e]"
              />
            </label>
            <button
              type="submit"
              disabled={pricePending}
              className="min-h-9 rounded-lg bg-[#2b4c7e] px-3 text-xs font-semibold text-white hover:bg-[#223d66] disabled:opacity-50"
            >
              {pricePending ? "Guardando…" : "Guardar"}
            </button>
            {priceState.message ? <p role="alert" className="w-full text-xs text-[#b4432c]">{priceState.message}</p> : null}
          </motion.form>
        ) : null}
      </AnimatePresence>
    </SpotlightCard>
  );
}

const inputClass =
  "mt-1.5 min-h-10 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none transition placeholder:text-[#858074] focus:border-[#155e4b]";
