"use client";

import { useLanguage } from "@/lib/use-language";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { animate, useInView } from "framer-motion";
import { useEffect, useRef } from "react";
import { formatNumber as formatNumberByLanguage } from "@/lib/utils";

/**
 * Counts from `from` to `to` once visible. Writes textContent directly so
 * React doesn't re-render every frame.
 */
export function AnimatedNumber({
  to,
  from = 0,
  duration = 1.6,
  format: override,
  className,
  play,
}: {
  to: number;
  from?: number;
  duration?: number;
  format?: (n: number) => string;
  className?: string;
  /** Control externally; defaults to "when in view". */
  play?: boolean;
}) {
  const locale = useLanguage();
  const formatNumber = formatNumberByLanguage[locale];
  const format = override ?? formatNumber;
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = usePrefersReducedMotion();
  const active = play ?? inView;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      el.textContent = format(to);
      return;
    }
    if (!active) {
      el.textContent = format(from);
      return;
    }
    const controls = animate(from, to, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => (el.textContent = format(v)),
    });
    return () => controls.stop();
  }, [active, from, to, duration, format, reduce]);

  return (
    <span ref={ref} className={className}>
      {format(reduce ? to : from)}
    </span>
  );
}
