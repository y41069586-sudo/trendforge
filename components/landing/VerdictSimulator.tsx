"use client";

import { useEffect, useRef, useState } from "react";
import { IconTrend } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

export interface Scenario {
  id: "update" | "keep" | "kill";
  /** How the week went, from the developer's side. */
  choice: string;
  game: string;
  players: string;
  delta: string;
  values: number[];
}

const OUT: Record<Scenario["id"], { word: string; why: string; action: string; text: string; stroke: string; fill: string; button: string }> = {
  update: {
    word: "Updaten",
    why: "Dein Spiel wächst. Jetzt nachlegen, solange der Trend heiß ist.",
    action: "Update bauen",
    text: "text-accent",
    stroke: "#a6ff4d",
    fill: "rgb(166 255 77)",
    button: "bg-accent text-[#0a0f04] shadow-[0_10px_32px_-10px_rgb(166_255_77/0.7)]",
  },
  keep: {
    word: "Behalten",
    why: "Läuft stabil. Kein Grund, jetzt Zeit reinzustecken.",
    action: "Nächsten Montag wieder",
    text: "text-info",
    stroke: "#6ca8ff",
    fill: "rgb(108 168 255)",
    button: "border border-info/40 bg-info/10 text-info",
  },
  kill: {
    word: "Einstellen",
    why: "Der Trend ist vorbei. Deine Zeit ist im nächsten Spiel besser aufgehoben.",
    action: "Neuen Trend suchen",
    text: "text-[#d3d7dd]",
    stroke: "#c9cdd3",
    fill: "rgb(201 205 211)",
    button: "border border-white/20 bg-white/[0.06] text-fg",
  },
};

const W = 1000;
const H = 220;
const END = 0.97;

/** Smooth path (Catmull-Rom → cubic Béziers) through the values, bottom-anchored. */
function paths(values: number[]) {
  const max = Math.max(...values) * 1.15;
  // The last point sits at 97 % so the "today" dot is never clipped by the card edge.
  const pts = values.map((v, i) => [(i / (values.length - 1)) * W * END, H - (v / max) * H] as const);
  let d = `M${pts[0][0]},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  const end = pts[pts.length - 1];
  return { line: d, area: `${d} L${W},${end[1].toFixed(1)} L${W},${H} L0,${H} Z`, endY: (end[1] / H) * 100 };
}

const STEP_MS = 4800;

/**
 * The Monday verdict as one big answer (like a readiness score): a huge word,
 * one sentence, one action, and the player curve as the stage underneath.
 * Plays by itself through the three kinds of week while in view (no clicking
 * needed); hover or focus pauses it. Example numbers.
 */
export function VerdictSimulator({ scenarios }: { scenarios: Scenario[] }) {
  const [active, setActive] = useState(0);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const s = scenarios[active];
  const o = OUT[s.id];

  // Only run while on screen; start from "Updaten" each time it scrolls in.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setRunning(e.isIntersecting);
        if (!e.isIntersecting) setActive(0);
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!running || paused) return;
    const t = setTimeout(() => setActive((i) => (i + 1) % scenarios.length), STEP_MS);
    return () => clearTimeout(t);
  }, [running, paused, active, scenarios.length]);

  return (
    <div
      ref={root}
      className="mx-auto max-w-5xl"
      onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="card-game relative overflow-hidden !rounded-[24px]"
      >
        {/* Header: who sends it, for which game */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 pt-6 sm:px-10 sm:pt-8">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-[11px] bg-accent/15 text-accent">
              <IconTrend className="size-[18px]" />
            </span>
            <p className="text-[14px] leading-tight">
              <span className="block font-semibold text-fg">Trendforge</span>
              <span className="text-muted">Montag, 09:00</span>
            </p>
          </div>
          <p key={s.id} className="rise-in text-[14px] text-fg-2 sm:text-right">
            <span className="font-semibold text-fg">{s.game}</span>
            <span className="block text-muted tabular-nums">
              {s.players} Spieler, <span className={o.text}>{s.delta}</span>
              <span className="sr-only"> zur Vorwoche</span>
            </span>
          </p>
        </div>

        {/* The answer */}
        <div key={s.id} className="rise-in px-6 pt-8 sm:px-10 sm:pt-10">
          <p className={cn("text-display text-[60px] leading-[0.95] font-extrabold tracking-[-0.045em] sm:text-[104px]", o.text)}>{o.word}</p>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed text-fg-2 sm:text-[18px]">{o.why}</p>
          <span className={cn("mt-6 inline-flex h-11 items-center rounded-full px-5 text-[14.5px] font-semibold", o.button)}>{o.action}</span>
        </div>

        {/* Stage: the last 14 days, full-bleed; all three stacked and cross-faded */}
        <div aria-hidden className="relative mt-8 h-36 sm:mt-4 sm:h-48">
          {scenarios.map((x, i) => {
            const p = paths(x.values);
            const c = OUT[x.id];
            return (
              <div key={x.id} className={cn("absolute inset-0 transition-opacity duration-500 ease-out", i === active ? "opacity-100" : "opacity-0")}>
                <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full">
                  <defs>
                    <linearGradient id={`verdict-fill-${x.id}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={c.fill} stopOpacity="0.22" />
                      <stop offset="100%" stopColor={c.fill} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d={p.area} fill={`url(#verdict-fill-${x.id})`} />
                  <path d={p.line} fill="none" stroke={c.stroke} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                </svg>
                <span
                  className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#111316]"
                  style={{ left: `${END * 100}%`, top: `${p.endY}%`, background: c.stroke, boxShadow: `0 0 18px ${c.stroke}` }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Which week is shown: fills up while it plays, then moves on */}
      <ol aria-label="Drei Beispielwochen" className="mt-5 grid grid-cols-3 gap-3 sm:gap-5">
        {scenarios.map((x, i) => (
          <li key={x.id} aria-current={i === active ? "step" : undefined}>
            <span className="block h-[3px] overflow-hidden rounded-full bg-white/10">
              <span
                key={i === active ? `${active}-on` : `${i}-off`}
                className={cn(
                  "verdict-progress block h-full origin-left rounded-full",
                  i < active ? "scale-x-100 bg-white/35" : i === active ? "bg-fg" : "scale-x-0",
                  i === active && running && "verdict-progress-run",
                  i === active && !running && "scale-x-0",
                  paused && "verdict-progress-paused",
                )}
                style={i === active ? { animationDuration: `${STEP_MS}ms` } : undefined}
              />
            </span>
            <span className={cn("mt-2.5 block text-[13px] font-medium transition-colors duration-300 sm:text-[14.5px]", i === active ? "text-fg" : "text-subtle")}>
              {x.choice}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
