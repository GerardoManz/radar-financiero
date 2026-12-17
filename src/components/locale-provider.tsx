"use client";

import { Languages } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

import {
  type AppLocale,
  DEFAULT_LOCALE,
  type Dictionary,
  getDictionary,
  LOCALE_COOKIE_NAME,
  resolveAppLocale,
} from "@/i18n/dictionaries";

const STORAGE_KEY = "radar-financiero-locale";
const LOCALE_EVENT = "radar-locale-change";

function readClientLocale(): AppLocale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) return resolveAppLocale(stored);
  } catch {
    // Ignore storage restriction
  }
  try {
    const match = document.cookie
      .split("; ")
      .find((entry) => entry.startsWith(`${LOCALE_COOKIE_NAME}=`));
    if (match) return resolveAppLocale(decodeURIComponent(match.split("=")[1] ?? ""));
  } catch {
    // Ignore cookie restriction
  }
  return DEFAULT_LOCALE;
}

function writeClientLocale(next: AppLocale) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage restriction
  }
  try {
    document.cookie = `${LOCALE_COOKIE_NAME}=${encodeURIComponent(next)}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // Ignore cookie restriction
  }
  document.documentElement.lang = next;
  window.dispatchEvent(new Event(LOCALE_EVENT));
}

function subscribeLocale(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === STORAGE_KEY) callback();
  };
  window.addEventListener(LOCALE_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(LOCALE_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function useLocale(): {
  locale: AppLocale;
  dict: Dictionary;
  setLocale: (next: AppLocale) => void;
  toggleLocale: () => void;
} {
  const locale = useSyncExternalStore(
    subscribeLocale,
    readClientLocale,
    () => DEFAULT_LOCALE,
  );

  return {
    locale,
    dict: getDictionary(locale),
    setLocale: writeClientLocale,
    toggleLocale: () => writeClientLocale(locale === "es-MX" ? "en-MX" : "es-MX"),
  };
}

export function LocaleSync() {
  const { locale } = useLocale();

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return null;
}

export function LocaleToggle({ compact = false }: { compact?: boolean }) {
  const { locale, toggleLocale } = useLocale();
  const isEnglish = locale === "en-MX";

  return (
    <button
      type="button"
      onClick={toggleLocale}
      aria-label={isEnglish ? "Cambiar idioma a Español (México)" : "Switch language to English (Mexico)"}
      title={isEnglish ? "Cambiar a Español (MX)" : "Switch to English (MX)"}
      className={`inline-flex items-center justify-center gap-1 rounded-lg border border-[#e5e1d8] bg-white font-semibold text-[#5e5b52] transition hover:border-[#d3cec2] hover:text-[#181816] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b] ${
        compact ? "h-9 px-2.5 text-xs" : "min-h-9 px-3 text-xs"
      }`}
    >
      <Languages aria-hidden="true" className="size-3.5 text-[#155e4b]" />
      <span className="font-mono">{isEnglish ? "EN" : "ES"}</span>
    </button>
  );
}

export function LocalePreferenceSelector() {
  const { locale, dict, setLocale } = useLocale();

  const options: ReadonlyArray<{ value: AppLocale; label: string; tag: string }> = [
    { value: "es-MX", label: dict.common.spanishMx, tag: "ES" },
    { value: "en-MX", label: dict.common.englishMx, tag: "EN" },
  ];

  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={dict.common.languageLabel}>
      {options.map((option) => {
        const active = locale === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setLocale(option.value)}
            className={`flex min-h-10 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition ${
              active
                ? "border-[#155e4b] bg-[#eaf3ef] text-[#155e4b]"
                : "border-[#e5e1d8] bg-[#f7f6f2] text-[#5e5b52] hover:text-[#181816]"
            }`}
          >
            <span className="font-mono text-[11px]">{option.tag}</span>
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
