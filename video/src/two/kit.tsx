/**
 * Building blocks for the "Two things" short, in the format of the earlier how-to shorts
 * (white stage, animated wavy grid, step bar, number brick, slab captions, mascot at the
 * bottom) with new motion graphics: stretchy variable type (Archivo width axis), 3D props
 * rendered in Blender, a mascot with hand tracking. 1080x1920, 60 fps, times in seconds.
 */
import type React from "react";
import { Easing, Img, random, staticFile } from "remotion";
import { clamp, ez, lerp, sp } from "../short/kit";
import LAYOUT from "./layout.json";
import TIPS from "./tips.json";
import WORDS_TWO from "./words.json";

export const INK = "#0a0b0d";
export const LIME = "#a6ff4d";
export const LIME_D = "#3f8a12";
export const CLAY = "#d97757";
export const CLAY_D = "#a94f33";
export const CREAM = "#f4efe6";
export const AMBER = "#ffc21a";
export const DISPLAY = "Archivo, Geist, sans-serif";
export const UI = "Geist, ui-sans-serif, sans-serif";
export type Word = { w: string; s: number; e: number };
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export const EXPO = Easing.bezier(0.83, 0, 0.17, 1);
export const mix = lerp;
export const pulse = (t: number, a: number, tau = 0.12) => (t < a ? 0 : ((t - a) / tau) * Math.exp(1 - (t - a) / tau));

/** heavy grotesk whose width is a free parameter: 62 (condensed) .. 125 (expanded) */
export const wide = (size: number, wdth = 100, wght = 900, color = "#fff"): React.CSSProperties => ({
  fontFamily: DISPLAY,
  fontSize: size,
  fontVariationSettings: `"wdth" ${wdth.toFixed(1)}, "wght" ${wght}`,
  fontWeight: wght,
  fontStretch: `${wdth.toFixed(1)}%`,
  letterSpacing: "-0.035em",
  lineHeight: 0.86,
  color,
  whiteSpace: "nowrap",
});

/** One word: letters rise out of a mask one after another while the whole word stretches open. */
export function Stretch({ t, at: a, text, size, from = 62, to = 118, color, out, style, stagger = 0.022, align = "center" }: { t: number; at: number; text: string; size: number; from?: number; to?: number; color?: string; out?: number; style?: React.CSSProperties; stagger?: number; align?: "center" | "left" }) {
  if (t < a - 0.02 || (out !== undefined && t > out + 0.35)) return null;
  const w = mix(from, to, sp(t, a + 0.04, { damping: 13, stiffness: 120 }));
  const o = out === undefined ? 0 : ez(t, out, out + 0.3, Easing.bezier(0.6, 0, 0.9, 0.3));
  return (
    <div style={{ display: "flex", justifyContent: align === "center" ? "center" : "flex-start", ...wide(size, w - o * 30, 900, color), ...style }}>
      {[...text].map((c, i) => {
        const p = sp(t, a + i * stagger, { damping: 17, stiffness: 210 });
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", padding: "0.08em 0.03em 0.06em", margin: "-0.08em -0.03em -0.06em" }}>
            <span style={{ display: "inline-block", transform: `translateY(${((1 - p) * 112 - o * 112).toFixed(2)}%)`, whiteSpace: "pre" }}>{c}</span>
          </span>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------ 3D props */

const pad = (n: number) => String(n).padStart(4, "0");
export const LOGO_BUILD = 84;
/** Risebrick R: bricks fly in from `start`, then it sways */
export function RBrick({ t, start, x, y, size, style }: { t: number; start: number; x: number; y: number; size: number; style?: React.CSSProperties }) {
  const fr = Math.floor((t - start) * 60) + 1;
  if (fr < 1) return null;
  const n = fr <= LOGO_BUILD ? fr : LOGO_BUILD + 1 + ((fr - LOGO_BUILD - 1) % 240);
  return <Img src={staticFile(`props/logo/p_${pad(n)}.png`)} style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, ...style }} />;
}

export function ClaudeTile({ t, x, y, size, style }: { t: number; x: number; y: number; size: number; style?: React.CSSProperties }) {
  const n = 1 + (Math.floor(t * 60) % 240);
  return <Img src={staticFile(`props/claude/p_${pad(n)}.png`)} style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, ...style }} />;
}

/* ------------------------------------------------------------ episode: voice, mascot, captions */

export type Cap = { a: number; b: number; words: Word[] };
type Key = [number, number, number, number];
type Tip = "L" | "R" | "palmL" | "palmR" | "head";
type Layout = { vo: number; aspect: number; bodyX: number; hemY: number; keys: number[][] };

/** everything that depends on one take: word times, where the mascot stands, his frames, the captions */
export function episode({ raw, layout, tips, dir, frames, keywords }: { raw: Word[]; layout: Layout; tips: unknown; dir: string; frames: number; keywords: string }) {
  const VO = layout.vo;

  const WORDS: Word[] = (raw as Word[]).map((w) => ({ w: w.w, s: w.s + VO, e: w.e + VO }));
  /** start time of the nth occurrence of a spoken word */
  function at(word: string, nth = 1) {
    let n = 0;
    for (const w of WORDS) if (norm(w.w) === norm(word) && ++n === nth) return w.s;
    throw new Error(`word not in take: ${word} #${nth}`);
  }


  const KEYS = layout.keys as Key[];

  /** where he stands: centre x, hem y, render height, sprung between the layout keys */
  function stand(t: number) {
    let cx = KEYS[0][1];
    let hem = KEYS[0][2];
    let h = KEYS[0][3];
    for (let i = 1; i < KEYS.length; i++) {
      const [k, x, y, s] = KEYS[i];
      if (t < k) break;
      const u = sp(t, k, { damping: 19, stiffness: 95 });
      cx = mix(cx, x, u);
      hem = mix(hem, y, u);
      h = mix(h, s, u);
    }
    return { cx, hem, h, w: h * layout.aspect, left: cx - layout.bodyX * h * layout.aspect, top: hem - layout.hemY * h };
  }

  /** screen position of a tracked point on the mascot */
  function tip(t: number, which: Tip) {
    const s = stand(t);
    const p = (tips as unknown as Record<Tip, [number, number][]>)[which][Math.min(frames - 1, Math.max(0, Math.round(t * 60)))];
    return { x: s.left + p[0] * s.w, y: s.top + p[1] * s.h };
  }

  function Mascot({ t }: { t: number }) {
    const s = stand(t);
    const n = Math.min(frames, Math.max(1, Math.round(t * 60) + 1));
    const drop = 1 - ez(t, -0.25, 0.35);
    return <Img src={staticFile(`mascot/${dir}/m_${pad(n)}.webp`)} style={{ position: "absolute", left: s.left, top: s.top + drop * 260, width: s.w, height: s.h }} />;
  }


  /** speech in short lines: split at punctuation and after about 15 characters */
  const CAPS: Cap[] = (() => {
    const out: Cap[] = [];
    let cur: Word[] = [];
    WORDS.forEach((w, i) => {
      cur.push(w);
      const len = cur.reduce((n, x) => n + x.w.length + 1, 0);
      const next = WORDS[i + 1];
      if (/[.,!?]$/.test(w.w) || len + (next?.w.length ?? 99) > 16) {
        out.push({ a: cur[0].s, b: next ? Math.min(next.s, w.e + 0.7) : w.e + 1.2, words: cur });
        cur = [];
      }
    });
    return out;
  })();
  const KEY = new Set(keywords.split(" "));

  /** black upper-case words popping in one by one, key words on a tilted lime slab */
  function Captions({ t, y, size = 88, hide }: { t: number; y: number; size?: number; hide: [number, number][] }) {
    if (hide.some(([a, b]) => t >= a && t < b)) return null;
    const c = CAPS.find((q) => t >= q.a - 0.05 && t < q.b - 0.05);
    if (!c) return null;
    return (
      <div style={{ position: "absolute", left: 30, right: 30, top: y, display: "flex", justifyContent: "center", alignItems: "center", gap: size * 0.36, ...wide(size, 100, 880, INK), lineHeight: 1 }}>
        {c.words.map((w, i) => {
          const a = w.s - 0.05;
          const p = sp(t, a, { damping: 13, stiffness: 260 });
          const slab = KEY.has(norm(w.w));
          const s = ez(t, a, a + 0.22);
          return (
            <span key={i} style={{ position: "relative", display: "inline-block", opacity: Math.min(1, p * 3), transform: `translateY(${((1 - p) * 70).toFixed(1)}px) scale(${(lerp(0.7, 1, p) + 0.07 * pulse(t, a + 0.03, 0.1)).toFixed(4)}) rotate(${slab ? -2 : 0}deg)`, padding: slab ? "0.08em 0.2em 0.1em" : 0 }}>
              {slab && <span style={{ position: "absolute", inset: 0, borderRadius: 16, background: LIME, boxShadow: `0 9px 0 ${LIME_D}`, transform: `scaleX(${s.toFixed(4)})`, transformOrigin: "0 50%" }} />}
              <span style={{ position: "relative" }}>{w.w.replace(/[.,!?]$/, "").toUpperCase()}</span>
            </span>
          );
        })}
      </div>
    );
  }

  return { VO, WORDS, at, stand, tip, Mascot, CAPS, Captions };
}

export const { VO, WORDS, at, stand, tip, Mascot, CAPS, Captions } = episode({
  raw: WORDS_TWO,
  layout: LAYOUT,
  tips: TIPS,
  dir: "two",
  frames: 2400,
  keywords: "claude brain download risebrick builder mcp plugs settings connectors done hands sentence map scripts shop risebrickcom waitlist discount",
});

/* ------------------------------------------------------------ steps */

const PW = 104;
const PA = 196;
const GAP = 15;
export const pillX = (i: number, n: number) => (1080 - (PA + (n - 1) * (PW + GAP))) / 2 + i * (PW + GAP) + PA / 2;

/** progress bar on top: done = lime, active = black and wide, coming = grey */
export function StepBar({ t, starts, end }: { t: number; starts: number[]; end: number }) {
  if (t < starts[0] - 0.1 || t > end + 0.4) return null;
  const n = starts.length;
  const o = ez(t, end - 0.05, end + 0.3, EXPO);
  const on = starts.map((s, i) => (i === 0 ? 1 : ez(t, s - 0.05, s + 0.35, EXPO)));
  const active = on.map((v, i) => v - (on[i + 1] ?? 0));
  let x = (1080 - (PA + (n - 1) * (PW + GAP))) / 2;
  return (
    <div style={{ position: "absolute", left: 0, top: 164, transform: `translateY(${(-300 * o).toFixed(1)}px)` }}>
      {starts.map((s, i) => {
        const w = lerp(PW, PA, active[i]);
        const left = x;
        x += w + GAP;
        const inn = sp(t, starts[0] - 0.05 + i * 0.05, { damping: 14, stiffness: 220 });
        const done = on[i + 1] ?? 0;
        const k = 1 + 0.16 * pulse(t, s + 0.5, 0.09);
        const [bg, edge, col] = done > 0.5 ? [LIME, LIME_D, INK] : active[i] > 0.5 ? [INK, "#000", "#fff"] : ["#e4e7ec", "#cfd4db", "#747b85"];
        return (
          <div key={i} style={{ position: "absolute", left, top: 0, width: w, height: 70, borderRadius: 16, background: bg, boxShadow: `0 8px 0 ${edge}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `translateY(${((1 - inn) * -260).toFixed(1)}px) scale(${k.toFixed(3)})`, fontFamily: UI, fontWeight: 800, fontSize: 34, letterSpacing: "-0.03em", color: col, whiteSpace: "nowrap", overflow: "hidden" }}>{active[i] > 0.5 ? `Step ${i + 1}` : i + 1}</div>
        );
      })}
    </div>
  );
}

/** green number brick: drops in spinning, then flies up into its pill */
export function NumberBrick({ t, a, b, n, total }: { t: number; a: number; b: number; n: number; total: number }) {
  if (t < a || t > b + 0.42) return null;
  const p = sp(t, a, { damping: 12, stiffness: 150 });
  const q = ez(t, b, b + 0.4, EXPO);
  const x = lerp(540, pillX(n - 1, total), q);
  const y = lerp(lerp(1000, 650, p), 200, q) - Math.sin(q * Math.PI) * 60;
  const s = p * lerp(1, 0.14, q);
  return (
    <div style={{ position: "absolute", left: x - 230, top: y - 230, width: 460, height: 460, transform: `scale(${s.toFixed(4)}) rotate(${((1 - p) * -70 - 6 + q * 6).toFixed(2)}deg)`, opacity: 1 - ez(t, b + 0.32, b + 0.42) }}>
      {[0, 1].map((i) => (
        <div key={i} style={{ position: "absolute", left: 82 + i * 176, top: -36, width: 120, height: 70, borderRadius: 24, background: "#8fe03a", boxShadow: "inset 0 9px 0 rgba(255,255,255,0.5)" }} />
      ))}
      <div style={{ position: "absolute", inset: 0, borderRadius: 88, background: `linear-gradient(#bdff78, ${LIME})`, boxShadow: `inset 0 10px 0 rgba(255,255,255,0.6), 0 38px 0 ${LIME_D}, 0 90px 90px rgba(60,140,20,0.28)`, display: "flex", alignItems: "center", justifyContent: "center", ...wide(370, 112, 900, "#0b1404"), letterSpacing: 0 }}>{n}</div>
    </div>
  );
}

/* ------------------------------------------------------------ small parts */

export function Label({ children, x, y, dark = true, right }: { children: React.ReactNode; x?: number; y: number; dark?: boolean; right?: number }) {
  return <div style={{ position: "absolute", left: x, right, top: y, padding: "7px 14px", borderRadius: 8, fontFamily: UI, fontWeight: 600, fontSize: 24, color: dark ? "rgba(255,255,255,0.82)" : "rgba(0,0,0,0.62)", background: dark ? "rgba(0,0,0,0.45)" : "rgba(255,255,255,0.55)" }}>{children}</div>;
}

export function Shock({ t, at: a, x, y, color, size = 900, w = 26 }: { t: number; at: number; x: number; y: number; color: string; size?: number; w?: number }) {
  if (t < a || t > a + 0.7) return null;
  const k = ez(t, a, a + 0.7);
  const s = size * (0.15 + 0.85 * k);
  return <div style={{ position: "absolute", left: x - s / 2, top: y - s / 2, width: s, height: s, borderRadius: s, border: `${(w * (1 - k)).toFixed(1)}px solid ${color}`, opacity: 1 - k * 0.6 }} />;
}

/** brick confetti with gravity */
export function Pieces({ t, at: a, x, y, n = 28, colors = [LIME, CLAY, INK, "#4aa3ff", AMBER], power = 1 }: { t: number; at: number; x: number; y: number; n?: number; colors?: string[]; power?: number }) {
  if (t < a || t > a + 1.8) return null;
  const k = t - a;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const g = random(`g${i}${a}`) * Math.PI * 2;
        const v = (500 + random(`v${i}${a}`) * 1100) * power;
        const dragged = (1 - Math.exp(-k * 2.2)) / 2.2;
        const s = 24 + random(`s${i}`) * 30;
        return <div key={i} style={{ position: "absolute", left: x + Math.cos(g) * v * dragged - s / 2, top: y + Math.sin(g) * v * dragged - 320 * dragged + 1250 * k * k - s / 2, width: s, height: s * 0.62, borderRadius: 6, background: colors[i % colors.length], boxShadow: "inset 0 -6px 0 rgba(0,0,0,0.22), inset 0 3px 0 rgba(255,255,255,0.35)", transform: `rotate(${i * 47 + k * (200 + 400 * random(`r${i}`))}deg) rotateX(${k * 500 + i * 40}deg)` }} />;
      })}
    </>
  );
}

export { clamp, ez, lerp, sp };
