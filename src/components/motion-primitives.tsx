"use client";

import { AnimatePresence, motion } from "motion/react";

import { BrandLogo } from "./brand-logos";

export function RadarEmblem({
  size = "md",
}: {
  size?: "sm" | "md" | "lg";
  active?: boolean;
}) {
  const box = size === "lg" ? "size-11 rounded-xl" : size === "sm" ? "size-8 rounded-lg" : "size-9 rounded-xl";
  const svgSize = size === "lg" ? "size-5" : size === "sm" ? "size-4" : "size-[18px]";

  return (
    <span
      className={`inline-grid shrink-0 place-items-center bg-[#155e4b] text-white shadow-[0_1px_2px_rgba(21,94,75,0.22)] ${box}`}
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={svgSize}>
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.75" strokeOpacity="0.45" />
        <path d="M12 12L17.8 6.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      </svg>
    </span>
  );
}

export function AuroraBackdrop() {
  return null;
}

export function SpotlightCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  accent?: string;
  className?: string;
  active?: boolean;
}) {
  return (
    <div
      className={`relative rounded-2xl border border-[#e5e1d8] bg-white shadow-[0_1px_2px_rgba(24,24,22,0.04)] transition-colors hover:border-[#d3cec2] ${className}`}
    >
      {children}
    </div>
  );
}

const QUICK_PILLAR_BRANDS = [
  { name: "Spotify", label: "Música", category: "music" },
  { name: "Netflix", label: "Streaming", category: "streaming" },
  { name: "ChatGPT", label: "IA y apps", category: "ai" },
  { name: "CFE", label: "Servicios", category: "essentials" },
  { name: "Gasolina", label: "Gasolina", category: "essentials" },
  { name: "OXXO", label: "Hormiga", category: "ant" },
] as const;

export function LiveRadarScanner({
  onSelectCategory,
}: {
  onSelectCategory?: (category: "music" | "streaming" | "ai" | "ant" | "essentials") => void;
}) {
  return (
    <div className="rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-4">
      <p className="text-xs font-medium text-[#5e5b52]">Filtrar rápido por categoría</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {QUICK_PILLAR_BRANDS.map((item) => (
          <button
            key={item.name}
            type="button"
            onClick={() => onSelectCategory?.(item.category)}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#e5e1d8] bg-white pl-1.5 pr-3 text-left transition hover:border-[#155e4b]/40 hover:bg-[#eaf3ef]/40"
          >
            <BrandLogo name={item.name} category={item.category} size="sm" active />
            <span className="whitespace-nowrap text-xs font-semibold text-[#181816]">{item.name}</span>
            <span className="whitespace-nowrap text-[11px] text-[#5e5b52]">· {item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function AnimatedMoneyFlip({
  value,
  className = "",
}: {
  value: string;
  className?: string;
}) {
  return (
    <span className={`inline-block overflow-hidden align-bottom ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: 8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -8, opacity: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="inline-block font-mono tabular-nums"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function FadeInUp({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: Math.min(delay, 0.15), ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: 0.035 },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 8 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.22, ease: "easeOut" },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function EqualizerBars({
  active,
  color = "#155e4b",
}: {
  active: boolean;
  color?: string;
}) {
  return (
    <span aria-hidden="true" className="inline-flex h-3.5 items-end gap-[2px]">
      {[0.45, 0.9, 0.65].map((ratio, index) => (
        <span
          key={index}
          className="w-[2.5px] rounded-full transition-all"
          style={{
            backgroundColor: active ? color : "#c7c2b6",
            height: active ? `${Math.round(ratio * 100)}%` : "30%",
          }}
        />
      ))}
    </span>
  );
}

export function NeuralPulseDot({
  active,
  color = "#155e4b",
}: {
  active: boolean;
  color?: string;
}) {
  return (
    <span aria-hidden="true" className="inline-flex size-2.5 items-center justify-center">
      <span
        className="size-2 rounded-full"
        style={{ backgroundColor: active ? color : "#c7c2b6" }}
      />
    </span>
  );
}

export function AnimatedProgressBar({
  percent,
  color,
  className = "h-2",
}: {
  percent: number;
  color: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));

  return (
    <div className={`relative w-full overflow-hidden rounded-full bg-[#eae6dc] ${className}`}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}
