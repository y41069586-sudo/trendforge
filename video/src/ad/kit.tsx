/**
 * Building blocks for the TikTok waitlist ad: time helpers (seconds at 60 fps),
 * backdrop, studded bricks, game buttons, iso cubes and the blocky figure.
 * Same visual language as the website (app/globals.css): black, lime, hard
 * toy edges, studs. Own shapes, no Roblox assets.
 */
import type React from "react";
import { Easing, interpolate, spring } from "remotion";
import { C } from "../theme";

export const AD_FPS = 60;
export const DISPLAY = "Montserrat, Geist, ui-sans-serif, sans-serif";
export const BODY = "Geist, ui-sans-serif, system-ui, sans-serif";
export const MONO_FONT = "Geist Mono, ui-monospace, monospace";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const INOUT = Easing.bezier(0.65, 0, 0.35, 1);

/** Eased 0→1 between two times (s). */
export const ez = (t: number, a: number, b: number, fn: (x: number) => number = OUT) =>
  interpolate(t, [a, b], [0, 1], { ...clamp, easing: fn });
export const ezInOut = (t: number, a: number, b: number) => ez(t, a, b, INOUT);

/** Spring 0→1 starting at time `at` (s); 0 before. */
export const sp = (t: number, at: number, config: { damping?: number; stiffness?: number; mass?: number } = {}) =>
  t < at ? 0 : spring({ frame: (t - at) * AD_FPS, fps: AD_FPS, config: { damping: 15, stiffness: 170, mass: 1, ...config } });

export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Decaying screen shake from time `at`. */
export const shake = (t: number, at: number, amp = 18, dur = 0.35) => {
  if (t < at || t > at + dur) return [0, 0] as const;
  const k = 1 - (t - at) / dur;
  const f = (t - at) * 60;
  return [Math.sin(f * 2.1) * amp * k * k, Math.cos(f * 2.7) * amp * 0.7 * k * k] as const;
};

/* ---------------------------------------------------------------- colours */

export interface Tone {
  top: string;
  bottom: string;
  edge: string;
  ink: string;
  stud: string;
}

export const TONES = {
  lime: { top: "#bfff78", bottom: "#95ec3c", edge: "#3f8a12", ink: "#0b1404", stud: "#a6ff4d" },
  slate: { top: "#2a3038", bottom: "#1d2128", edge: "#0a0c0f", ink: C.fg, stud: "#323943" },
  grey: { top: "#8a919c", bottom: "#6b7380", edge: "#363b44", ink: "#0b0d10", stud: "#7c8490" },
  red: { top: "#ff8a94", bottom: "#ff5466", edge: "#8e1a28", ink: "#2a0509", stud: "#ff6b79" },
  white: { top: "#ffffff", bottom: "#dfe3e8", edge: "#8a919c", ink: "#0b0d10", stud: "#f2f4f6" },
  warn: { top: "#ffd57a", bottom: "#ffb83d", edge: "#9a6410", ink: "#1f1402", stud: "#ffc24d" },
} satisfies Record<string, Tone>;
export type ToneName = keyof typeof TONES;

/* ---------------------------------------------------------------- backdrop */

/** Black stage with a studded baseplate, a soft lime spotlight and vignette. */
export function Backdrop({ t, glow = 1, glowY = 760 }: { t: number; glow?: number; glowY?: number }) {
  const drift = (t * 14) % 60;
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: C.bg }} />
      <div
        style={{
          position: "absolute",
          inset: -60,
          transform: `translate3d(0, ${drift}px, 0)`,
          backgroundImage: [
            "radial-gradient(circle at 50% 44%, rgba(255,255,255,0.05) 0 9px, transparent 9.8px)",
            "radial-gradient(circle at 50% 56%, rgba(0,0,0,0.55) 0 9px, transparent 9.8px)",
            "linear-gradient(to right, rgba(255,255,255,0.022) 1.5px, transparent 1.5px)",
            "linear-gradient(to bottom, rgba(255,255,255,0.022) 1.5px, transparent 1.5px)",
          ].join(","),
          backgroundSize: "60px 60px",
          maskImage: "radial-gradient(ellipse 75% 55% at 50% 45%, #000 20%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(ellipse 75% 55% at 50% 45%, #000 20%, transparent 80%)",
        }}
      />
      {/* Spotlight: stacked gradients, no blur filter */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: glow,
          background: `radial-gradient(ellipse 620px 520px at 50% ${glowY}px, rgba(166,255,77,0.13), rgba(166,255,77,0.05) 45%, transparent 75%)`,
        }}
      />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 90% 70% at 50% 45%, transparent 55%, rgba(0,0,0,0.75) 100%)" }} />
    </>
  );
}

/* ---------------------------------------------------------------- bricks */

/** Flat studded brick (front view) with a hard toy edge. */
export function Brick({
  w,
  h,
  tone = "lime",
  studs = Math.max(1, Math.round(w / 70)),
  radius = 10,
  edge = Math.max(5, Math.round(h * 0.14)),
  children,
  style,
}: {
  w: number;
  h: number;
  tone?: ToneName | Tone;
  studs?: number;
  radius?: number;
  edge?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}) {
  const c = typeof tone === "string" ? TONES[tone] : tone;
  const studW = Math.min((w / studs) * 0.5, h * 0.9);
  const studH = Math.max(6, Math.min(h * 0.12, studW * 0.28));
  return (
    <div style={{ position: "relative", width: w, height: h, ...style }}>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: "100%", display: "flex", justifyContent: "space-around", padding: `0 ${w * 0.04}px` }}>
        {Array.from({ length: studs }, (_, i) => (
          <div
            key={i}
            style={{
              width: studW,
              height: studH,
              borderRadius: `${studH * 0.5}px ${studH * 0.5}px 2px 2px`,
              background: `linear-gradient(180deg, ${c.top}, ${c.stud})`,
              boxShadow: `inset 0 -${Math.max(2, studH * 0.3)}px 0 rgba(0,0,0,0.18)`,
            }}
          />
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: radius,
          background: `linear-gradient(180deg, ${c.top}, ${c.bottom})`,
          boxShadow: `inset 0 2px 0 rgba(255,255,255,0.5), inset 0 -2px 0 rgba(0,0,0,0.12), 0 ${edge}px 0 ${c.edge}, 0 ${edge + 14}px 30px -10px rgba(0,0,0,0.7)`,
          display: "grid",
          placeItems: "center",
          color: c.ink,
          fontFamily: DISPLAY,
          fontWeight: 900,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** Big pressable game button. `press` 0..1 sinks it into its edge. */
export function GameButton({
  label,
  tone = "lime",
  w = 820,
  h = 170,
  press = 0,
  fontSize = 70,
  glow = 0,
  style,
}: {
  label: React.ReactNode;
  tone?: ToneName;
  w?: number;
  h?: number;
  press?: number;
  fontSize?: number;
  glow?: number;
  style?: React.CSSProperties;
}) {
  const c = TONES[tone];
  const edge = lerp(18, 3, press);
  return (
    <div style={{ position: "relative", width: w, height: h + 18, ...style }}>
      {glow > 0 && (
        <div
          style={{
            position: "absolute",
            inset: -120,
            opacity: glow,
            background: `radial-gradient(ellipse 50% 50% at 50% 55%, ${c.stud}55, ${c.stud}18 45%, transparent 70%)`,
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: h,
          transform: `translate3d(0, ${18 - edge}px, 0)`,
          borderRadius: 30,
          background: `linear-gradient(180deg, ${c.top}, ${c.bottom})`,
          boxShadow: `inset 0 3px 0 rgba(255,255,255,0.55), inset 0 -3px 0 rgba(0,0,0,0.12), 0 ${edge}px 0 ${c.edge}, 0 ${edge + 24}px 50px -16px rgba(0,0,0,0.8)`,
          display: "grid",
          placeItems: "center",
          color: c.ink,
          fontFamily: DISPLAY,
          fontWeight: 900,
          fontSize,
          letterSpacing: "-0.02em",
        }}
      >
        {label}
      </div>
    </div>
  );
}

/** Dark game panel (tile) with a hard bottom edge. */
export function Panel({ children, style, accent = false }: { children?: React.ReactNode; style?: React.CSSProperties; accent?: boolean }) {
  return (
    <div
      style={{
        position: "relative",
        borderRadius: 28,
        border: `3px solid ${accent ? "rgba(166,255,77,0.55)" : "rgba(255,255,255,0.09)"}`,
        background: "linear-gradient(180deg, #181c22, #111418)",
        boxShadow: `inset 0 2px 0 rgba(255,255,255,0.06), 0 10px 0 #040506, 0 40px 80px -30px rgba(0,0,0,0.9)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Small label chip (blocky, not a pill). */
export function Chip({ children, tone = "lime", fontSize = 34, style }: { children: React.ReactNode; tone?: ToneName; fontSize?: number; style?: React.CSSProperties }) {
  const c = TONES[tone];
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        padding: `${fontSize * 0.32}px ${fontSize * 0.6}px`,
        borderRadius: 12,
        background: `linear-gradient(180deg, ${c.top}, ${c.bottom})`,
        boxShadow: `inset 0 2px 0 rgba(255,255,255,0.5), 0 6px 0 ${c.edge}`,
        color: c.ink,
        fontFamily: DISPLAY,
        fontWeight: 800,
        fontSize,
        letterSpacing: "-0.01em",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------- iso */

export const ISO_C = Math.cos(Math.PI / 6);
export const ISO_N = Math.sin(Math.PI / 6);
export type P3 = [number, number, number];
export const iso = ([x, y, z]: P3, s = 1) => [(x - y) * ISO_C * s, (x + y) * ISO_N * s - z * s] as const;
const pts = (list: P3[], s: number) => list.map((p) => iso(p, s).map((v) => v.toFixed(2)).join(",")).join(" ");

export interface Faces {
  top: string;
  left: string;
  right: string;
}
export function facesFrom(hex: string): Faces {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const mix = (k: number) => `rgb(${ch.map((c) => Math.round(c * k)).join(" ")})`;
  return { top: hex, left: mix(0.72), right: mix(0.52) };
}

export function IsoBox({ x, y, z, w, d, h, s, faces, opacity = 1 }: { x: number; y: number; z: number; w: number; d: number; h: number; s: number; faces: Faces; opacity?: number }) {
  return (
    <g opacity={opacity}>
      <polygon points={pts([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], s)} fill={faces.left} />
      <polygon points={pts([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], s)} fill={faces.right} />
      <polygon points={pts([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], s)} fill={faces.top} />
      <polyline points={pts([[x, y + d, z + h], [x, y, z + h], [x + w, y, z + h]], s)} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={1.5} />
    </g>
  );
}

/** Studs on top of a unit cell. */
export function IsoStuds({ x, y, z, s, faces, n = 2 }: { x: number; y: number; z: number; s: number; faces: Faces; n?: number }) {
  const out: React.ReactNode[] = [];
  const r = 0.16;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const cx = x + (i + 0.5) / n;
      const cy = y + (j + 0.5) / n;
      const [px, py] = iso([cx, cy, z], s);
      const rx = r * s * ISO_C * 1.15;
      const ry = r * s * ISO_N * 1.15;
      const lift = s * 0.09;
      out.push(
        <g key={`${i}-${j}`}>
          <rect x={px - rx} y={py - lift} width={rx * 2} height={lift} fill={faces.right} />
          <ellipse cx={px} cy={py} rx={rx} ry={ry} fill={faces.right} />
          <ellipse cx={px} cy={py - lift} rx={rx} ry={ry} fill={faces.top} />
        </g>,
      );
    }
  return <g>{out}</g>;
}

/** Blocky figure in iso, own proportions. Centered on its feet at (0,0). */
export function Figure({ body = C.accent, size = 160, legs = "#6b7686", skin = "#f1d3a2", style }: { body?: string; size?: number; legs?: string; skin?: string; style?: React.CSSProperties }) {
  const S = 20;
  const sk = facesFrom(skin);
  const to = facesFrom(body);
  const lg = facesFrom(legs);
  const eye = (u: number) => iso([u, 0.5, 2.25], S);
  return (
    <svg viewBox="-22 -50 44 66" width={size} height={(size * 66) / 44} style={{ overflow: "visible", ...style }}>
      <g transform="translate(-4.4 0)">
        <IsoBox x={0} y={0} z={0} w={0.48} d={0.5} h={0.95} s={S} faces={lg} />
        <IsoBox x={0.52} y={0} z={0} w={0.48} d={0.5} h={0.95} s={S} faces={lg} />
        <IsoBox x={-0.26} y={0.02} z={0.95} w={0.26} d={0.46} h={0.95} s={S} faces={sk} />
        <IsoBox x={0} y={0} z={0.95} w={1} d={0.5} h={0.95} s={S} faces={to} />
        <IsoBox x={1} y={0.02} z={1.05} w={0.26} d={0.46} h={0.95} s={S} faces={sk} />
        <IsoBox x={0.22} y={0.02} z={1.9} w={0.56} d={0.46} h={0.56} s={S} faces={sk} />
        <rect x={eye(0.36)[0] - 1} y={eye(0.36)[1] - 1.6} width="1.8" height="3" fill="#1a1d22" />
        <rect x={eye(0.62)[0] - 1} y={eye(0.62)[1] - 1.6} width="1.8" height="3" fill="#1a1d22" />
      </g>
    </svg>
  );
}

/* ---------------------------------------------------------------- misc */

export function ArrowUp({ size = 120, color = C.accent }: { size?: number; color?: string }) {
  return (
    <svg viewBox="0 0 40 48" width={size} height={size * 1.2}>
      <path d="M20 2 38 22H27v24H13V22H2Z" fill={color} />
      <path d="M20 2 38 22H27v24H13V22H2Z" fill="none" stroke="#2c5c0f" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function Heart({ size = 64, color = "#ff5c6c" }: { size?: number; color?: string }) {
  return (
    <svg viewBox="0 0 32 28" width={size} height={size * 0.875}>
      <path d="M16 27S2 18.5 2 9.2C2 4.8 5.3 2 9 2c3 0 5.3 1.8 7 4.4C17.7 3.8 20 2 23 2c3.7 0 7 2.8 7 7.2C30 18.5 16 27 16 27Z" fill={color} />
    </svg>
  );
}

export function Check({ size = 40, color = "#0b1404" }: { size?: number; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size}>
      <path d="M4 12.5 9.5 18 20 6.5" fill="none" stroke={color} strokeWidth="3.6" strokeLinecap="square" />
    </svg>
  );
}
