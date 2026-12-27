/**
 * Times, type and small parts of "How to Make Roblox Games With Claude (FREE SKILL)" (16:9, 60 fps).
 * Look: near-black, off-white, lime; Nunito Black; solid blocks with a hard lower edge; one idea per frame.
 * One thing always turns into the next one. Red is only used for bugs.
 * Every word takes its time from words.json; the 3D film (mascot/dog.py) reads the same file.
 */
import type React from "react";
import { Img, staticFile } from "remotion";
import RAW from "./words.json";

export const WORDS = RAW as { w: string; s: number; e: number }[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const N = WORDS.map((w) => norm(w.w));
const index = (phrase: string, nth: number) => {
  const p = phrase.split(/\s+/).map(norm).filter(Boolean);
  for (let i = 0; i <= N.length - p.length; i++) if (p.every((x, j) => N[i + j] === x) && --nth === 0) return i;
  throw new Error(`not spoken: ${phrase}`);
};
/** film time of the k-th word of a spoken phrase, same rule as say() in mascot/dog.py */
export const say = (phrase: string, k = 0, nth = 1) => WORDS[index(phrase, nth) + k].s;
export const end = (phrase: string, nth = 1) => WORDS[index(phrase, nth) + phrase.split(/\s+/).length - 1].e;
export const LAST = WORDS[WORDS.length - 1].e;

export const INK = "#101316", OFF = "#f4f3ee", LIME = "#a6ff4d", EDGE = "#6fc41f", RED = "#ff3b3b", GREY = "#b9beb8", FONT = '"Nunito", sans-serif';
/** calm background of every step */
export const BG = { rise: INK, one: OFF, two: "#dcefc6", three: "#16241c", four: "#dbe4e8", five: "#c9f28f", end: "#16241c" };
export const B = 150, S = 56;

export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const glide = (t: number, a: number, b: number) => { const u = clamp((t - a) / (b - a)); return u * u * u * (u * (u * 6 - 15) + 10); };
/** fast start, long soft landing */
export const settle = (t: number, a: number, d = 0.7) => { const u = clamp((t - a) / d); return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u) * (1 - u); };
/** soft spring 0 -> 1 with a small overshoot */
export const spring = (t: number, a: number, f = 13, z = 9) => (t <= a ? 0 : 1 - Math.exp(-z * (t - a)) * (Math.cos(f * (t - a)) + (z / f) * Math.sin(f * (t - a))));
export const bump = (t: number, a: number, d = 0.35) => Math.sin(Math.PI * clamp((t - a) / d));
/** 0 -> 1 -> 0 */
export const inout = (t: number, a: number, b: number, d = 0.35) => Math.min(spring(t, a), 1 - glide(t, b, b + d));
export const mixc = (a: string, b: string, k: number) => { const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], clamp(k)))).join(",")})`; };

/** values that move from state to state: keys = [[time, [values]], ...], every move takes d seconds and ends soft */
export function track(t: number, keys: [number, number[]][], d = 0.62) {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) { const k = settle(t, keys[i][0], d); if (k <= 0) break; v = v.map((x, j) => lerp(x, keys[i][1][j], k)); }
  return v;
}

/* ------------------------------------------------------------ type */
/** Words land one by one when they are spoken. "/" = new line, *word* = lime (or accent). p = spoken words if they differ. */
export function Say({ t, show, p, nth = 1, size = B, color = INK, accent, x = 960, y, align = "center", out = 1e9, a, gap = 0.07, lead = 0.08, lh = 1.0, z, k0 = 1 }: { t: number; show: string; p?: string; nth?: number; size?: number; color?: string; accent?: string; x?: number; y: number; align?: "center" | "left"; out?: number; a?: number; gap?: number; lead?: number; lh?: number; z?: number; k0?: number }) {
  const rows = show.split(" / ").map((r) => r.split(" ")), i0 = a === undefined ? index(p ?? show.replace(/[*/]/g, " "), nth) : 0;
  const first = a ?? WORDS[i0].s;
  if (t < first - 0.3 || t > out + 0.5) return null;
  let n = 0;
  return (
    <div style={{ position: "absolute", left: align === "center" ? x - 1200 : x, width: align === "center" ? 2400 : undefined, top: y, zIndex: z, fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: `${size * lh}px`, letterSpacing: "-0.035em", whiteSpace: "nowrap", color, transform: `scale(${k0})` }}>
      {rows.map((r, j) => (
        <div key={j} style={{ display: "flex", justifyContent: align === "center" ? "center" : "flex-start", gap: size * 0.25 }}>
          {r.map((raw) => {
            const i = n++, hot = raw.includes("*"), w = raw.replace(/\*/g, ""), at = (a === undefined ? WORDS[i0 + i].s : a + i * gap) - lead, k = spring(t, at, 15, 11), o = clamp((t - out + 0.08 - i * 0.008) / 0.15);
            return <span key={i} style={{ display: "inline-block", color: hot ? accent ?? LIME : undefined, opacity: clamp((t - at) / 0.1) * (1 - o * o), transform: `translateY(${((1 - k) * 0.42 - o * o * 0.5) * size}px) scale(${lerp(0.72, 1, k)})`, transformOrigin: "50% 100%" }}>{w}</span>;
          })}
        </div>
      ))}
    </div>
  );
}
export const Txt = ({ children, x, y, size = S, color = INK, w, align = "left", o = 1, style }: { children: React.ReactNode; x: number; y: number; size?: number; color?: string; w?: number; align?: "left" | "center" | "right"; o?: number; style?: React.CSSProperties }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, fontFamily: FONT, fontSize: size, fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.05, color, opacity: o, whiteSpace: "nowrap", ...style }}>{children}</div>
);
/** text that is being typed between two times */
export const typed = (s: string, t: number, a: number, b: number) => s.slice(0, Math.round(clamp((t - a) / (b - a)) * s.length));
export const Caret = ({ t, size, c = INK, on = true }: { t: number; size: number; c?: string; on?: boolean }) => <span style={{ display: "inline-block", width: size * 0.07, height: size * 0.9, borderRadius: 9, background: c, verticalAlign: `-${size * 0.12}px`, marginLeft: size * 0.06, opacity: on && Math.cos(t * 7) > -0.3 ? 1 : 0 }} />;

/* ------------------------------------------------------------ blocks */
/** solid block with a hard lower edge; x, y = centre. studs = how far the studs are out (0..1) */
export function Block({ x, y, w, h, r = 34, c = OFF, e, edge = 16, k = 1, rot = 0, studs = 0, nst = 3, children, style, z, press = 0 }: { x: number; y: number; w: number; h: number; r?: number; c?: string; e?: string; edge?: number; k?: number; rot?: number; studs?: number; nst?: number; children?: React.ReactNode; style?: React.CSSProperties; z?: number; press?: number }) {
  if (k <= 0.001) return null;
  const ed = e ?? (c === LIME ? EDGE : c === INK || c === "#22282e" ? "#000000" : "#c9c8bd"), dn = press * edge * 0.8;
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `rotate(${rot}deg) scale(${k})`, zIndex: z, ...style }}>
      {studs > 0 && Array.from({ length: nst }, (_, i) => { const sw = Math.min(150, (w / nst) * 0.52), sh = 34; return <div key={i} style={{ position: "absolute", left: (w * (i + 0.5)) / nst - sw / 2, top: -sh * studs + dn, width: sw, height: sh + 30, borderRadius: 13, background: c, boxShadow: `inset 0 -${sh * 0.0}px 0 ${ed}`, filter: "brightness(0.94)" }} />; })}
      <div style={{ position: "absolute", left: 0, right: 0, top: r, bottom: -edge, borderRadius: r, background: ed }} />
      <div style={{ position: "absolute", inset: 0, top: dn, bottom: -dn, borderRadius: r, background: c, overflow: "hidden" }}>{children}</div>
    </div>
  );
}
export const Mid = ({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) => <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT, fontWeight: 900, letterSpacing: "-0.03em", whiteSpace: "nowrap", color: INK, ...style }}>{children}</div>;

/* ------------------------------------------------------------ objects */
/** part of the square picture an object fills: height, lower edge */
export const FIT: Record<string, [number, number]> = { chair: [0.85, 0.94], car: [0.45, 0.74], bus: [0.44, 0.72], house: [0.665, 0.86] };
export const Obj = ({ n, x, y, s, k = 1, rot = 0, z, sq = 0, style }: { n: string; x: number; y: number; s: number; k?: number; rot?: number; z?: number; sq?: number; style?: React.CSSProperties }) => k <= 0.001 ? null : (
  <Img src={staticFile(`props/dog/${n}.webp`)} style={{ position: "absolute", left: x - s / 2, top: y - s / 2, width: s, height: s, zIndex: z, transform: `rotate(${rot}deg) scale(${k * (1 + sq * 0.5)}, ${k * (1 - sq)})`, transformOrigin: "50% 92%", ...style }} />
);
/** the walking dog, a loop of 48 pictures; y = ground under his feet, h = his height */
export const Pup = ({ t, x, y, h, k = 1, go = 1, flip, z, sq = 0, style }: { t: number; x: number; y: number; h: number; k?: number; go?: number; flip?: boolean; z?: number; sq?: number; style?: React.CSSProperties }) => {
  if (k <= 0.001) return null;
  const s = h / 0.64, i = ((Math.floor(t * 60 * go) % 48) + 48) % 48;
  return <Img src={staticFile(`props/dog/dog_${String(i).padStart(2, "0")}.webp`)} style={{ position: "absolute", left: x - s * 0.53, top: y - s * 0.812, width: s, height: s, zIndex: z, transformOrigin: "53% 81.2%", transform: `scale(${k * (flip ? -1 : 1) * (1 + sq * 0.5)}, ${k * (1 - sq)})`, ...style }} />;
};
/** picture of the 3D film for film time t (transparent). EVERY = 2 while only every second picture is rendered */
export const EVERY: number = 2;
export const Plate = ({ t, a, b, style }: { t: number; a: number; b: number; style?: React.CSSProperties }) => {
  const f = Math.floor(Math.min(b, Math.max(a, t)) * 60 + 0.01);
  return <Img src={staticFile(`props/dog3d/d_${String(f - (f % EVERY)).padStart(5, "0")}.webp`)} style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, ...style }} />;
};
export const Example = ({ t, a, b, dark, x = 48, y = 966 }: { t: number; a: number; b: number; dark?: boolean; x?: number; y?: number }) => {
  const k = Math.min(settle(t, a, 0.4), 1 - glide(t, b - 0.2, b));
  return k <= 0 ? null : <div style={{ position: "absolute", left: x, top: y, zIndex: 40, opacity: k, padding: "12px 26px 14px", borderRadius: 22, background: dark ? OFF : INK, color: dark ? INK : OFF, fontFamily: FONT, fontWeight: 900, fontSize: 40, letterSpacing: "-0.02em" }}>Animated example</div>;
};
export const Ring = ({ x, y, r, k, c = INK, bg = "rgba(16,19,22,0.14)", w = 18, children, s = 1 }: { x: number; y: number; r: number; k: number; c?: string; bg?: string; w?: number; children?: React.ReactNode; s?: number }) => {
  const q = 2 * Math.PI * (r - w / 2);
  return s <= 0.001 ? null : (
    <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, transform: `scale(${s})` }}>
      <svg width={r * 2} height={r * 2} style={{ transform: "rotate(-90deg)", position: "absolute" }}><circle cx={r} cy={r} r={r - w / 2} fill="none" stroke={bg} strokeWidth={w} /><circle cx={r} cy={r} r={r - w / 2} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeDasharray={q} strokeDashoffset={q * (1 - clamp(k))} opacity={k > 0.004 ? 1 : 0} /></svg>
      <Mid style={{ color: c }}>{children}</Mid>
    </div>
  );
};
export const Tick = ({ size, k = 1, c = LIME, m = INK }: { size: number; k?: number; c?: string; m?: string }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={{ flexShrink: 0, display: "block", transform: `scale(${Math.max(0, k)})` }}><circle cx={24} cy={24} r={24} fill={c} /><path d="M13.500 25 21 32.500 35 17" fill="none" stroke={m} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={34} strokeDashoffset={34 * (1 - clamp(k * 1.3 - 0.3))} /></svg>
);
export const Pointer = ({ x, y, s = 110, k = 1, press = 0, z = 60 }: { x: number; y: number; s?: number; k?: number; press?: number; z?: number }) => k <= 0 ? null : (
  <svg width={s} height={s} viewBox="0 0 24 24" style={{ position: "absolute", left: x, top: y, zIndex: z, opacity: clamp(k * 2), transform: `scale(${1 - 0.16 * press})`, transformOrigin: "20% 10%" }}><path d="M4 2.500v16.600l4.400-3.900 2.900 6.300 3.200-1.500-2.900-6.200h6z" fill={INK} stroke={OFF} strokeWidth={1.7} strokeLinejoin="round" /></svg>
);
/** Risebrick mark, same drawing as components/ui/Logo.tsx */
export const Mark = ({ w, id = "m", dark }: { w: number; id?: string; dark?: boolean }) => (
  <svg viewBox="4 14 92 76" width={w} height={(w * 76) / 92} style={{ flexShrink: 0, display: "block" }}>
    <defs><linearGradient id={`rb${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={dark ? "#2b3238" : "#B8FF6A"} /><stop offset="1" stopColor={dark ? INK : "#8FE438"} /></linearGradient></defs>
    {[[16, 50, 10], [42, 36, 24], [68, 18, 42]].map(([x, y, h]) => <rect key={x} x={x} y={y} width="16" height={h + 4} rx="3.500" fill={`url(#rb${id})`} />)}
    <rect x="8" y="64" width="84" height="26" rx="7" fill={dark ? "#000" : "#3F8A12"} /><rect x="8" y="58" width="84" height="26" rx="7" fill={`url(#rb${id})`} />
  </svg>
);
/** own icon for Roblox Studio: a block with studs, no official logo */
export const StudioIcon = ({ s }: { s: number }) => <svg width={s} height={s} viewBox="0 0 48 48" style={{ display: "block", flexShrink: 0 }}><rect width={48} height={48} rx={12} fill={INK} /><rect x={12} y={12} width={8} height={7} rx={2} fill={LIME} /><rect x={28} y={12} width={8} height={7} rx={2} fill={LIME} /><rect x={9} y={16} width={30} height={20} rx={5} fill={LIME} /></svg>;
/** the skill as a thing: a page with a folded corner */
export function SkillFile({ x, y, h, k = 1, rot = 0, zip = 0, z, fold = 1, name = true }: { x: number; y: number; h: number; k?: number; rot?: number; zip?: number; z?: number; fold?: number; name?: boolean }) {
  const w = h * 0.78, f = h * 0.22 * fold, r = h * 0.08;
  return k <= 0.001 ? null : (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, zIndex: z, transform: `rotate(${rot}deg) scale(${k})` }}>
      <svg width={w} height={h * 1.04} style={{ position: "absolute", overflow: "visible" }}>
        <path d={`M${r} ${h * 0.035}H${w - f}L${w} ${f + h * 0.035}V${h * 1.035 - r}Q${w} ${h * 1.035} ${w - r} ${h * 1.035}H${r}Q0 ${h * 1.035} 0 ${h * 1.035 - r}V${r}Q0 ${h * 0.035} ${r} ${h * 0.035}Z`} fill={EDGE} />
        <path d={`M${r} 0H${w - f}L${w} ${f}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`} fill={LIME} />
        <path d={`M${w - f} 0V${f * 0.7}Q${w - f} ${f} ${w - f * 0.7} ${f}H${w}Z`} fill={EDGE} />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: h * 0.24, display: "flex", justifyContent: "center" }}><Mark w={h * 0.42} id={`f${Math.round(h)}`} dark /></div>
      {name && <div style={{ position: "absolute", left: 0, right: 0, top: h * 0.7, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: h * 0.145, letterSpacing: "-0.03em", color: INK }}>skill.zip</div>}
      {zip > 0 && <div style={{ position: "absolute", left: w * 0.07, top: h * 0.05, width: w * 0.12, height: h * 0.94 * zip, background: `repeating-linear-gradient(${INK} 0 ${h * 0.03}px, transparent ${h * 0.03}px ${h * 0.06}px)`, opacity: 0.85 }} />}
    </div>
  );
}
/** face of a friend / player, own drawing */
export const Friend = ({ x, y, s, k = 1, happy = 1, lx = 0, c = "#e8c9a4", hair = "#4a4f57" }: { x: number; y: number; s: number; k?: number; happy?: number; lx?: number; c?: string; hair?: string }) => k <= 0.001 ? null : (
  <svg width={s} height={s} viewBox="0 0 100 100" style={{ position: "absolute", left: x - s / 2, top: y - s / 2, transform: `scale(${k})`, overflow: "visible" }}>
    <rect x={12} y={16} width={76} height={78} rx={20} fill="rgba(0,0,0,0.22)" /><rect x={12} y={10} width={76} height={78} rx={20} fill={c} /><path d="M8 40V26Q8 4 32 4H70Q92 4 92 26V40Q80 26 62 28 38 30 30 26 22 38 8 40Z" fill={hair} />
    <rect x={30 + lx * 5} y={44} width={10} height={17} rx={5} fill={INK} /><rect x={60 + lx * 5} y={44} width={10} height={17} rx={5} fill={INK} />
    <path d={`M34 ${70 + (1 - happy) * 5}Q50 ${70 + happy * 14 - (1 - happy) * 4} 66 ${70 + (1 - happy) * 5}`} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
  </svg>
);

/* ------------------------------------------------------------ stage */
/** a section of the film: its background opens out of a block at `from` (centre x, y, width, height) */
export function Scene({ t, a, b, c, from = [960, 540, 300, 300], d = 0.6, children, z }: { t: number; a: number; b: number; c: string; from?: number[]; d?: number; children: React.ReactNode; z?: number }) {
  if (t < a || t >= b) return null;
  const k = a <= 0 ? 1 : glide(t, a, a + d), [x, y, w, h] = from, g = spring(t, a - 0.02) * 0 + 1;
  const l = lerp(x - w / 2, 0, k), r = lerp(1920 - x - w / 2, 0, k), tp = lerp(y - h / 2, 0, k), bo = lerp(1080 - y - h / 2, 0, k);
  return <div style={{ position: "absolute", inset: 0, background: c, overflow: "hidden", zIndex: z, isolation: "isolate", opacity: g, clipPath: k < 1 ? `inset(${tp}px ${r}px ${bo}px ${l}px round ${lerp(48, 0, k)}px)` : undefined, fontFamily: FONT }}>{children}</div>;
}
/** step badge, top left: stays while the step runs */
export const Badge = ({ t, a, n, name, dark, hold = 0.75 }: { t: number; a: number; n: number; name: string; dark?: boolean; hold?: number }) => {
  const k = settle(t, a, 0.6), q = settle(t, a + hold, 0.6), big = 420, small = 92, s = lerp(big, small, q);
  return (
    <>
      <div style={{ position: "absolute", left: lerp(960 - big / 2, 48, q), top: lerp(540 - big / 2, 44, q), width: s, height: s, borderRadius: s * 0.24, background: dark ? LIME : INK, color: dark ? INK : LIME, boxShadow: `0 ${s * 0.05}px 0 ${dark ? EDGE : "#000"}`, display: "grid", placeItems: "center", fontWeight: 900, fontSize: s * 0.74, lineHeight: 1, transform: `scale(${lerp(0.5, 1, k)}) rotate(${(1 - k) * -14}deg)`, zIndex: 30 }}>{n}</div>
      {q < 0.6 && <div style={{ position: "absolute", left: 0, right: 0, top: 800, textAlign: "center", fontWeight: 900, fontSize: B * 0.9, lineHeight: 1, letterSpacing: "-0.035em", color: dark ? OFF : INK, opacity: clamp(k * 2) * clamp(1 - q * 3), transform: `translateY(${(1 - k) * 120}px)`, zIndex: 30 }}>{name}</div>}
    </>
  );
};
const SIZES = ["", "chair", "car", "bus", "house"] as const;
/** the small dog in the corner: he grows after every step, the next size is a secret */
export const Corner = ({ t, step, dark, o = 1 }: { t: number; step: number; dark?: boolean; o?: number }) => {
  const h = [96, 128, 160, 192, 222][step];
  return o <= 0 ? null : (
    <div style={{ position: "absolute", inset: 0, opacity: o, zIndex: 25 }}>
      <Pup t={t} x={1920 - 40 - h * 0.72} y={1036} h={h} />
      <div style={{ position: "absolute", right: 40 + h * 1.5, top: 1036 - 74, padding: "4px 22px 6px", borderRadius: 20, background: dark ? "#2b3a31" : "#ffffff", color: dark ? OFF : INK, fontWeight: 900, fontSize: S }}>???</div>
    </div>
  );
};
/** "And he's a chair now." – the dog leaves the corner, grows to the size of the thing, the ??? block waits */
export function Reveal({ t, a, step, c, dark }: { t: number; a: number; step: 1 | 2 | 3 | 4; c: string; dark?: boolean }) {
  if (t < a) return null;
  const n = SIZES[step], k = settle(t, a, 0.5), h0 = [96, 128, 160, 192][step - 1], H = [0, 430, 440, 490, 580][step], col = dark ? OFF : INK, g = spring(t, a + 0.28, 11, 8), h = lerp(h0, H, 0.45 * k + 0.55 * g);
  const OH = [0, 430, 370, 400, 560][step], os = OH / FIT[n][0], gx = [0, 560, 470, 430, 450][step], ox = [0, 1090, 1140, 1130, 1130][step], gy = 850;
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 45 }}>
      <div style={{ position: "absolute", inset: 0, background: c, opacity: clamp(k * 3) }} />
      <div style={{ position: "absolute", left: 960 - 960 * k, width: 1920 * k, top: gy - 6, height: 12, background: col, opacity: 0.14 }} />
      <Obj n={n} x={ox} y={gy - os * (FIT[n][1] - 0.5)} s={os} k={spring(t, a + 0.14, 12, 9)} />
      <Pup t={t} x={lerp(1920 - 40 - h0 * 0.72, gx - H * 0.12, k)} y={lerp(1036, gy, k)} h={h} sq={-0.14 * bump(t, a + 0.3, 0.3)} />
      <Say t={t} show={`${n[0].toUpperCase()}${n.slice(1)} size.`} a={a + 0.28} y={92} color={col} />
      <Block x={1716} y={gy - 118} w={250} h={236} c={LIME} k={spring(t, a + 0.42)} studs={spring(t, a + 0.6)} nst={2}><Mid style={{ fontSize: 100 }}>???</Mid></Block>
    </div>
  );
}
