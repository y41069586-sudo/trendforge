"use client";

import { ReactLenis } from "lenis/react";

/** Lenis smooth scrolling for the whole document. Disabled for prefers-reduced-motion. */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.11,
        anchors: { offset: -88 },
        respectReducedMotion: true,
        autoRaf: true,
      }}
    >
      {children}
    </ReactLenis>
  );
}
