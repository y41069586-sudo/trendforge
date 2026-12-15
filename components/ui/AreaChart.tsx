"use client";

import { useLanguage } from "@/lib/use-language";
import { m, useInView } from "framer-motion";
import { useId, useMemo, useRef, useState } from "react";
import { smoothPath, TONE_COLOR, type ChartTone } from "./Sparkline";
import { cn, formatNumber as formatNumberByLanguage } from "@/lib/utils";

const VB_W = 1000;
const Y_GUTTER = 44;
const X_BAND = 26;

/** Round up to a "nice" axis maximum and step (1, 2, 2.5, 5 × 10^n). */
export function niceScale(max: number, ticks = 4) {
  const raw = Math.max(1, max) / ticks;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((f) => f * pow).find((s) => s >= raw) ?? raw;
  const top = Math.ceil(max / step) * step;
  return { top, step, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}

/**
 * Single-series area chart on a zero baseline.
 * - Y axis with clean ticks, hairline grid, X labels (first/…/last)
 * - End dot with surface ring and direct end label
 * - Crosshair + tooltip on hover, arrow keys on focus
 * - Screen-reader table with every value
 * The draw-in is a clip rect scaled on X (transform only).
 */
export function AreaChart({
  values,
  labels,
  height = 180,
  tone = "accent",
  unit = "CCU",
  title,
  axes = true,
  endLabel = true,
  pin,
  className,
}: {
  values: number[];
  /** One label per value (e.g. dates). */
  labels?: string[];
  /** Plot height in px (the axis band is added on top of this). */
  height?: number;
  tone?: ChartTone;
  unit?: string;
  /** Accessible name, e.g. "CCU der letzten 14 Tage". */
  title?: string;
  axes?: boolean;
  endLabel?: boolean;
  /** Annotation at one point, e.g. the turning point a recommendation cites. */
  pin?: { index: number; label: string };
  className?: string;
}) {
  const locale = useLanguage();
  const de = locale === "de";
  const formatNumber = formatNumberByLanguage[locale];
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const uid = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const color = TONE_COLOR[tone];

  const { top, ticks } = useMemo(() => niceScale(Math.max(...values) * 1.08, 4), [values]);
  const VB_H = 400;
  const pts = useMemo(
    () => values.map((v, i) => [(i / Math.max(1, values.length - 1)) * VB_W, VB_H - (v / top) * VB_H] as const),
    [values, top],
  );
  const line = smoothPath(pts, 0.16);
  const area = `${line} L${VB_W},${VB_H} L0,${VB_H} Z`;
  const fmtTick = (v: number) => formatNumber(v);

  const xLabelIdx = useMemo(() => {
    if (!labels?.length) return [];
    const n = labels.length;
    const want = 4;
    return Array.from(new Set(Array.from({ length: want }, (_, i) => Math.round((i / (want - 1)) * (n - 1)))));
  }, [labels]);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    setHover(Math.max(0, Math.min(values.length - 1, Math.round(x * (values.length - 1)))));
  }
  function onKey(e: React.KeyboardEvent) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    setHover((h) => {
      const cur = h ?? values.length - 1;
      return Math.max(0, Math.min(values.length - 1, cur + (e.key === "ArrowLeft" ? -1 : 1)));
    });
  }

  const pct = (i: number) => ({ x: (pts[i][0] / VB_W) * 100, y: (pts[i][1] / VB_H) * 100 });
  const last = values.length - 1;
  const endP = pct(last);
  const hp = hover !== null ? pct(hover) : null;
  const pinI = pin ? Math.max(0, Math.min(last, pin.index)) : null;
  const pp = pinI !== null ? pct(pinI) : null;
  const pinBelow = pp ? pp.y < 34 : false;

  const left = axes ? Y_GUTTER : 0;
  const bottom = axes && labels ? X_BAND : 0;

  return (
    <div
      ref={ref}
      className={cn("relative w-full select-none", className)}
      style={{ height: height + bottom + 10 }}
    >
      {/* Y axis labels */}
      {axes && (
        <div className="pointer-events-none absolute top-2.5 left-0" style={{ width: Y_GUTTER - 10, height }} aria-hidden>
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 -translate-y-1/2 text-[12px] text-subtle tabular-nums"
              style={{ top: `${100 - (t / top) * 100}%` }}
            >
              {fmtTick(t)}
            </span>
          ))}
        </div>
      )}

      {/* Plot */}
      <div
        className="absolute top-2.5 right-0 touch-pan-y outline-none focus-visible:ring-1 focus-visible:ring-accent/50 rounded-sm"
        style={{ left, height }}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        onKeyDown={onKey}
        onBlur={() => setHover(null)}
        tabIndex={0}
        role="img"
        aria-label={(de ? `${title ?? unit}: ${formatNumber(values[0])} bis ${formatNumber(values[last])} ${unit}` : `${title ?? unit}: ${formatNumber(values[0])} to ${formatNumber(values[last])} ${unit}`)}
      >
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <defs>
            <linearGradient id={`g-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity="0.2" />
              <stop offset="1" stopColor={color} stopOpacity="0.01" />
            </linearGradient>
            <clipPath id={`c-${uid}`}>
              <m.rect
                x="-10"
                y="-40"
                width={VB_W + 20}
                height={VB_H + 80}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: inView ? 1 : 0 }}
                transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
                style={{ originX: 0 }}
              />
            </clipPath>
          </defs>
          {ticks.map((t) => (
            <line
              key={t}
              x1="0"
              x2={VB_W}
              y1={VB_H - (t / top) * VB_H}
              y2={VB_H - (t / top) * VB_H}
              stroke={t === 0 ? "rgb(255 255 255 / 0.14)" : "rgb(255 255 255 / 0.06)"}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <g clipPath={`url(#c-${uid})`}>
            <path d={area} fill={`url(#g-${uid})`} />
            <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>

        {/* End dot + direct label */}
        <m.div
          aria-hidden
          className="pointer-events-none absolute"
          style={{ left: `${endP.x}%`, top: `${endP.y}%` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: inView && hover === null ? 1 : 0 }}
          transition={{ duration: 0.4, delay: hover === null && inView ? 1.1 : 0 }}
        >
          <span className="absolute -left-[5px] -top-[5px] size-[10px] rounded-full border-2 border-bg-raised" style={{ background: color }} />
          {endLabel && (
            <span className="absolute right-3 bottom-2 rounded-md bg-bg-raised/90 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-fg tabular-nums">
              {formatNumber(values[last])}
            </span>
          )}
        </m.div>

        {/* Annotation pin */}
        {pin && pp && (
          <m.div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: inView && hover === null ? 1 : 0 }}
            transition={{ duration: 0.4, delay: hover === null && inView ? 1.25 : 0 }}
          >
            <span
              className="absolute bottom-0 w-px border-l border-dashed border-white/30"
              style={{ left: `${pp.x}%`, top: `${pp.y}%` }}
            />
            <span
              className="absolute size-[9px] -translate-x-1/2 -translate-y-1/2 rounded-[2px] border-2 border-bg-raised bg-fg"
              style={{ left: `${pp.x}%`, top: `${pp.y}%` }}
            />
            <span
              className={cn(
                "absolute max-w-[220px] rounded-[5px] border border-line-strong bg-[#101317]/95 px-2 py-1 text-[12px] leading-snug font-medium text-fg shadow-[0_10px_30px_-12px_rgb(0_0_0/0.9)]",
                pp.x > 60 ? "-translate-x-full" : pp.x > 25 ? "-translate-x-1/2" : "",
              )}
              style={{
                left: `${pp.x > 60 ? `calc(${pp.x}% + 8px)` : pp.x > 25 ? `${pp.x}%` : `calc(${pp.x}% - 8px)`}`,
                top: pinBelow ? `calc(${pp.y}% + 12px)` : undefined,
                bottom: pinBelow ? undefined : `calc(${100 - pp.y}% + 12px)`,
              }}
            >
              {pin.label}
            </span>
          </m.div>
        )}

        {/* Crosshair + tooltip */}
        {hp && hover !== null && (
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute top-0 bottom-0 w-px bg-white/20" style={{ left: `${hp.x}%` }} />
            <span
              className="absolute size-[10px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg-raised"
              style={{ left: `${hp.x}%`, top: `${hp.y}%`, background: color }}
            />
            <div
              className="absolute z-10 min-w-[120px] -translate-x-1/2 rounded-lg border border-line-strong bg-[#101317]/95 px-3 py-2 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.8)] backdrop-blur"
              style={{ left: `clamp(64px, ${hp.x}%, calc(100% - 64px))`, top: `max(0px, calc(${hp.y}% - 64px))` }}
            >
              <p className="flex items-center gap-2">
                <span className="h-0.5 w-3 rounded-full" style={{ background: color }} />
                <span className="text-sm font-semibold text-fg tabular-nums">{formatNumber(values[hover])}</span>
                <span className="text-xs text-muted">{unit}</span>
              </p>
              {labels?.[hover] && <p className="mt-0.5 text-[12px] text-subtle">{labels[hover]}</p>}
            </div>
          </div>
        )}
      </div>

      {/* X axis labels */}
      {axes && labels && (
        <div className="pointer-events-none absolute right-0 bottom-0" style={{ left, height: X_BAND }} aria-hidden>
          {xLabelIdx.map((i, k) => (
            <span
              key={i}
              className={cn(
                "absolute bottom-0 text-[12px] whitespace-nowrap text-subtle tabular-nums",
                k === 0 ? "translate-x-0" : k === xLabelIdx.length - 1 ? "-translate-x-full" : "-translate-x-1/2",
              )}
              style={{ left: `${(i / Math.max(1, values.length - 1)) * 100}%` }}
            >
              {labels[i]}
            </span>
          ))}
        </div>
      )}

      {/* Table view for assistive tech */}
      <table className="sr-only">
        <caption>{title ?? unit}</caption>
        <thead>
          <tr>
            <th scope="col">{de ? "Zeitpunkt" : "Time"}</th>
            <th scope="col">{unit}</th>
          </tr>
        </thead>
        <tbody>
          {values.map((v, i) => (
            <tr key={i}>
              <td>{labels?.[i] ?? i + 1}</td>
              <td>{formatNumber(v)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
