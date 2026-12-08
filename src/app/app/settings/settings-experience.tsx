"use client";

import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Globe2,
  KeyRound,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Wifi,
  WifiOff,
} from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { FormEvent, useActionState, useEffect, useState, useSyncExternalStore, useTransition } from "react";

import { SpotlightCard } from "@/components/motion-primitives";
import type { UserSettingsDto } from "@/data/user-settings";
import { authClient } from "@/lib/auth-client";
import { initialFormState } from "@/lib/form-state";
import { readBrowserOfflineQueueCount, subscribeOfflineQueue } from "@/lib/offline-queue";
import { ALLOWED_MX_TIMEZONES } from "@/lib/user-settings";

import { revokeOtherSessionsAction, updateUserSettingsAction } from "./actions";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const THRESHOLD_PRESETS = ["100", "150", "200", "250", "300"];

function subscribeOnlineStatus(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot(): boolean {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine;
}

export function SettingsExperience({ settings }: { settings: UserSettingsDto }) {
  const router = useRouter();
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [name, setName] = useState(settings.name);
  const [timezone, setTimezone] = useState(settings.timezone);
  const [threshold, setThreshold] = useState(settings.antExpenseThresholdDecimal);

  const [prefsState, prefsAction, prefsPending] = useActionState(
    async (prev: typeof initialFormState, formData: FormData) => {
      const next = await updateUserSettingsAction(prev, formData);
      setRequestId(crypto.randomUUID());
      return next;
    },
    initialFormState,
  );

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [passwordPending, setPasswordPending] = useState(false);

  // Sessions state
  const [sessionFeedback, setSessionFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sessionsPending, startSessionsTransition] = useTransition();

  // Connectivity + PWA install prompt
  const isOnline = useSyncExternalStore(subscribeOnlineStatus, getOnlineSnapshot, () => true);
  const offlineQueueCount = useSyncExternalStore(subscribeOfflineQueue, readBrowserOfflineQueueCount, () => 0);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installStatus, setInstallStatus] = useState("");

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const passwordStrength = computePasswordStrength(newPassword);

  async function handleChangePassword(event: FormEvent) {
    event.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 12) {
      setPasswordFeedback({ ok: false, message: "La nueva contraseña debe tener al menos 12 caracteres." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ ok: false, message: "Las contraseñas nuevas no coinciden." });
      return;
    }

    setPasswordPending(true);
    try {
      const result = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });

      if (result.error) {
        setPasswordFeedback({
          ok: false,
          message: result.error.message || "No se pudo actualizar la contraseña. Verifica tu clave actual.",
        });
      } else {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordFeedback({
          ok: true,
          message: "Contraseña actualizada y sesiones en otros dispositivos cerradas.",
        });
        router.refresh();
      }
    } catch {
      setPasswordFeedback({ ok: false, message: "Error de conexión al cambiar contraseña." });
    } finally {
      setPasswordPending(false);
    }
  }

  function handleRevokeOthers() {
    setSessionFeedback(null);
    startSessionsTransition(async () => {
      const result = await revokeOtherSessionsAction();
      setSessionFeedback(result);
      router.refresh();
    });
  }

  async function handleInstallPwa() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallStatus("Radar Financiero se está instalando en tu dispositivo.");
      setInstallPrompt(null);
    } else {
      setInstallStatus("Instalación cancelada. Puedes volver a intentarlo cuando gustes.");
    }
  }

  return (
    <div className="mt-7 space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <SpotlightCard className="p-6">
            <div className="flex items-center gap-2.5 text-emerald-300">
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              <p className="text-xs font-semibold uppercase tracking-[0.18em]">Preferencias del radar</p>
            </div>
            <h2 className="mt-2 text-lg font-semibold text-white">Perfil y umbral hormiga</h2>
            <p className="mt-1 text-xs text-zinc-400">
              Ajusta tu nombre, zona horaria de México y el monto máximo para etiquetar gastos hormiga automáticamente.
            </p>

            <form action={prefsAction} className="mt-5 space-y-4">
              <input type="hidden" name="requestId" value={requestId} />

              <label className="block text-xs font-medium text-zinc-300">
                Nombre visible
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/35 px-3.5 text-sm text-white outline-none focus:border-emerald-400/60"
                />
                {prefsState.errors?.name?.[0] ? (
                  <span className="mt-1 block text-xs text-amber-300">{prefsState.errors.name[0]}</span>
                ) : null}
              </label>

              <label className="block text-xs font-medium text-zinc-300">
                Correo de cuenta (solo lectura)
                <input
                  readOnly
                  value={settings.email}
                  className="mt-1.5 min-h-11 w-full cursor-not-allowed rounded-xl border border-white/10 bg-white/[0.03] px-3.5 text-sm text-zinc-400 outline-none"
                />
              </label>

              <label className="block text-xs font-medium text-zinc-300">
                <span className="inline-flex items-center gap-1.5">
                  <Globe2 aria-hidden="true" className="size-3.5 text-emerald-300" />
                  Zona horaria (fechas civiles MX)
                </span>
                <select
                  name="timezone"
                  value={timezone}
                  onChange={(event) => setTimezone(event.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/35 px-3.5 text-sm text-white outline-none focus:border-emerald-400/60"
                >
                  {ALLOWED_MX_TIMEZONES.map((zone) => (
                    <option key={zone.value} value={zone.value}>
                      {zone.label}
                    </option>
                  ))}
                </select>
              </label>

              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  Umbral de gasto hormiga (MXN)
                  <input
                    name="antExpenseThreshold"
                    inputMode="decimal"
                    required
                    value={threshold}
                    onChange={(event) => setThreshold(event.target.value)}
                    placeholder="150.00"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/35 px-3.5 font-mono text-sm text-white outline-none focus:border-emerald-400/60"
                  />
                </label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {THRESHOLD_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setThreshold(`${preset}.00`)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-mono transition ${
                        threshold === `${preset}.00` || threshold === preset
                          ? "border-emerald-400/50 bg-emerald-400/20 text-emerald-200"
                          : "border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white"
                      }`}
                    >
                      ${preset}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-zinc-500">
                  Actual en servidor: <span className="font-mono text-zinc-300">{settings.antExpenseThresholdFormatted}</span>.
                  Compras de consumo cotidiano menores o iguales a este monto se marcarán automáticamente en tu radar hormiga.
                </p>
              </div>

              {prefsState.message ? (
                <p
                  role="status"
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                    prefsState.message.includes("actualizadas")
                      ? "border border-emerald-400/30 bg-emerald-400/12 text-emerald-200"
                      : "border border-amber-400/30 bg-amber-400/12 text-amber-200"
                  }`}
                >
                  <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
                  {prefsState.message}
                </p>
              ) : null}

              <motion.button
                type="submit"
                disabled={prefsPending}
                whileTap={{ scale: 0.98 }}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-emerald-400 px-4 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 disabled:opacity-50"
              >
                {prefsPending ? "Guardando…" : "Guardar preferencias"}
              </motion.button>
            </form>
          </SpotlightCard>

          <SpotlightCard accent="#38bdf8" className="p-6">
            <div className="flex items-center gap-2.5 text-sky-300">
              <KeyRound aria-hidden="true" className="size-4" />
              <p className="text-xs font-semibold uppercase tracking-[0.18em]">Seguridad de cuenta</p>
            </div>
            <h2 className="mt-2 text-lg font-semibold text-white">Cambiar contraseña</h2>
            <p className="mt-1 text-xs text-zinc-400">
              Usa al menos 12 caracteres. Al guardar se cerrarán automáticamente las sesiones en otros dispositivos.
            </p>

            <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
              <label className="block text-xs font-medium text-zinc-300">
                Contraseña actual
                <div className="relative mt-1.5">
                  <input
                    type={showPasswords ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    className="min-h-11 w-full rounded-xl border border-white/10 bg-black/35 px-3.5 pr-11 text-sm text-white outline-none focus:border-sky-400/60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    aria-label={showPasswords ? "Ocultar contraseñas" : "Mostrar contraseñas"}
                    className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
                  >
                    {showPasswords ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </label>

              <label className="block text-xs font-medium text-zinc-300">
                Nueva contraseña (mín. 12 caracteres)
                <input
                  type={showPasswords ? "text" : "password"}
                  required
                  minLength={12}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/35 px-3.5 text-sm text-white outline-none focus:border-sky-400/60"
                />
              </label>

              {newPassword.length > 0 ? (
                <div className="space-y-1.5">
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${passwordStrength.percent}%` }}
                      className={`h-full rounded-full ${passwordStrength.barClass}`}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    Fortaleza: <span className="font-medium text-zinc-200">{passwordStrength.label}</span>
                  </p>
                </div>
              ) : null}

              <label className="block text-xs font-medium text-zinc-300">
                Confirmar nueva contraseña
                <input
                  type={showPasswords ? "text" : "password"}
                  required
                  minLength={12}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/35 px-3.5 text-sm text-white outline-none focus:border-sky-400/60"
                />
              </label>

              {passwordFeedback ? (
                <p
                  role="status"
                  className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                    passwordFeedback.ok
                      ? "border border-emerald-400/30 bg-emerald-400/12 text-emerald-200"
                      : "border border-rose-400/30 bg-rose-400/12 text-rose-200"
                  }`}
                >
                  {passwordFeedback.message}
                </p>
              ) : null}

              <motion.button
                type="submit"
                disabled={passwordPending}
                whileTap={{ scale: 0.98 }}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-sky-400/35 bg-sky-400/15 px-4 text-sm font-semibold text-sky-100 transition hover:bg-sky-400/25 disabled:opacity-50"
              >
                {passwordPending ? "Actualizando…" : "Actualizar contraseña"}
              </motion.button>
            </form>
          </SpotlightCard>
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.08 }}
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <SpotlightCard accent="#fbbf24" className="p-6">
            <div className="flex items-center gap-2.5 text-amber-300">
              <ShieldCheck aria-hidden="true" className="size-4" />
              <p className="text-xs font-semibold uppercase tracking-[0.18em]">Sesiones y respaldo</p>
            </div>
            <h2 className="mt-2 text-lg font-semibold text-white">Dispositivos conectados</h2>
            <p className="mt-1 text-xs text-zinc-400">
              Tienes{" "}
              <span className="font-mono font-semibold text-white">
                {settings.activeSessionsCount}
              </span>{" "}
              {settings.activeSessionsCount === 1 ? "sesión activa" : "sesiones activas"} en tu cuenta.
            </p>

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={sessionsPending}
                onClick={handleRevokeOthers}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/12 px-4 text-xs font-semibold text-amber-100 transition hover:bg-amber-400/20 disabled:opacity-50"
              >
                <LogOut aria-hidden="true" className="size-4" />
                {sessionsPending ? "Revocando…" : "Cerrar otras sesiones"}
              </button>

              <a
                href="/api/export?format=json"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 text-xs font-medium text-zinc-200 transition hover:border-emerald-400/40 hover:text-white"
              >
                <Download aria-hidden="true" className="size-4" />
                Respaldo JSON
              </a>

              <a
                href="/api/export?format=csv"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 text-xs font-medium text-zinc-200 transition hover:border-emerald-400/40 hover:text-white"
              >
                <Download aria-hidden="true" className="size-4" />
                Respaldo CSV
              </a>
            </div>

            {sessionFeedback ? (
              <p
                role="status"
                className="mt-3 rounded-xl border border-emerald-400/30 bg-emerald-400/12 px-3.5 py-2 text-xs text-emerald-200"
              >
                {sessionFeedback.message}
              </p>
            ) : null}
          </SpotlightCard>

          <SpotlightCard accent="#34d399" className="p-6">
            <div className="flex items-center gap-2.5 text-emerald-300">
              <Smartphone aria-hidden="true" className="size-4" />
              <p className="text-xs font-semibold uppercase tracking-[0.18em]">App móvil y modo offline</p>
            </div>
            <h2 className="mt-2 text-lg font-semibold text-white">Estado PWA y cola local</h2>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
                <p className="text-zinc-400">Conectividad</p>
                <p className="mt-1.5 flex items-center gap-2 font-semibold text-white">
                  {isOnline ? (
                    <>
                      <Wifi aria-hidden="true" className="size-4 text-emerald-400" />
                      En línea
                    </>
                  ) : (
                    <>
                      <WifiOff aria-hidden="true" className="size-4 text-amber-400" />
                      Sin red
                    </>
                  )}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
                <p className="text-zinc-400">Cola offline pendiente</p>
                <p className="mt-1.5 font-mono text-base font-semibold text-white">
                  {offlineQueueCount} {offlineQueueCount === 1 ? "operación" : "operaciones"}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {installPrompt ? (
                <button
                  type="button"
                  onClick={handleInstallPwa}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 text-xs font-semibold text-emerald-950 transition hover:bg-emerald-300"
                >
                  <Smartphone aria-hidden="true" className="size-4" />
                  Instalar Radar Financiero en este dispositivo
                </button>
              ) : (
                <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-zinc-400">
                  En iPhone/Safari usa <strong className="text-zinc-200">Compartir → Agregar a pantalla de inicio</strong>.
                  En Android/Chrome bajo HTTPS aparece el botón de instalación directa como app.
                </p>
              )}

              {installStatus ? <p className="text-xs text-emerald-300">{installStatus}</p> : null}
            </div>
          </SpotlightCard>
        </div>
      </motion.section>
    </div>
  );
}

function computePasswordStrength(password: string): {
  percent: number;
  label: string;
  barClass: string;
} {
  let score = 0;
  if (password.length >= 12) score += 35;
  else score += Math.min(30, password.length * 2.5);
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 20;
  if (/\d/.test(password)) score += 20;
  if (/[^A-Za-z0-9]/.test(password)) score += 25;

  const percent = Math.min(100, Math.round(score));
  if (percent < 50) return { percent, label: "Débil (mín. 12 caracteres)", barClass: "bg-rose-400" };
  if (percent < 80) return { percent, label: "Buena", barClass: "bg-amber-400" };
  return { percent, label: "Fuerte", barClass: "bg-emerald-400" };
}
