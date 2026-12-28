/**
 * Type, stages and parts of the film "How to Make Roblox Games With Claude (FREE SKILL)", second version (16:9, 60 fps).
 * Three stages only: dark (3D footage), white (thoughts), blue (steps and windows). Inter with a Newsreader italic for the word that counts.
 * One thing moves at a time; every frame is the average of several moments (Host.tsx), so moves blur like in a camera. Red is only for the bug.
 * Everything is a pure function of the film time t; spoken words set the times (words.json).
 */
import type React from "react";
import { continueRender, delayRender, Img, staticFile } from "remotion";
import RAW from "./words.json";

type Spoken = { w: string; s: number; e: number }[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** the spoken words of a film: the time of a phrase, and type that appears with the voice */
export function voiceOf(raw: unknown) {
  const WORDS = raw as Spoken, N = WORDS.map((w) => norm(w.w));
  const index = (phrase: string, nth: number) => {
    const p = phrase.split(/\s+/).map(norm).filter(Boolean);
    for (let i = 0; i <= N.length - p.length; i++) if (p.every((x, j) => N[i + j] === x) && --nth === 0) return i;
    throw new Error(`not spoken: ${phrase}`);
  };
  /** film time of the k-th word of a spoken phrase, same rule as say() in mascot/host.py */
  const say = (phrase: string, k = 0, nth = 1) => WORDS[index(phrase, nth) + k].s;
  const Say = (q: SayProps) => SayWords({ ...q, WORDS, index });
  return { WORDS, index, say, Say, LAST: WORDS[WORDS.length - 1].e };
}
export const { WORDS, say, Say, LAST } = voiceOf(RAW);

export const INK = "#17181c", SOFT = "#7b7f8c", BLUE = "#0a6fe0", SKY = "#83c3ff", RED = "#e5342b", CREAM = "#faf9f7", SANS = '"InterV", sans-serif', SERIF = '"NewsreaderV", serif';
export const LIFT = "0 50px 90px -30px rgba(10,20,50,0.40), 0 14px 34px rgba(10,20,50,0.13)";

let loaded = false;
export function loadHostFonts() {
  if (loaded || typeof document === "undefined") return;
  loaded = true;
  const h = delayRender("host fonts");
  Promise.all([
    new FontFace("InterV", `url(${staticFile("fonts/inter-latin-opsz.woff2")}) format("woff2")`, { weight: "100 900" }),
    new FontFace("NewsreaderV", `url(${staticFile("fonts/newsreader-latin-opsz-italic.woff2")}) format("woff2")`, { weight: "200 800", style: "italic" }),
    new FontFace("Geist Mono", `url(${staticFile("fonts/GeistMono-Variable.woff2")}) format("woff2")`, { weight: "100 900" }),
    ...([700, 800, 900] as const).map((w) => new FontFace("Montserrat", `url(${staticFile(`fonts/montserrat-latin-${w}-normal.woff2`)}) format("woff2")`, { weight: String(w) })),
  ].map((f) => f.load())).then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(h); });
}

/* ------------------------------------------------------------ time */
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const glide = (t: number, a: number, b: number) => { const u = clamp((t - a) / (b - a)); return u * u * u * (u * (u * 6 - 15) + 10); };
/** fast start, long soft landing */
export const settle = (t: number, a: number, d = 0.9) => { const u = clamp((t - a) / d); return 1 - Math.pow(1 - u, 4.2); };
export const bump = (t: number, a: number, d = 0.35) => Math.sin(Math.PI * clamp((t - a) / d));
export const typed = (s: string, t: number, a: number, b: number) => s.slice(0, Math.round(clamp((t - a) / (b - a)) * s.length));
/** values that move from state to state: keys = [[start, [values], seconds?], ...] */
export function track(t: number, keys: [number, number[], number?][], d = 0.9) {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) { const [a, to, dd = d] = keys[i], k = glide(t, a, a + dd); if (k <= 0) break; v = v.map((x, j) => lerp(x, to[j], k)); }
  return v;
}

/* ------------------------------------------------------------ stages */
type P = { t: number };
export type Stage = "dark" | "white" | "blue";
export const Bg = ({ s }: { s: Stage }) => (
  <div style={{ position: "absolute", inset: 0, background: s === "dark" ? "#0b0b0e" : s === "white" ? "radial-gradient(1500px 900px at 50% 40%, #ffffff 0%, #fdfdfe 45%, #f1f2f6 100%)" : "radial-gradient(1050px 620px at 50% 24%, rgba(74,142,212,0.42), rgba(74,142,212,0) 100%), linear-gradient(#004a94 0%, #0a56a4 45%, #2673c0 100%)" }} />
);
/** a group of things: it comes in on its own, leaves by going out of focus */
export function Beat({ t, a, b, children, out = 0.32, z, cut }: { t: number; a: number; b: number; children: React.ReactNode; out?: number; z?: number; cut?: boolean }) {
  if (t < a || t >= b + (cut ? 0 : out)) return null;
  const o = cut ? 0 : glide(t, b, b + out);
  return <div style={{ position: "absolute", inset: 0, zIndex: z, ...(o > 0 ? { opacity: 1 - o, filter: `blur(${(18 * o).toFixed(1)}px)`, transform: `scale(${1 - 0.025 * o})` } : {}) }}>{children}</div>;
}
/** camera over a flat scene: [x, y, zoom] of the point in the middle */
export const Cam = ({ c, children }: { c: number[]; children: React.ReactNode }) => <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: `translate(${(960 - c[0] * c[2]).toFixed(2)}px, ${(540 - c[1] * c[2]).toFixed(2)}px) scale(${c[2].toFixed(5)})` }}>{children}</div>;
/** where a point of the flat scene is on screen under camera c */
export const at = (c: number[], x: number, y: number) => [960 + (x - c[0]) * c[2], 540 + (y - c[1]) * c[2]];
/** straight dive into the point p until zoom S */
export const dive = (t: number, a: number, b: number, p: number[], S: number) => { const s = Math.exp(Math.log(S) * glide(t, a, b)), q = (1 / s - 1 / S) / (1 - 1 / S); return [p[0] + (960 - p[0]) * q, p[1] + (540 - p[1]) * q, s]; };

/* ------------------------------------------------------------ type */
/** Words come into focus when they are spoken. "/" = new line, *word* = serif italic. y = top of the first line; p = spoken words if they differ; a + gap = own times */
type SayProps = { t: number; show: string; p?: string; nth?: number; size?: number; x?: number; y: number; align?: "center" | "left"; out?: number; a?: number; gap?: number; on?: Stage; lh?: number; weight?: number; color?: string; accent?: string; lead?: number };
function SayWords({ t, show, p, nth = 1, size = 124, x = 960, y, align = "center", out = 1e9, a, gap = 0.09, on = "white", lh = 1.06, weight = 780, color, accent, lead = 0.12 , WORDS, index }: SayProps & { WORDS: Spoken; index: (p: string, nth: number) => number }) {
  const rows = show.split(" / ").map((r) => r.split(" ")), i0 = a === undefined ? index(p ?? show.replace(/[*/]/g, " "), nth) : 0, first = a ?? WORDS[i0].s;
  if (t < first - lead || t > out + 0.05) return null;
  let n = 0, hot = false;
  const o = glide(t, out - 0.24, out + 0.04), AIR = 0.17 * size, all = (j: number) => { const c = rows.slice(0, j).flat().join(" ").split("*").length % 2 === 0; return j > 0 && (c || rows[j][0].startsWith("*")); }; // air above a line that is all serif italic
  return (
    <div style={{ position: "absolute", left: align === "center" ? x - 1300 : x, width: align === "center" ? 2600 : undefined, top: y - (rows.filter((_, j) => all(j)).length * AIR) / 2, fontFamily: SANS, fontWeight: weight, fontSize: size, lineHeight: `${size * lh}px`, letterSpacing: "-0.048em", whiteSpace: "nowrap", color: color ?? (on === "white" ? INK : "#fff"), ...(o > 0 ? { opacity: 1 - o, filter: `blur(${(14 * o).toFixed(1)}px)`, transform: `translateX(${(-46 * o).toFixed(1)}px)` } : {}) }}>
      {rows.map((r, j) => (
        <div key={j} style={{ display: "flex", justifyContent: align === "center" ? "center" : "flex-start", alignItems: "baseline", height: size * lh, marginTop: all(j) ? AIR : 0 }}>
          {r.map((raw, q) => {
            const i = n++; if (raw.startsWith("*")) hot = true;
            const me = hot; if (raw.endsWith("*")) hot = false;
            const at_ = (a === undefined ? WORDS[i0 + i].s : a + i * gap) - lead, k = settle(t, at_, 0.62), f = clamp((t - at_) / 0.3);
            return <span key={i} style={{ display: "block", whiteSpace: "pre", opacity: f, marginLeft: q > 0 && (raw.startsWith("*") || (!me && r[q - 1].endsWith("*"))) ? size * 0.075 : 0, transform: `translateY(${((1 - k) * size * 0.2).toFixed(2)}px)`, filter: k < 0.985 ? `blur(${((1 - k) * 11).toFixed(1)}px)` : undefined, ...(me ? { fontFamily: SERIF, fontStyle: "italic", fontWeight: 480, fontVariationSettings: '"opsz" 44', fontSize: size * 1.09, letterSpacing: "-0.014em", wordSpacing: "0.05em", color: accent ?? (on === "white" ? BLUE : SKY) } : {}) }}>{raw.replace(/\*/g, "")}{q < r.length - 1 ? " " : ""}</span>;
          })}
        </div>
      ))}
    </div>
  );
}
export const Txt = ({ children, x, y, size = 40, color = INK, w, align = "left", o = 1, weight = 560, style }: { children: React.ReactNode; x: number; y: number; size?: number; color?: string; w?: number; align?: "left" | "center" | "right"; o?: number; weight?: number; style?: React.CSSProperties }) => o <= 0.002 ? null : (
  <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, fontFamily: SANS, fontSize: size, fontWeight: weight, letterSpacing: "-0.028em", lineHeight: 1.25, color, opacity: o, whiteSpace: "nowrap", ...style }}>{children}</div>
);
export const Caret = ({ t, size, c = INK, on = true }: { t: number; size: number; c?: string; on?: boolean }) => <span style={{ display: "inline-block", width: Math.max(2, size * 0.06), height: size * 1.05, background: c, verticalAlign: `-${size * 0.18}px`, marginLeft: size * 0.05, opacity: on && Math.cos(t * 7) > -0.3 ? 1 : 0 }} />;
/** small white label */
export const Pill = ({ t, a, b = 1e9, x, y, children, size = 34, c = "#fff", color = INK, z = 20, k: k0 }: { t: number; a: number; b?: number; x: number; y: number; children: React.ReactNode; size?: number; c?: string; color?: string; z?: number; k?: number }) => {
  const k = k0 ?? Math.min(settle(t, a, 0.55), 1 - glide(t, b, b + 0.25));
  return k <= 0.002 ? null : <div style={{ position: "absolute", left: x - 600, width: 1200, top: y - size, display: "flex", justifyContent: "center", zIndex: z }}><div style={{ display: "flex", alignItems: "center", gap: size * 0.4, height: size * 2, padding: `0 ${size * 0.8}px`, borderRadius: size, background: c, color, fontFamily: SANS, fontWeight: 660, fontSize: size, letterSpacing: "-0.025em", whiteSpace: "nowrap", boxShadow: "0 14px 34px rgba(8,18,48,0.20)", opacity: clamp(k * 1.6), transform: `translateY(${((1 - k) * 22).toFixed(1)}px) scale(${lerp(0.94, 1, k)})` }}>{children}</div></div>;
};

/* ------------------------------------------------------------ footage */
/** first and last picture (30 a second) of every shot of mascot/host.py, see SHOTS there */
type Range = Record<string, [number, number]>;
/** the pictures of a film: dir = folder in public/props, R = first and last picture of every shot */
export function footageOf(dir: string, R: Range) {
  const pic = (n: string, t: number) => Math.min(R[n][1], Math.max(R[n][0], Math.floor(t * 30 + 0.001)));
  const Foot = ({ n, t, s = 1, x = 50, y = 50, style }: { n: string; t: number; s?: number; x?: number; y?: number; style?: React.CSSProperties }) => <Img src={staticFile(`props/${dir}/${n}_${String(pic(n, t)).padStart(5, "0")}.webp`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: `${x}% ${y}%`, transform: s !== 1 ? `scale(${s})` : undefined, transformOrigin: `${x}% ${y}%`, ...style }} />;
  /** the colours of the footage as a soft glow behind it */
  const Glow = ({ n, t, o = 0.5 }: { n: string; t: number; o?: number }) => { const f = pic(n, t); return <Img src={staticFile(`props/${dir}/glow/${n}_${String(f - ((f - R[n][0]) % 6)).padStart(5, "0")}.webp`)} style={{ position: "absolute", left: -200, top: -120, width: 2320, height: 1320, maxWidth: "none", opacity: o * 0.62, filter: "saturate(1.5) brightness(0.75)" }} />; };
  return { Foot, Glow };
}
/** see SHOTS in mascot/host.py */
export const { Foot, Glow } = footageOf("host", { hookA: [0, 121], hookB: [122, 170], hookC: [171, 650], clay: [510, 650], room1: [469, 600], room2: [3268, 3584], build: [5540, 5841], grows: [5836, 6122], pals: [6396, 6444], bug: [6580, 6994], fixed: [7141, 7258], coin: [7568, 7830], friend: [8297, 8547], room3: [9024, 9264] });
/** rounded picture; x, y = middle */
export const Card = ({ x, y, w, h, r = 36, k = 1, o = 1, c = "#fff", children, z, style, shadow = LIFT }: { x: number; y: number; w: number; h: number; r?: number; k?: number; o?: number; c?: string; children?: React.ReactNode; z?: number; style?: React.CSSProperties; shadow?: string }) => o <= 0.002 || k <= 0.002 ? null : (
  <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, borderRadius: r, background: c, boxShadow: shadow, overflow: "hidden", transform: k !== 1 ? `scale(${k})` : undefined, opacity: o, zIndex: z, fontFamily: SANS, color: INK, ...style }}>{children}</div>
);
/** a card that rises into place */
export const Rise = ({ t, a, x, y, w, h, children, dy = 110, r, c, z, style, d = 1 }: { t: number; a: number; x: number; y: number; w: number; h: number; children?: React.ReactNode; dy?: number; r?: number; c?: string; z?: number; style?: React.CSSProperties; d?: number }) => { const k = settle(t, a, d); return t < a ? null : <Card x={x} y={y + (1 - k) * dy} w={w} h={h} r={r} c={c} z={z} k={lerp(0.94, 1, k)} o={clamp((t - a) / 0.28)} style={style}>{children}</Card>; };
export const Example = ({ o = 1, x = 40, y = 1004, text = "Animated example" }: { o?: number; x?: number; y?: number; text?: string }) => <Txt x={x} y={y} size={27} color="#fff" weight={560} o={0.82 * o} style={{ textShadow: "0 1px 12px rgba(0,0,0,0.7)", zIndex: 30 }}>{text}</Txt>;

/* ------------------------------------------------------------ icons */
const G: Record<string, React.ReactNode> = {
  skill: <><path d="M6.500 3h7.500l4.500 4.500V21h-12z" /><path d="M13.700 3.200v4.500h4.500M9.500 12.200h5.500M9.500 16h5.500" /></>,
  idea: <><path d="M9 16.200c0-1.500-3-3-3-6.700a6 6 0 0 1 12 0c0 3.700-3 5.200-3 6.700z" /><path d="M9.700 19.300h4.600M10.800 21.700h2.400" /></>,
  connect: <><path d="M9 3v4.500M15 3v4.500M6.500 7.500h11v3.500a5.500 5.500 0 0 1-11 0zM12 16.500V21" /></>,
  build: <><path d="M3.500 14h8v6h-8zM12.500 14h8v6h-8zM8 7h8v6H8z" /><path d="M10.500 7V5.200h3V7" /></>,
  publish: <><path d="M12 15.500V4M7 8.700 12 3.700l5 5" /><path d="M4.500 15v5.300h15V15" /></>,
  chat: <><path d="M4 5h16v11.500h-9L6.500 20.500v-4H4z" /><path d="M8 9.300h8M8 12.500h5" /></>,
  computer: <><path d="M3.500 4.500h17v11.500h-17zM12 16v3.500M8 20h8" /></>,
  studio: <><path d="M4 9.500h16V19H4zM7 9.500V6.300h3.600v3.200M13.400 9.500V6.300H17v3.200" /></>,
  play: <path d="M8 5l11 7-11 7z" />,
  speak: <><path d="M4 5h16v11.500h-9L6.500 20.500v-4H4z" /></>,
  eye: <><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" /><circle cx={12} cy={12} r={2.8} /></>,
};
export const Glyph = ({ n, s, c, w = 1.7 }: { n: string; s: number; c: string; w?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", flexShrink: 0 }}>{G[n]}</svg>;
/** square icon like an app; look: blue, white or ink */
export const Tile = ({ n, x, y, s, look = "white", k = 1, o = 1, label, on = "white", tick = 0, off = 0 }: { n: string; x: number; y: number; s: number; look?: "white" | "blue" | "ink"; k?: number; o?: number; label?: string; on?: Stage; tick?: number; off?: number }) => o <= 0.002 ? null : (
  <div style={{ position: "absolute", left: x - s / 2, top: y - s / 2, width: s, height: s, opacity: o, transform: k !== 1 ? `scale(${k})` : undefined, fontFamily: SANS }}>
    <div style={{ position: "absolute", inset: 0, borderRadius: s * 0.235, background: look === "blue" ? "linear-gradient(#2b8cf5, #0a6fe0 60%, #0a66d2)" : look === "ink" ? "linear-gradient(#3a3c44, #121317)" : "linear-gradient(#ffffff, #f3f4f8)", boxShadow: look === "blue" ? "0 26px 50px -14px rgba(10,80,190,0.45)" : "0 26px 50px -16px rgba(20,30,70,0.28), 0 4px 12px rgba(20,30,70,0.07)", border: look === "white" ? "1px solid rgba(20,30,70,0.05)" : undefined, boxSizing: "border-box" }} />
    <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}><Glyph n={n} s={s * 0.52} c={look === "white" ? (off ? "#b3b8c6" : BLUE) : "#fff"} /></div>
    {tick > 0.01 && <div style={{ position: "absolute", right: -s * 0.1, top: -s * 0.1 }}><Tick s={s * 0.34} k={tick} /></div>}
    {label && <div style={{ position: "absolute", left: -200, right: -200, top: s * 1.16, textAlign: "center", fontSize: Math.max(30, s * 0.2), fontWeight: 650, letterSpacing: "-0.03em", color: on === "white" ? (off ? "#9a9fad" : INK) : "#fff" }}>{label}</div>}
  </div>
);
export const Tick = ({ s, k = 1, c = BLUE, no }: { s: number; k?: number; c?: string; no?: boolean }) => <svg width={s} height={s} viewBox="0 0 48 48" style={{ flexShrink: 0, display: "block", transform: `scale(${clamp(k * 1.2)})` }}><circle cx={24} cy={24} r={23} fill={c} stroke="#fff" strokeWidth={2.500} />{no ? <path d="M17 17 31 31M31 17 17 31" stroke="#fff" strokeWidth={4.6} strokeLinecap="round" /> : <path d="M14.500 24.800 21.200 31.500 34 17.800" fill="none" stroke="#fff" strokeWidth={4.8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={32} strokeDashoffset={32 * (1 - clamp(k * 1.4 - 0.4))} />}</svg>;
/** the skill as a thing; h = height */
export const File = ({ x, y, h, k = 1, o = 1, rot = 0, z }: { x: number; y: number; h: number; k?: number; o?: number; rot?: number; z?: number }) => o <= 0.002 ? null : (
  <div style={{ position: "absolute", left: x - h * 0.39, top: y - h / 2, width: h * 0.78, height: h, opacity: o, zIndex: z, transform: `rotate(${rot}deg) scale(${k})` }}>
    <div style={{ position: "absolute", left: "9%", right: "9%", top: "20%", bottom: "5%", borderRadius: h * 0.08, boxShadow: `0 ${h * 0.13}px ${h * 0.17}px rgba(4,30,90,0.5)` }} />
    <svg width={h * 0.78} height={h} viewBox="0 0 78 100" style={{ position: "absolute", overflow: "visible" }}>
      <defs><linearGradient id="hf" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stopColor="#3f9bff" /><stop offset="1" stopColor="#0660cf" /></linearGradient></defs>
      <path d="M8 0H54L78 24V92Q78 100 70 100H8Q0 100 0 92V8Q0 0 8 0Z" fill="url(#hf)" /><path d="M54 0V18Q54 24 60 24H78Z" fill="#b9dcff" />
      {[[16, 47, 10], [33, 38, 19], [50, 28, 29]].map(([a, b, c]) => <rect key={a} x={a} y={b} width={12} height={c + 6} rx={2.6} fill="#fff" />)}<rect x={12} y={55} width={54} height={13} rx={3.4} fill="#fff" />
    </svg>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: h * 0.095, display: "flex", justifyContent: "center" }}><div style={{ background: "#fff", color: BLUE, fontFamily: SANS, fontWeight: 800, fontSize: h * 0.075, letterSpacing: "0.02em", padding: `${h * 0.018}px ${h * 0.05}px`, borderRadius: h }}>SKILL</div></div>
  </div>
);
/** Risebrick mark, same drawing as components/ui/Logo.tsx */
export const Mark = ({ w }: { w: number }) => (
  <svg viewBox="4 14 92 76" width={w} height={(w * 76) / 92} style={{ flexShrink: 0, display: "block" }}><defs><linearGradient id="hm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B8FF6A" /><stop offset="1" stopColor="#8FE438" /></linearGradient></defs>
    {[[16, 50, 10], [42, 36, 24], [68, 18, 42]].map(([x, y, h]) => <rect key={x} x={x} y={y} width="16" height={h + 4} rx="3.500" fill="url(#hm)" />)}<rect x="8" y="64" width="84" height="26" rx="7" fill="#3F8A12" /><rect x="8" y="58" width="84" height="26" rx="7" fill="url(#hm)" /></svg>
);
export const Word = ({ size, color = "#fff" }: { size: number; color?: string }) => <span style={{ fontFamily: "Montserrat", fontWeight: 900, fontSize: size, letterSpacing: "-0.055em", color, lineHeight: 1 }}>risebrick</span>;

/* ------------------------------------------------------------ pointer and windows */
/** keys: [time it arrives, x, y]; clicks: times */
export const Mouse = ({ t, keys, clicks = [], s = 62, a, b = 1e9 }: { t: number; keys: [number, number, number][]; clicks?: number[]; s?: number; a?: number; b?: number }) => {
  let [, x, y] = keys[0];
  for (let i = 1; i < keys.length; i++) { const [te, tx, ty] = keys[i], d = Math.min(0.85, Math.max(0.35, te - keys[i - 1][0])), k = glide(t, te - d, te); x = lerp(x, tx, k); y = lerp(y, ty, k); }
  const o = Math.min(clamp((t - (a ?? keys[0][0])) * 6), 1 - clamp((t - b) * 6)), press = clicks.reduce((m, c) => Math.max(m, bump(t, c - 0.09, 0.26)), 0);
  return o <= 0 ? null : <svg width={s} height={s} viewBox="0 0 24 24" style={{ position: "absolute", left: x - s * 0.17, top: y - s * 0.1, zIndex: 60, opacity: o, transform: `scale(${1 - 0.17 * press})`, transformOrigin: "17% 10%", overflow: "visible" }}><path d="M5 5v16.600l4.400-3.900 2.900 6.300 3.200-1.500-2.900-6.200h6z" fill="rgba(0,0,0,0.22)" /><path d="M4 2.500v16.600l4.400-3.900 2.900 6.300 3.200-1.500-2.900-6.200h6z" fill="#0c0c0f" stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" /></svg>;
};
export const Lights = ({ s = 13 }: { s?: number }) => <div style={{ display: "flex", gap: s * 0.62 }}>{["#ff5f57", "#febc2e", "#28c840"].map((c) => <div key={c} style={{ width: s, height: s, borderRadius: s, background: c }} />)}</div>;
/** window with a slim title bar; x, y = middle */
export const Win = ({ t, a, x = 960, y = 540, w = 1500, h = 900, title, children, bar = 52, c = CREAM, z, dy = 700, k = 1, still }: { t: number; a: number; x?: number; y?: number; w?: number; h?: number; title?: React.ReactNode; children?: React.ReactNode; bar?: number; c?: string; z?: number; dy?: number; k?: number; still?: boolean }) => {
  const q = still ? 1 : settle(t, a, 0.95);
  return t < a ? null : <Card x={x} y={y + (1 - q) * dy} w={w} h={h} r={24} c={c} z={z} k={k} o={still ? 1 : clamp((t - a) / 0.15)}><div style={{ position: "absolute", left: 22, top: bar / 2 - 7 }}><Lights /></div><div style={{ position: "absolute", left: 0, right: 0, top: 0, height: bar, display: "grid", placeItems: "center", fontSize: 19, fontWeight: 560, letterSpacing: "-0.01em", color: "#4b4d55" }}>{title}</div><div style={{ position: "absolute", left: 0, right: 0, top: bar, bottom: 0, overflow: "hidden" }}>{children}</div></Card>;
};
/** message field of the Claude window */
export const Composer = ({ t, x, y, w, text = "", hint = "Reply to Claude…", press = 0, ca, size = 25 }: { t: number; x: number; y: number; w: number; text?: string; hint?: string; press?: number; ca?: boolean; size?: number }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: size * 3.2, borderRadius: size * 0.95, background: "#fff", boxShadow: "0 12px 34px rgba(30,30,60,0.10), 0 0 0 1px rgba(30,30,60,0.05)", display: "flex", alignItems: "center", padding: `0 ${size * 0.72}px`, boxSizing: "border-box", gap: size * 0.7, fontSize: size, fontWeight: 460, letterSpacing: "-0.015em", color: INK, whiteSpace: "nowrap" }}>
    <span style={{ width: size * 1.7, height: size * 1.7, borderRadius: 99, background: "#f2f1ee", display: "grid", placeItems: "center", fontSize: size * 1.1, fontWeight: 480, flexShrink: 0 }}>+</span>
    <span style={{ flex: 1 }}>{text || (ca ? "" : <span style={{ color: "#a3a29d" }}>{hint}</span>)}{(ca || text) && <Caret t={t} size={size} />}</span>
    <span style={{ width: size * 1.9, height: size * 1.9, borderRadius: 99, background: text ? BLUE : "#d9d8d4", display: "grid", placeItems: "center", transform: `scale(${1 - 0.16 * press})`, flexShrink: 0 }}><svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg></span>
  </div>
);
/** something that appears in a chat */
export const In = ({ t, a, children, style, dy = 16 }: { t: number; a: number; children: React.ReactNode; style?: React.CSSProperties; dy?: number }) => { const k = settle(t, a, 0.6); return t < a ? null : <div style={{ opacity: clamp((t - a) / 0.25), transform: `translateY(${((1 - k) * dy).toFixed(1)}px)`, ...style }}>{children}</div>; };
export const Me = ({ children, s = 25 }: { children: React.ReactNode; s?: number }) => <div style={{ display: "flex", justifyContent: "flex-end" }}><div style={{ background: "#eeece6", borderRadius: s * 0.8, padding: `${s * 0.55}px ${s * 0.85}px`, fontSize: s, fontWeight: 480, letterSpacing: "-0.015em" }}>{children}</div></div>;
/** a line of Claude's answer */
export const Ai = ({ children, s = 25, dot = true }: { children: React.ReactNode; s?: number; dot?: boolean }) => <div style={{ display: "flex", gap: s * 0.7, fontSize: s, lineHeight: 1.45, fontWeight: 460, letterSpacing: "-0.015em" }}><span style={{ width: s * 0.62, height: s * 0.62, borderRadius: 99, background: dot ? "#d97757" : "transparent", marginTop: s * 0.42, flexShrink: 0 }} /><div>{children}</div></div>;
export const Real = ({ n, x, y, w, h, r = 0, o = 1, style }: { n: string; x: number; y: number; w: number; h: number; r?: number; o?: number; style?: React.CSSProperties }) => o <= 0.002 ? null : <Img src={staticFile(`props/dog/${n}`)} style={{ position: "absolute", left: x, top: y, width: w, height: h, maxWidth: "none", borderRadius: r, opacity: o, ...style }} />;
export const Toggle = ({ on, s = 1 }: { on: number; s?: number }) => <div style={{ width: 60 * s, height: 34 * s, borderRadius: 34 * s, background: "#c6c5c0", position: "relative", flexShrink: 0, overflow: "hidden" }}><div style={{ position: "absolute", inset: 0, background: BLUE, opacity: on }} /><div style={{ position: "absolute", top: 3 * s, left: (3 + 26 * on) * s, width: 28 * s, height: 28 * s, borderRadius: 28 * s, background: "#fff", boxShadow: "0 2px 5px rgba(0,0,0,0.25)" }} /></div>;

/* ------------------------------------------------------------ the five steps */
export const STEPS = [["skill", "Skill"], ["idea", "Idea"], ["connect", "Connect"], ["build", "Build"], ["publish", "Publish"]] as const;
const SX = (i: number) => 960 + (i - 2) * 316, SY = 610, SS = 186;
/** the overview he always comes back to; done = finished steps, then the camera dives through the next one */
export function Strip({ t, a, z0, z1, done, children, from }: P & { a: number; z0?: number; z1?: number; done: number; children?: React.ReactNode; from?: (i: number) => number }) {
  const end = z1 ?? 1e9;
  if (t < a || t >= end + 0.3) return null;
  const p = [SX(done) - SS * 0.31, SY + SS * 0.36], c = z0 ? dive(t, z0, end, p, 130) : [960, 540, 1], act = z0 ? settle(t, (from ? a : a + 0.55), 0.5) : 0;
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 10, overflow: "hidden", opacity: 1 - glide(t, end + 0.02, end + 0.3) }}>
      <Bg s="white" />
      <Cam c={c}>
        {children}
        <div style={{ position: "absolute", left: SX(0), width: SX(4) - SX(0), top: SY - 2, height: 4, borderRadius: 4, background: "#e4e7ef", transform: `scaleX(${settle(t, from ? from(0) + 0.15 : a + 0.1, 0.9)})`, transformOrigin: "0 50%" }} />
        {STEPS.map(([n, label], i) => {
          const k = settle(t, from ? from(i) : a + 0.04 * i, 0.7), old = i < done - 1, now = i === done - 1, tk = old ? 1 : now ? settle(t, a + 0.35, 0.5) : 0, hot = i === done && z0;
          return <div key={n} style={{ position: "absolute", inset: 0, opacity: clamp(k * 1.5), transform: `translateY(${((1 - k) * 60).toFixed(1)}px)` }}><Tile n={n} x={SX(i)} y={SY} s={SS} label={label} off={i > done || (hot && act < 0.5) ? 1 : 0} tick={tk} />{hot ? <Tile n={n} x={SX(i)} y={SY} s={SS} look="blue" o={act} label={label} /> : null}</div>;
        })}
      </Cam>
    </div>
  );
}
/** title of a step on blue, right after the dive */
export const Chapter = ({ t, a, b, n, icon, show, p, at: a2, gap, sub }: P & { a: number; b: number; n: number; icon: React.ReactNode; show: string; p?: string; at?: number; gap?: number; sub?: React.ReactNode }) => {
  const k = settle(t, a, 1);
  return <Beat t={t} a={a} b={b}>
    <div style={{ position: "absolute", inset: 0, transform: `translateY(${((1 - k) * 40).toFixed(1)}px) scale(${lerp(1.22, 1, k)})`, transformOrigin: "960px 360px", opacity: clamp((t - a) / 0.25) }}>{icon}</div>
    <Txt x={460} w={1000} y={604} align="center" size={46} weight={600} color={SKY} o={settle(t, a + 0.2, 0.5)}>Step {n}</Txt>
    <Say t={t} show={show} p={p} a={a2} gap={gap} y={672} size={132} on="blue" />
    {sub}
  </Beat>;
};
