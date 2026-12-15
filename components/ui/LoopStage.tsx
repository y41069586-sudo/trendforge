"use client";

import { useEffect, useRef } from "react";

/**
 * Stage for a looping CSS storyboard (`.ms-*` in globals.css). Shows the
 * finished frame until it first scrolls into view, then sets `data-run`
 * (animations start) and toggles `data-play` so the loop pauses off screen.
 * Reduced motion is handled in CSS: the finished frame stays.
 */
export function LoopStage({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.run = "";
          el.dataset.play = "";
        } else delete el.dataset.play;
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`ms ${className ?? ""}`}>
      {children}
    </div>
  );
}
