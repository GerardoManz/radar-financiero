"use client";

import {
  CalendarClock,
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
import type { SubscriptionPillar } from "@/lib/subscription";

import {
  createSubscriptionAction,
  updateSubscriptionPriceAction,
  updateSubscriptionStatusAction,
} from "./actions";

type AccountOption = { id: string; name: string; type: string; lastFour: string | null };

const QUICK_SUBS: ReadonlyArray<{
  name: string;
  pillar: SubscriptionPillar;
  amount: string;
  accent: string;
}> = [
  { name: "Spotify Premium", pillar: "music", amount: "129.00", accent: "text-emerald-300" },
  { name: "Apple Music", pillar: "music", amount: "129.00", accent: "text-rose-300" },
  { name: "YouTube Music", pillar: "music", amount: "119.00", accent: "text-red-300" },
  { name: "Netflix Estándar", pillar: "streaming", amount: "249.00", accent: "text-rose-300" },
  { name: "Prime Video", pillar: "streaming", amount: "99.00", accent: "text-sky-300" },
  { name: "Disney+", pillar: "streaming", amount: "219.00", accent: "text-blue-300" },
  { name: "ChatGPT Plus", pillar: "ai", amount: "399.00", accent: "text-emerald-300" },
  { name: "Claude Pro", pillar: "ai", amount: "399.00", accent: "text-orange-300" },
  { name: "Google One AI", pillar: "ai", amount: "395.00", accent: "text-violet-300" },
  { name: "CFE (Electricidad)", pillar: "essentials", amount: "650.00", accent: "text-emerald-300" },
  { name: "Internet Telmex", pillar: "essentials", amount: "599.00", accent: "text-sky-300" },
  { name: "Gimnasio", pillar: "essentials", amount: "559.00", accent: "text-amber-300" },
];

export function SubscriptionManager({
  subscriptions,
  accounts,
  defaultDate,
  createRequestId,
  rowRequestIds,
}: {
  subscriptions: UserSubscriptionDto[];
  accounts: AccountOption[];
  defaultDate: string;
  createRequestId: string;
  rowRequestIds: Record<string, { status: string; cancel: string; price: string }>;
}) {
  const [formOpen, setFormOpen] = useState(subscriptions.length === 0 && accounts.length > 0);
  const [name, setName] = useState("");
  const [pillar, setPillar] = useState<SubscriptionPillar>("music");
  const [amount, setAmount] = useState("");
  const [createState, createAction, createPending] = useActionState(
    createSubscriptionAction,
    initialFormState,
  );

  return (
    <FadeInUp delay={0.06}>
      <section
        aria-labelledby="real-subscriptions-heading"
        className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-md sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
              Suscripciones reales auditadas
            </p>
            <h2 id="real-subscriptions-heading" className="mt-1 text-xl font-semibold text-white">
              Controla contratos, renovaciones y alzas de precio
            </h2>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => setFormOpen((prev) => !prev)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-400 px-4 text-xs font-semibold text-emerald-950 shadow-[0_0_20px_rgba(52,211,153,0.22)] transition hover:bg-emerald-300 sm:text-sm"
          >
            {formOpen ? <X aria-hidden="true" className="size-4" /> : <Plus aria-hidden="true" className="size-4" />}
            {formOpen ? "Cerrar formulario" : "Nueva suscripción"}
          </motion.button>
        </div>

        <AnimatePresence initial={false}>
          {formOpen ? (
            <motion.div
              key="new-sub-drawer"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 overflow-hidden"
            >
              {accounts.length === 0 ? (
                <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4 text-sm text-amber-100">
                  Primero <Link href="/app/accounts" className="font-semibold underline underline-offset-4">crea una cuenta activa</Link> para vincular el cobro de tus suscripciones.
                </div>
              ) : (
                <form action={createAction} className="space-y-4 rounded-2xl border border-white/10 bg-black/25 p-4 sm:p-5">
                  <input type="hidden" name="requestId" value={createRequestId} />

                  <div>
                    <p className="text-xs text-zinc-400">Plantillas rápidas (toca una para prellenar):</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {QUICK_SUBS.map((preset) => (
                        <motion.button
                          key={preset.name}
                          type="button"
                          whileHover={{ y: -2, scale: 1.03 }}
                          whileTap={{ scale: 0.93 }}
                          onClick={() => {
                            setName(preset.name);
                            setPillar(preset.pillar);
                            setAmount(preset.amount);
                          }}
                          className="inline-flex min-h-10 items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] pl-1.5 pr-3 text-xs font-medium text-zinc-200 transition hover:border-emerald-400/45 hover:text-white"
                        >
                          <BrandLogo name={preset.name} category={preset.pillar} size="sm" active />
                          <span>{preset.name} · ${preset.amount}</span>
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <label className="block text-xs font-medium text-zinc-300">
                      Nombre
                      <input
                        name="name"
                        required
                        minLength={2}
                        maxLength={80}
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Ej. Spotify Premium"
                        className={inputClass}
                      />
                    </label>

                    <label className="block text-xs font-medium text-zinc-300">
                      Categoría
                      <select
                        name="pillar"
                        value={pillar}
                        onChange={(event) => setPillar(event.target.value as SubscriptionPillar)}
                        className={inputClass}
                      >
                        <option value="music">Música</option>
                        <option value="streaming">Streaming / Video</option>
                        <option value="ai">IA y Nube</option>
                        <option value="essentials">Servicios y cotidianos (CFE, Internet, Gym)</option>
                        <option value="other">Otra suscripción</option>
                      </select>
                    </label>

                    <label className="block text-xs font-medium text-zinc-300">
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

                    <label className="block text-xs font-medium text-zinc-300">
                      Frecuencia
                      <select name="frequency" defaultValue="MONTHLY" className={inputClass}>
                        <option value="MONTHLY">Mensual</option>
                        <option value="ANNUAL">Anual</option>
                      </select>
                    </label>

                    <label className="block text-xs font-medium text-zinc-300">
                      Próximo cobro
                      <input
                        name="nextChargeDate"
                        type="date"
                        required
                        defaultValue={defaultDate}
                        className={inputClass}
                      />
                    </label>

                    <label className="block text-xs font-medium text-zinc-300">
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
                    <p role="alert" className="text-xs leading-5 text-amber-200">{createState.message}</p>
                  ) : null}

                  <motion.button
                    type="submit"
                    disabled={createPending}
                    whileTap={{ scale: 0.96 }}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 disabled:opacity-60"
                  >
                    <Plus aria-hidden="true" className="size-4" />
                    {createPending ? "Guardando suscripción…" : "Guardar suscripción real"}
                  </motion.button>
                </form>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>

        {subscriptions.length > 0 ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {subscriptions.map((sub) => (
              <SubscriptionRowCard
                key={sub.id}
                subscription={sub}
                statusRequestId={rowRequestIds[sub.id]?.status ?? createRequestId}
                cancelRequestId={rowRequestIds[sub.id]?.cancel ?? createRequestId}
                priceRequestId={rowRequestIds[sub.id]?.price ?? createRequestId}
              />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-xs text-zinc-400">
            Aún no tienes contratos recurrentes registrados. Agrega Spotify, Netflix, ChatGPT o cualquier servicio arriba para rastrear renovaciones y subidas de tarifa.
          </p>
        )}
      </section>
    </FadeInUp>
  );
}

function SubscriptionRowCard({
  subscription,
  statusRequestId,
  cancelRequestId,
  priceRequestId,
}: {
  subscription: UserSubscriptionDto;
  statusRequestId: string;
  cancelRequestId: string;
  priceRequestId: string;
}) {
  const [editingPrice, setEditingPrice] = useState(false);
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
      className={`rounded-2xl border p-4 transition-colors ${
        isActive
          ? "border-white/15 bg-black/25"
          : "border-white/8 bg-black/15 opacity-75"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <BrandLogo name={subscription.name} size="md" active={isActive} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-white">{subscription.name}</p>
            <p className="mt-0.5 truncate text-xs text-zinc-400">
              {subscription.paymentAccountName} · {subscription.frequency === "ANNUAL" ? "Anual" : "Mensual"}
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
            isActive
              ? "border-emerald-400/35 bg-emerald-400/12 text-emerald-200"
              : isPaused
                ? "border-amber-400/35 bg-amber-400/12 text-amber-200"
                : "border-zinc-500/35 bg-zinc-500/15 text-zinc-300"
          }`}
        >
          {isActive ? "Activa" : isPaused ? "Pausada" : "Cancelada"}
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <div>
          <p className="font-mono text-base font-semibold tabular-nums text-white">{subscription.formattedAmount}</p>
          <p className="text-[11px] text-zinc-500">Al año: {subscription.formattedAnnual}</p>
        </div>
        <p className="inline-flex items-center gap-1 text-xs text-zinc-400">
          <CalendarClock aria-hidden="true" className="size-3.5" />
          {subscription.nextChargeDate}
        </p>
      </div>

      {!isCanceled ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <form action={statusAction}>
            <input type="hidden" name="requestId" value={statusRequestId} />
            <input type="hidden" name="subscriptionId" value={subscription.id} />
            <input type="hidden" name="nextStatus" value={isActive ? "PAUSED" : "ACTIVE"} />
            <motion.button
              type="submit"
              disabled={statusPending}
              whileTap={{ scale: 0.94 }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3 text-xs font-medium text-zinc-100 hover:bg-white/10 disabled:opacity-50"
            >
              {isActive ? <Pause aria-hidden="true" className="size-3.5" /> : <Play aria-hidden="true" className="size-3.5" />}
              {isActive ? "Pausar" : "Reanudar"}
            </motion.button>
          </form>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setEditingPrice((prev) => !prev)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-violet-400/30 bg-violet-400/10 px-3 text-xs font-medium text-violet-100 hover:bg-violet-400/20"
          >
            <DollarSign aria-hidden="true" className="size-3.5" />
            Ajustar precio ({subscription.priceChangesCount})
          </motion.button>

          <form action={statusAction}>
            <input type="hidden" name="requestId" value={cancelRequestId} />
            <input type="hidden" name="subscriptionId" value={subscription.id} />
            <input type="hidden" name="nextStatus" value="CANCELED" />
            <motion.button
              type="submit"
              disabled={statusPending}
              whileTap={{ scale: 0.94 }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 text-xs font-medium text-rose-100 hover:bg-rose-400/20 disabled:opacity-50"
            >
              <XCircle aria-hidden="true" className="size-3.5" />
              Cancelar
            </motion.button>
          </form>
        </div>
      ) : null}

      {statusState.message ? <p role="alert" className="mt-2 text-xs text-amber-200">{statusState.message}</p> : null}

      <AnimatePresence initial={false}>
        {editingPrice ? (
          <motion.form
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            action={priceAction}
            className="mt-3 flex flex-wrap items-center gap-2 overflow-hidden border-t border-white/10 pt-3"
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
              className="min-h-9 flex-1 rounded-lg border border-white/15 bg-black/35 px-3 font-mono text-xs text-white outline-none focus:border-violet-400/60"
            />
            <button
              type="submit"
              disabled={pricePending}
              className="min-h-9 rounded-lg bg-violet-400 px-3 text-xs font-semibold text-violet-950 hover:bg-violet-300 disabled:opacity-50"
            >
              {pricePending ? "Guardando…" : "Guardar"}
            </button>
            {priceState.message ? <p role="alert" className="w-full text-xs text-amber-200">{priceState.message}</p> : null}
          </motion.form>
        ) : null}
      </AnimatePresence>
    </SpotlightCard>
  );
}

const inputClass = "mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-400/60";
