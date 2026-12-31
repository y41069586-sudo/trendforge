/**
 * Times, type, stage and small parts of "How to make Roblox games with Claude (free skill)" (16:9, 60 fps).
 * Look: candy pastels, Instrument Sans with one serif italic word, 3D toys (mascot/toys.py), one move at a time.
 * Every word on screen takes its time from words.json; the 3D film (mascot/cake.py) reads the same file.
 */
import type React from "react";
import { Easing, Img, staticFile } from "remotion";
import BOX from "./toys.json";
import RAW from "./words.json";

export { AssistantIcon, ClaudeIcon, Cursor, PlayTri, StudioIcon, Toggle, Up } from "../volcano/kit";
export const VO = 0.3;
export type Heard = { w: string; s: number; e: number };
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
type SayProps = { t: number; show: string; p?: string; nth?: number; size?: number; color?: string; accent?: string; x?: number; y: number; align?: "center" | "left"; out?: number; weight?: number; lead?: number; a?: number };
/** everything that follows a voice: WORDS with film times, say() and the kinetic line. lag = seconds the sound starts after the film */
export function voice(raw: Heard[], lag = 0) {
  const WORDS = raw.map((w) => ({ w: w.w, s: w.s + lag, e: w.e + lag })), N = WORDS.map((w) => norm(w.w));
  const index = (phrase: string, nth: number) => {
    const p = phrase.split(/\s+/).map(norm).filter(Boolean);
    for (let i = 0; i <= N.length - p.length; i++) if (p.every((x, j) => N[i + j] === x) && --nth === 0) return i;
    throw new Error(`not spoken: ${phrase}`);
  };
  /** film time of the k-th word of a spoken phrase, same rule as say() in mascot/cake.py */
  const say = (phrase: string, k = 0, nth = 1) => WORDS[index(phrase, nth) + k].s;
  /** Kinetic line: words rise when they are spoken. "/" = new line, *word* = serif accent. p = spoken words if they differ from the shown ones. */
  const Say = ({ show, p, nth = 1, a, ...r }: SayProps) => {
    const flat = show.split(" / ").flatMap((x) => x.split(" ")), i0 = a === undefined ? index(p ?? show.replace(/[*/]/g, " "), nth) : 0;
    if (a === undefined && p === undefined && flat.some((w, i) => norm(w) !== N[i0 + i])) throw new Error(`does not match the voice: ${show}`);
    return <Line show={show} at={flat.map((_, i) => (a === undefined ? WORDS[i0 + i].s : a + i * 0.06))} {...r} />;
  };
  return { WORDS, say, Say, LAST: WORDS[WORDS.length - 1].e };
}

export const INK = "#1c1420", LIME = "#a6ff4d", GREEN = "#1f9d4d", DEEP = "#0d5a2c", HOT = "#f0437a", NIGHT = "#0d0e14", SANS = '"Instrument Sans", sans-serif', SERIF = '"Instrument Serif", serif';
export const C = { pink: "#ffd3df", cream: "#fff1da", mint: "#cdf3df", sky: "#d5e8ff", lemon: "#ffe99a", lilac: "#e4dcff" };
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const glide = (t: number, a: number, b: number) => { const u = clamp((t - a) / (b - a)); return u * u * u * (u * (u * 6 - 15) + 10); };
const EXPO = Easing.bezier(0.19, 1, 0.22, 1);
/** short start, quick leave */
export const IN = Easing.bezier(0.6, 0, 0.9, 0.4);
export const settle = (t: number, a: number, d = 0.9) => EXPO(clamp((t - a) / d));
/** soft spring 0 -> 1 with a small overshoot */
export const spring = (t: number, a: number, f = 9.5, z = 6.4) => (t <= a ? 0 : 1 - Math.exp(-z * (t - a)) * (Math.cos(f * (t - a)) + (z / f) * Math.sin(f * (t - a))));
export const bump = (t: number, a: number, d = 0.4) => Math.sin(Math.PI * clamp((t - a) / d));

/* ------------------------------------------------------------ stage */
export type Shot = { a: number; C: React.FC<{ t: number }>; tr?: "up" | "left" | "zoom" | "iris" | "down"; d?: number; at?: [number, number] };
export function Stage({ t, shots }: { t: number; shots: Shot[] }) {
  return (
    <>
      {shots.map((q, i) => {
        const d = q.d ?? 0.8, next = shots[i + 1], nd = next?.d ?? 0.8;
        if (i > 0 && t < q.a - d / 2) return null;
        if (next && t >= next.a + nd / 2) return null;
        const k = i === 0 ? 1 : glide(t, q.a - d / 2, q.a + d / 2), o = next ? glide(t, next.a - nd / 2, next.a + nd / 2) : 0;
        const tr = q.tr ?? "up", nt = next?.tr ?? "up", s: React.CSSProperties = {};
        let tf = "";
        if (k < 1) {
          if (tr === "up") tf += `translateY(${(1 - k) * 100}%)`;
          if (tr === "down") tf += `translateY(${(1 - k) * -100}%)`;
          if (tr === "left") tf += `translateX(${(1 - k) * 100}%)`;
          if (tr === "zoom") { tf += `scale(${lerp(0.3, 1, k)})`; s.opacity = clamp(k * 9); s.borderRadius = lerp(90, 0, k); }
          if (tr === "iris") { const [x, y] = q.at ?? [960, 540]; s.clipPath = `circle(${(k * 1240).toFixed(1)}px at ${x}px ${y}px)`; }
          if (tr === "up") s.borderRadius = `${lerp(80, 0, k)}px ${lerp(80, 0, k)}px 0 0`;
          if (tr === "down") s.borderRadius = `0 0 ${lerp(80, 0, k)}px ${lerp(80, 0, k)}px`;
          if (tr === "left") s.borderRadius = `${lerp(80, 0, k)}px 0 0 ${lerp(80, 0, k)}px`;
        }
        if (o > 0) {
          if (nt === "up") tf += `translateY(${-o * 22}%)`;
          if (nt === "down") tf += `translateY(${o * 22}%)`;
          if (nt === "left") tf += `translateX(${-o * 26}%)`;
          if (nt === "zoom") tf += `scale(${1 + 0.5 * o})`;
        }
        return <div key={i} style={{ position: "absolute", inset: 0, overflow: "hidden", zIndex: i, transform: tf || undefined, ...s }}><q.C t={t} />{o > 0 && nt !== "iris" && <div style={{ position: "absolute", inset: 0, background: INK, opacity: 0.16 * o }} />}</div>;
      })}
    </>
  );
}
export const Bg = ({ c, children }: { c: string; children?: React.ReactNode }) => <div style={{ position: "absolute", inset: 0, background: c, fontFamily: SANS, color: INK }}>{children}</div>;
/** light circle behind an object, so nothing floats in emptiness */
export const Halo = ({ x, y, r, c = "rgba(255,255,255,0.55)", k = 1 }: { x: number; y: number; r: number; c?: string; k?: number }) => <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: c, transform: `scale(${k})` }} />;

/* ------------------------------------------------------------ type */
function Line({ t, show, at, size = 110, color = INK, accent = GREEN, x = 960, y, align = "center", out = 1e9, weight = 650, lead = 0.1 }: Omit<SayProps, "p" | "nth" | "a"> & { at: number[] }) {
  const rows = show.split(" / ").map((r) => r.split(" "));
  let n = 0;
  const line = (r: string[], j: number) => (
    <div key={j} style={{ display: "flex", justifyContent: align === "center" ? "center" : "flex-start", gap: size * 0.24 }}>
      {r.map((raw) => {
        const i = n++, ital = raw.includes("*"), w = raw.replace(/\*/g, ""), k = settle(t, at[i] - lead), o = IN(clamp((t - out - i * 0.018) / 0.34));
        return (
          <span key={i} style={{ overflow: "hidden", display: "block", padding: `${size * 0.04}px ${size * 0.09}px ${size * 0.16}px`, margin: `${-size * 0.04}px ${-size * 0.09}px ${-size * 0.16}px` }}>
            <span style={{ display: "block", ...(ital ? { fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: size * 1.16, lineHeight: `${size * 1.06}px`, letterSpacing: "-0.02em", color: accent } : { fontWeight: weight }), transform: `translateY(${((1 - k) * 128 - o * 128).toFixed(2)}%)` }}>{w}</span>
          </span>
        );
      })}
    </div>
  );
  return <div style={{ position: "absolute", left: align === "center" ? x - 960 : x, width: align === "center" ? 1920 : undefined, top: y, fontFamily: SANS, fontSize: size, lineHeight: `${size * 1.06}px`, letterSpacing: "-0.045em", whiteSpace: "nowrap", color }}>{rows.map(line)}</div>;
}
export const { WORDS, say, Say, LAST } = voice(RAW, VO);
export const Txt = ({ children, x, y, size, color = INK, weight = 600, w, align = "left", o = 1, style }: { children: React.ReactNode; x: number; y: number; size: number; color?: string; weight?: number; w?: number; align?: "left" | "center" | "right"; o?: number; style?: React.CSSProperties }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, fontFamily: SANS, fontSize: size, fontWeight: weight, letterSpacing: "-0.03em", lineHeight: 1.18, color, opacity: o, whiteSpace: w ? undefined : "nowrap", ...style }}>{children}</div>
);

/* ------------------------------------------------------------ objects */
const Pic = ({ n, style }: { n: string; style: React.CSSProperties }) => n !== "coin" ? <Img src={staticFile(`props/toys/${n}.webp`)} style={style} /> : (
  <svg viewBox="0 0 100 100" style={style}><defs><linearGradient id="coin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe873" /><stop offset="1" stopColor="#ffbf1f" /></linearGradient></defs>
    <circle cx={56} cy={52} r={39} fill="#d98a0c" /><circle cx={49} cy={50} r={39} fill="url(#coin)" /><circle cx={49} cy={50} r={29} fill="none" stroke="#e79a12" strokeWidth={4} /><path d="M33 48 49 34 65 48V63H33Z" fill="#e79a12" stroke="#e79a12" strokeWidth={4} strokeLinejoin="round" /><rect x={45} y={52} width={9} height={13} rx={2} fill="#ffd84a" /><path d="M20 36A32 32 0 0 1 36 21" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.75} /></svg>
);
/** 3D object: drops in with a squash, breathes, leaves small. x, y = centre */
export function Toy({ t, n, x, y, s, a = -9, b = 1e9, rot = 0, sq = 0, from = 0, still, shadow = 0.2, flip, z }: { t: number; n: string; x: number; y: number; s: number; a?: number; b?: number; rot?: number; sq?: number; from?: number; still?: boolean; shadow?: number; flip?: boolean; z?: number }) {
  if (t < a || t > b + 0.4) return null;
  const k = spring(t, a), o = IN(clamp((t - b) / 0.32)), life = still ? 0 : Math.sin(t * 1.7 + x * 0.01);
  const q = sq + (t < a + 0.5 ? (1 - k) * 0.16 : 0), sc = Math.max(0.001, lerp(from, 1, k) * (1 - o));
  const [l, , r, bo] = (BOX as Record<string, number[]>)[n], wd = (r - l) * s; // where the object really stands inside its square picture
  return (
    <div style={{ position: "absolute", left: x - s / 2, top: y - s / 2, width: s, height: s, zIndex: z }}>
      {shadow > 0 && <div style={{ position: "absolute", left: l * s + wd * 0.04, width: wd * 0.92, top: bo * s - wd * 0.1, height: wd * 0.16, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(40,15,35,0.55), rgba(40,15,35,0))", opacity: shadow * 2 * clamp(k) * (1 - o), transform: `scale(${sc * (1 - 0.03 * life)})` }} />}
      <Pic n={n} style={{ position: "absolute", inset: 0, width: s, height: s, transformOrigin: `50% ${bo * 100}%`, transform: `translateY(${life * -s * 0.008}px) rotate(${rot + life * 0.7}deg) scale(${sc * (1 + q * 0.6) * (flip ? -1 : 1)}, ${sc * (1 - q)})` }} />
    </div>
  );
}
/** little confetti of cake sprinkles */
export function Sprinkles({ t, a, x, y, r = 330, n = 26 }: { t: number; a: number; x: number; y: number; r?: number; n?: number }) {
  const q = t - a;
  if (q < 0 || q > 1.5) return null;
  return <>{Array.from({ length: n }, (_, i) => {
    const an = i * 2.4, v = r * (0.55 + 0.45 * ((i * 37) % 11) / 11), e = 1 - Math.exp(-3.6 * q), px = x + Math.cos(an) * v * e, py = y + Math.sin(an) * v * e * 0.8 + 260 * q * q;
    return <div key={i} style={{ position: "absolute", left: px - 15, top: py - 5, width: 30, height: 11, borderRadius: 6, background: ["#ff7fa8", "#ffcf3f", "#7a9bff", "#5fd3ab", "#ffffff"][i % 5], transform: `rotate(${an * 57 + q * 260}deg) scale(${1 - glide(q, 0.8, 1.5)})` }} />;
  })}</>;
}
/** the 3D film: picture of film time t. SPAN = rendered seconds, see CLIPS and CUT in mascot/cake.py */
export const SPAN = {
  hook: [say("this is the one") - 0.7, say("you need three things") + 0.3], build: [say("first just the street") - 0.8, say("after every step") + 1.2],
  bug: [say("something will still break", 3) - 0.2, say("dont open the code") + 0.58], fix: [say("fixes it") - 0.88, say("and plays again", 2) + 1.38],
  town: [say("and this is cake street") - 0.8, say("thats the game", 2) + 1.58], end: [say("and tell me in", 0) - 0.8, LAST + 5.95],
} as const;
export function Plate({ t, span, style }: { t: number; span: keyof typeof SPAN; style?: React.CSSProperties }) {
  const [a, b] = SPAN[span], f = Math.round(Math.min(b, Math.max(a, t)) * 60);
  return <Img src={staticFile(`props/cake/c_${String(f).padStart(5, "0")}.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", ...style }} />;
}
export const Card = ({ x, y, w, h, r = 40, children, style }: { x: number; y: number; w: number; h: number; r?: number; children?: React.ReactNode; style?: React.CSSProperties }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: r, overflow: "hidden", background: "#fff", boxShadow: "0 50px 90px -30px rgba(50,15,45,0.38), 0 10px 26px rgba(50,15,45,0.1)", ...style }}>{children}</div>
);
export const Preview = ({ o = 1, top }: { o?: number; top?: boolean }) => <div style={{ position: "absolute", left: 44, ...(top ? { top: 38 } : { bottom: 38 }), padding: "11px 20px 12px", borderRadius: 14, background: "rgba(255,255,255,0.9)", color: INK, fontFamily: SANS, fontSize: 25, fontWeight: 600, letterSpacing: "-0.02em", opacity: o }}>Preview, not a real game yet</div>;
export const Tick = ({ size = 48, k = 1, c = GREEN }: { size?: number; k?: number; c?: string }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={{ flexShrink: 0, transform: `scale(${Math.min(1.15, k)})` }}><circle cx={24} cy={24} r={24} fill={c} /><path d="M13.500 25 21 32.500 35 17" fill="none" stroke="#fff" strokeWidth={5.4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={32} strokeDashoffset={32 * (1 - clamp(k))} /></svg>
);
export const Cross = ({ size = 48, k = 1, c = "#ff4a5e" }: { size?: number; k?: number; c?: string }) => <svg width={size} height={size} viewBox="0 0 48 48" style={{ flexShrink: 0, transform: `scale(${Math.min(1.15, k)})` }}><circle cx={24} cy={24} r={24} fill={c} /><path d="M16 16 32 32M32 16 16 32" stroke="#fff" strokeWidth={5.4} strokeLinecap="round" /></svg>;
/** Risebrick mark, same drawing as components/ui/Logo.tsx */
export const Mark = ({ w }: { w: number }) => (
  <svg viewBox="4 14 92 76" width={w} height={(w * 76) / 92} style={{ flexShrink: 0, display: "block" }}>
    <defs><linearGradient id="rbm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B8FF6A" /><stop offset="1" stopColor="#8FE438" /></linearGradient></defs>
    {[[16, 50, 10], [42, 36, 24], [68, 18, 42]].map(([x, y, h]) => <g key={x}><rect x={x} y={y} width="16" height={h + 4} rx="3.500" fill="url(#rbm)" /><rect x={x + 2} y={y + 1.6} width="12" height="1.800" rx=".9" fill="#fff" opacity=".45" /></g>)}
    <rect x="8" y="64" width="84" height="26" rx="7" fill="#3F8A12" /><rect x="8" y="58" width="84" height="26" rx="7" fill="url(#rbm)" /><rect x="11" y="60" width="78" height="2.200" rx="1.100" fill="#fff" opacity=".45" />
  </svg>
);
/** the skill as a thing: a file card with a thing of the film on it */
export function SkillFile({ s = 1, open = 0, pic = "toys/cake", w = 190 }: { s?: number; open?: number; pic?: string; w?: number }) {
  return (
    <div style={{ width: 340 * s, height: 430 * s, position: "relative", fontFamily: SANS }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 40 * s, background: "#fff", clipPath: `polygon(0 0, ${240 * s}px 0, 100% ${100 * s}px, 100% 100%, 0 100%)`, boxShadow: "none" }} />
      <div style={{ position: "absolute", right: 0, top: 0, width: 101 * s, height: 101 * s, background: "#e8dfe4", clipPath: "polygon(0 0, 100% 100%, 0 100%)", borderRadius: `0 0 0 ${26 * s}px` }} />
      <div style={{ position: "absolute", left: 40 * s, top: 52 * s, transform: `translateY(${-open * 90 * s}px) scale(${1 + 0.2 * open})` }}><Img src={staticFile(`props/${pic}.webp`)} style={{ width: w * s, display: "block" }} /></div>
      <div style={{ position: "absolute", left: 38 * s, right: 20 * s, bottom: 40 * s }}>
        <div style={{ fontSize: 42 * s, fontWeight: 700, letterSpacing: "-0.04em", color: INK, lineHeight: 1.1 }}>roblox-game</div>
        <div style={{ display: "flex", alignItems: "center", gap: 9 * s, fontSize: 27 * s, fontWeight: 600, color: "#75696f", marginTop: 8 * s, letterSpacing: "-0.025em" }}><Mark w={34 * s} />by Risebrick</div>
      </div>
    </div>
  );
}
export const Lift = ({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) => <div style={{ position: "absolute", filter: "drop-shadow(0 34px 38px rgba(50,15,45,0.28))", ...style }}>{children}</div>;

/** light window of the Claude app; the text field at the bottom shows what gets typed */
export function Chat({ t, x, y, w, h, typed, from, to, sent, children, title = "Claude" }: { t: number; x: number; y: number; w: number; h: number; typed?: string; from?: number; to?: number; sent?: number; children?: React.ReactNode; title?: string }) {
  const n = typed && from !== undefined && to !== undefined ? Math.round(clamp((t - from) / (to - from)) * typed.length) : 0, gone = sent !== undefined && t > sent;
  return (
    <Card x={x} y={y} w={w} h={h} r={34} style={{ background: "#fbfaf6" }}>
      <div style={{ height: 66, display: "flex", alignItems: "center", gap: 12, padding: "0 28px", borderBottom: "2px solid #eeebe2" }}>
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => <div key={c} style={{ width: 17, height: 17, borderRadius: 9, background: c }} />)}
        <div style={{ marginLeft: 14, fontSize: 27, fontWeight: 600, color: "#77716a", letterSpacing: "-0.02em" }}>{title}</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 68, bottom: 142, overflow: "hidden" }}>{children}</div>
      <div style={{ position: "absolute", left: 30, right: 30, bottom: 28, height: 100, borderRadius: 28, background: "#fff", border: "2.500px solid #e6e1d6", display: "flex", alignItems: "center", padding: "0 20px 0 32px", boxSizing: "border-box" }}>
        <div style={{ flex: 1, fontSize: 40, fontWeight: 500, letterSpacing: "-0.03em", color: n && !gone ? INK : "#b1aaa0", whiteSpace: "nowrap" }}>
          {n && !gone ? typed!.slice(0, n) : "Write to Claude"}
          {from !== undefined && !gone && t > from - 0.5 && <span style={{ display: "inline-block", width: 3.5, height: 44, background: "#d9774e", verticalAlign: "-8px", marginLeft: 3, opacity: n < (typed?.length ?? 0) || Math.cos(t * 6) > 0 ? 1 : 0 }} />}
        </div>
        <div style={{ width: 62, height: 62, borderRadius: 20, background: "#d9774e", opacity: n && !gone ? 1 : 0.4, display: "grid", placeItems: "center", transform: `scale(${1 - 0.16 * bump(t, (sent ?? 1e9) - 0.12, 0.26)})` }}><svg width={34} height={34} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V5M5 11.500 12 4.500l7 7" /></svg></div>
      </div>
    </Card>
  );
}
export const Mine = ({ t, a, children }: { t: number; a: number; children: React.ReactNode }) => { const k = spring(t, a); return t < a ? null : <div style={{ alignSelf: "flex-end", background: "#efe9dc", borderRadius: "30px 30px 8px 30px", padding: "18px 30px 21px", fontSize: 40, fontWeight: 550, letterSpacing: "-0.03em", transformOrigin: "100% 100%", transform: `scale(${lerp(0.6, 1, k)})`, opacity: clamp(k * 2) }}>{children}</div>; };
