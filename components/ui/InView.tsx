"use client";

import { useEffect, useRef } from "react";

/**
 * Sets `data-inview` on its element once it scrolls into view, so plain CSS
 * can start animations (see `.iv-*` in globals.css). Works in server trees.
 */
export function InView({
  children,
  className,
  amount = 0.45,
}: {
  children: React.ReactNode;
  className?: string;
  amount?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.inview = "";
          io.disconnect();
        }
      },
      { threshold: amount },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [amount]);
  return (
    <div ref={ref} data-iv="" className={className}>
      {children}
    </div>
  );
}
