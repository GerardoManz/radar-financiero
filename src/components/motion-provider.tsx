"use client";

import { MotionConfig } from "motion/react";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ type: "spring", stiffness: 360, damping: 32, mass: 0.9 }}
    >
      {children}
    </MotionConfig>
  );
}
