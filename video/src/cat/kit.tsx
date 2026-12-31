/** Times, 3D pictures and things of the cat film. Colours, type, stage and windows are those of the cake film (src/cake/kit.tsx). */
import type React from "react";
import { Img, staticFile } from "remotion";
import { Bg, C, clamp, GREEN, HOT, IN, INK, lerp, SANS, SERIF, settle, SkillFile as File, spring, voice } from "../cake/kit";
import { Pill } from "../cake/partOne";
import RAW from "./words.json";
import SHOTS from "./shots.json";

export const { WORDS, say, Say, LAST } = voice(RAW);
/** the opening with the three real games came later (scripts/cat-open.py): the 3D pictures still count from the first word after it */
export const OFF = 19.8;
export type P = { t: number };

/* ------------------------------------------------------------ 3D film */
const R = SHOTS as unknown as Record<string, [number, number]>;
/** the 3D pictures are a little grey next to the candy colours */
export const GRADE = "saturate(1.32) contrast(1.1) brightness(1.07)";
/** picture of film time t; f = own picture number */
export const Foot = ({ n, t, f, x = 50, y = 50, s = 1 }: P & { n: string; f?: number; x?: number; y?: number; s?: number }) => {
  const i = Math.min(R[n][1], Math.max(R[n][0], f ?? Math.floor((t - OFF) * 30 + 0.001)));
  return <Img src={staticFile(`props/cat/${n}_${String(i).padStart(5, "0")}.webp`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: `${x}% ${y}%`, filter: GRADE, transform: s !== 1 ? `scale(${s})` : undefined }} />;
};
/** full picture from a to b; hard cut to the next one */
export const Full = ({ t, n, a, b, children, note }: P & { n: string; a: number; b: number; children?: React.ReactNode; note?: string }) => t < a || t >= b ? null : <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: C.sky }}><Foot n={n} t={t} />{note && <Note>{note}</Note>}{children}</div>;
export const Note = ({ children, x = 44, y = 38 }: { children: React.ReactNode; x?: number; y?: number }) => <div style={{ position: "absolute", left: x, top: y, padding: "10px 19px 12px", borderRadius: 14, background: "rgba(255,255,255,0.9)", color: INK, fontFamily: SANS, fontSize: 25, fontWeight: 600, letterSpacing: "-0.02em" }}>{children}</div>;
export const MINE = "Claude’s map, my light and character";

/* ------------------------------------------------------------ things */
const SIZE: Record<string, [number, number]> = { boyfish: [471, 532], boysneak: [334, 486], boywave: [340, 457], cat: [811, 428], catup: [693, 504], friend: [340, 457], fish: [620, 331], hidden: [709, 437], house: [802, 739], socks: [713, 566], stand: [630, 563] };
/** a thing of the game (mascot/garden-toys.py): drops in with a squash, breathes, leaves small. x, y = middle, w = width */
export function Toy({ t, n, x, y, w, a = -9, b = 1e9, from = 0, rot = 0, flip, still, shadow = 0.2, sq = 0, z }: P & { n: string; x: number; y: number; w: number; a?: number; b?: number; from?: number; rot?: number; flip?: boolean; still?: boolean; shadow?: number; sq?: number; z?: number }) {
  if (t < a || t > b + 0.4) return null;
  const [sw, sh] = SIZE[n], h = (w * sh) / sw, k = spring(t, a), o = IN(clamp((t - b) / 0.32)), life = still ? 0 : Math.sin(t * 1.7 + x * 0.01);
  const q = sq + (t < a + 0.5 ? (1 - k) * 0.16 : 0), sc = Math.max(0.001, lerp(from, 1, k) * (1 - o));
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, zIndex: z }}>
      {shadow > 0 && <div style={{ position: "absolute", left: "7%", right: "7%", bottom: -w * 0.05, height: w * 0.13, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(40,15,35,0.55), rgba(40,15,35,0))", opacity: shadow * 2 * clamp(k) * (1 - o), transform: `scale(${sc * (1 - 0.03 * life)})` }} />}
      <Img src={staticFile(`props/cattoys/${n}.webp`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", filter: "saturate(1.3) brightness(1.13)", transformOrigin: "50% 100%", transform: `translateY(${life * -w * 0.008}px) rotate(${rot + life * 0.7}deg) scale(${sc * (1 + q * 0.6) * (flip ? -1 : 1)}, ${sc * (1 - q)})` }} />
    </div>
  );
}
export const SkillFile = ({ s = 1 }: { s?: number }) => <File s={s} pic="cattoys/catup" w={250} />;

/* ------------------------------------------------------------ labels */
/** pill that springs in at a and leaves at b */
export const Tag = ({ t, a, b = 1e9, ...r }: P & { a: number; b?: number } & Omit<React.ComponentProps<typeof Pill>, "k">) => <Pill k={spring(t, a) * (1 - IN(clamp((t - b) / 0.28)))} {...r} />;
/** dark square with a number */
export const Num = ({ n, s = 70, c = INK }: { n: React.ReactNode; s?: number; c?: string }) => <span style={{ width: s, height: s, borderRadius: s * 0.31, background: c, color: "#fff", display: "grid", placeItems: "center", fontFamily: SANS, fontWeight: 700, fontSize: s * 0.68, letterSpacing: "-0.04em", flexShrink: 0 }}>{n}</span>;
/** full-screen step marker: a huge number rolls in, the title is spoken next to it */
export const Step = ({ t, n, a, show, p, c, accent = HOT, children, y = 190 }: P & { n: number; a: number; show: string; p?: string; c: string; accent?: string; children: React.ReactNode; y?: number }) => (
  <Bg c={c}>
    <div style={{ position: "absolute", left: 120, top: 90, width: 640, height: 900, overflow: "hidden" }}><div style={{ fontSize: 1000, lineHeight: "900px", fontWeight: 700, letterSpacing: "-0.08em", transform: `translateY(${(1 - settle(t, a, 1.1)) * 105}%)`, color: INK }}>{n}</div></div>
    <Say t={t} show={show} p={p} x={760} y={y} size={150} align="left" accent={accent} />
    {children}
  </Bg>
);
/** words of the voice inside a block of text, one after the other. mark = [first, last] words that get a marker */
export const Spoken = ({ t, from, n, mark = [] }: P & { from: number; n: number; mark?: [number, number][] }) => (
  <>{WORDS.slice(from, from + n).map((w, i) => {
    const k = settle(t, w.s - 0.12, 0.45), hot = mark.find(([a, b]) => i >= a && i <= b), m = hot ? settle(t, w.s + 0.05, 0.5) : 0, end = hot && i === hot[1];
    return <span key={i} style={{ position: "relative", display: "inline-block", whiteSpace: "pre", opacity: clamp((t - w.s + 0.12) / 0.2), transform: `translateY(${((1 - k) * 16).toFixed(1)}px)` }}>{hot && <span style={{ position: "absolute", left: i === hot[0] ? -8 : 0, right: end ? 6 : 0, top: "14%", bottom: "4%", background: "#ffe07a", borderRadius: `${i === hot[0] ? 14 : 0}px ${end ? "14px 14px" : "0 0"} ${i === hot[0] ? 14 : 0}px`, transformOrigin: "0 50%", transform: `scaleX(${m})` }} />}<span style={{ position: "relative" }}>{w.w}{" "}</span></span>;
  })}</>
);
/** place of a spoken phrase in WORDS */
export const iOf = (p: string) => { const s = say(p); return WORDS.findIndex((w) => w.s === s); };
/** white speech bubble; x, y = middle, tail = where the tail sits (0 to 1) */
export const Bubble = ({ t, a, x, y, children, size = 104, tail = 0.3 }: P & { a: number; x: number; y: number; children: React.ReactNode; size?: number; tail?: number }) => { const k = spring(t, a); return t < a ? null : <div style={{ position: "absolute", left: x - 900, top: y - 90, width: 1800, display: "flex", justifyContent: "center", transform: `scale(${k})`, transformOrigin: "50% 100%" }}><div style={{ position: "relative", background: "#fff", borderRadius: 60, padding: "36px 64px 44px", fontFamily: SANS, color: INK, fontWeight: 650, fontSize: size, lineHeight: 1.15, letterSpacing: "-0.05em", whiteSpace: "nowrap", boxShadow: "0 30px 60px -24px rgba(50,15,45,0.35)" }}>{children}<div style={{ position: "absolute", left: `${tail * 100}%`, bottom: -40, borderLeft: "30px solid transparent", borderRight: "50px solid transparent", borderTop: "54px solid #fff" }} /></div></div>; };
/** the crossed-out cousin of Tick */
export const No = ({ s = 90, k = 1, c = "#a89aa3" }: { s?: number; k?: number; c?: string }) => <svg width={s} height={s} viewBox="0 0 48 48" style={{ flexShrink: 0, transform: `scale(${Math.min(1.15, k)})` }}><circle cx={24} cy={24} r={24} fill={c} /><path d="M16 16 32 32M32 16 16 32" stroke="#fff" strokeWidth={5.4} strokeLinecap="round" /></svg>;
/** one loud word on the picture, in time with the sound */
export const Loud = ({ t, a, x, y, s = 200, children }: P & { a: number; x: number; y: number; s?: number; children: React.ReactNode }) => { const k = spring(t, a, 14, 11), o = 1 - IN(clamp((t - a - 0.7) / 0.28)); return t < a || o <= 0 ? null : <div style={{ position: "absolute", left: x - 700, width: 1400, top: y - s / 2, textAlign: "center", fontFamily: SERIF, fontStyle: "italic", fontSize: s, lineHeight: 1, letterSpacing: "-0.02em", color: "#fff", textShadow: "0 6px 0 rgba(60,25,0,0.35), 0 14px 50px rgba(60,25,0,0.55)", transform: `rotate(-6deg) scale(${lerp(0.4, 1, k) * o})` }}>{children}</div>; };
export { GREEN };
