/** Times, footage, coloured stages and 3D things of the cat film. Type and windows come from src/host/kit.tsx. */
import type React from "react";
import { Img, staticFile } from "remotion";
import { Beat, Bg, clamp, footageOf, INK, lerp, SANS, settle, voiceOf } from "../host/kit";
import RAW from "./words.json";
import SHOTS from "./shots.json";

export const { WORDS, say, Say, LAST } = voiceOf(RAW);
/** shots.json is written by mascot/garden.py (LIST=1), so pictures and film always fit */
export const { Foot, Glow } = footageOf("cat", SHOTS as unknown as Record<string, [number, number]>);
type P = { t: number };

/* one calm colour per scene; blue stays the only accent */
const FLAT = { sun: "#ffefc2", mint: "#d9f2dd", sky: "#dbeaff", peach: "#ffe3d0", lilac: "#e8e2ff" };
export type Place = keyof typeof FLAT | "white" | "blue" | "dark";
export const Ground = ({ s }: { s: Place }) => s in FLAT ? <div style={{ position: "absolute", inset: 0, background: FLAT[s as keyof typeof FLAT] }} /> : <Bg s={s as "white"} />;
export type Move = "up" | "left" | "zoom" | "iris";
export type Seg = { a: number; s: Place; tr: Move };

/** a group of things between a and b; where a new stage slides over it, it must not fade as well */
export const makeB = (segs: Seg[]) => function B({ t, a, b, children, out, z }: P & { a: number; b: number; children: React.ReactNode; out?: number; z?: number }) {
  return <Beat t={t} a={a} b={b} out={out} z={z} cut={segs.some((q) => Math.abs(q.a - b) < 0.02)}>{children}</Beat>;
};

/** a thing of the game, cut out (mascot/garden-toys.py); x, y = its middle, w = width */
const SIZE: Record<string, [number, number]> = { boyfish: [471, 532], boysneak: [334, 486], boywave: [340, 457], cat: [811, 428], catup: [693, 504], coin: [551, 598], friend: [340, 457], fish: [620, 331], hidden: [709, 437], house: [802, 739], socks: [713, 566], stand: [630, 563] };
export function Toy({ n, t, a, x, y, w, rot = 0, dy = 160, d = 0.85, flat, float = 1, flip, o = 1 }: P & { n: string; a: number; x: number; y: number; w: number; rot?: number; dy?: number; d?: number; flat?: boolean; float?: number; flip?: boolean; o?: number }) {
  if (t < a || o <= 0.002) return null;
  const k = settle(t, a, d), [sw, sh] = SIZE[n], h = (w * sh) / sw, up = float * 7 * Math.sin((t - a) * 1.7);
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, opacity: clamp(k * 2) * o }}>
      {!flat && <div style={{ position: "absolute", left: "8%", right: "8%", bottom: -w * 0.045, height: w * 0.11, background: "radial-gradient(closest-side, rgba(40,30,60,0.26), rgba(40,30,60,0))", transform: `scale(${lerp(0.5, 1 - up * 0.004, k)})` }} />}
      <Img src={staticFile(`props/cattoys/${n}.webp`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", transform: `translateY(${((1 - k) * dy + up).toFixed(2)}px) rotate(${(rot + (1 - k) * 7).toFixed(2)}deg) scale(${flip ? -1 : 1},1)` }} />
    </div>
  );
}
/** the number of a step, as tall as the picture */
export const Digit = ({ t, a, n }: P & { a: number; n: string }) => { const k = settle(t, a, 0.95); return t < a ? null : <div style={{ position: "absolute", left: 120, top: 40, fontFamily: SANS, fontWeight: 820, fontSize: 940, lineHeight: "1000px", letterSpacing: "-0.06em", color: INK, opacity: clamp(k * 2), transform: `translateY(${((1 - k) * 420).toFixed(1)}px)` }}>{n}</div>; };
