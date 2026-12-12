"use client";

import { m, useInView } from "framer-motion";
import { useId, useRef, useState } from "react";
import { buildPath } from "./Sparkline";
import { cn, formatNumber } from "@/lib/utils";

const W = 600;

/**
 * Responsive area chart. The draw-in is a clip rect scaled on X (transform
 * only). Hover shows the nearest value.
 */
export function AreaChart({
  values,
  labels,
  height = 160,
  tone = "accent",
  className,
  unit = "CCU",
}: {
  values: number[];
  labels?: string[];
  height?: number;
  tone?: "accent" | "danger" | "info";
  className?: string;
  unit?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const uid = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);

  const H = 200;
  const { line, area, pts } = buildPath(values, W, H, 10);
  const color = tone === "accent" ? "#A6FF4D" : tone === "danger" ? "#FF5C6C" : "#6CA8FF";

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    setHover(Math.max(0, Math.min(values.length - 1, Math.round(x * (values.length - 1)))));
  }

  const hp = hover !== null && pts ? pts[hover] : null;

  return (
    <div
      ref={ref}
      className={cn("relative w-full touch-none select-none", className)}
      style={{ height }}
      onPointerMove={onMove}
      onPointerLeave={() => setHover(null)}
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={`g-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.25" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
          <clipPath id={`c-${uid}`}>
            <m.rect
              x="0"
              y="-20"
              width={W}
              height={H + 40}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: inView ? 1 : 0 }}
              transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
              style={{ originX: 0 }}
            />
          </clipPath>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="rgb(255 255 255 / 0.05)" vectorEffect="non-scaling-stroke" />
        ))}
        <g clipPath={`url(#c-${uid})`}>
          <path d={area} fill={`url(#g-${uid})`} />
          <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
        </g>
      </svg>

      {hp && hover !== null && (
        <>
          <div
            className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/15"
            style={{ left: `${(hp[0] / W) * 100}%` }}
          />
          <div
            className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-4 ring-black/40"
            style={{ left: `${(hp[0] / W) * 100}%`, top: `${(hp[1] / H) * 100}%`, background: color }}
          />
          <div
            className="glass pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg px-2.5 py-1.5 text-xs whitespace-nowrap"
            style={{ left: `clamp(48px, ${(hp[0] / W) * 100}%, calc(100% - 48px))` }}
          >
            <span className="font-medium text-fg tabular-nums">{formatNumber(values[hover])}</span>{" "}
            <span className="text-muted">{unit}</span>
            {labels?.[hover] && <span className="ml-1.5 text-subtle">{labels[hover]}</span>}
          </div>
        </>
      )}
    </div>
  );
}
