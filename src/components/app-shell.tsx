"use client";

import { BarChart3, Landmark, LayoutDashboard, Radar, ReceiptText, Settings } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { AuroraBackdrop, RadarEmblem } from "./motion-primitives";
import { PrivacyModeToggle } from "./privacy-mode";
import { QuickCaptureFab } from "./quick-capture-fab";

const NAV_ITEMS = [
  { href: "/app", label: "Resumen", icon: LayoutDashboard },
  { href: "/app/radar", label: "Radar", icon: Radar },
  { href: "/app/analytics", label: "Analítica", icon: BarChart3 },
  { href: "/app/accounts", label: "Cuentas", icon: Landmark },
  { href: "/app/operations", label: "Operaciones", icon: ReceiptText },
] as const;

type AppShellProps = {
  title: string;
  subtitle: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
};

export function AppShell({ title, subtitle, headerRight, children }: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#080b0f] text-zinc-100">
      <AuroraBackdrop />

      <div className="relative mx-auto max-w-5xl px-4 pb-28 pt-5 sm:px-8 sm:pb-14 sm:pt-7">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/app"
              aria-label="Ir al resumen de Radar Financiero"
              className="rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300"
            >
              <RadarEmblem />
            </Link>
            <div className="min-w-0">
              <p className="truncate text-xs uppercase tracking-[0.16em] text-zinc-400">{subtitle}</p>
              <h1 className="truncate text-xl font-semibold tracking-tight text-white sm:text-2xl">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <nav
              aria-label="Navegación principal"
              className="hidden items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.04] p-1 backdrop-blur-md sm:flex"
            >
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                const active = isRouteActive(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`relative inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 ${
                      active ? "text-emerald-950" : "text-zinc-300 hover:text-white"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="desktop-nav-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.35)]"
                      />
                    ) : null}
                    <Icon aria-hidden="true" className="relative z-10 size-3.5" />
                    <span className="relative z-10">{label}</span>
                  </Link>
                );
              })}
            </nav>

            <PrivacyModeToggle />
            <Link
              href="/app/settings"
              aria-label="Ajustes y seguridad"
              title="Ajustes y seguridad"
              aria-current={pathname.startsWith("/app/settings") ? "page" : undefined}
              className={`grid size-10 place-items-center rounded-xl border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 ${
                pathname.startsWith("/app/settings")
                  ? "border-emerald-400/45 bg-emerald-400/20 text-emerald-200"
                  : "border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white"
              }`}
            >
              <Settings aria-hidden="true" className="size-4" />
            </Link>
            {headerRight}
          </div>
        </header>

        <main>{children}</main>
      </div>

      <QuickCaptureFab />

      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b1016]/90 px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl sm:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isRouteActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className="relative flex min-h-12 flex-col items-center justify-center rounded-2xl px-1 text-[11px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
              >
                {active ? (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: "spring", stiffness: 440, damping: 32 }}
                    className="absolute inset-0 rounded-2xl border border-emerald-400/30 bg-emerald-400/14"
                  />
                ) : null}
                <motion.span
                  whileTap={{ scale: 0.88 }}
                  className={`relative z-10 flex flex-col items-center gap-1 ${
                    active ? "text-emerald-300" : "text-zinc-400"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-4" />
                  <span>{label}</span>
                </motion.span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(`${href}/`);
}
