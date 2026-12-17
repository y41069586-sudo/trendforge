/**
 * Shared look for the 9:16 Risebrick shorts: white stage with a wavy grey
 * grid, whip-cut scenes, word pops with an italic serif accent, game buttons,
 * honesty tags, pointer, shockwave rings and brick confetti. 60 fps.
 */
import type React from "react";
import { AbsoluteFill, Easing, interpolate, spring } from "remotion";

export const FPS = 60;
export const SANS = "Geist, ui-sans-serif, system-ui, sans-serif";
export const SERIF = "'Instrument Serif', Georgia, serif";
export const INK = "#0b0c0e";
export const BG = "#fbfbfc";
export const BLUE = "#1d63ff";
export const LIME = "#a6ff4d";
export const LIME_EDGE = "#3f8a12";
export const LIME_INK = "#0b1404";
export const GREY = "#8b9098";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const INOUT = Easing.bezier(0.65, 0, 0.35, 1);
export const IN = Easing.bezier(0.5, 0, 0.75, 0);
export const f = (s: number) => Math.round(s * FPS);
export const ez = (t: number, a: number, b: number, fn: (x: number) => number = OUT) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: fn });
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const sp = (t: number, at: number, cfg: { damping?: number; stiffness?: number; mass?: number } = {}) =>
  t < at ? 0 : spring({ frame: (t - at) * FPS, fps: FPS, config: { damping: 15, stiffness: 180, mass: 1, ...cfg } });

/** White stage with a slowly breathing, wavy grey grid. */
export function WavyGrid({ t }: { t: number }) {
  const step = 96;
  const lines: string[] = [];
  for (let y = -step; y <= 1920 + step; y += step) {
    let d = "";
    for (let x = -40; x <= 1120; x += 40) {
      const yy = y + Math.sin(x * 0.0055 + t * 0.8 + y * 0.004) * 14 + Math.sin(x * 0.012 - t * 1.1 + y * 0.01) * 6;
      d += `${x === -40 ? "M" : "L"}${x},${yy.toFixed(1)}`;
    }
    lines.push(d);
  }
  for (let x = -step; x <= 1080 + step; x += step) {
    let d = "";
    for (let y = -40; y <= 1960; y += 40) {
      const xx = x + Math.sin(y * 0.0045 + t * 0.7 + x * 0.005) * 14 + Math.sin(y * 0.011 + t * 0.9) * 5;
      d += `${y === -40 ? "M" : "L"}${xx.toFixed(1)},${y}`;
    }
    lines.push(d);
  }
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {lines.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="#dcdfe5" strokeWidth={1.7} />
        ))}
      </svg>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 45% at 50% 42%, rgba(251,251,252,0.65) 0%, rgba(251,251,252,0) 70%), linear-gradient(to bottom, rgba(251,251,252,0.9) 0%, rgba(251,251,252,0) 8%, rgba(251,251,252,0) 90%, rgba(251,251,252,0.9) 100%)" }} />
    </AbsoluteFill>
  );
}

/** Scene window with a whip-cut: springs in from below, flies out upward. */
export function Scene({ t, a, b, children, out = 0.2, last = false }: { t: number; a: number; b: number; children: React.ReactNode; out?: number; last?: boolean }) {
  if (t < a - 0.001 || t >= b + out) return null;
  const pin = a <= 0 ? 1 : sp(t, a, { damping: 19, stiffness: 230 });
  const pout = last ? 0 : ez(t, b, b + out, IN);
  const blur = Math.max(0, 1 - pin) * 22 + pout * 26;
  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(1, pin * 2.2) * (1 - pout),
        transform: `translate3d(0, ${(1 - pin) * 220 - pout * 240}px, 0) scale(${lerp(1.1, 1, Math.min(1.2, pin)) * lerp(1, 0.9, pout)})`,
        filter: blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : undefined,
      }}
    >
      {children}
    </AbsoluteFill>
  );
}

/** A word that pops in at `at` (scale spring + blur). */
export function Pop({ t, at, children, accent, color, style }: { t: number; at: number; children: React.ReactNode; accent?: boolean; color?: string; style?: React.CSSProperties }) {
  const p = sp(t, at - 0.03, { damping: 12, stiffness: 260 });
  const o = Math.min(1, p * 2.5);
  return (
    <span
      style={{
        display: "inline-block",
        opacity: o,
        transform: `translate3d(0, ${(1 - Math.min(1, p)) * 40}px, 0) scale(${lerp(0.55, 1, p)})`,
        filter: o < 0.98 ? `blur(${((1 - o) * 10).toFixed(1)}px)` : undefined,
        fontFamily: accent ? SERIF : undefined,
        fontStyle: accent ? "italic" : undefined,
        fontWeight: accent ? 400 : undefined,
        letterSpacing: accent ? "-0.025em" : undefined,
        fontSize: accent ? "1.16em" : undefined,
        color: accent ? (color ?? BLUE) : color,
        paddingRight: accent ? "0.05em" : undefined,
        ...style,
      }}
    >
      {children}
    </span>
  );
}

export const type = (size: number, color = INK): React.CSSProperties => ({
  fontFamily: SANS,
  fontWeight: 800,
  fontSize: size,
  letterSpacing: "-0.055em",
  wordSpacing: "0.14em",
  lineHeight: 1.0,
  color,
});

export function GameButton({ w, h, label, size = 40, pressed = 0, style }: { w: number; h: number; label: React.ReactNode; size?: number; pressed?: number; style?: React.CSSProperties }) {
  const edge = Math.round(h * 0.07);
  return (
    <div style={{ position: "absolute", width: w, height: h, ...style }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: edge, bottom: 0, borderRadius: h * 0.22, background: LIME_EDGE }} />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: pressed * edge * 0.8,
          height: h - edge,
          borderRadius: h * 0.22,
          background: `linear-gradient(#c6ff8a, ${LIME})`,
          color: LIME_INK,
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: size,
          letterSpacing: "-0.03em",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          boxShadow: "inset 0 2px 0 rgba(255,255,255,0.6)",
        }}
      >
        {label}
      </div>
    </div>
  );
}

export function Check({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <rect x="1" y="1" width="22" height="22" rx="6" fill={LIME} />
      <path d="M6.5 12.5 L10.4 16.2 L17.6 8.4" fill="none" stroke={LIME_INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Tag({ children, dark = true, style }: { children: React.ReactNode; dark?: boolean; style?: React.CSSProperties }) {
  return (
    <div style={{ position: "absolute", padding: "8px 16px", borderRadius: 10, background: dark ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.9)", fontFamily: SANS, fontSize: 24, fontWeight: 650, color: dark ? "#e3e6ea" : "#3a3e45", ...style }}>
      {children}
    </div>
  );
}

export function Pointer({ x, y, press = 0, opacity = 1 }: { x: number; y: number; press?: number; opacity?: number }) {
  return (
    <svg width={84} height={84} viewBox="0 0 32 32" style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `scale(${1 - press * 0.16})`, opacity, filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.35))", zIndex: 60 }}>
      <path d="M3 2 L3 25 L9.2 19.4 L13.2 28.6 L17.4 26.8 L13.5 17.8 L22 17.8 Z" fill="#ffffff" stroke="#0a0a0c" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

export function Ring({ t, at, x, y, color = BLUE, size = 220 }: { t: number; at: number; x: number; y: number; color?: string; size?: number }) {
  if (t < at || t > at + 0.6) return null;
  const k = ez(t, at, at + 0.6);
  return <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size, border: `${8 * (1 - k) + 2}px solid ${color}`, opacity: 1 - k, transform: `scale(${lerp(0.2, 1.4, k)})`, zIndex: 65 }} />;
}

/** Small studded bricks bursting out of a point. */
export function Burst({ t, at, x, y, n = 26, z = 66 }: { t: number; at: number; x: number; y: number; n?: number; z?: number }) {
  if (t < at || t > at + 1.6) return null;
  const k = t - at;
  const cols = [LIME, BLUE, "#ffd24d", "#ff6b79", "#ffffff"];
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const ang = (i / n) * Math.PI * 2 + Math.sin(i * 7.1) * 0.3;
        const v = 900 + ((i * 37) % 11) * 70;
        const px = x + Math.cos(ang) * v * k;
        const py = y + Math.sin(ang) * v * k * 0.8 + 1400 * k * k;
        const s = 26 + (i % 3) * 10;
        return <div key={i} style={{ position: "absolute", left: px - s / 2, top: py - s / 2, width: s, height: s * 0.7, borderRadius: 6, background: cols[i % cols.length], boxShadow: "inset 0 -5px 0 rgba(0,0,0,0.18), 0 6px 14px rgba(0,0,0,0.15)", transform: `rotate(${(i * 47 + k * 540) % 360}deg)`, opacity: 1 - ez(t, at + 1.0, at + 1.6), zIndex: z }} />;
      })}
    </>
  );
}

export function fmt(n: number) {
  return Math.round(n).toLocaleString("en-US");
}

export function typed(text: string, t: number, a: number, b: number) {
  if (t <= a) return "";
  if (t >= b) return text;
  const u = (t - a) / (b - a);
  return text.slice(0, Math.max(0, Math.floor(text.length * Math.min(1, u + Math.sin(u * 23) * 0.02))));
}
export const caret = (t: number) => Math.floor(t * 2.6) % 2 === 0;

