/**
 * Stage, camera and small parts of the long video "How to make Roblox games with AI" (16:9, 1920x1080, 60 fps).
 * All scenes lie on one big white plane with a waving grid; one camera glides from scene to scene, so there are
 * no hard cuts. Look of the best performing short: heavy black Geist, lime slab, flat windows with a pointer.
 */
import type React from "react";
import { createContext, useContext } from "react";
import { Easing, Img, staticFile } from "remotion";
import { BG, BLUE, Burst, Check, GREY, IN, INK, INOUT, LIME, LIME_INK, OUT, SANS, caret, ez, lerp, sp, type } from "../short/kit";
import RAW from "./words.json";

export { BG, BLUE, Burst, Check, GREY, IN, INK, INOUT, LIME, LIME_INK, OUT, SANS, caret, ez, lerp, sp, type };
export const EDGE = "#5fae1f";
export const RED = "#ff3b4e";
export const CW = 1920, CH = 1080;
export const VO = 0.3;
type W = { w: string; s: number; e: number; c: string; sp?: 1 };
export const TAKE: W[] = (RAW as W[]).map((w) => ({ ...w, s: w.s + VO, e: w.e + VO }));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** start of the nth time a word is spoken in a chapter, a touch early so the picture lands on the word */
export function at(c: string, word: string, n = 1) {
  for (const w of TAKE) if (w.c === c && norm(w.w) === norm(word) && --n === 0) return w.s - 0.06;
  throw new Error(`not spoken: ${c} ${word}`);
}
export const pop = (t: number, a: number, s = 220, d = 19) => sp(t, a, { damping: d, stiffness: s });
export const card: React.CSSProperties = { background: "#fff", boxShadow: "0 30px 70px rgba(15,20,40,0.14), 0 4px 14px rgba(15,20,40,0.06), inset 0 0 0 2px #e9ebf0" };
/** very soft start and stop (quintic), for every camera move */
export const GLIDE = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
export const RISE = Easing.bezier(0.16, 1, 0.3, 1);
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/* ------------------------------------------------------------ plane and camera */

export type Shot = { a: number; x: number; y: number; s?: number; r?: number; d?: number; C: React.FC<{ t: number }>; z?: number };
/** camera centre in plane units (one screen = 1 unit), zoom and roll */
export function camera(shots: Shot[], t: number) {
  let x = shots[0].x, y = shots[0].y, s = shots[0].s ?? 1, r = shots[0].r ?? 0, move = 0;
  for (let i = 1; i < shots.length; i++) {
    const q = shots[i], d = q.d ?? 0.95, a = q.a - d * 0.58;
    if (t <= a) break;
    const u = clamp01((t - a) / d), k = GLIDE(u), dist = Math.hypot(q.x - shots[i - 1].x, q.y - shots[i - 1].y);
    x = lerp(x, q.x, k); y = lerp(y, q.y, k); s = lerp(s, q.s ?? 1, k); r = lerp(r, q.r ?? 0, k);
    if (u < 1) { const h = Math.sin(Math.PI * k); s *= 1 - 0.13 * Math.min(1, dist) * h; move = Math.max(move, Math.sin(Math.PI * u)); }
  }
  // hand-held life: slow drift that never stops
  return { x: x + 0.0028 * Math.sin(t * 0.43), y: y + 0.0032 * Math.sin(t * 0.37 + 1), s: s * (1.004 + 0.006 * Math.sin(t * 0.31)), r: r + 0.1 * Math.sin(t * 0.27), move };
}

export function Grid({ t, cam }: { t: number; cam: { x: number; y: number; s: number; r: number } }) {
  const step = 96 * cam.s, ox = CW / 2 - cam.x * CW * cam.s, oy = CH / 2 - cam.y * CH * cam.s;
  const wx = ((ox % step) + step) % step, wy = ((oy % step) + step) % step;
  // phase sticks to the plane, so the waves travel with the camera
  const px = cam.x * CW, py = cam.y * CH;
  let d = "";
  for (let y = wy - step; y <= CH + step; y += step) for (let x = -40; x <= CW + 40; x += 48) {
    const X = (x - CW / 2) / cam.s + px, Y = (y - CH / 2) / cam.s + py;
    const yy = y + (Math.sin(X * 0.0055 + t * 0.8 + Y * 0.004) * 13 + Math.sin(X * 0.012 - t * 1.1 + Y * 0.01) * 5) * cam.s;
    d += `${x === -40 ? "M" : "L"}${x},${yy.toFixed(1)}`;
  }
  for (let x = wx - step; x <= CW + step; x += step) for (let y = -40; y <= CH + 40; y += 48) {
    const X = (x - CW / 2) / cam.s + px, Y = (y - CH / 2) / cam.s + py;
    const xx = x + (Math.sin(Y * 0.0045 + t * 0.7 + X * 0.005) * 13 + Math.sin(Y * 0.011 + t * 0.9) * 5) * cam.s;
    d += `${y === -40 ? "M" : "L"}${xx.toFixed(1)},${y}`;
  }
  return (
    <div style={{ position: "absolute", inset: 0, background: BG }}>
      <svg width={CW} height={CH} style={{ position: "absolute", inset: 0 }}><path d={d} fill="none" stroke="#dde0e6" strokeWidth={1.6} /></svg>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 60% 62% at 50% 50%, rgba(251,251,252,0.72) 0%, rgba(251,251,252,0) 75%)" }} />
    </div>
  );
}

const Travel = createContext(0);
export const useTravel = () => useContext(Travel);

export function Plane({ t, shots }: { t: number; shots: Shot[] }) {
  const cam = camera(shots, t);
  return (
    <>
      <Grid t={t} cam={cam} />
      <Travel.Provider value={cam.move}>
        <div style={{ position: "absolute", left: CW / 2, top: CH / 2, transform: `rotate(${cam.r.toFixed(3)}deg) scale(${cam.s.toFixed(5)})`, transformOrigin: "0 0" }}>
          {shots.map((q, i) => {
            const dx = Math.abs(q.x - cam.x), dy = Math.abs(q.y - cam.y), lim = 0.5 + 0.5 / cam.s + 0.03;
            const next = shots[i + 1]?.a ?? 1e9;
            if (dx > lim || dy > lim || t < q.a - 1.6 || t > next + 1.4) return null;
            // edges of a scene fade out while the camera travels, so nothing ends in a hard cut
            const m = Math.min(1, cam.move * 1.6) * 260, g = (to: string) => `linear-gradient(to ${to}, transparent 0, #000 ${m.toFixed(1)}px, #000 calc(100% - ${m.toFixed(1)}px), transparent)`;
            const mask: React.CSSProperties = m > 0.5 ? { maskImage: `${g("right")}, ${g("bottom")}`, maskComposite: "intersect" } : {};
            return <div key={i} style={{ ...mask, position: "absolute", left: (q.x - cam.x) * CW - CW / 2, top: (q.y - cam.y) * CH - CH / 2, width: CW, height: CH, zIndex: q.z ?? 1 }}><q.C t={t} /></div>;
          })}
        </div>
      </Travel.Provider>
    </>
  );
}

/** value that glides through [time, value] keys; every move takes d seconds */
export function track(t: number, keys: [number, number, number?][]) {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) { const [a, to, d = 1.1] = keys[i]; if (t <= a) break; v = lerp(v, to, GLIDE(clamp01((t - a) / d))); }
  return v;
}

/* ------------------------------------------------------------ type */

/** one word rising out of a mask exactly when it is spoken */
export function Word({ t, a, w, size, color = INK }: { t: number; a: number; w: string; size: number; color?: string }) {
  const k = ez(t, a - 0.02, a + 0.5, RISE);
  return (
    <span style={{ display: "inline-block", overflow: "hidden", verticalAlign: "bottom", padding: `0 ${size * 0.05}px`, margin: `${-size * 0.06}px ${size * 0.06}px ${-size * 0.06}px`, whiteSpace: "pre" }}>
      <span style={{ ...type(size, color), letterSpacing: "-0.058em", lineHeight: 1.06, padding: `0 0.03em ${size * 0.09}px`, display: "inline-block", transform: `translate3d(0, ${((1 - k) * 112).toFixed(2)}%, 0) rotate(${((1 - k) * 4).toFixed(2)}deg)`, transformOrigin: "0 100%" }}>{w}</span>
    </span>
  );
}
/** line of words; [word, time] or [word, time, "slab"] */
export function Line({ t, words, size, color, align = "center", style }: { t: number; words: [string, number, ("slab" | string)?][]; size: number; color?: string; align?: "center" | "left"; style?: React.CSSProperties }) {
  if (words.some((w, i) => i > 0 && w[1] < words[i - 1][1])) throw new Error(`words out of order: ${words.map((w) => w[0]).join(" ")}`);
  return (
    <div style={{ whiteSpace: "nowrap", textAlign: align, ...style }}>
      {words.map(([w, a, k], i) => k === "slab" ? <Slab key={i} k={ez(t, a - 0.12, a + 0.3, OUT)} size={size}><Word t={t} a={a} w={w} size={size} color={LIME_INK} /></Slab> : <Word key={i} t={t} a={a} w={w} size={size} color={k ?? color} />)}
    </div>
  );
}
export const Slab = ({ children, k = 1, size = 120 }: { children: React.ReactNode; k?: number; size?: number }) => (
  <span style={{ position: "relative", display: "inline-block", padding: `0 ${size * 0.13}px ${size * 0.06}px`, margin: `0 ${size * 0.06}px` }}>
    <span style={{ position: "absolute", left: 0, right: 0, top: size * 0.06, bottom: -size * 0.02, background: LIME, borderRadius: size * 0.13, transformOrigin: "0 50%", transform: `scaleX(${k.toFixed(4)}) skewX(-7deg)`, boxShadow: `inset 0 ${-size * 0.075}px 0 ${EDGE}` }} />
    <span style={{ position: "relative" }}>{children}</span>
  </span>
);

/** appear with a soft rise; leave upwards at b */
export function In({ t, a, b, x = 0, y = 60, s = 0.92, children, style, stiff = 170 }: { t: number; a: number; b?: number; x?: number; y?: number; s?: number; children: React.ReactNode; style?: React.CSSProperties; stiff?: number }) {
  const k = pop(t, a, stiff, 21), o = b === undefined ? 0 : ez(t, b, b + 0.35, IN);
  if (t < a || o >= 1) return null;
  return <div style={{ position: "absolute", ...style, opacity: Math.min(1, k * 1.8) * (1 - o), transform: `translate3d(${((1 - k) * x).toFixed(2)}px, ${((1 - k) * y - o * 50).toFixed(2)}px, 0) scale(${(lerp(s, 1, k) * (1 - 0.05 * o)).toFixed(4)})` }}>{children}</div>;
}

/* ------------------------------------------------------------ bricks and icons */

/** number brick with studs, the marker of every step */
export function Brick({ n, size, tone = "lime", style }: { n: React.ReactNode; size: number; tone?: "lime" | "ink" | "grey"; style?: React.CSSProperties }) {
  const [bg, ed, st, col] = tone === "lime" ? [`linear-gradient(#c3ff83, ${LIME})`, EDGE, "#93de45", LIME_INK] : tone === "ink" ? ["linear-gradient(#24262c, #121317)", "#000", "#2b2e35", "#fff"] : ["linear-gradient(#f0f2f5, #e4e7ec)", "#cfd4dc", "#dfe3e9", "#9aa1ac"];
  return (
    <div style={{ position: "relative", width: size, height: size, ...style }}>
      {[0.17, 0.57].map((x) => <div key={x} style={{ position: "absolute", left: size * x, top: -size * 0.085, width: size * 0.26, height: size * 0.17, borderRadius: size * 0.05, background: st }} />)}
      <div style={{ position: "absolute", inset: 0, borderRadius: size * 0.17, background: bg, boxShadow: `inset 0 ${-size * 0.075}px 0 ${ed}, inset 0 ${size * 0.018}px 0 rgba(255,255,255,${tone === "ink" ? 0.12 : 0.6}), 0 ${size * 0.1}px ${size * 0.2}px rgba(15,20,40,0.16)`, display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: size * 0.08, boxSizing: "border-box", ...type(size * 0.66, col), letterSpacing: "-0.04em" }}>{n}</div>
    </div>
  );
}
export function ClaudeIcon({ size, spin = 0 }: { size: number; spin?: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.235, background: "#f2efe8", boxShadow: `0 ${size * 0.1}px ${size * 0.24}px rgba(15,20,40,0.18), inset 0 ${-size * 0.045}px 0 #e1dccf`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 100 100" style={{ transform: `rotate(${spin.toFixed(2)}deg)` }}>{Array.from({ length: 10 }, (_, i) => <rect key={i} x="46" y="8" width="8" height="40" rx="4" fill="#d9774e" transform={`rotate(${i * 36} 50 50)`} />)}</svg>
    </div>
  );
}
/** own block icon for Roblox Studio (on purpose not the Roblox logo) */
export function StudioIcon({ size }: { size: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.235, background: "linear-gradient(160deg, #35a5ff, #0b6cf0)", boxShadow: `0 ${size * 0.1}px ${size * 0.24}px rgba(15,20,40,0.18), inset 0 ${-size * 0.045}px 0 #0954bd`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg width={size * 0.68} height={size * 0.68} viewBox="0 0 100 100" style={{ marginTop: -size * 0.03 }}>
        <g transform="rotate(14 50 50)"><rect x={15} y={19} width={70} height={70} rx={9} fill="#0a4fae" opacity={0.55} /><rect x={15} y={13} width={70} height={70} rx={9} fill="#fff" />{[34, 66].flatMap((x) => [32, 64].map((y) => <g key={`${x}${y}`}><circle cx={x} cy={y + 2.6} r={10.5} fill="#b9cbe2" /><circle cx={x} cy={y} r={10.5} fill="#e6eef9" /></g>))}</g>
      </svg>
    </div>
  );
}
export const AssistantIcon = ({ size, color = "#fff" }: { size: number; color?: string }) => <svg width={size} height={size} viewBox="0 0 40 40"><g fill="none" stroke={color} strokeWidth={3.2}><ellipse cx={20} cy={20} rx={17} ry={7.5} transform="rotate(45 20 20)" /><ellipse cx={20} cy={20} rx={17} ry={7.5} transform="rotate(-45 20 20)" /></g></svg>;
export const Up = ({ size, color = "#fff" }: { size: number; color?: string }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V5M5 11.500 12 4.500l7 7" /></svg>;
export const PlayTri = ({ size, color = "#fff" }: { size: number; color?: string }) => <svg width={size} height={size} viewBox="0 0 24 24"><path d="M7 4.500v15l13-7.500z" fill={color} stroke={color} strokeWidth={2.4} strokeLinejoin="round" /></svg>;

export function Win({ title, w, h, x = 0, y = 0, children, light, style }: { title: string; w: number; h: number; x?: number; y?: number; children?: React.ReactNode; light?: boolean; style?: React.CSSProperties }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 26, background: light ? "#fff" : "#24262b", overflow: "hidden", boxShadow: `0 50px 110px rgba(15,20,40,0.24), 0 10px 26px rgba(15,20,40,0.12), inset 0 0 0 2px ${light ? "#e7e9ee" : "rgba(255,255,255,0.06)"}`, ...style }}>
      <div style={{ height: 54, background: light ? "#f1f3f6" : "#1b1d21", display: "flex", alignItems: "center", gap: 11, padding: "0 22px" }}>
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => <div key={c} style={{ width: 15, height: 15, borderRadius: 8, background: c }} />)}
        <div style={{ marginLeft: 12, fontFamily: SANS, fontSize: 22, fontWeight: 600, color: light ? "#6d747f" : "#c9ccd2" }}>{title}</div>
      </div>
      <div style={{ position: "relative", height: h - 54 }}>{children}</div>
    </div>
  );
}
export function Toggle({ on, s = 1 }: { on: number; s?: number }) {
  const g = (a: number, b: number) => Math.round(lerp(a, b, on));
  return <div style={{ width: 86 * s, height: 48 * s, borderRadius: 24 * s, background: `rgb(${g(85, 47)},${g(90, 209)},${g(99, 107)})`, position: "relative", flexShrink: 0 }}><div style={{ position: "absolute", top: 5 * s, left: lerp(5, 43, on) * s, width: 38 * s, height: 38 * s, borderRadius: 19 * s, background: "#fff", boxShadow: "0 3px 8px rgba(0,0,0,0.3)" }} /></div>;
}

/** pointer that glides along [time, x, y, click?] */
export function Cursor({ t, path, size = 62 }: { t: number; path: [number, number, number, boolean?][]; size?: number }) {
  if (t < path[0][0] - 0.3) return null;
  let x = path[0][1], y = path[0][2], press = 0;
  for (let i = 1; i < path.length; i++) {
    const [ta, xa, ya] = path[i - 1], [tb, xb, yb] = path[i];
    if (t <= ta) break;
    const a = Math.max(ta, tb - 1.05), k = GLIDE(clamp01((t - a) / Math.max(0.05, tb - 0.06 - a)));
    x = lerp(xa, xb, k); y = lerp(ya, yb, k) - Math.sin(Math.PI * k) * Math.min(50, Math.hypot(xb - xa, yb - ya) * 0.1);
  }
  for (const [tb, , , c] of path) if (c) press = Math.max(press, Math.exp(-(((t - tb) / 0.075) ** 2)));
  const last = path[path.length - 1][0], o = ez(t, path[0][0] - 0.3, path[0][0]) * (1 - ez(t, last + 0.3, last + 0.7));
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `scale(${(1 - press * 0.18).toFixed(4)})`, opacity: o, filter: "drop-shadow(0 6px 9px rgba(0,0,0,0.32))", zIndex: 60 }}>
      <path d="M3 2 L3 25 L9.2 19.4 L13.2 28.6 L17.4 26.8 L13.5 17.8 L22 17.8 Z" fill="#fff" stroke="#0a0a0c" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

/** the skeptic: yellow block head with a speech bubble; words turn black while spoken */
export function Skeptic({ t, sec, nth, b, x, y, size = 100 }: { t: number; sec: string; nth: [number, number]; b: number; x: number; y: number; size?: number }) {
  const list = TAKE.filter((w) => w.sp && w.c === sec).slice(nth[0], nth[1]);
  const a = list[0].s - 0.32, p = pop(t, a, 190, 18), out = ez(t, b, b + 0.4, IN);
  if (t < a || out >= 1) return null;
  const talk = list.some((w) => t >= w.s && t < w.e) ? Math.abs(Math.sin(t * 15)) : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "flex", gap: 22, alignItems: "flex-end", transform: `translate3d(${((1 - p) * 260).toFixed(1)}px, ${(-out * 60).toFixed(1)}px, 0) scale(${lerp(0.8, 1, p).toFixed(4)})`, transformOrigin: "100% 100%", opacity: Math.min(1, p * 1.7) * (1 - out), zIndex: 20 }}>
      <div style={{ ...card, borderRadius: "44px 44px 10px 44px", padding: `${size * 0.24}px ${size * 0.46}px ${size * 0.34}px`, ...type(size), letterSpacing: "-0.05em", whiteSpace: "nowrap" }}>{list.map((w, i) => <span key={i} style={{ opacity: lerp(0.16, 1, ez(t, w.s - 0.06, w.s + 0.12)) }}>{w.w} </span>)}</div>
      <svg width={size * 1.5} height={size * 1.5} viewBox="0 0 40 40" style={{ flexShrink: 0 }}><rect x="2" y="2" width="36" height="36" rx="9" fill="#ffcf3f" /><rect x="2" y="33" width="36" height="5" rx="2.500" fill="#e0a91f" /><circle cx="13" cy="16" r="5.400" fill="#fff" /><circle cx="27" cy="16" r="5.400" fill="#fff" /><circle cx="12" cy="16.600" r="2.100" fill={INK} /><circle cx="26" cy="16.600" r="2.100" fill={INK} /><ellipse cx="20" cy="28.500" rx="4.600" ry={1.4 + 3 * talk} fill={INK} /></svg>
    </div>
  );
}

/* ------------------------------------------------------------ mascot */

type Show = { a: number; b: number; f0: number; f1: number; off: number; cx: number; hem: number; h: number };
const pad = (n: number) => String(n).padStart(4, "0");
export function Mascot({ t, shows }: { t: number; shows: Show[] }) {
  const f = Math.round(t * 60);
  return (
    <>
      {shows.map((s, i) => {
        if (f < s.f0 || f >= s.f1) return null;
        const last = i === shows.length - 1, k = pop(t, s.a, 95, 17), o = last ? 0 : ez(t, s.b - 0.05, s.b + 0.42, Easing.bezier(0.55, 0, 0.85, 0.3)), w = s.h * 0.96;
        return <Img key={i} src={staticFile(`mascot/volcano/m_${pad(s.off + f - s.f0 + 1)}.webp`)} style={{ position: "absolute", left: s.cx - 0.479 * w, top: s.hem - 0.861 * s.h + (1 - k) * 760 + o * 860, width: w, height: s.h, transform: `rotate(${((1 - k) * (s.cx < 900 ? -9 : 9) + o * 6).toFixed(2)}deg)`, transformOrigin: "50% 100%", filter: "drop-shadow(0 26px 34px rgba(15,20,40,0.2))" }} />;
      })}
    </>
  );
}
