"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState, useTransition } from "react";

import { LocaleToggle, useLocale } from "@/components/locale-provider";
import { RadarEmblem } from "@/components/motion-primitives";
import { ThemeToggle } from "@/components/theme-mode";
import { authClient } from "@/lib/auth-client";

export function LoginForm({ signUpEnabled = false }: { signUpEnabled?: boolean }) {
  const router = useRouter();
  const { dict } = useLocale();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    startTransition(async () => {
      const result = await authClient.signIn.email({ email, password, rememberMe: true });

      if (result.error) {
        setError(dict.auth.loginError);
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
          <Link href="/" className="text-xs font-medium text-[#5e5b52] hover:text-[#181816]">
            {dict.common.back}
          </Link>
        </div>
      </div>

      <h1 className="mt-6 text-2xl font-bold tracking-tight text-[#181816]">{dict.auth.loginTitle}</h1>
      <p className="mt-1.5 text-sm text-[#5e5b52]">
        {dict.auth.loginSubtitle}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm font-medium text-[#181816]">
          {dict.auth.emailLabel}
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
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
              autoComplete="current-password"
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

        {error ? (
          <p role="alert" className="rounded-xl border border-[#b4432c]/25 bg-[#fdf1ee] px-3.5 py-2.5 text-xs font-medium text-[#b4432c]">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#155e4b] px-4 text-sm font-semibold text-white transition hover:bg-[#0f493a] disabled:opacity-60"
        >
          {isPending ? dict.auth.loginSubmitting : dict.auth.loginSubmit}
        </button>
      </form>

      {signUpEnabled ? (
        <p className="mt-6 border-t border-[#e5e1d8] pt-5 text-center text-sm text-[#5e5b52]">
          {dict.auth.noAccount}{" "}
          <Link href="/register" className="font-semibold text-[#155e4b] hover:underline">
            {dict.auth.createHere}
          </Link>
        </p>
      ) : null}
    </section>
  );
}
