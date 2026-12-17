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
import { useRouter } from "next/navigation";
import { FormEvent, useActionState, useEffect, useState, useSyncExternalStore, useTransition } from "react";

import { LocalePreferenceSelector, useLocale } from "@/components/locale-provider";
import { AnimatedProgressBar, SpotlightCard } from "@/components/motion-primitives";
import { ThemePreferenceSelector } from "@/components/theme-mode";
import type { UserSettingsDto } from "@/data/user-settings";
import type { Dictionary } from "@/i18n/dictionaries";
import { authClient } from "@/lib/auth-client";
import { initialFormState } from "@/lib/form-state";
import {
  readBrowserOfflineQueueCount,
  setActiveOfflineOwnerScope,
  subscribeOfflineQueue,
} from "@/lib/offline-queue";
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
  const { dict } = useLocale();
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

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [passwordPending, setPasswordPending] = useState(false);

  const [sessionFeedback, setSessionFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sessionsPending, startSessionsTransition] = useTransition();

  const isOnline = useSyncExternalStore(subscribeOnlineStatus, getOnlineSnapshot, () => true);
  const offlineQueueCount = useSyncExternalStore(
    subscribeOfflineQueue,
    () => readBrowserOfflineQueueCount(settings.ownerScope),
    () => 0,
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installStatus, setInstallStatus] = useState("");

  useEffect(() => {
    setActiveOfflineOwnerScope(settings.ownerScope);
  }, [settings.ownerScope]);

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const passwordStrength = computePasswordStrength(newPassword, dict.settings);

  async function handleChangePassword(event: FormEvent) {
    event.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 12) {
      setPasswordFeedback({ ok: false, message: dict.settings.passwordMinError });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ ok: false, message: dict.settings.passwordMismatchError });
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
          message: result.error.message || dict.settings.passwordFallbackError,
        });
      } else {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordFeedback({
          ok: true,
          message: dict.settings.passwordUpdated,
        });
        router.refresh();
      }
    } catch {
      setPasswordFeedback({ ok: false, message: dict.settings.passwordNetworkError });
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
      setInstallStatus(dict.settings.installAccepted);
      setInstallPrompt(null);
    } else {
      setInstallStatus(dict.settings.installDismissed);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-2">
        <SpotlightCard className="p-6">
          <div className="flex items-center gap-2 text-[#155e4b]">
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            <h2 className="text-base font-bold text-[#181816]">{dict.settings.profileTitle}</h2>
          </div>
          <p className="mt-1 text-xs text-[#5e5b52]">
            {dict.settings.profileSubtitle}
          </p>

          <form action={prefsAction} className="mt-5 space-y-4">
            <input type="hidden" name="requestId" value={requestId} />

            <label className="block text-xs font-semibold text-[#181816]">
              {dict.settings.visibleName}
              <input
                name="name"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={inputClass}
              />
              {prefsState.errors?.name?.[0] ? (
                <span className="mt-1 block text-xs font-normal text-[#b4432c]">{prefsState.errors.name[0]}</span>
              ) : null}
            </label>

            <label className="block text-xs font-semibold text-[#181816]">
              {dict.settings.accountEmail}
              <input
                readOnly
                value={settings.email}
                className="mt-1.5 min-h-11 w-full cursor-not-allowed rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] px-3.5 text-sm text-[#5e5b52] outline-none"
              />
            </label>

            <label className="block text-xs font-semibold text-[#181816]">
              <span className="inline-flex items-center gap-1.5">
                <Globe2 aria-hidden="true" className="size-3.5 text-[#155e4b]" />
                {dict.settings.timezone}
              </span>
              <select
                name="timezone"
                value={timezone}
                onChange={(event) => setTimezone(event.target.value)}
                className={inputClass}
              >
                {ALLOWED_MX_TIMEZONES.map((zone) => (
                  <option key={zone.value} value={zone.value}>
                    {zone.label}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <label className="block text-xs font-semibold text-[#181816]">
                {dict.settings.antThreshold}
                <input
                  name="antExpenseThreshold"
                  inputMode="decimal"
                  required
                  value={threshold}
                  onChange={(event) => setThreshold(event.target.value)}
                  placeholder="150.00"
                  className={`${inputClass} font-mono`}
                />
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {THRESHOLD_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setThreshold(`${preset}.00`)}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                      threshold === `${preset}.00` || threshold === preset
                        ? "border-[#155e4b] bg-[#eaf3ef] text-[#155e4b]"
                        : "border-[#e5e1d8] bg-[#f7f6f2] text-[#5e5b52] hover:text-[#181816]"
                    }`}
                  >
                    ${preset}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-[#5e5b52]">
                {dict.settings.currentLabel}{" "}
                <span data-private-money="true" className="font-mono font-semibold text-[#181816]">
                  {settings.antExpenseThresholdFormatted}
                </span>
                .
              </p>
            </div>

            {prefsState.message ? (
              <p
                role="status"
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                  prefsState.message.includes("actualizadas")
                    ? "border border-[#d6e7df] bg-[#eaf3ef] text-[#155e4b]"
                    : "border border-[#9a6700]/25 bg-[#fef8e7] text-[#6b4800]"
                }`}
              >
                <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
                {prefsState.message}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={prefsPending}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#155e4b] px-4 text-sm font-semibold text-white transition hover:bg-[#0f493a] disabled:opacity-50"
            >
              {prefsPending ? dict.settings.saving : dict.settings.savePreferences}
            </button>
          </form>
        </SpotlightCard>

        <SpotlightCard className="p-6">
          <div className="flex items-center gap-2 text-[#2b4c7e]">
            <KeyRound aria-hidden="true" className="size-4" />
            <h2 className="text-base font-bold text-[#181816]">{dict.settings.passwordTitle}</h2>
          </div>
          <p className="mt-1 text-xs text-[#5e5b52]">
            {dict.settings.passwordSubtitle}
          </p>

          <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
            <label className="block text-xs font-semibold text-[#181816]">
              {dict.settings.currentPassword}
              <div className="relative mt-1.5">
                <input
                  type={showPasswords ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 pr-11 text-sm text-[#181816] outline-none focus:border-[#2b4c7e]"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  aria-label={showPasswords ? dict.auth.hidePassword : dict.auth.showPassword}
                  className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-[#5e5b52] hover:bg-[#f0eee8]"
                >
                  {showPasswords ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </label>

            <label className="block text-xs font-semibold text-[#181816]">
              {dict.settings.newPassword}
              <input
                type={showPasswords ? "text" : "password"}
                required
                minLength={12}
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className={inputClass}
              />
            </label>

            {newPassword.length > 0 ? (
              <div className="space-y-1">
                <AnimatedProgressBar percent={passwordStrength.percent} color={passwordStrength.color} className="h-1.5" />
                <p className="text-[11px] text-[#5e5b52]">
                  {dict.settings.strengthLabel}{" "}
                  <span className="font-semibold text-[#181816]">{passwordStrength.label}</span>
                </p>
              </div>
            ) : null}

            <label className="block text-xs font-semibold text-[#181816]">
              {dict.settings.confirmNewPassword}
              <input
                type={showPasswords ? "text" : "password"}
                required
                minLength={12}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className={inputClass}
              />
            </label>

            {passwordFeedback ? (
              <p
                role="status"
                className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                  passwordFeedback.ok
                    ? "border border-[#d6e7df] bg-[#eaf3ef] text-[#155e4b]"
                    : "border border-[#b4432c]/25 bg-[#fdf1ee] text-[#b4432c]"
                }`}
              >
                {passwordFeedback.message}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={passwordPending}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#2b4c7e] px-4 text-sm font-semibold text-white transition hover:bg-[#223d66] disabled:opacity-50"
            >
              {passwordPending ? dict.settings.updating : dict.settings.updatePassword}
            </button>
          </form>
        </SpotlightCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <SpotlightCard className="p-6">
          <div className="flex items-center gap-2 text-[#9a6700]">
            <ShieldCheck aria-hidden="true" className="size-4" />
            <h2 className="text-base font-bold text-[#181816]">{dict.settings.sessionsTitle}</h2>
          </div>
          <p className="mt-1 text-xs text-[#5e5b52]">
            {dict.settings.sessionsPrefix}{" "}
            <strong className="font-mono text-[#181816]">{settings.activeSessionsCount}</strong>{" "}
            {settings.activeSessionsCount === 1
              ? dict.settings.activeSessionSingular
              : dict.settings.activeSessionPlural}{" "}
            {dict.settings.sessionsSuffix}
          </p>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={sessionsPending}
              onClick={handleRevokeOthers}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#9a6700]/30 bg-[#fef8e7] px-4 text-xs font-semibold text-[#6b4800] transition hover:bg-[#fcedc4] disabled:opacity-50"
            >
              <LogOut aria-hidden="true" className="size-4" />
              {sessionsPending ? dict.settings.revoking : dict.settings.revokeOthers}
            </button>

            <a
              href="/api/export?format=json"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#d3cec2] bg-[#f7f6f2] px-4 text-xs font-semibold text-[#181816] hover:bg-[#eae6dc]"
            >
              <Download aria-hidden="true" className="size-4" />
              {dict.settings.backupJson}
            </a>

            <a
              href="/api/export?format=csv"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#d3cec2] bg-[#f7f6f2] px-4 text-xs font-semibold text-[#181816] hover:bg-[#eae6dc]"
            >
              <Download aria-hidden="true" className="size-4" />
              {dict.settings.backupCsv}
            </a>
          </div>

          {sessionFeedback ? (
            <p role="status" className="mt-3 rounded-xl border border-[#d6e7df] bg-[#eaf3ef] px-3.5 py-2 text-xs font-medium text-[#155e4b]">
              {sessionFeedback.message}
            </p>
          ) : null}
        </SpotlightCard>

        <SpotlightCard className="p-6">
          <div className="flex items-center gap-2 text-[#155e4b]">
            <Smartphone aria-hidden="true" className="size-4" />
            <h2 className="text-base font-bold text-[#181816]">{dict.settings.appearanceTitle}</h2>
          </div>

          <div className="mt-4">
            <p className="mb-1 text-xs font-semibold text-[#181816]">{dict.settings.languageTitle}</p>
            <p className="mb-2 text-[11px] text-[#5e5b52]">{dict.settings.languageNote}</p>
            <LocalePreferenceSelector />
          </div>

          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold text-[#181816]">{dict.settings.visualTheme}</p>
            <ThemePreferenceSelector />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-3.5">
              <p className="text-[#5e5b52]">{dict.settings.connectivity}</p>
              <p className="mt-1.5 flex items-center gap-2 font-bold text-[#181816]">
                {isOnline ? (
                  <>
                    <Wifi aria-hidden="true" className="size-4 text-[#155e4b]" />
                    {dict.settings.online}
                  </>
                ) : (
                  <>
                    <WifiOff aria-hidden="true" className="size-4 text-[#9a6700]" />
                    {dict.settings.offline}
                  </>
                )}
              </p>
            </div>

            <div className="rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] p-3.5">
              <p className="text-[#5e5b52]">{dict.settings.offlinePending}</p>
              <p className="mt-1.5 font-mono text-sm font-bold text-[#181816]">
                {offlineQueueCount}{" "}
                {offlineQueueCount === 1 ? dict.settings.movementSingular : dict.settings.movementPlural}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {installPrompt ? (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white transition hover:bg-[#0f493a]"
              >
                <Smartphone aria-hidden="true" className="size-4" />
                {dict.settings.installButton}
              </button>
            ) : (
              <p className="rounded-xl border border-[#e5e1d8] bg-[#f7f6f2] px-3.5 py-2.5 text-xs text-[#5e5b52]">
                {dict.settings.installHint}
              </p>
            )}

            {installStatus ? <p className="text-xs font-medium text-[#155e4b]">{installStatus}</p> : null}
          </div>
        </SpotlightCard>
      </div>
    </div>
  );
}

function computePasswordStrength(
  password: string,
  settingsDict: Dictionary["settings"],
): {
  percent: number;
  label: string;
  color: string;
} {
  let score = 0;
  if (password.length >= 12) score += 35;
  else score += Math.min(30, password.length * 2.5);
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 20;
  if (/\d/.test(password)) score += 20;
  if (/[^A-Za-z0-9]/.test(password)) score += 25;

  const percent = Math.min(100, Math.round(score));
  if (percent < 50) return { percent, label: settingsDict.strengthWeak, color: "#b4432c" };
  if (percent < 80) return { percent, label: settingsDict.strengthGood, color: "#9a6700" };
  return { percent, label: settingsDict.strengthStrong, color: "#155e4b" };
}

const inputClass =
  "mt-1.5 min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none transition focus:border-[#155e4b]";
