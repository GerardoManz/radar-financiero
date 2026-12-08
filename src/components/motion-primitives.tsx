"use client";

import { Radar } from "lucide-react";
import { motion } from "motion/react";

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
      whileHover={{ scale: 1.07, rotate: 6 }}
      whileTap={{ scale: 0.94 }}
      className={`relative grid shrink-0 place-items-center overflow-hidden border border-emerald-400/30 bg-emerald-400/10 text-emerald-300 ${box}`}
    >
      {active ? (
        <>
          <motion.span
            aria-hidden="true"
            animate={{ scale: [0.65, 1.55], opacity: [0.55, 0] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeOut" }}
            className="pointer-events-none absolute inset-1 rounded-full border border-emerald-300/45"
          />
          <motion.span
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            className="pointer-events-none absolute inset-0 bg-[conic-gradient(from_0deg,transparent_0deg,rgba(52,211,153,0.3)_55deg,transparent_85deg)]"
          />
        </>
      ) : null}
      <Radar aria-hidden="true" className={`relative z-10 ${icon}`} />
    </motion.span>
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
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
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
          transition: { staggerChildren: 0.055, delayChildren: 0.04 },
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
        hidden: { opacity: 0, y: 14, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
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
  color = "#34d399",
}: {
  active: boolean;
  color?: string;
}) {
  const heights = [
    ["30%", "95%", "45%", "80%", "30%"],
    ["65%", "35%", "100%", "50%", "65%"],
    ["40%", "85%", "30%", "95%", "40%"],
    ["75%", "45%", "85%", "35%", "75%"],
  ];

  return (
    <span aria-hidden="true" className="inline-flex h-4 items-end gap-[2.5px]">
      {heights.map((keyframes, index) => (
        <motion.span
          key={index}
          className="w-[3px] rounded-full"
          style={{ backgroundColor: color }}
          animate={
            active
              ? { height: keyframes, opacity: 1 }
              : { height: "25%", opacity: 0.35 }
          }
          transition={
            active
              ? {
                  duration: 1.05 + index * 0.16,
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
    <span aria-hidden="true" className="relative inline-flex size-3 items-center justify-center">
      {active ? (
        <motion.span
          animate={{ scale: [1, 2.2], opacity: [0.65, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
          className="absolute inset-0 rounded-full"
          style={{ backgroundColor: color }}
        />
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
    <div className={`w-full overflow-hidden rounded-full bg-white/[0.08] ${className}`}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ type: "spring", stiffness: 180, damping: 26 }}
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}
