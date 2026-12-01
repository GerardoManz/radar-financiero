import { CreditCard, Landmark, Radar, ReceiptText, Repeat2 } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { getPrivateOverview } from "@/data/private-overview";
import { requireCurrentUser } from "@/data/session";

import { SignOutButton } from "./sign-out-button";

async function PrivateDashboard() {
  const user = await requireCurrentUser();
  const overview = await getPrivateOverview(user.id);
  const metrics = [
    { label: "Cuentas", value: overview.accounts, icon: Landmark },
    { label: "Operaciones", value: overview.operations, icon: ReceiptText },
    { label: "Suscripciones", value: overview.activeSubscriptions, icon: Repeat2 },
    { label: "Cuotas abiertas", value: overview.openInstallments, icon: CreditCard },
  ];

  return (
    <main className="min-h-screen bg-[#080b0f] px-5 py-7 text-zinc-100 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
              <Radar aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold text-white">Radar Financiero</p>
              <p className="truncate text-xs text-zinc-400">{user.email}</p>
            </div>
          </div>
          <SignOutButton />
        </header>

        <section className="py-10">
          <p className="text-sm font-medium text-emerald-300">Resumen privado</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-white sm:text-5xl">
            Hola, {user.name}.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-zinc-300 sm:text-base">
            La sesión ya está aislada por propietario. La captura financiera se habilitará por módulos verificables.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {metrics.map(({ label, value, icon: Icon }) => (
              <article key={label} className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                <Icon aria-hidden="true" className="size-4 text-emerald-300" />
                <p className="mt-5 text-2xl font-semibold tabular-nums text-white">{value}</p>
                <p className="mt-1 text-xs leading-5 text-zinc-400">{label}</p>
              </article>
            ))}
          </div>
          <Link href="/app/accounts" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.08] px-5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300">
            Administrar cuentas
          </Link>
          <Link href="/app/operations" className="mt-3 inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-400 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 sm:ml-3 sm:mt-6">
            Registrar operación
          </Link>
        </section>
      </div>
    </main>
  );
}

export default function AppPage() {
  return (
    <Suspense fallback={<PrivateLoading />}>
      <PrivateDashboard />
    </Suspense>
  );
}

function PrivateLoading() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#080b0f] px-5 text-zinc-100">
      <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-zinc-300">
        <Radar aria-hidden="true" className="size-5 animate-pulse text-emerald-300" />
        Abriendo tu radar…
      </div>
    </main>
  );
}
