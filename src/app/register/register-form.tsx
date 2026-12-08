"use client";

import { ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, ShieldAlert, UserPlus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState, useTransition } from "react";

import { AnimatedProgressBar, RadarEmblem } from "@/components/motion-primitives";
import { authClient } from "@/lib/auth-client";

function evaluatePasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  if (!password) return { score: 0, label: "Mínimo 12 caracteres", color: "#52525b" };

  let points = 0;
  if (password.length >= 12) points += 40;
  else points += Math.min(30, password.length * 2);
  if (/[A-Z]/.test(password)) points += 20;
  if (/[0-9]/.test(password)) points += 20;
  if (/[^A-Za-z0-9]/.test(password)) points += 20;

  if (password.length < 12) return { score: Math.min(points, 45), label: `Faltan ${12 - password.length} caracteres`, color: "#f59e0b" };
  if (points >= 90) return { score: 100, label: "Contraseña robusta", color: "#34d399" };
  if (points >= 70) return { score: 75, label: "Contraseña sólida", color: "#38bdf8" };
  return { score: 55, label: "Aceptable (agrega números o símbolos)", color: "#fbbf24" };
}

export function RegisterForm({ signUpEnabled }: { signUpEnabled: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);
  const passwordsMatch = confirmPassword.length === 0 || password === confirmPassword;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setError("Escribe tu nombre (al menos 2 caracteres).");
      return;
    }
    if (password.length < 12) {
      setError("La contraseña debe tener al menos 12 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    startTransition(async () => {
      const result = await authClient.signUp.email({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });

      if (result.error) {
        setError(
          result.error.message?.toLowerCase().includes("exist")
            ? "Ya existe una cuenta registrada con ese correo."
            : "No fue posible crear la cuenta. Verifica tus datos o intenta más tarde.",
        );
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
        <div className="inline-flex rounded-xl border border-white/10 bg-black/30 p-1 text-xs font-semibold">
          <Link
            href="/login"
            className="rounded-lg px-3 py-1.5 text-zinc-400 transition hover:text-white"
          >
            Entrar
          </Link>
          <span className="rounded-lg bg-emerald-400 px-3 py-1.5 text-emerald-950">
            Registro
          </span>
        </div>
      </div>

      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
        Espacio privado por propietario
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">Crea tu cuenta</h1>
      <p className="mt-2 text-sm leading-6 text-zinc-300">
        Tus cuentas, suscripciones, MSI, metas y analítica quedan 100% aislados bajo tu sesión.
      </p>

      {!signUpEnabled ? (
        <div className="mt-6 space-y-4 rounded-2xl border border-amber-400/25 bg-amber-400/[0.07] p-5">
          <div className="flex items-center gap-2 text-amber-200">
            <ShieldAlert aria-hidden="true" className="size-5 shrink-0" />
            <p className="text-sm font-semibold">Registro público deshabilitado</p>
          </div>
          <p className="text-sm leading-6 text-zinc-300">
            Esta instancia mantiene el alta abierta cerrada por política de seguridad (`ALLOW_SIGN_UP`). Si ya tienes cuenta, inicia sesión.
          </p>
          <Link
            href="/login"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300"
          >
            Ir a iniciar sesión
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="name" className="text-sm font-medium text-zinc-200">Nombre</label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
              disabled={isPending}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Tu nombre"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="email" className="text-sm font-medium text-zinc-200">Correo electrónico</label>
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              disabled={isPending}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="tu@correo.com"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="password" className="text-sm font-medium text-zinc-200">Contraseña (mín. 12 caracteres)</label>
            <div className="relative mt-2">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                disabled={isPending}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Al menos 12 caracteres"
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
            <div className="mt-2.5 space-y-1.5">
              <AnimatedProgressBar percent={strength.score} color={strength.color} className="h-1.5" />
              <p className="text-xs text-zinc-400">{strength.label}</p>
            </div>
          </div>

          <div>
            <label htmlFor="confirmPassword" className="text-sm font-medium text-zinc-200">Confirmar contraseña</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              disabled={isPending}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Repite tu contraseña"
              className={inputClass}
            />
            {!passwordsMatch ? (
              <p className="mt-1.5 text-xs text-amber-200">Las contraseñas todavía no coinciden.</p>
            ) : confirmPassword.length >= 12 ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-300">
                <CheckCircle2 aria-hidden="true" className="size-3.5" />
                Las contraseñas coinciden
              </p>
            ) : null}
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
            disabled={isPending || !passwordsMatch}
            whileHover={{ scale: isPending ? 1 : 1.015 }}
            whileTap={{ scale: isPending ? 1 : 0.97 }}
            className="mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 shadow-[0_0_24px_rgba(52,211,153,0.25)] transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <UserPlus aria-hidden="true" className="size-4" />
            {isPending ? "Creando cuenta…" : "Crear cuenta y entrar"}
          </motion.button>

          <p className="pt-2 text-center text-xs text-zinc-400">
            ¿Ya tienes cuenta?{" "}
            <Link href="/login" className="font-semibold text-emerald-300 underline-offset-4 hover:underline">
              Iniciar sesión
            </Link>
          </p>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
            <LockKeyhole aria-hidden="true" className="size-3" />
            Sesión segura con Better Auth · Sin datos bancarios sensibles
          </p>
        </form>
      )}
    </motion.section>
  );
}

const inputClass = "mt-2 min-h-12 w-full rounded-xl border border-white/10 bg-black/25 px-4 text-base text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/15 disabled:opacity-60";
