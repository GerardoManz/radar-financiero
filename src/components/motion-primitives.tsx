"use client";

import { Radar } from "lucide-react";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import type { MouseEvent } from "react";

import { BrandLogo } from "./brand-logos";

export function RadarEmblem({
  size = "md",
  active = true,
}: {
  size?: "sm" | "md" | "lg";
  active?: boolean;
}) {
  const box = size === "lg" ? "size-12 rounded-2xl" : size === "sm" ? "size-9 rounded-xl" : "size-10 rounded-xl";
  const icon = size === "lg" ? "size-6" : size === "sm" ? "size-4" : "size-5";

  return (
    <motion.span
      whileHover={{ scale: 1.1, rotate: 10 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: "spring", stiffness: 450, damping: 20 }}
      className={`relative grid shrink-0 place-items-center overflow-hidden border border-emerald-400/40 bg-emerald-400/15 text-emerald-300 shadow-[0_0_24px_rgba(52,211,153,0.28)] ${box}`}
    >
      {active ? (
        <>
          <motion.span
            aria-hidden="true"
            animate={{ scale: [0.55, 1.7], opacity: [0.7, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
            className="pointer-events-none absolute inset-1 rounded-full border border-emerald-300/60"
          />
          <motion.span
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ duration: 4.2, repeat: Infinity, ease: "linear" }}
            className="pointer-events-none absolute inset-0 bg-[conic-gradient(from_0deg,transparent_0deg,rgba(52,211,153,0.48)_55deg,transparent_95deg)]"
          />
        </>
      ) : null}
      <Radar aria-hidden="true" className={`relative z-10 ${icon}`} />
    </motion.span>
  );
}

export function AuroraBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <motion.div
        animate={{ x: [0, 40, -25, 0], y: [0, -30, 20, 0], scale: [1, 1.12, 0.95, 1] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -left-24 -top-24 size-[34rem] rounded-full bg-emerald-500/[0.12] blur-[110px]"
      />
      <motion.div
        animate={{ x: [0, -45, 30, 0], y: [0, 35, -20, 0], scale: [1, 0.92, 1.14, 1] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -right-24 top-1/4 size-[30rem] rounded-full bg-violet-500/[0.11] blur-[110px]"
      />
      <motion.div
        animate={{ x: [0, 30, -35, 0], y: [0, -25, 30, 0] }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-[-10rem] left-1/3 size-[28rem] rounded-full bg-amber-500/[0.08] blur-[110px]"
      />
    </div>
  );
}

export function SpotlightCard({
  children,
  accent = "#34d399",
  className = "",
  active = true,
}: {
  children: React.ReactNode;
  accent?: string;
  className?: string;
  active?: boolean;
}) {
  const mouseX = useMotionValue(180);
  const mouseY = useMotionValue(90);
  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 280, damping: 28 });
  const smoothY = useSpring(mouseY, { stiffness: 280, damping: 28 });
  const rotateX = useSpring(rotateXRaw, { stiffness: 240, damping: 24 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 240, damping: 24 });

  const spotlight = useMotionTemplate`radial-gradient(260px circle at ${smoothX}px ${smoothY}px, ${accent}26, transparent 72%)`;

  function handleMouseMove(event: MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    mouseX.set(x);
    mouseY.set(y);
    const px = (x / rect.width - 0.5) * 2;
    const py = (y / rect.height - 0.5) * 2;
    rotateXRaw.set(-py * 3.5);
    rotateYRaw.set(px * 3.5);
  }

  function handleMouseLeave() {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
  }

  return (
    <motion.div
      layout
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 900,
      }}
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      className={`group relative overflow-hidden ${className}`}
    >
      {active ? (
        <motion.div
          aria-hidden="true"
          style={{ background: spotlight }}
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      ) : null}
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}

const RADAR_BLIPS = [
  { name: "Spotify", category: "music", x: "18%", y: "26%", delay: 0.2 },
  { name: "Netflix", category: "streaming", x: "80%", y: "22%", delay: 0.8 },
  { name: "ChatGPT", category: "ai", x: "84%", y: "66%", delay: 1.4 },
  { name: "CFE", category: "essentials", x: "50%", y: "12%", delay: 2.0 },
  { name: "Gasolina", category: "essentials", x: "16%", y: "68%", delay: 2.6 },
  { name: "OXXO", category: "ant", x: "42%", y: "86%", delay: 3.2 },
  { name: "Tacos", category: "ant", x: "70%", y: "84%", delay: 3.7 },
] as const;

export function LiveRadarScanner({
  onSelectCategory,
}: {
  onSelectCategory?: (category: "music" | "streaming" | "ai" | "ant" | "essentials") => void;
}) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[300px] select-none sm:max-w-[330px]">
      {/* Concentric sonar rings */}
      <div className="absolute inset-0 rounded-full border border-emerald-400/20 bg-emerald-400/[0.03] shadow-[inset_0_0_60px_rgba(16,185,129,0.12)]" />
      <div className="absolute inset-[16%] rounded-full border border-emerald-400/18" />
      <div className="absolute inset-[34%] rounded-full border border-emerald-400/18" />
      <div className="absolute inset-x-0 top-1/2 h-px bg-emerald-400/15" />
      <div className="absolute inset-y-0 left-1/2 w-px bg-emerald-400/15" />

      {/* Expanding sonar pulse waves */}
      {[0, 1.5].map((delay) => (
        <motion.div
          key={delay}
          aria-hidden="true"
          animate={{ scale: [0.18, 1], opacity: [0.65, 0] }}
          transition={{ duration: 3, delay, repeat: Infinity, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 rounded-full border border-emerald-300/45"
        />
      ))}

      {/* Rotating conic radar sweep beam */}
      <motion.div
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
        className="pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,rgba(52,211,153,0.34)_48deg,rgba(52,211,153,0.06)_72deg,transparent_90deg)]"
      />

      {/* Center radar core */}
      <div className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-emerald-400/50 bg-[#080b0f]/90 shadow-[0_0_32px_rgba(52,211,153,0.45)]">
        <Radar aria-hidden="true" className="size-6 text-emerald-300" />
      </div>

      {/* Orbiting real brand logo blips */}
      {RADAR_BLIPS.map((blip) => (
        <motion.button
          key={blip.name}
          type="button"
          onClick={() => onSelectCategory?.(blip.category)}
          style={{ left: blip.x, top: blip.y }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{
            scale: [1, 1.08, 1],
            opacity: 1,
            y: [0, -4, 0],
          }}
          transition={{
            scale: { duration: 3.2, delay: blip.delay, repeat: Infinity, ease: "easeInOut" },
            y: { duration: 3.6, delay: blip.delay, repeat: Infinity, ease: "easeInOut" },
            opacity: { duration: 0.4, delay: blip.delay * 0.15 },
          }}
          whileHover={{ scale: 1.24, zIndex: 30 }}
          whileTap={{ scale: 0.92 }}
          title={`Explorar ${blip.name}`}
          className="absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
        >
          <BrandLogo name={blip.name} category={blip.category} size="sm" active />
        </motion.button>
      ))}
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
          initial={{ y: 18, opacity: 0, filter: "blur(4px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: -18, opacity: 0, filter: "blur(4px)" }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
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
      initial={{ opacity: 0, y: 20, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.48, delay, ease: [0.22, 1, 0.36, 1] }}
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
          transition: { staggerChildren: 0.065, delayChildren: 0.04 },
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
        hidden: { opacity: 0, y: 18, scale: 0.96 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { type: "spring", stiffness: 320, damping: 26 },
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
  color = "#1DB954",
}: {
  active: boolean;
  color?: string;
}) {
  const heights = [
    ["22%", "95%", "40%", "85%", "22%"],
    ["70%", "30%", "100%", "48%", "70%"],
    ["35%", "90%", "28%", "98%", "35%"],
    ["82%", "42%", "88%", "30%", "82%"],
    ["45%", "78%", "32%", "92%", "45%"],
  ];

  return (
    <span aria-hidden="true" className="inline-flex h-4 items-end gap-[2.5px]">
      {heights.map((keyframes, index) => (
        <motion.span
          key={index}
          className="w-[3px] rounded-full"
          style={{ backgroundColor: color, boxShadow: active ? `0 0 8px ${color}99` : undefined }}
          animate={
            active
              ? { height: keyframes, opacity: 1 }
              : { height: "22%", opacity: 0.3 }
          }
          transition={
            active
              ? {
                  duration: 0.85 + index * 0.14,
                  repeat: Infinity,
                  ease: "easeInOut",
                }
              : { duration: 0.25 }
          }
        />
      ))}
    </span>
  );
}

export function NeuralPulseDot({
  active,
  color = "#a78bfa",
}: {
  active: boolean;
  color?: string;
}) {
  return (
    <span aria-hidden="true" className="relative inline-flex size-3.5 items-center justify-center">
      {active ? (
        <>
          <motion.span
            animate={{ scale: [1, 2.5], opacity: [0.75, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
            className="absolute inset-0 rounded-full"
            style={{ backgroundColor: color }}
          />
          <motion.span
            animate={{ scale: [1, 1.8], opacity: [0.55, 0] }}
            transition={{ duration: 1.5, delay: 0.5, repeat: Infinity, ease: "easeOut" }}
            className="absolute inset-0 rounded-full"
            style={{ backgroundColor: color }}
          />
        </>
      ) : null}
      <span
        className="relative size-2 rounded-full"
        style={{ backgroundColor: active ? color : "#52525b" }}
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
    <div className={`relative w-full overflow-hidden rounded-full bg-white/[0.08] ${className}`}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ type: "spring", stiffness: 160, damping: 24 }}
        className="relative h-full overflow-hidden rounded-full"
        style={{ backgroundColor: color, boxShadow: `0 0 12px ${color}80` }}
      >
        {clamped > 6 ? (
          <motion.span
            aria-hidden="true"
            animate={{ x: ["-100%", "250%"] }}
            transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.6, ease: "easeInOut" }}
            className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent"
          />
        ) : null}
      </motion.div>
    </div>
  );
}
