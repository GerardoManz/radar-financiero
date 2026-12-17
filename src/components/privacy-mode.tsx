"use client";

import { Eye, EyeOff } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useSyncExternalStore } from "react";

import { useLocale } from "./locale-provider";

const STORAGE_KEY = "radar-privacy-mode";
const EVENT_NAME = "radar-privacy-change";

function subscribe(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT_NAME, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT_NAME, callback);
  };
}

function getSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

export function PrivacyModeToggle() {
  const { dict } = useLocale();
  const hidden = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (hidden) document.documentElement.dataset.privacy = "true";
    else delete document.documentElement.dataset.privacy;
  }, [hidden]);

  function toggle() {
    const next = !hidden;
    try {
      window.localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // Ignore storage restrictions
    }
    window.dispatchEvent(new Event(EVENT_NAME));
  }

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      onClick={toggle}
      aria-pressed={hidden}
      title={hidden ? dict.common.privacyShowTitle : dict.common.privacyHideTitle}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b] ${
        hidden
          ? "border-[#155e4b]/30 bg-[#eaf3ef] text-[#155e4b]"
          : "border-[#e5e1d8] bg-white text-[#5e5b52] hover:border-[#d3cec2] hover:text-[#181816]"
      }`}
    >
      {hidden ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
      <span className="hidden md:inline">{hidden ? dict.common.privacyHidden : dict.common.privacy}</span>
    </motion.button>
  );
}
