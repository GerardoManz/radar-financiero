"use client";

import { LockKeyhole, Radar } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useState, useTransition } from "react";

import { authClient } from "@/lib/auth-client";

export function LoginForm() {
  const router = useRouter();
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
        setError("No fue posible iniciar sesión con esas credenciales.");
        return;
      }

      router.replace("/app");
      router.refresh();
    });
  }

  return (
    <section className="w-full max-w-sm rounded-[2rem] border border-white/10 bg-white/[0.045] p-6 shadow-2xl shadow-black/30 sm:p-8">
      <span className="grid size-11 place-items-center rounded-2xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
        <Radar aria-hidden="true" className="size-5" />
      </span>
      <p className="mt-7 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
        Acceso privado
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">Abre tu radar</h1>
      <p className="mt-3 text-sm leading-6 text-zinc-300">
        Tu sesión protege cuentas, operaciones y análisis personales.
      </p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-5">
        <div>
          <label htmlFor="email" className="text-sm font-medium text-zinc-200">Correo</label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            disabled={isPending}
            className="mt-2 min-h-12 w-full rounded-xl border border-white/10 bg-black/25 px-4 text-base text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/15 disabled:opacity-60"
            placeholder="tu@correo.com"
          />
        </div>
        <div>
          <label htmlFor="password" className="text-sm font-medium text-zinc-200">Contraseña</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            minLength={12}
            disabled={isPending}
            className="mt-2 min-h-12 w-full rounded-xl border border-white/10 bg-black/25 px-4 text-base text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/15 disabled:opacity-60"
          />
        </div>

        {error ? <p role="alert" className="text-sm leading-6 text-amber-200">{error}</p> : null}

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 disabled:cursor-wait disabled:opacity-60"
        >
          <LockKeyhole aria-hidden="true" className="size-4" />
          {isPending ? "Verificando…" : "Entrar"}
        </button>
      </form>
    </section>
  );
}
