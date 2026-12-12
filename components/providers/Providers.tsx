"use client";

import { LazyMotion, MotionConfig, domMax } from "framer-motion";
import { SmoothScroll } from "./SmoothScroll";

/**
 * Global client providers.
 * - LazyMotion + `m.*` components keep the Framer Motion bundle lean.
 * - reducedMotion="user" makes every Framer animation honour prefers-reduced-motion.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <SmoothScroll>{children}</SmoothScroll>
      </MotionConfig>
    </LazyMotion>
  );
}
