"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

export type ThemePreference = "light" | "dark" | "system";

const THEME_STORAGE_KEY = "radar-theme-preference";
export const THEME_EVENT_NAME = "radar-theme-change";

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  window.addEventListener("storage", callback);
  window.addEventListener(THEME_EVENT_NAME, callback);
  media.addEventListener("change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(THEME_EVENT_NAME, callback);
    media.removeEventListener("change", callback);
  };
}

function readPreferenceSnapshot(): ThemePreference {
  if (typeof window === "undefined") return "light";
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "dark" || raw === "light" || raw === "system") return raw;
    return "light";
  } catch {
    return "light";
  }
}

function resolveEffectiveTheme(preference: ThemePreference): "light" | "dark" {
  if (preference === "dark") return "dark";
  if (preference === "light") return "light";
  if (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

export function setThemePreference(next: ThemePreference): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage restrictions
  }
  const effective = resolveEffectiveTheme(next);
  document.documentElement.dataset.theme = effective;
  window.dispatchEvent(new Event(THEME_EVENT_NAME));
}

export function useThemePreference(): {
  preference: ThemePreference;
  effectiveTheme: "light" | "dark";
  setPreference: (next: ThemePreference) => void;
} {
  const preference = useSyncExternalStore(
    subscribeTheme,
    readPreferenceSnapshot,
    () => "light" as ThemePreference,
  );
  const effectiveTheme = resolveEffectiveTheme(preference);
  return { preference, effectiveTheme, setPreference: setThemePreference };
}

export function ThemeSync() {
  const { effectiveTheme } = useThemePreference();

  useEffect(() => {
    document.documentElement.dataset.theme = effectiveTheme;
    const color = effectiveTheme === "dark" ? "#141413" : "#f7f6f2";
    const metas = document.querySelectorAll('meta[name="theme-color"]');
    metas.forEach((meta) => meta.setAttribute("content", color));
  }, [effectiveTheme]);

  return null;
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { effectiveTheme, setPreference } = useThemePreference();
  const isDark = effectiveTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setPreference(isDark ? "light" : "dark")}
      aria-label={isDark ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
      title={isDark ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
      className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-[#e5e1d8] bg-white text-xs font-medium text-[#5e5b52] transition hover:border-[#d3cec2] hover:text-[#181816] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b] ${
        compact ? "size-9 px-0" : "px-3"
      }`}
    >
      {isDark ? (
        <Sun aria-hidden="true" className="size-4 text-[#e0a83e]" />
      ) : (
        <Moon aria-hidden="true" className="size-4" />
      )}
      {!compact ? <span className="hidden md:inline">{isDark ? "Claro" : "Oscuro"}</span> : null}
    </button>
  );
}

export function ThemePreferenceSelector() {
  const { preference, setPreference } = useThemePreference();

  const options: Array<{ key: ThemePreference; label: string; icon: typeof Sun }> = [
    { key: "light", label: "Claro", icon: Sun },
    { key: "dark", label: "Oscuro", icon: Moon },
    { key: "system", label: "Automático", icon: Monitor },
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map(({ key, label, icon: Icon }) => {
        const active = preference === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => setPreference(key)}
            aria-pressed={active}
            className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold transition ${
              active
                ? "border-[#155e4b] bg-[#eaf3ef] text-[#155e4b]"
                : "border-[#e5e1d8] bg-[#f7f6f2] text-[#5e5b52] hover:text-[#181816]"
            }`}
          >
            <Icon aria-hidden="true" className="size-4" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
