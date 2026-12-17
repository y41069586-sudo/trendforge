/**
 * Risebrick TikTok short, 9:16, 60 fps, ~30 s (render with --scale=2 for
 * 2160×3840). White stage with a slow, wavy grey grid; fast whip cuts, big
 * kinetic type with an italic serif accent, real chart thumbnails from the
 * public Roblox API (public/roblox, they belong to their creators and only
 * stand for the trending originals). The product part is a demo and the built
 * world a concept render: both carry a tag inside their card.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { LogoMark } from "../components/Logo";
import { DURATION, END, FPS, T_BUILDS, T_CHARTS, T_END, T_PUBLISH, T_SITE, T_THROW, T_TRICK, T_WHOLE, VO, W, WE } from "./timing";

export const SHORT_FPS = FPS;
export const SHORT_DURATION = DURATION;

/* ------------------------------------------------------------------ look */

const SANS = "Geist, ui-sans-serif, system-ui, sans-serif";
const SERIF = "'Instrument Serif', Georgia, serif";
const INK = "#0b0c0e";
const BG = "#fbfbfc";
const BLUE = "#1d63ff";
const LIME = "#a6ff4d";
const LIME_EDGE = "#3f8a12";
const LIME_INK = "#0b1404";
const GREY = "#8b9098";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const INOUT = Easing.bezier(0.65, 0, 0.35, 1);
const IN = Easing.bezier(0.5, 0, 0.75, 0);
const f = (s: number) => Math.round(s * FPS);
const ez = (t: number, a: number, b: number, fn: (x: number) => number = OUT) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: fn });
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const sp = (t: number, at: number, cfg: { damping?: number; stiffness?: number; mass?: number } = {}) =>
  t < at ? 0 : spring({ frame: (t - at) * FPS, fps: FPS, config: { damping: 15, stiffness: 180, mass: 1, ...cfg } });

const thumb = (id: number, k = 0) => staticFile(`roblox/img/${id}_t${k}.png`);
const hd = (id: number, k = 0) => staticFile(`roblox/hd/${id}_t${k}.jpg`);
const icon = (id: number) => staticFile(`roblox/img/${id}_icon.png`);

/* Real chart games (snapshot 2026-12-17, public Roblox API) */
const EGG = 10775691788; // Throw An Egg Into Space · 81,709,252 visits · created 2026-11-10
const ANIME = 10774764208; // Anime Pixel Legends · 198.0M visits
const AREA = 10776816185; // Road to Area 51 · 84.2M visits
const SNIPE = 10776692342; // Snipe For Animals · 190.4M visits

/* ------------------------------------------------------- shared pieces */

/** White stage with a slowly breathing, wavy grey grid. */
function WavyGrid({ t }: { t: number }) {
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
function Scene({ t, a, b, children, out = 0.2 }: { t: number; a: number; b: number; children: React.ReactNode; out?: number }) {
  if (t < a - 0.001 || t >= b + out) return null;
  const pin = a <= 0 ? 1 : sp(t, a, { damping: 19, stiffness: 230 });
  const pout = b >= END ? 0 : ez(t, b, b + out, IN);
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
function Pop({ t, at, children, accent, color, style }: { t: number; at: number; children: React.ReactNode; accent?: boolean; color?: string; style?: React.CSSProperties }) {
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

const type = (size: number, color = INK): React.CSSProperties => ({
  fontFamily: SANS,
  fontWeight: 800,
  fontSize: size,
  letterSpacing: "-0.055em",
  wordSpacing: "0.14em",
  lineHeight: 1.0,
  color,
});

/* Kinetic captions for the scenes whose visuals carry no headline. [first word, last word, accent from, y] */
const CHUNKS: [number, number, number, number][] = [
  [10, 13, 99, 1290],
  [14, 15, 15, 1290],
  [31, 32, 99, 1390],
  [33, 35, 35, 1390],
  [36, 38, 99, 1390],
  [39, 41, 41, 1390],
  [42, 44, 44, 1340],
  [45, 49, 49, 1340],
  [50, 52, 52, 1340],
  [53, 54, 54, 1340],
  [55, 58, 58, 1420],
  [59, 61, 61, 1420],
  [62, 65, 65, 1420],
  [66, 69, 99, 1200],
  [70, 73, 72, 1200],
];
const WORDS_TXT = [
  "This", "Roblox", "game", "got", "81", "million", "visits.", "In", "five", "weeks.",
  "You", "throw", "an", "egg", "into", "space.", "That's", "the", "whole", "game.",
  "And", "the", "charts", "are", "full", "of", "ideas", "like", "this.",
  "The", "trick?", "Catch", "one", "while", "it's", "rising,", "and", "give", "it", "your", "own", "twist.",
  "Go", "to", "risebrick.com", "Pick", "a", "game", "that's", "climbing.", "Type", "your", "twist.", "Hit", "Build.",
  "It", "writes", "the", "scripts,", "builds", "the", "map,", "and", "tests", "the", "game.",
  "Then", "publish", "it", "straight", "to", "your", "Roblox", "account.",
  "Join", "the", "waitlist", "at", "risebrick.com",
];

function Captions({ t }: { t: number }) {
  const idx = CHUNKS.findIndex(([a], i) => t >= W[a] - 0.06 && (i === CHUNKS.length - 1 || t < W[CHUNKS[i + 1][0]] - 0.06));
  if (idx < 0) return null;
  const [a, b, acc, y] = CHUNKS[idx];
  const next = CHUNKS[idx + 1];
  const sceneCut = [T_WHOLE, T_TRICK + 0.01, T_PUBLISH, T_END].find((c) => c > W[a] && (!next || c <= W[next[0]]));
  const endAt = Math.min(next ? W[next[0]] - 0.06 : WE[b] + 0.4, sceneCut ?? Infinity);
  if (t >= endAt + 0.12) return null;
  const out = ez(t, endAt, endAt + 0.12, IN);
  const words = [];
  for (let i = a; i <= b; i++) words.push(i);
  return (
    <div style={{ position: "absolute", left: 70, right: 110, top: y, textAlign: "center", ...type(98), opacity: 1 - out, transform: `translate3d(0, ${-out * 30}px, 0)`, zIndex: 70 }}>
      {words.map((i) => (
        <span key={i}>
          <Pop t={t} at={W[i]} accent={i >= acc}>
            {WORDS_TXT[i]}
          </Pop>{" "}
        </span>
      ))}
    </div>
  );
}

function GameButton({ w, h, label, size = 40, pressed = 0, style }: { w: number; h: number; label: React.ReactNode; size?: number; pressed?: number; style?: React.CSSProperties }) {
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

function Check({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <rect x="1" y="1" width="22" height="22" rx="6" fill={LIME} />
      <path d="M6.5 12.5 L10.4 16.2 L17.6 8.4" fill="none" stroke={LIME_INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Tag({ children, dark = true, style }: { children: React.ReactNode; dark?: boolean; style?: React.CSSProperties }) {
  return (
    <div style={{ position: "absolute", padding: "8px 16px", borderRadius: 10, background: dark ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.9)", fontFamily: SANS, fontSize: 24, fontWeight: 650, color: dark ? "#e3e6ea" : "#3a3e45", ...style }}>
      {children}
    </div>
  );
}

function Pointer({ x, y, press = 0, opacity = 1 }: { x: number; y: number; press?: number; opacity?: number }) {
  return (
    <svg width={84} height={84} viewBox="0 0 32 32" style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `scale(${1 - press * 0.16})`, opacity, filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.35))", zIndex: 60 }}>
      <path d="M3 2 L3 25 L9.2 19.4 L13.2 28.6 L17.4 26.8 L13.5 17.8 L22 17.8 Z" fill="#ffffff" stroke="#0a0a0c" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

function Ring({ t, at, x, y, color = BLUE, size = 220 }: { t: number; at: number; x: number; y: number; color?: string; size?: number }) {
  if (t < at || t > at + 0.6) return null;
  const k = ez(t, at, at + 0.6);
  return <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size, border: `${8 * (1 - k) + 2}px solid ${color}`, opacity: 1 - k, transform: `scale(${lerp(0.2, 1.4, k)})`, zIndex: 65 }} />;
}

/** Small studded bricks bursting out of a point. */
function Burst({ t, at, x, y, n = 26, z = 66 }: { t: number; at: number; x: number; y: number; n?: number; z?: number }) {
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

/* ---------------------------------------------------- camera (global) */

const PUNCH = [W[4], W[8], W[15], W[19], W[30], W[41], W[54], W[72]];
const SHAKE = [W[8], W[30], W[54] + 0.02, W[72]];
function camera(t: number) {
  let s = 1;
  for (const p of PUNCH) if (t >= p) s += 0.045 * Math.exp(-(t - p) * 7) * Math.min(1, (t - p) * 30);
  let x = 0;
  let y = 0;
  for (const p of SHAKE) {
    if (t >= p && t < p + 0.4) {
      const k = 1 - (t - p) / 0.4;
      const fr = (t - p) * 60;
      x += Math.sin(fr * 2.3) * 16 * k * k;
      y += Math.cos(fr * 2.9) * 12 * k * k;
    }
  }
  return { s, x, y };
}

/* -------------------------------------------------------- 1. the hook */

function fmt(n: number) {
  return Math.round(n).toLocaleString("en-US");
}

function Hook({ t }: { t: number }) {
  // already in motion on frame 0
  const enter = sp(t + 0.18, 0, { damping: 14, stiffness: 120 });
  const count = ez(t, W[4] - 0.05, WE[6] + 0.1, Easing.bezier(0.15, 0.85, 0.25, 1));
  const stamp = sp(t, W[8] - 0.04, { damping: 10, stiffness: 300 });
  const cw = 940;
  const chh = cw * 0.5625;
  return (
    <Scene t={t} a={0} b={T_THROW}>
      <div style={{ position: "absolute", left: 70, top: 290, width: cw, height: chh, perspective: 1600 }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 40,
            overflow: "hidden",
            transform: `rotateX(${(1 - enter) * 24}deg) rotateZ(${lerp(-9, -2, enter)}deg) scale(${lerp(1.55, 1, enter)})`,
            boxShadow: "0 50px 110px rgba(20,30,70,0.28), 0 12px 30px rgba(20,30,70,0.18)",
          }}
        >
          <Img src={hd(EGG, 0)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.04 + t * 0.018})` }} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 900, textAlign: "center", ...type(70, "#3a3e45") }}>
        <Pop t={t} at={W[0]}>This</Pop> <Pop t={t} at={W[1]}>Roblox</Pop> <Pop t={t} at={W[2]}>game</Pop> <Pop t={t} at={W[3]}>got</Pop>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1000, textAlign: "center", ...type(150), fontVariantNumeric: "tabular-nums", opacity: ez(t, W[4] - 0.08, W[4] + 0.1), transform: `scale(${lerp(0.7, 1, sp(t, W[4] - 0.08, { damping: 11, stiffness: 260 }))})` }}>
        {fmt(81709252 * count)}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1175, textAlign: "center", ...type(76, GREY) }}>
        <Pop t={t} at={W[6]}>visits</Pop>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1280, textAlign: "center", ...type(150), opacity: Math.min(1, stamp * 2), transform: `scale(${lerp(2.2, 1, stamp)}) rotate(${lerp(-8, -3, stamp)}deg)` }}>
        <span style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, color: BLUE, letterSpacing: "-0.03em", fontSize: 176 }}>in 5 weeks.</span>
      </div>
    </Scene>
  );
}

/* ------------------------------------------- 2. you throw an egg ... */

function EggFlight({ t, a, b }: { t: number; a: number; b: number }) {
  if (t < a || t > b + 0.4) return null;
  const p = ez(t, a, b, Easing.bezier(0.3, 0.1, 0.4, 1));
  const pt = (q: number) => [lerp(120, 1000, q), 1180 - Math.sin(q * Math.PI * 0.85) * 760 - q * 420] as const;
  const [x, y] = pt(p);
  const trail = Array.from({ length: 26 }, (_, i) => pt(Math.max(0, p - i * 0.018)));
  const s = lerp(1.2, 0.35, p);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, zIndex: 40, opacity: 1 - ez(t, b, b + 0.3) }}>
      <defs>
        <radialGradient id="egg-g" cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#fff7d6" />
          <stop offset="0.55" stopColor="#ffd34d" />
          <stop offset="1" stopColor="#ff8a1f" />
        </radialGradient>
      </defs>
      {trail.map(([tx, ty], i) => (
        <circle key={i} cx={tx} cy={ty} r={(16 - i * 0.5) * s} fill={i % 2 ? BLUE : "#ffb02e"} opacity={(1 - i / 26) * 0.7} />
      ))}
      <g transform={`translate(${x} ${y}) rotate(${t * 720}) scale(${s})`}>
        <ellipse cx={0} cy={0} rx={46} ry={60} fill="url(#egg-g)" stroke="#e07b12" strokeWidth={3} />
        <ellipse cx={-14} cy={-22} rx={10} ry={16} fill="#fff" opacity={0.7} />
      </g>
    </svg>
  );
}

function Throw({ t }: { t: number }) {
  const a = T_THROW;
  const b = T_WHOLE;
  const swap = ez(t, W[14] - 0.12, W[14] + 0.18, INOUT);
  const cw = 940;
  const chh = cw * 0.5625;
  const card = (src: string, k: number, dir: number): React.CSSProperties => ({
    position: "absolute",
    inset: 0,
    borderRadius: 40,
    overflow: "hidden",
    boxShadow: "0 50px 110px rgba(20,30,70,0.28), 0 12px 30px rgba(20,30,70,0.18)",
    transform: `translate3d(${dir * k * 1100}px, ${-Math.abs(k) * 80}px, 0) rotate(${dir * k * 14}deg)`,
    filter: Math.abs(k) > 0.02 && Math.abs(k) < 0.98 ? `blur(${(Math.sin(Math.abs(k) * Math.PI) * 16).toFixed(1)}px)` : undefined,
    backgroundImage: `url(${src})`,
    backgroundSize: "cover",
    backgroundPosition: "center",
  });
  return (
    <Scene t={t} a={a} b={b}>
      <div style={{ position: "absolute", left: 70, top: 300, width: cw, height: chh, transform: `rotate(-2deg) scale(${1 + (t - a) * 0.03})` }}>
        <div style={card(hd(EGG, 3), swap, -1)} />
        <div style={card(hd(EGG, 2), swap - 1, -1)} />
      </div>
      <EggFlight t={t} a={W[14] - 0.1} b={WE[15] + 0.1} />
    </Scene>
  );
}

/* ------------------------------------------- 3. that's the whole game */

function Whole({ t }: { t: number }) {
  const a = T_WHOLE;
  const b = T_CHARTS;
  const spin = sp(t, a, { damping: 11, stiffness: 120 });
  return (
    <Scene t={t} a={a} b={b}>
      <div style={{ position: "absolute", left: 540 - 170, top: 300, width: 340, height: 340, perspective: 1000 }}>
        <Img
          src={icon(EGG)}
          style={{
            width: 340,
            height: 340,
            borderRadius: 80,
            transform: `rotateY(${(1 - spin) * 200 + Math.sin((t - a) * 2.4) * 12}deg) rotateX(${8 + Math.sin((t - a) * 1.7) * 6}deg) translateY(${Math.sin((t - a) * 3) * 10}px)`,
            boxShadow: "0 50px 90px rgba(20,40,90,0.3), 0 12px 24px rgba(20,40,90,0.2)",
          }}
        />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 800, textAlign: "center", ...type(150) }}>
        <div>
          <Pop t={t} at={W[16]}>That's</Pop> <Pop t={t} at={W[17]}>the</Pop>
        </div>
        <div style={{ marginTop: 18 }}>
          <Pop t={t} at={W[18]} accent style={{ fontSize: 196 }}>
            whole game.
          </Pop>
        </div>
      </div>
    </Scene>
  );
}

/* ------------------------------------------- 4. charts full of ideas */

const WALL_IDS: [number, number][] = [
  [10774764208, 2], [10776816185, 4], [10776505075, 4], [5569032992, 4], [10768372261, 4], [10776720353, 4], [10778312932, 4],
  [4227209361, 3], [10780711325, 4], [10780320827, 3], [10774617307, 4], [10774649708, 4], [10779609311, 4], [10776973448, 4],
  [10775003394, 4], [10323282681, 4], [10778887318, 4], [10777508357, 4], [10780095983, 4], [10779613180, 4], [10776692342, 4],
  [10780237328, 3], [10778768941, 3], [10779812821, 4], [10781071412, 2], [10778151187, 4], [10778296594, 4], [10779881666, 4],
  [10780718533, 4], [9297902951, 4], [7398552394, 4], [7008097940, 4], [10778957500, 4], [10774538332, 4], [10773025436, 4],
];

function Charts({ t }: { t: number }) {
  const a = T_CHARTS;
  const b = T_TRICK;
  const cols = 3;
  const rows = 12;
  const tw = 330;
  const th = 186;
  const gap = 22;
  const scroll = (t - a) * 420;
  return (
    <Scene t={t} a={a} b={b}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, height: 1280, perspective: 1400, perspectiveOrigin: "50% 20%" }}>
        <div style={{ position: "absolute", left: 540 - (cols * (tw + gap)) / 2 - 40, top: 0, width: cols * (tw + gap), transform: `rotateX(38deg) rotateZ(-10deg) translate3d(0, ${-scroll}px, 0)`, transformOrigin: "50% 0%" }}>
          {Array.from({ length: cols * rows }, (_, i) => {
            const c = i % cols;
            const r = Math.floor(i / cols);
            const [id, n] = WALL_IDS[(i * 5) % WALL_IDS.length];
            const at = a + 0.05 + r * 0.05 + c * 0.03;
            const p = sp(t, at, { damping: 13, stiffness: 150 });
            return (
              <div key={i} style={{ position: "absolute", left: c * (tw + gap), top: r * (th + gap) + (c % 2) * 70, width: tw, height: th, borderRadius: 20, overflow: "hidden", opacity: Math.min(1, p * 1.6), transform: `translate3d(0, ${(1 - p) * 160}px, ${(1 - p) * 200}px)`, boxShadow: "0 22px 40px rgba(20,30,70,0.22)" }}>
                <Img src={thumb(id, (i + r) % n)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            );
          })}
        </div>
      </div>
      <AbsoluteFill style={{ background: `linear-gradient(to bottom, ${BG} 0%, ${BG} 33%, rgba(251,251,252,0) 44%, rgba(251,251,252,0) 82%, ${BG} 97%)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 260, textAlign: "center", ...type(120) }}>
        <div>
          <Pop t={t} at={W[21]}>The</Pop> <Pop t={t} at={W[22]}>charts</Pop> <Pop t={t} at={W[23]}>are</Pop>
        </div>
        <div style={{ marginTop: 10 }}>
          <Pop t={t} at={W[24]} accent style={{ fontSize: 150 }}>
            full
          </Pop>{" "}
          <Pop t={t} at={W[25]} accent style={{ fontSize: 150 }}>
            of
          </Pop>{" "}
          <Pop t={t} at={W[26]} accent style={{ fontSize: 150 }}>
            ideas.
          </Pop>
        </div>
      </div>
    </Scene>
  );
}

/* -------------------------------------- 5. the trick: rising + twist */

function Trick({ t }: { t: number }) {
  const a = T_TRICK;
  const b = T_SITE;
  const trickIn = sp(t, W[30] - 0.08, { damping: 10, stiffness: 280 });
  const trickOut = ez(t, W[31] - 0.15, W[31] + 0.1, IN);
  const draw = ez(t, W[31] - 0.05, WE[35] + 0.05, Easing.bezier(0.35, 0, 0.25, 1));
  const pts = Array.from({ length: 70 }, (_, i) => {
    const k = i / 69;
    return [lerp(60, 1000, k), 1160 - k * k * 700 - Math.sin(k * 15) * 34 * (1 - k * 0.6)] as const;
  });
  const n = Math.max(2, Math.round(draw * pts.length));
  const path = pts.slice(0, n).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const head = pts[n - 1];
  const lift = sp(t, W[37] - 0.05, { damping: 16, stiffness: 140 });
  const flip = sp(t, W[41] - 0.22, { damping: 13, stiffness: 120 });
  const cw = lerp(420, 900, lift);
  const chh = cw * 0.5625;
  const cx = lerp(Math.min(1080 - 250, Math.max(250, head[0] - 160)), 540, lift);
  const cy = lerp(Math.max(300, head[1] - 170), 780, lift);
  const cardIn = ez(t, W[31] + 0.05, W[31] + 0.35);
  return (
    <Scene t={t} a={a} b={b}>
      {t < W[31] + 0.15 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 760, textAlign: "center", ...type(210), opacity: Math.min(1, trickIn * 2) * (1 - trickOut), transform: `scale(${lerp(1.9, 1, trickIn) * lerp(1, 0.6, trickOut)})`, filter: trickOut > 0.02 ? `blur(${trickOut * 20}px)` : undefined }}>
          <Pop t={t} at={W[29]}>The</Pop>{" "}
          <span style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, color: BLUE, fontSize: 250, letterSpacing: "-0.03em" }}>trick?</span>
        </div>
      )}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 1 - lift * 0.75 }}>
        <defs>
          <linearGradient id="rise-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={BLUE} stopOpacity="0.16" />
            <stop offset="1" stopColor={BLUE} stopOpacity="0" />
          </linearGradient>
        </defs>
        {draw > 0 && (
          <>
            <path d={`${path} L${head[0]},1220 L60,1220 Z`} fill="url(#rise-fill)" />
            <path d={path} fill="none" stroke={BLUE} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={head[0]} cy={head[1]} r={20} fill={BLUE} />
            <circle cx={head[0]} cy={head[1]} r={44} fill={BLUE} opacity={0.15 + Math.sin(t * 12) * 0.05} />
          </>
        )}
      </svg>
      {t >= W[31] && (
        <div style={{ position: "absolute", left: cx - cw / 2, top: cy - chh / 2, width: cw, height: chh, perspective: 2200, opacity: cardIn, transform: `scale(${lerp(0.6, 1, cardIn)})` }}>
          <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", transform: `rotateY(${flip * 180}deg) rotateZ(${lerp(-4, 0, lift)}deg)` }}>
            <div style={{ position: "absolute", inset: 0, borderRadius: 34, overflow: "hidden", backfaceVisibility: "hidden", boxShadow: "0 40px 90px rgba(20,30,70,0.3)" }}>
              <Img src={hd(EGG, 0)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div style={{ position: "absolute", inset: 0, borderRadius: 34, overflow: "hidden", backfaceVisibility: "hidden", transform: "rotateY(180deg)", boxShadow: "0 40px 90px rgba(20,30,70,0.3)" }}>
              <Img src={staticFile("explainer/space.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              <Tag style={{ left: 22, bottom: 22 }}>Illustration</Tag>
            </div>
          </div>
        </div>
      )}
    </Scene>
  );
}

/* ------------------------- 6. risebrick.com: pick, twist, build */

const APP = { x: 90, y: 300, w: 900, h: 960 };
const ROWS = [
  { id: ANIME, name: "Anime Pixel Legends", visits: "198M visits" },
  { id: AREA, name: "Road to Area 51", visits: "84M visits" },
  { id: EGG, name: "Throw An Egg Into Space", visits: "82M visits" },
  { id: SNIPE, name: "Snipe For Animals", visits: "190M visits" },
];
const EGG_ROW = 2;
const TWIST = "Throw a snowball into space. Planets freeze into pets.";

function typed(text: string, t: number, a: number, b: number) {
  if (t <= a) return "";
  if (t >= b) return text;
  const u = (t - a) / (b - a);
  return text.slice(0, Math.max(0, Math.floor(text.length * Math.min(1, u + Math.sin(u * 23) * 0.02))));
}
const caret = (t: number) => Math.floor(t * 2.6) % 2 === 0;

function Site({ t }: { t: number }) {
  const a = T_SITE;
  const b = T_BUILDS;
  const tTypeA = W[44] - 0.05;
  const tTypeB = WE[44] - 0.15;
  const tMorph = WE[44] - 0.05;
  const morph = ez(t, tMorph, tMorph + 0.5, Easing.bezier(0.7, 0, 0.2, 1));
  const url = typed("risebrick.com", t, tTypeA, tTypeB);
  const tPick = W[49] + 0.35;
  const tTwist = W[50] - 0.12;
  const toTwist = ez(t, tTwist, tTwist + 0.3, INOUT);
  const tBuildIn = W[53] - 0.12;
  const tPress = W[54] + 0.02;
  const buildIn = sp(t, tBuildIn, { damping: 11, stiffness: 240 });
  const press = t >= tPress - 0.04 && t < tPress + 0.14 ? 1 : 0;
  // bar -> app card morph
  const barW = 880;
  const barH = 132;
  const bx = lerp(540 - barW / 2, APP.x, morph);
  const by = lerp(560, APP.y, morph);
  const bw = lerp(barW, APP.w, morph);
  const bh = lerp(barH, APP.h, morph);
  const dark = morph;
  const rowY = (i: number) => APP.y + 150 + i * 190;
  const btn = { x: APP.x + APP.w - 40 - 170, w: 170, h: 76 };
  // pointer path
  const ptrIn = ez(t, W[49] - 0.35, W[49] - 0.05);
  const ptrTo = ez(t, W[49] - 0.3, tPick - 0.05, INOUT);
  const ptrX = lerp(980, btn.x + 70, ptrTo);
  const ptrY = lerp(1500, rowY(EGG_ROW) + 60, ptrTo);
  const pickPress = t >= tPick - 0.04 && t < tPick + 0.14 ? 1 : 0;
  const twistTyped = typed(TWIST, t, W[50] + 0.05, WE[52] + 0.05);
  return (
    <Scene t={t} a={a} b={b}>
      <div
        style={{
          position: "absolute",
          left: bx,
          top: by,
          width: bw,
          height: bh,
          borderRadius: lerp(66, 44, morph),
          background: `rgb(${lerp(255, 11, dark)},${lerp(255, 12, dark)},${lerp(255, 15, dark)})`,
          boxShadow: "0 40px 90px rgba(20,30,70,0.22), 0 10px 26px rgba(20,30,70,0.14), 0 0 0 1.5px rgba(20,30,70,0.06)",
          overflow: "hidden",
        }}
      >
        {/* url bar content */}
        <div style={{ position: "absolute", left: 44, top: 0, height: barH, display: "flex", alignItems: "center", gap: 22, opacity: 1 - ez(t, tMorph, tMorph + 0.15) }}>
          <svg width="44" height="44" viewBox="0 0 24 24">
            <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="#8a9098" strokeWidth="2.4" />
            <path d="M15.5 15.5 L21 21" stroke="#8a9098" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <span style={{ fontFamily: SANS, fontWeight: 650, fontSize: 58, letterSpacing: "-0.035em", color: url ? INK : "#a6abb3" }}>
            {url || "Search"}
            {t < tMorph && <span style={{ display: "inline-block", width: 5, height: 58, marginLeft: 3, background: BLUE, verticalAlign: -8, opacity: caret(t) ? 1 : 0 }} />}
          </span>
        </div>
      </div>
      {morph > 0.6 && (
        <div style={{ position: "absolute", left: APP.x, top: APP.y, width: APP.w, height: APP.h, opacity: ez(t, tMorph + 0.3, tMorph + 0.55) }}>
          <div style={{ position: "absolute", left: 44, top: 40, display: "flex", alignItems: "center", gap: 16 }}>
            <LogoMark size={56} />
            <span style={{ fontFamily: SANS, fontSize: 42, fontWeight: 700, letterSpacing: "-0.04em", color: "#f3f4f6" }}>risebrick</span>
          </div>
          <Tag dark={false} style={{ right: 40, top: 46, background: "rgba(255,255,255,0.1)", color: "#aeb3ba" }}>
            Demo
          </Tag>
          {/* page 1: trends */}
          <div style={{ position: "absolute", inset: 0, opacity: 1 - toTwist, transform: `translate3d(${-toTwist * 120}px,0,0)` }}>
            {ROWS.map((r, i) => {
              const rin = sp(t, tMorph + 0.4 + i * 0.07, { damping: 16, stiffness: 200 });
              const hot = i === EGG_ROW ? ez(t, W[49] - 0.1, W[49] + 0.15) : 0;
              const y = rowY(i) - APP.y;
              return (
                <div key={r.id} style={{ position: "absolute", left: 30, right: 30, top: y, height: 168, borderRadius: 26, background: hot ? `rgba(166,255,77,${0.08 * hot})` : "#121418", border: `2px solid ${hot ? `rgba(166,255,77,${0.5 * hot})` : "#1f2227"}`, opacity: Math.min(1, rin * 1.5), transform: `translate3d(0, ${(1 - Math.min(1, rin)) * 60}px, 0) scale(${1 + hot * 0.02})` }}>
                  <Img src={icon(r.id)} style={{ position: "absolute", left: 22, top: 24, width: 120, height: 120, borderRadius: 28 }} />
                  <div style={{ position: "absolute", left: 166, top: 38, right: 210, fontFamily: SANS, fontSize: 36, fontWeight: 700, color: "#f3f4f6", letterSpacing: "-0.03em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.name}</div>
                  <div style={{ position: "absolute", left: 166, top: 92, fontFamily: SANS, fontSize: 30, fontWeight: 600, color: "#8b9098" }}>{r.visits}</div>
                  <GameButton w={btn.w} h={btn.h} size={32} label="Build" pressed={i === EGG_ROW ? pickPress : 0} style={{ right: 20, top: (168 - btn.h) / 2, opacity: i === EGG_ROW ? 1 : 0.35 + 0.65 * (1 - ez(t, W[49] - 0.1, W[49] + 0.15)) }} />
                </div>
              );
            })}
          </div>
          {/* page 2: twist + build */}
          {toTwist > 0 && (
            <div style={{ position: "absolute", inset: 0, opacity: toTwist, transform: `translate3d(${(1 - toTwist) * 120}px,0,0)` }}>
              <div style={{ position: "absolute", left: 40, right: 40, top: 150, height: 120, borderRadius: 24, background: "#121418", border: "2px solid #1f2227" }}>
                <Img src={icon(EGG)} style={{ position: "absolute", left: 18, top: 18, width: 84, height: 84, borderRadius: 20 }} />
                <div style={{ position: "absolute", left: 122, top: 24, fontFamily: SANS, fontSize: 34, fontWeight: 700, color: "#f3f4f6", letterSpacing: "-0.03em" }}>Throw An Egg Into Space</div>
                <div style={{ position: "absolute", left: 122, top: 68, fontFamily: SANS, fontSize: 26, fontWeight: 600, color: LIME }}>Keeps only the mechanic</div>
              </div>
              <div style={{ position: "absolute", left: 40, top: 312, fontFamily: SANS, fontSize: 36, fontWeight: 700, color: "#f3f4f6" }}>What's your twist?</div>
              <div style={{ position: "absolute", left: 40, right: 40, top: 370, height: 290, borderRadius: 28, background: "#060708", border: "2.5px solid rgba(166,255,77,0.55)", boxShadow: "0 0 0 8px rgba(166,255,77,0.08), inset 0 4px 0 rgba(0,0,0,0.5)" }}>
                <div style={{ position: "absolute", left: 34, right: 34, top: 34, fontFamily: SANS, fontSize: 48, fontWeight: 600, color: "#f4f5f6", letterSpacing: "-0.02em", lineHeight: 1.22 }}>
                  {twistTyped}
                  {t < tBuildIn && <span style={{ display: "inline-block", width: 5, height: 52, marginLeft: 3, background: LIME, verticalAlign: -8, opacity: caret(t) ? 1 : 0 }} />}
                </div>
              </div>
              <div style={{ position: "absolute", left: 40, right: 40, top: 720, height: 190, opacity: Math.min(1, buildIn * 1.6), transform: `scale(${lerp(0.5, 1, buildIn)})` }}>
                <GameButton w={APP.w - 80} h={190} size={84} pressed={press} label="Build" style={{ left: 0, top: 0 }} />
              </div>
            </div>
          )}
        </div>
      )}
      {t >= W[49] - 0.35 && t < tTwist + 0.2 && <Pointer x={ptrX} y={ptrY} press={pickPress} opacity={ptrIn * (1 - ez(t, tTwist, tTwist + 0.2))} />}
      <Ring t={t} at={tPick} x={btn.x + 85} y={rowY(EGG_ROW) + 84} color={LIME_EDGE} size={200} />
      <Ring t={t} at={tPress} x={540} y={APP.y + 720 + 95} color={LIME_EDGE} size={600} />
      <Ring t={t} at={tPress + 0.08} x={540} y={APP.y + 720 + 95} color={BLUE} size={900} />
      <Burst t={t} at={tPress} x={540} y={APP.y + 815} n={22} />
      {t >= tPress && t < tPress + 0.12 && <AbsoluteFill style={{ background: "#fff", opacity: 0.55 * (1 - ez(t, tPress, tPress + 0.12)), zIndex: 90 }} />}
    </Scene>
  );
}

/* --------------------------------- 7. writes, builds, tests the game */

const CODE = [
  "local Snowball = Throwable.new(\"Snowball\")",
  "",
  "Snowball.Landed:Connect(function(plr, planet)",
  "  local pet = Pets.freeze(planet)",
  "  Pen.add(plr, pet)",
  "  Cash.give(plr, pet.Value)",
  "end)",
  "",
  "Shop.add(\"Bigger Arm\", { price = 250 })",
  "Arenas.unlock(\"Moon\", { strength = 40 })",
];

function Builds({ t }: { t: number }) {
  const a = T_BUILDS;
  const b = T_PUBLISH;
  const P = { x: 70, y: 300, w: 940, h: 980 };
  const tMap = W[59] - 0.12;
  const tTest = W[62] - 0.05;
  const toMap = ez(t, tMap, tMap + 0.28, INOUT);
  const chars = Math.floor(ez(t, a + 0.1, tMap, Easing.linear) * CODE.join("\n").length);
  let left = chars;
  const cols = 9;
  const rows = 9;
  const tw = P.w / cols;
  const th = P.h / rows;
  const checks = [
    { label: "Scripts written", at: tTest + 0.02 },
    { label: "Map built", at: tTest + 0.22 },
    { label: "Game tested", at: W[65] - 0.02 },
  ];
  return (
    <Scene t={t} a={a} b={b}>
      <div style={{ position: "absolute", left: P.x, top: P.y, width: P.w, height: P.h, borderRadius: 44, overflow: "hidden", background: "#0b0c0f", boxShadow: "0 50px 110px rgba(20,30,70,0.28), 0 12px 30px rgba(20,30,70,0.16)" }}>
        {/* code */}
        <div style={{ position: "absolute", inset: 0, opacity: 1 - toMap, transform: `translate3d(0, ${-toMap * 160}px, 0) scale(${lerp(1, 0.92, toMap)})` }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 96, background: "#121418", borderBottom: "2px solid #1d2025", display: "flex", alignItems: "center", gap: 14, paddingLeft: 36 }}>
            {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
              <div key={c} style={{ width: 22, height: 22, borderRadius: 11, background: c }} />
            ))}
            <span style={{ marginLeft: 24, fontFamily: SANS, fontSize: 30, fontWeight: 650, color: "#cfd3d8" }}>Snowball.server.luau</span>
          </div>
          <div style={{ position: "absolute", left: 36, right: 30, top: 140, fontFamily: "Geist Mono, ui-monospace, monospace", fontSize: 29, lineHeight: 1.6, color: "#e6e8eb", whiteSpace: "pre" }}>
            {CODE.map((ln, i) => {
              const shown = ln.slice(0, Math.max(0, left));
              left -= ln.length + 1;
              const m = shown.match(/^(\s*)(local|end|function)(.*)$/);
              return (
                <div key={i} style={{ display: "flex", gap: 26, opacity: shown.length || ln === "" ? 1 : 0 }}>
                  <span style={{ color: "#4b5059", width: 34, textAlign: "right" }}>{i + 1}</span>
                  <span>
                    {m ? (
                      <>
                        {m[1]}
                        <span style={{ color: "#c792ff" }}>{m[2]}</span>
                        {m[3]}
                      </>
                    ) : (
                      shown
                    )}
                    {left <= 0 && left > -(ln.length + 1) - 1 && t < tMap && <span style={{ display: "inline-block", width: 16, height: 36, background: LIME, verticalAlign: -6, opacity: caret(t) ? 1 : 0.3 }} />}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        {/* map: blocks fall in */}
        {toMap > 0 &&
          Array.from({ length: cols * rows }, (_, i) => {
            const c = i % cols;
            const r = Math.floor(i / cols);
            const order = (rows - 1 - r) * 0.06 + ((c * 7 + r * 3) % 9) * 0.02;
            const at = tMap + 0.08 + order;
            const p = ez(t, at, at + 0.35, Easing.bezier(0.3, 1.3, 0.5, 1));
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: c * tw,
                  top: r * th,
                  width: tw + 0.8,
                  height: th + 0.8,
                  backgroundImage: `url(${staticFile("explainer/space.jpg")})`,
                  backgroundSize: `${(P.h * 16) / 9}px ${P.h}px`,
                  backgroundPosition: `${-c * tw - ((P.h * 16) / 9 - P.w) / 2}px ${-r * th}px`,
                  opacity: Math.min(1, p * 3),
                  transform: `translate3d(0, ${(1 - p) * -(P.h + 80)}px, 0)`,
                }}
              />
            );
          })}
        {toMap > 0 && <Tag style={{ left: 26, top: 26, opacity: toMap }}>Illustration</Tag>}
        <Tag style={{ right: 26, top: 26 }}>Demo</Tag>
        {/* checks */}
        <div style={{ position: "absolute", left: 60, right: 60, bottom: 60, display: "flex", flexDirection: "column", gap: 18 }}>
          {checks.map((c) => {
            const p = sp(t, c.at, { damping: 12, stiffness: 260 });
            if (t < c.at) return null;
            return (
              <div key={c.label} style={{ display: "flex", alignItems: "center", gap: 22, height: 104, padding: "0 30px", borderRadius: 26, background: "rgba(11,12,15,0.86)", border: "2px solid rgba(166,255,77,0.45)", opacity: Math.min(1, p * 1.6), transform: `translate3d(${(1 - Math.min(1, p)) * -120}px,0,0) scale(${lerp(0.8, 1, p)})` }}>
                <Check size={56} />
                <span style={{ fontFamily: SANS, fontSize: 46, fontWeight: 750, color: "#f4f5f6", letterSpacing: "-0.03em" }}>{c.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </Scene>
  );
}

/* --------------------------------------------- 8. publish it, live */

function Publish({ t }: { t: number }) {
  const a = T_PUBLISH;
  const b = T_END;
  const tPress = W[67] + 0.04;
  const tLive = W[72] - 0.02;
  const press = t >= tPress - 0.04 && t < tPress + 0.14 ? 1 : 0;
  const prog = ez(t, tPress + 0.1, tLive - 0.04, Easing.bezier(0.4, 0, 0.3, 1));
  const cardIn = sp(t, a + 0.02, { damping: 15, stiffness: 170 });
  const btnIn = sp(t, a + 0.12, { damping: 13, stiffness: 220 });
  const live = sp(t, tLive, { damping: 11, stiffness: 220 });
  const glow = ez(t, tLive, tLive + 0.25);
  const btnOut = ez(t, tLive - 0.05, tLive + 0.08, IN);
  return (
    <Scene t={t} a={a} b={b}>
      <div style={{ position: "absolute", left: 90, top: 230, width: 900, height: 506, opacity: Math.min(1, cardIn * 1.6), transform: `translate3d(0, ${(1 - Math.min(1, cardIn)) * 120}px, 0) rotate(${lerp(-5, -1.5, Math.min(1, cardIn))}deg) scale(${1 + live * 0.035 - (1 - Math.min(1, cardIn)) * 0.1})` }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 44, overflow: "hidden", boxShadow: `0 50px 110px rgba(20,30,70,0.28), 0 0 0 ${glow * 10}px rgba(166,255,77,${glow})` }}>
          <Img src={staticFile("explainer/space.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.05 + (t - a) * 0.02})` }} />
          <Tag style={{ left: 24, bottom: 24 }}>Illustration</Tag>
        </div>
      </div>
      <div style={{ position: "absolute", left: 100, top: 790, ...type(62), opacity: ez(t, a + 0.1, a + 0.35), transform: `translate3d(${(1 - ez(t, a + 0.1, a + 0.4)) * -60}px,0,0)` }}>Snowball Into Space</div>
      {t < tLive + 0.1 && (
        <div style={{ position: "absolute", left: 110, top: 900, width: 860, height: 170, opacity: Math.min(1, btnIn * 1.5) * (1 - btnOut), transform: `scale(${lerp(0.6, 1, btnIn) * lerp(1, 0.85, btnOut)})` }}>
          <GameButton w={860} h={170} size={70} pressed={press} label={prog > 0 ? `Publishing ${Math.round(prog * 100)}%` : "Publish"} style={{ left: 0, top: 0 }} />
          {prog > 0 && <div style={{ position: "absolute", left: 24, bottom: 30, height: 10, width: (860 - 48) * prog, borderRadius: 5, background: "rgba(11,20,4,0.4)" }} />}
        </div>
      )}
      {t >= tLive && (
        <div style={{ position: "absolute", left: 110, top: 900, width: 860, height: 170, borderRadius: 40, background: INK, display: "flex", alignItems: "center", justifyContent: "center", gap: 26, zIndex: 70, opacity: Math.min(1, live * 1.8), transform: `scale(${lerp(0.5, 1, live)})`, boxShadow: "0 30px 70px rgba(20,30,70,0.3)" }}>
          <div style={{ transform: `scale(${lerp(0.2, 1, sp(t, tLive + 0.1, { damping: 9, stiffness: 300 }))}) rotate(${lerp(-90, 0, Math.min(1, sp(t, tLive + 0.1, { damping: 12, stiffness: 200 })))}deg)` }}>
            <Check size={92} />
          </div>
          <span style={{ fontFamily: SANS, fontSize: 72, fontWeight: 800, color: "#f4f5f6", letterSpacing: "-0.045em" }}>It's live.</span>
        </div>
      )}
      <Ring t={t} at={tPress} x={540} y={985} color={LIME_EDGE} size={500} />
      <Ring t={t} at={tLive} x={540} y={985} color={BLUE} size={900} />
      <Burst t={t} at={tLive + 0.05} x={540} y={985} n={30} z={60} />
    </Scene>
  );
}

/* ---------------------------------------------------- 9. end card */

function EndCard({ t }: { t: number }) {
  const a = T_END;
  const logo = sp(t, a + 0.02, { damping: 12, stiffness: 150 });
  const btn = sp(t, W[76] - 0.1, { damping: 11, stiffness: 220 });
  const url = sp(t, W[78] - 0.06, { damping: 12, stiffness: 220 });
  const press = t >= W[78] - 0.02 && t < W[78] + 0.14 ? 1 : 0;
  const push = 1 + Math.max(0, t - a) * 0.008;
  return (
    <Scene t={t} a={a} b={END}>
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 430, display: "flex", flexDirection: "column", alignItems: "center", gap: 26, opacity: Math.min(1, logo * 1.6), transform: `scale(${lerp(0.5, 1, logo)})` }}>
          <div style={{ width: 230, height: 230, borderRadius: 56, background: "#0b0c0f", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 40px 80px rgba(20,30,70,0.3)", transform: `rotate(${lerp(-14, 0, Math.min(1, logo))}deg)` }}>
            <LogoMark size={170} />
          </div>
          <div style={{ ...type(150), fontWeight: 750 }}>risebrick</div>
        </div>
        <div style={{ position: "absolute", left: 110, top: 990, width: 860, height: 180, opacity: Math.min(1, btn * 1.6), transform: `scale(${lerp(0.5, 1, btn)})` }}>
          <GameButton w={860} h={180} size={66} pressed={press} label="Join the waitlist" style={{ left: 0, top: 0 }} />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 1240, textAlign: "center", opacity: Math.min(1, url * 1.6), transform: `scale(${lerp(0.6, 1, url)})` }}>
          <span style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 140, color: BLUE, letterSpacing: "-0.03em" }}>risebrick.com</span>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 1420, textAlign: "center", fontFamily: SANS, fontSize: 38, fontWeight: 600, color: GREY, opacity: ez(t, W[78] + 0.4, W[78] + 0.8) }}>Launching soon · for Roblox developers, 18+</div>
      </AbsoluteFill>
    </Scene>
  );
}

/* ------------------------------------------------------------ sound */

function keyTimes(a: number, b: number, n: number) {
  return Array.from({ length: n }, (_, k) => a + ((b - a) * (k + (Math.sin(k * 7.3) * 0.25 + 0.5) * 0.6)) / n);
}

const SFX: { at: number; file: string; volume: number }[] = [
  { at: 0, file: "whoosh", volume: 0.45 },
  ...Array.from({ length: 9 }, (_, i) => ({ at: W[4] + i * 0.13, file: "tick", volume: 0.18 })),
  { at: W[8] - 0.03, file: "impact", volume: 0.45 },
  { at: T_THROW - 0.05, file: "whoosh", volume: 0.4 },
  { at: W[14] - 0.15, file: "whoosh-long", volume: 0.4 },
  { at: W[15], file: "impact", volume: 0.3 },
  { at: T_WHOLE - 0.05, file: "whoosh", volume: 0.4 },
  { at: T_CHARTS - 0.05, file: "whoosh-long", volume: 0.4 },
  { at: W[30] - 0.06, file: "impact", volume: 0.45 },
  { at: W[31] - 0.1, file: "whoosh", volume: 0.3 },
  { at: W[41] - 0.25, file: "whoosh", volume: 0.4 },
  { at: T_SITE - 0.05, file: "whoosh", volume: 0.4 },
  ...keyTimes(W[44] - 0.05, WE[44] - 0.15, 10).map((at, k) => ({ at, file: `key-${(k % 4) + 1}`, volume: 0.35 })),
  { at: WE[44] - 0.08, file: "whoosh", volume: 0.35 },
  { at: W[49] + 0.31, file: "click", volume: 0.65 },
  { at: W[50] - 0.12, file: "whoosh", volume: 0.25 },
  ...keyTimes(W[50] + 0.05, WE[52] + 0.05, 22).map((at, k) => ({ at, file: `key-${(k % 4) + 1}`, volume: 0.3 })),
  { at: W[54] - 0.01, file: "click", volume: 0.8 },
  { at: W[54], file: "impact", volume: 0.5 },
  { at: T_BUILDS - 0.05, file: "whoosh-long", volume: 0.4 },
  ...keyTimes(T_BUILDS + 0.1, W[59] - 0.12, 12).map((at, k) => ({ at, file: `key-${(k % 4) + 1}`, volume: 0.16 })),
  { at: W[59] - 0.12, file: "whoosh", volume: 0.35 },
  { at: W[62] - 0.03, file: "tick", volume: 0.5 },
  { at: W[62] + 0.17, file: "tick", volume: 0.5 },
  { at: W[65] - 0.04, file: "tick", volume: 0.55 },
  { at: T_PUBLISH - 0.05, file: "whoosh", volume: 0.4 },
  { at: W[67], file: "click", volume: 0.7 },
  { at: W[67] + 0.1, file: "riser", volume: 0.3 },
  { at: W[72] - 0.03, file: "impact", volume: 0.5 },
  { at: T_END - 0.06, file: "whoosh-long", volume: 0.45 },
  { at: W[78] - 0.04, file: "click", volume: 0.65 },
];

function Sound() {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const bed = interpolate(t, [0, 28.9, END], [0.22, 0.26, 0.3], clamp);
  return (
    <>
      <Sequence from={f(VO)} layout="none">
        <Audio src={staticFile("voiceover/short.mp3")} volume={1} />
      </Sequence>
      <Audio src={staticFile("sfx/short-beat.wav")} volume={bed} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={Math.max(0, f(s.at))} durationInFrames={f(2.4)} layout="none">
          <Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} />
        </Sequence>
      ))}
    </>
  );
}

/* -------------------------------------------------------------- main */

export function Short() {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const cam = camera(t);
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.s})` }}>
        <Hook t={t} />
        <Throw t={t} />
        <Whole t={t} />
        <Charts t={t} />
        <Trick t={t} />
        <Site t={t} />
        <Builds t={t} />
        <Publish t={t} />
        <EndCard t={t} />
        <Captions t={t} />
      </AbsoluteFill>
      <Sound />
    </AbsoluteFill>
  );
}
