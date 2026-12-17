"use client";

import {
  ArrowLeftRight,
  BarChart3,
  Camera,
  CreditCard,
  Flame,
  LayoutGrid,
  Layers,
  Plus,
  Repeat2,
  Settings,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { InAppTutorialsButton } from "./in-app-tutorials-modal";
import { RadarEmblem } from "./motion-primitives";
import { PrivacyModeToggle } from "./privacy-mode";
import { OPEN_QUICK_CAPTURE_EVENT, QuickCaptureFab } from "./quick-capture-fab";
import { ThemeToggle } from "./theme-mode";

const DESKTOP_NAV_ITEMS = [
  { href: "/app", label: "Resumen", hint: "Efectivo, deuda y consumo", icon: LayoutGrid },
  { href: "/app/accounts", label: "Cartera", hint: "Bancos, tarjetas, MSI y fijos", icon: Wallet },
  { href: "/app/operations", label: "Actividad", hint: "Movimientos, tickets y hormiga", icon: ArrowLeftRight },
  { href: "/app/analytics", label: "Análisis", hint: "Gráficas, metas y simulador", icon: BarChart3 },
] as const;

type AppShellProps = {
  title: string;
  subtitle: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
};

export function AppShell({ title, subtitle, headerRight, children }: AppShellProps) {
  const pathname = usePathname();
  const [actionsOpen, setActionsOpen] = useState(false);

  const settingsActive = pathname.startsWith("/app/settings");

  useEffect(() => {
    if (!actionsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActionsOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [actionsOpen]);

  function openQuickCaptureFromSheet() {
    setActionsOpen(false);
    window.dispatchEvent(new Event(OPEN_QUICK_CAPTURE_EVENT));
  }

  return (
    <div className="min-h-dvh overflow-x-clip bg-[#f7f6f2] text-[#181816]">
      <div className="mx-auto flex min-h-dvh max-w-[1380px]">
        {/* Minimalist 4-Section Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-[#e5e1d8] bg-white px-4 py-6 lg:sticky lg:top-0 lg:flex lg:h-screen">
          <Link
            href="/app"
            className="flex items-center gap-2.5 rounded-xl px-2 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b]"
          >
            <RadarEmblem size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-[#181816]">Radar Financiero</p>
              <p className="truncate text-[11px] text-[#5e5b52]">Finanzas personales</p>
            </div>
          </Link>

          <Link
            href="/app/operations"
            className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#155e4b] px-3.5 text-sm font-semibold text-white transition hover:bg-[#0f493a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b]"
          >
            <Plus aria-hidden="true" className="size-4" />
            Nuevo gasto
          </Link>

          <nav aria-label="Navegación principal" className="mt-6 flex-1 space-y-1.5">
            {DESKTOP_NAV_ITEMS.map(({ href, label, hint, icon: Icon }) => {
              const active = isRouteActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex items-start gap-3 rounded-xl px-3 py-2.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b] ${
                    active
                      ? "text-[#155e4b]"
                      : "text-[#5e5b52] hover:bg-[#f7f6f2] hover:text-[#181816]"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="desktop-nav-active-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-xl bg-[#eaf3ef]"
                    />
                  ) : null}
                  <Icon aria-hidden="true" className="relative z-10 mt-0.5 size-4 shrink-0" />
                  <div className="relative z-10 min-w-0">
                    <p className={`text-sm leading-tight ${active ? "font-bold text-[#155e4b]" : "font-semibold text-[#181816]"}`}>
                      {label}
                    </p>
                    <p className={`mt-0.5 truncate text-[11px] ${active ? "text-[#2c5347]" : "text-[#858074]"}`}>
                      {hint}
                    </p>
                  </div>
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 space-y-1 border-t border-[#e5e1d8] pt-4">
            <Link
              href="/app/settings"
              aria-current={settingsActive ? "page" : undefined}
              className={`flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b] ${
                settingsActive
                  ? "bg-[#eaf3ef] font-semibold text-[#155e4b]"
                  : "text-[#5e5b52] hover:bg-[#f7f6f2] hover:text-[#181816]"
              }`}
            >
              <Settings aria-hidden="true" className="size-4 shrink-0" />
              <span>Ajustes</span>
            </Link>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-[#e5e1d8] bg-[#f7f6f2]/95 pb-3 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md sm:px-8 sm:py-3.5">
            <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <Link href="/app" aria-label="Ir al resumen" className="lg:hidden">
                  <RadarEmblem size="sm" />
                </Link>
                <div className="min-w-0">
                  <h1 className="truncate text-base font-bold tracking-tight text-[#181816] sm:text-xl">
                    {title}
                  </h1>
                  <p className="hidden truncate text-xs text-[#5e5b52] sm:block">{subtitle}</p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <InAppTutorialsButton pathname={pathname} />
                <ThemeToggle compact />
                <PrivacyModeToggle />
                <Link
                  href="/app/settings"
                  aria-label="Ajustes y cuenta"
                  className={`grid size-9 place-items-center rounded-lg border transition lg:hidden ${
                    settingsActive
                      ? "border-[#155e4b] bg-[#eaf3ef] text-[#155e4b]"
                      : "border-[#e5e1d8] bg-white text-[#5e5b52] hover:text-[#181816]"
                  }`}
                >
                  <Settings aria-hidden="true" className="size-4" />
                </Link>
                <div className="hidden lg:block">{headerRight}</div>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-5xl flex-1 pb-28 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-4 sm:px-8 sm:pb-12 sm:pt-7">
            {children}
          </main>
        </div>
      </div>

      {/* Quick Capture Dialog (floating FAB visible on desktop; triggered by central + on mobile) */}
      <QuickCaptureFab />

      {/* Mobile Bottom Sheet: Quick Actions (+) */}
      <AnimatePresence>
        {actionsOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActionsOpen(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#181816]/45 backdrop-blur-[2px] lg:hidden"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Registrar movimiento"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-lg rounded-t-3xl border-t border-[#e5e1d8] bg-white px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl"
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#d3cec2]" />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#181816]">¿Qué quieres registrar?</h2>
                  <button
                    type="button"
                    onClick={() => setActionsOpen(false)}
                    aria-label="Cerrar"
                    className="grid size-8 place-items-center rounded-lg text-[#5e5b52] hover:bg-[#f0eee8]"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={openQuickCaptureFromSheet}
                  className="flex min-h-14 w-full items-center gap-3.5 rounded-2xl bg-[#155e4b] px-4 text-left text-white transition hover:bg-[#0f493a]"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/15">
                    <Zap aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">Gasto rápido en 2 segundos</p>
                    <p className="text-[11px] text-white/80">Escribe &ldquo;Gasolina 850&rdquo; o &ldquo;Agua 250&rdquo; y listo</p>
                  </div>
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/app/operations?tab=ticket"
                    onClick={() => setActionsOpen(false)}
                    className="flex flex-col gap-2 rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-3.5 transition hover:border-[#155e4b]/40"
                  >
                    <span className="grid size-9 place-items-center rounded-xl bg-[#eaf3ef] text-[#155e4b]">
                      <Camera aria-hidden="true" className="size-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#181816]">Escanear ticket</p>
                      <p className="text-[11px] text-[#5e5b52]">Foto de súper, gas o CFE</p>
                    </div>
                  </Link>

                  <Link
                    href="/app/operations?view=ant"
                    onClick={() => setActionsOpen(false)}
                    className="flex flex-col gap-2 rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-3.5 transition hover:border-[#9a6700]/40"
                  >
                    <span className="grid size-9 place-items-center rounded-xl bg-[#fef8e7] text-[#9a6700]">
                      <Flame aria-hidden="true" className="size-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#181816]">Gasto hormiga</p>
                      <p className="text-[11px] text-[#5e5b52]">20 gastos diarios MX</p>
                    </div>
                  </Link>

                  <Link
                    href="/app/operations?tab=msi"
                    onClick={() => setActionsOpen(false)}
                    className="flex flex-col gap-2 rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-3.5 transition hover:border-[#2b4c7e]/40"
                  >
                    <span className="grid size-9 place-items-center rounded-xl bg-[#eef3fa] text-[#2b4c7e]">
                      <Layers aria-hidden="true" className="size-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#181816]">Compra a MSI</p>
                      <p className="text-[11px] text-[#5e5b52]">Amazon, ML, Liverpool…</p>
                    </div>
                  </Link>

                  <Link
                    href="/app/operations?tab=payment"
                    onClick={() => setActionsOpen(false)}
                    className="flex flex-col gap-2 rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-3.5 transition hover:border-[#9a6700]/40"
                  >
                    <span className="grid size-9 place-items-center rounded-xl bg-[#fef8e7] text-[#9a6700]">
                      <CreditCard aria-hidden="true" className="size-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#181816]">Pagar tarjeta</p>
                      <p className="text-[11px] text-[#5e5b52]">Abona deuda y cuotas MSI</p>
                    </div>
                  </Link>

                  <Link
                    href="/app/operations?tab=transfer"
                    onClick={() => setActionsOpen(false)}
                    className="col-span-2 flex items-center gap-3 rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] px-3.5 py-3 transition hover:border-[#2b4c7e]/40"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#eef3fa] text-[#2b4c7e]">
                      <Repeat2 aria-hidden="true" className="size-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#181816]">Transferencia entre tus cuentas</p>
                      <p className="text-[11px] text-[#5e5b52]">Mueve saldo sin alterar tu consumo</p>
                    </div>
                  </Link>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Direct 4-Destination + Central Plus Mobile Bottom Bar (no hidden "More" drawer) */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e5e1d8] bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 items-center gap-1">
          <MobileNavTab href="/app" label="Resumen" icon={LayoutGrid} active={isRouteActive(pathname, "/app")} />
          <MobileNavTab
            href="/app/accounts"
            label="Cartera"
            icon={Wallet}
            active={isRouteActive(pathname, "/app/accounts")}
          />

          <motion.button
            type="button"
            whileTap={{ scale: 0.91 }}
            onClick={() => setActionsOpen((prev) => !prev)}
            aria-label="Registrar movimiento"
            aria-expanded={actionsOpen}
            className="mx-auto -mt-5 grid size-13 place-items-center rounded-2xl bg-[#155e4b] text-white shadow-lg shadow-[#155e4b]/30"
          >
            <motion.span
              animate={{ rotate: actionsOpen ? 45 : 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 26 }}
            >
              <Plus aria-hidden="true" className="size-6 stroke-[2.5]" />
            </motion.span>
          </motion.button>

          <MobileNavTab
            href="/app/operations"
            label="Actividad"
            icon={ArrowLeftRight}
            active={isRouteActive(pathname, "/app/operations")}
          />
          <MobileNavTab
            href="/app/analytics"
            label="Análisis"
            icon={BarChart3}
            active={isRouteActive(pathname, "/app/analytics")}
          />
        </div>
      </nav>
    </div>
  );
}

function MobileNavTab({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: typeof LayoutGrid;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b] ${
        active ? "font-semibold text-[#155e4b]" : "text-[#5e5b52] hover:text-[#181816]"
      }`}
    >
      {active ? (
        <motion.span
          layoutId="mobile-nav-active-pill"
          transition={{ type: "spring", stiffness: 440, damping: 34 }}
          className="absolute inset-0 rounded-xl bg-[#eaf3ef]"
        />
      ) : null}
      <Icon aria-hidden="true" className="relative z-10 size-4" />
      <span className="relative z-10 truncate">{label}</span>
    </Link>
  );
}

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/app") return pathname === "/app";
  if (href === "/app/accounts" && pathname.startsWith("/app/radar")) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}
