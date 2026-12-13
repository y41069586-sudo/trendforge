import { cn } from "@/lib/utils";

export type ChartTone = "accent" | "danger" | "info" | "muted";

export const TONE_COLOR: Record<ChartTone, string> = {
  accent: "#A6FF4D",
  danger: "#FF5C6C",
  info: "#6CA8FF",
  muted: "#787E88",
};

type Pt = readonly [number, number];

/** Smooth path (cardinal → cubic bezier) through points. */
export function smoothPath(pts: Pt[], tension = 0.18) {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) * tension;
    const c1y = p1[1] + (p2[1] - p0[1]) * tension;
    const c2x = p2[0] - (p3[0] - p1[0]) * tension;
    const c2y = p2[1] - (p3[1] - p1[1]) * tension;
    d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d;
}

/**
 * Min–max scaled path, used for sparklines where only the shape matters.
 * Returns the line, a closed area and the points.
 */
export function buildPath(values: number[], w: number, h: number, pad = 2) {
  if (values.length < 2) return { line: "", area: "", pts: [] as Pt[] };
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts: Pt[] = values.map((v, i) => [(i / (values.length - 1)) * w, pad + (1 - (v - min) / span) * (h - pad * 2)]);
  const line = smoothPath(pts);
  return { line, area: `${line} L${w},${h} L0,${h} Z`, pts };
}

/**
 * Small static sparkline (server-renderable): 2px line, a light area wash and
 * an end dot with a surface ring. Purely decorative: the value it summarises
 * must be shown next to it as text.
 */
export function Sparkline({
  values,
  width = 120,
  height = 36,
  tone = "accent",
  endDot = true,
  surface = "#101317",
  className,
  id,
}: {
  values: number[];
  width?: number;
  height?: number;
  tone?: ChartTone;
  endDot?: boolean;
  /** Colour of the ring around the end dot (the card surface). */
  surface?: string;
  className?: string;
  id: string;
}) {
  const pad = endDot ? 5 : 2;
  const { line, area, pts } = buildPath(values, width - (endDot ? pad : 0), height, pad);
  const color = TONE_COLOR[tone];
  const gid = `spark-${id}`;
  const end = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className={cn("shrink-0 overflow-visible", className)} aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.2" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      {endDot && end && <circle cx={end[0]} cy={end[1]} r="3.25" fill={color} stroke={surface} strokeWidth="2" />}
    </svg>
  );
}
