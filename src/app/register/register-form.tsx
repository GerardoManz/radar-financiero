"use client";

import { Eye, EyeOff, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState, useTransition } from "react";

import { LocaleToggle, useLocale } from "@/components/locale-provider";
import { AnimatedProgressBar, RadarEmblem } from "@/components/motion-primitives";
import { ThemeToggle } from "@/components/theme-mode";
import type { Dictionary } from "@/i18n/dictionaries";
import { authClient } from "@/lib/auth-client";

function evaluatePasswordStrength(
  password: string,
  authDict: Dictionary["auth"],
): {
  score: number;
  label: string;
  color: string;
} {
  if (!password) return { score: 0, label: authDict.strengthEmpty, color: "#d3cec2" };

  let points = 0;
  if (password.length >= 12) points += 40;
  else points += Math.min(30, password.length * 2);
  if (/[A-Z]/.test(password)) points += 20;
  if (/[0-9]/.test(password)) points += 20;
  if (/[^A-Za-z0-9]/.test(password)) points += 20;

  if (password.length < 12) {
    return {
      score: Math.min(points, 45),
      label: `${authDict.strengthRemainingPrefix} ${12 - password.length} ${authDict.strengthRemainingSuffix}`,
      color: "#9a6700",
    };
  }
  if (points >= 90) return { score: 100, label: authDict.strengthStrong, color: "#155e4b" };
  if (points >= 70) return { score: 75, label: authDict.strengthSolid, color: "#2b4c7e" };
  return { score: 55, label: authDict.strengthAcceptable, color: "#9a6700" };
}

export function RegisterForm({ signUpEnabled }: { signUpEnabled: boolean }) {
  const router = useRouter();
  const { dict } = useLocale();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const strength = useMemo(
    () => evaluatePasswordStrength(password, dict.auth),
    [password, dict.auth],
  );
  const passwordsMatch = confirmPassword.length === 0 || password === confirmPassword;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError(dict.auth.nameMinError);
      return;
    }
    if (password.length < 12) {
      setError(dict.auth.passwordMinError);
      return;
    }
    if (password !== confirmPassword) {
      setError(dict.auth.passwordsMismatch);
      return;
    }

    startTransition(async () => {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      if (result.error) {
        setError(result.error.message || dict.auth.registerFallbackError);
        return;
      }

      router.replace("/app");
      router.refresh();
    });
  }

  return (
    <section className="w-full rounded-2xl border border-[#e5e1d8] bg-white p-6 shadow-[0_2px_12px_rgba(24,24,22,0.05)] sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5">
          <RadarEmblem size="sm" />
          <span className="text-sm font-bold tracking-tight text-[#181816]">Radar Financiero</span>
        </Link>
        <div className="flex items-center gap-2">
          <LocaleToggle compact />
          <ThemeToggle compact />
          <Link href="/login" className="text-xs font-medium text-[#5e5b52] hover:text-[#181816]">
            {dict.home.alreadyHaveAccount}
          </Link>
        </div>
      </div>

      <h1 className="mt-6 text-2xl font-bold tracking-tight text-[#181816]">{dict.auth.registerTitle}</h1>
      <p className="mt-1.5 text-sm text-[#5e5b52]">
        {dict.auth.registerSubtitle}
      </p>

      {!signUpEnabled ? (
        <div className="mt-6 rounded-xl border border-[#9a6700]/25 bg-[#fef8e7] p-4 text-sm text-[#6b4800]">
          <p className="flex items-center gap-2 font-semibold">
            <ShieldAlert aria-hidden="true" className="size-4" />
            {dict.auth.signUpClosedTitle}
          </p>
          <p className="mt-1.5 text-xs leading-5">
            {dict.auth.signUpClosedDesc}
          </p>
          <Link
            href="/login"
            className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-[#155e4b] px-4 text-xs font-semibold text-white hover:bg-[#0f493a]"
          >
            {dict.auth.goToLogin}
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-[#181816]">
            {dict.auth.nameLabel}
            <input
              name="name"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={dict.auth.namePlaceholder}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none transition placeholder:text-[#858074] focus:border-[#155e4b] focus:ring-2 focus:ring-[#155e4b]/15"
            />
          </label>

          <label className="block text-sm font-medium text-[#181816]">
            {dict.auth.emailLabel}
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={dict.auth.emailPlaceholder}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none transition placeholder:text-[#858074] focus:border-[#155e4b] focus:ring-2 focus:ring-[#155e4b]/15"
            />
          </label>

          <label className="block text-sm font-medium text-[#181816]">
            {dict.auth.passwordLabel}
            <div className="relative mt-1.5">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={12}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={dict.auth.passwordPlaceholder}
                className="min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 pr-11 text-sm text-[#181816] outline-none transition placeholder:text-[#858074] focus:border-[#155e4b] focus:ring-2 focus:ring-[#155e4b]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? dict.auth.hidePassword : dict.auth.showPassword}
                className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-[#5e5b52] hover:bg-[#f0eee8] hover:text-[#181816]"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </label>

          {password.length > 0 ? (
            <div className="space-y-1">
              <AnimatedProgressBar percent={strength.score} color={strength.color} className="h-1.5" />
              <p className="text-xs text-[#5e5b52]">{strength.label}</p>
            </div>
          ) : null}

          <label className="block text-sm font-medium text-[#181816]">
            {dict.auth.confirmPasswordLabel}
            <input
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              required
              minLength={12}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder={dict.auth.confirmPasswordPlaceholder}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[#d3cec2] bg-white px-3.5 text-sm text-[#181816] outline-none transition placeholder:text-[#858074] focus:border-[#155e4b] focus:ring-2 focus:ring-[#155e4b]/15"
            />
            {!passwordsMatch ? (
              <span className="mt-1 block text-xs text-[#b4432c]">{dict.auth.passwordsMismatch}</span>
            ) : null}
          </label>

          {error ? (
            <p role="alert" className="rounded-xl border border-[#b4432c]/25 bg-[#fdf1ee] px-3.5 py-2.5 text-xs font-medium text-[#b4432c]">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isPending || !passwordsMatch}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#155e4b] px-4 text-sm font-semibold text-white transition hover:bg-[#0f493a] disabled:opacity-60"
          >
            {isPending ? dict.auth.registerSubmitting : dict.auth.registerSubmit}
          </button>
        </form>
      )}
    </section>
  );
}
