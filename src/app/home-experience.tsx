"use client";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LogIn,
  PlayCircle,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { InteractiveProcessStory } from "@/components/interactive-process-story";
import { LocaleToggle, useLocale } from "@/components/locale-provider";
import { RadarEmblem } from "@/components/motion-primitives";
import { ThemeToggle } from "@/components/theme-mode";
import type { FoundationStatus } from "@/data/foundation";

type HomeExperienceProps = {
  productName: string;
  status: FoundationStatus;
};

export function HomeExperience({ productName, status }: HomeExperienceProps) {
  const [stage, setStage] = useState<"story" | "access">("story");
  const { dict } = useLocale();

  return (
    <main className="min-h-dvh bg-[#f7f6f2] pb-[max(2rem,env(safe-area-inset-bottom))] text-[#181816]">
      {/* Minimal, zero-clutter top bar: only brand, theme toggle, and a single discreet shortcut for returning users */}
      <header className="border-b border-[#e5e1d8] bg-white/95 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setStage("story")}
            className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b]"
          >
            <RadarEmblem size="sm" />
            <span className="text-base font-bold tracking-tight text-[#181816]">{productName}</span>
          </button>

          <div className="flex items-center gap-2">
            <LocaleToggle compact />
            <ThemeToggle compact />
            {stage === "story" ? (
              <Link
                href="/login"
                className="inline-flex min-h-9 items-center rounded-xl border border-[#e5e1d8] bg-white px-3.5 text-xs font-semibold text-[#5e5b52] transition hover:border-[#d3cec2] hover:text-[#181816]"
              >
                {dict.home.alreadyHaveAccount}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setStage("story")}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#e5e1d8] bg-white px-3.5 text-xs font-semibold text-[#5e5b52] transition hover:border-[#d3cec2] hover:text-[#181816]"
              >
                <PlayCircle aria-hidden="true" className="size-3.5 text-[#155e4b]" />
                {dict.home.viewGuide}
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-8 sm:pt-10">
        <AnimatePresence mode="wait">
          {stage === "story" ? (
            <motion.section
              key="stage-story"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="space-y-6"
            >
              <div className="mx-auto max-w-2xl text-center">
                <p className="inline-flex items-center gap-2 rounded-full border border-[#d6e7df] bg-[#eaf3ef] px-3.5 py-1 text-xs font-semibold text-[#155e4b]">
                  <PlayCircle aria-hidden="true" className="size-3.5" />
                  {dict.home.heroBadge}
                </p>

                <h1 className="mt-3 text-2xl font-bold leading-tight tracking-tight text-[#181816] sm:text-4xl">
                  {dict.home.heroTitle}
                </h1>

                <p className="mt-2 text-sm leading-6 text-[#5e5b52] sm:text-base">
                  {dict.home.heroSubtitle}
                </p>
              </div>

              <InteractiveProcessStory
                onFinishToAccess={() => {
                  setStage("access");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </motion.section>
          ) : (
            <motion.section
              key="stage-access"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="mx-auto max-w-2xl py-4 sm:py-8"
            >
              <div className="rounded-3xl border border-[#e5e1d8] bg-white p-6 shadow-[0_6px_28px_rgba(24,24,22,0.06)] sm:p-9">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#eaf3ef] px-3.5 py-1 text-xs font-bold text-[#155e4b]">
                    <ShieldCheck aria-hidden="true" className="size-3.5" />
                    {dict.home.accessBadge}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5e5b52]">
                    <CheckCircle2 aria-hidden="true" className="size-3.5 text-[#155e4b]" />
                    {status.databaseAvailable ? dict.home.serviceOnline : dict.home.localMode}
                  </span>
                </div>

                <h1 className="mt-5 text-2xl font-bold tracking-tight text-[#181816] sm:text-3xl">
                  {dict.home.accessTitle}
                </h1>
                <p className="mt-2 text-base leading-7 text-[#5e5b52]">
                  {dict.home.accessSubtitle}
                </p>

                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  {/* Option 1: New User Registration */}
                  <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.985 }}>
                    <Link
                      href="/register"
                      className="flex h-full flex-col justify-between rounded-2xl border-2 border-[#155e4b] bg-[#155e4b] p-5 text-white shadow-sm transition hover:bg-[#0f493a]"
                    >
                      <div>
                        <span className="inline-grid size-10 place-items-center rounded-xl bg-white/15">
                          <UserPlus aria-hidden="true" className="size-5" />
                        </span>
                        <h2 className="mt-4 text-lg font-bold">{dict.home.registerTitle}</h2>
                        <p className="mt-1 text-xs leading-5 text-white/85">
                          {dict.home.registerDesc}
                        </p>
                      </div>
                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold">
                        {dict.home.registerCta}
                        <ArrowRight aria-hidden="true" className="size-4" />
                      </span>
                    </Link>
                  </motion.div>

                  {/* Option 2: Returning User Sign In */}
                  <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.985 }}>
                    <Link
                      href="/login"
                      className="flex h-full flex-col justify-between rounded-2xl border border-[#d3cec2] bg-[#f7f6f2] p-5 text-[#181816] transition hover:border-[#155e4b]/40 hover:bg-[#f0eee8]"
                    >
                      <div>
                        <span className="inline-grid size-10 place-items-center rounded-xl bg-white text-[#155e4b] shadow-2xs">
                          <LogIn aria-hidden="true" className="size-5" />
                        </span>
                        <h2 className="mt-4 text-lg font-bold">{dict.home.loginTitle}</h2>
                        <p className="mt-1 text-xs leading-5 text-[#5e5b52]">
                          {dict.home.loginDesc}
                        </p>
                      </div>
                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#155e4b]">
                        {dict.home.loginCta}
                        <ArrowRight aria-hidden="true" className="size-4" />
                      </span>
                    </Link>
                  </motion.div>
                </div>

                <div className="mt-6 border-t border-[#e5e1d8] pt-5">
                  <button
                    type="button"
                    onClick={() => setStage("story")}
                    className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#5e5b52] transition hover:text-[#181816]"
                  >
                    <ArrowLeft aria-hidden="true" className="size-4" />
                    {dict.home.replayStory}
                  </button>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
