"use client";

import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState, useTransition } from "react";

import { RadarEmblem } from "@/components/motion-primitives";
import { authClient } from "@/lib/auth-client";

export function LoginForm({ signUpEnabled = false }: { signUpEnabled?: boolean }) {
  const router = useRouter();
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
        setError("No fue posible iniciar sesión con esas credenciales.");
        return;
      }

      router.replace("/app");
      router.refresh();
    });
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="w-full rounded-[2rem] border border-white/10 bg-white/[0.045] p-6 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-8"
    >
      <div className="flex items-center justify-between gap-4">
        <RadarEmblem size="lg" />
        {signUpEnabled ? (
          <div className="inline-flex rounded-xl border border-white/10 bg-black/30 p-1 text-xs font-semibold">
            <span className="rounded-lg bg-emerald-400 px-3 py-1.5 text-emerald-950">
              Entrar
            </span>
            <Link
              href="/register"
              className="rounded-lg px-3 py-1.5 text-zinc-400 transition hover:text-white"
            >
              Registro
            </Link>
          </div>
        ) : null}
      </div>

      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
        Acceso privado
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">Abre tu radar</h1>
      <p className="mt-2 text-sm leading-6 text-zinc-300">
        Tu sesión protege cuentas, operaciones y análisis personales.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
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
          <div className="relative mt-2">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              minLength={12}
              disabled={isPending}
              className="min-h-12 w-full rounded-xl border border-white/10 bg-black/25 px-4 pr-12 text-base text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/15 disabled:opacity-60"
            />
            <button
              type="button"
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              {showPassword ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {error ? (
            <motion.p
              role="alert"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: [0, -4, 4, -2, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-3.5 py-2.5 text-sm leading-5 text-amber-200"
            >
              {error}
            </motion.p>
          ) : null}
        </AnimatePresence>

        <motion.button
          type="submit"
          disabled={isPending}
          whileHover={{ scale: isPending ? 1 : 1.015 }}
          whileTap={{ scale: isPending ? 1 : 0.97 }}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 shadow-[0_0_24px_rgba(52,211,153,0.25)] transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 disabled:cursor-wait disabled:opacity-60"
        >
          <LockKeyhole aria-hidden="true" className="size-4" />
          {isPending ? "Verificando…" : "Entrar"}
        </motion.button>

        {signUpEnabled ? (
          <p className="pt-1 text-center text-xs text-zinc-400">
            ¿Primera vez aquí?{" "}
            <Link href="/register" className="font-semibold text-emerald-300 underline-offset-4 hover:underline">
              Crear cuenta gratis
            </Link>
          </p>
        ) : null}
      </form>
    </motion.section>
  );
}
