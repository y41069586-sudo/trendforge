/**
 * "How to make a Roblox game with one sentence" for risebrick.com: TikTok,
 * 9:16, 60 fps, 21.6 s.
 *
 * 0–4.6 s   3D (Blender plate): bricks rain on a dev at his laptop ("Still
 *           building Roblox games by hand?"), he smirks, the camera dives
 *           over his shoulder into the screen.
 * 4.6–13.6  The Risebrick builder in a browser: step 1 risebrick.com, step 2
 *           type an idea or pick a trend (example data), step 3 Build.
 * 13.6–21.6 3D: a lava obby world (our own concept render, labelled as
 *           such: not a game Risebrick generated), then the waitlist card.
 *
 * 3D in HowToStage.tsx (rendered in Blender: blender/export-monster.mjs with
 * STAGE=howto + build_scene.py), timing in timing.ts, voice ElevenLabs.
 */
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { LogoMark } from "../components/Logo";
import { BODY, ez, lerp, sp } from "../ad/kit";
import { HowToStage } from "./HowToStage";
import { DURATION, END, FPS, T_BUILD_PRESS, T_CTA, T_JOIN, T_POP, T_PROMPT, T_PUSH, T_SITE, T_TREND, T_UI, T_WORLD, WORDS, wordAt } from "./timing";

export const HOWTO_FPS = FPS;
export const HOWTO_DURATION = DURATION;

const f = (s: number) => Math.round(s * FPS);
const ROUND = "Nunito, ui-rounded, sans-serif";
const LIME = "#a6ff4d";
const LIME_DARK = "#3f8a12";
const LIME_INK = "#0b1404";
const RED = "#ff4d5e";
const INOUT = Easing.bezier(0.65, 0, 0.35, 1);

/** 3D plates: room (frames 0–291) and world (from frame 810). */
const ROOM_END = 292;
const WORLD_FROM = 810;

const UI_END = T_WORLD - 0.02;

/* --------------------------------------------------------------- captions */

type Mark = "lime" | "red";
interface Chunk {
  from: number;
  to: number;
  marks?: Record<number, Mark>;
}

// word indices into WORDS (see timing.ts)
const CHUNKS: Chunk[] = [
  { from: 0, to: 2 },
  { from: 3, to: 5, marks: { 5: "red" } },
  { from: 6, to: 8 },
  { from: 9, to: 11 },
  { from: 12, to: 14, marks: { 13: "lime", 14: "lime" } },
  { from: 15, to: 16 },
  { from: 17, to: 19, marks: { 19: "lime" } },
  { from: 20, to: 21 },
  { from: 22, to: 24, marks: { 24: "lime" } },
  { from: 25, to: 26 },
  { from: 27, to: 29, marks: { 28: "lime", 29: "lime" } },
  { from: 30, to: 31 },
  { from: 32, to: 33, marks: { 33: "lime" } },
  { from: 34, to: 37, marks: { 37: "lime" } },
  { from: 38, to: 39, marks: { 39: "lime" } },
  { from: 40, to: 42 },
  { from: 43, to: 45, marks: { 45: "lime" } },
  { from: 46, to: 47, marks: { 47: "lime" } },
];

const STROKE = "#0a0a0c";
function outline(size: number) {
  const r = size * 0.055;
  const ring = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return `${(Math.cos(a) * r).toFixed(1)}px ${(Math.sin(a) * r).toFixed(1)}px 0 ${STROKE}`;
  });
  return [...ring, `0 ${size * 0.1}px 0 ${STROKE}`, `0 ${size * 0.13}px ${size * 0.14}px rgba(0,0,0,0.5)`].join(", ");
}

function captionTop(t: number) {
  if (t < T_UI) return 1360;
  if (t < UI_END) return 1665;
  if (t < T_CTA - 0.1) return 1300;
  return 1130;
}

function Captions({ t }: { t: number }) {
  const idx = CHUNKS.findIndex((c, i) => {
    const start = WORDS[c.from].start - 0.06;
    const next = CHUNKS[i + 1];
    const end = next ? WORDS[next.from].start - 0.06 : WORDS[c.to].end + 0.6;
    return t >= start && t < end;
  });
  if (idx < 0) return null;
  const chunk = CHUNKS[idx];
  const words = WORDS.slice(chunk.from, chunk.to + 1);
  const chars = words.reduce((n, w) => n + w.text.length + 1, 0);
  const cta = t >= T_CTA - 0.1;
  const size = (chars <= 8 ? 150 : chars <= 14 ? 124 : chars <= 20 ? 108 : 96) * (cta ? 0.8 : 1);
  return (
    <div
      style={{
        position: "absolute",
        left: 50,
        right: 50,
        top: captionTop(t),
        transform: "translateY(-50%)",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignContent: "center",
        columnGap: size * 0.26,
        fontFamily: ROUND,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1.04,
        letterSpacing: "-0.02em",
        textAlign: "center",
      }}
    >
      {words.map((w, k) => {
        const i = chunk.from + k;
        const mark = chunk.marks?.[i];
        const p = sp(t, w.start - 0.04, { damping: 14, stiffness: 340 });
        const visible = t >= w.start - 0.04;
        const color = mark === "lime" ? LIME : mark === "red" ? RED : "#ffffff";
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: visible ? Math.min(1, p * 2.4) : 0,
              transform: `translate3d(0, ${lerp(30, 0, p)}px, 0) scale(${Math.min(1.04, lerp(0.6, 1, p))})`,
              color,
              textShadow: outline(size),
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
}

/* --------------------------------------------------------- hook headline */

function HookTitle({ t }: { t: number }) {
  if (t > T_UI + 0.05) return null;
  const a = sp(t, 0, { damping: 13, stiffness: 260 });
  const b = sp(t, 0.12, { damping: 13, stiffness: 260 });
  const out = ez(t, T_PUSH + 0.1, T_UI);
  const line = (txt: string, p: number, color: string, size: number) => (
    <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: size, lineHeight: 1.02, letterSpacing: "-0.025em", color, textShadow: outline(size), opacity: Math.min(1, p * 2), transform: `translate3d(0, ${lerp(-40, 0, p)}px, 0) scale(${lerp(0.7, 1, Math.min(1, p))})` }}>{txt}</div>
  );
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 150, textAlign: "center", opacity: 1 - out, transform: `translate3d(0, ${-out * 80}px, 0)` }}>
      {line("Make a Roblox game", a, "#ffffff", 92)}
      <div style={{ height: 10 }} />
      {line("with 1 sentence", b, LIME, 112)}
    </div>
  );
}

/* --------------------------------------------------------------- step chip */

const STEPS = [
  { n: 1, at: WORDS[15].start - 0.08 },
  { n: 2, at: WORDS[20].start - 0.08 },
  { n: 3, at: WORDS[30].start - 0.08 },
];

function StepChip({ t }: { t: number }) {
  if (t < STEPS[0].at || t > UI_END) return null;
  const cur = [...STEPS].reverse().find((s) => t >= s.at)!;
  const p = sp(t, cur.at, { damping: 10, stiffness: 320 });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 118, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          padding: "16px 40px 18px",
          borderRadius: 22,
          background: LIME,
          color: LIME_INK,
          fontFamily: ROUND,
          fontWeight: 900,
          fontSize: 76,
          letterSpacing: "-0.01em",
          boxShadow: `0 10px 0 ${LIME_DARK}, 0 26px 50px -14px rgba(0,0,0,0.7)`,
          transform: `rotate(-3deg) scale(${lerp(0.45, 1, Math.min(1.08, p))})`,
          opacity: Math.min(1, p * 2),
        }}
      >
        STEP {cur.n}
        <span style={{ display: "inline-flex", gap: 8 }}>
          {[1, 2, 3].map((k) => (
            <span key={k} style={{ width: 22, height: 22, borderRadius: 5, background: k <= cur.n ? LIME_INK : "rgba(11,20,4,0.25)" }} />
          ))}
        </span>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- the UI */

// layout (UI space, 1080 x 1920)
const WIN = { x: 60, y: 300, w: 960, h: 1210 };
const URL_BAR = { x: 190, y: 324, w: 760, h: 54 };
const BOX = { x: 110, y: 770, w: 860, h: 300 };
const BUILD = { x: BOX.x + BOX.w - 34 - 220, y: BOX.y + BOX.h - 32 - 86, w: 220, h: 86 };
const TRENDS_Y = 1120;
const CARD = { w: 272, h: 210, gap: 22 };

const URL_TEXT = "risebrick.com";
const PROMPT = "A lava obby where the lava rises every 10 seconds";
const T_URL_CLICK = wordAt("go") - 0.25;
const T_URL_TYPE = T_URL_CLICK + 0.12;
const T_ENTER = T_SITE + 0.02;
const T_LOADED = T_ENTER + 0.32;
const T_BOX_CLICK = T_PROMPT - 0.3;
const T_PROMPT_DONE = T_PROMPT + 1.0;
const T_CHIP_CLICK = wordAt("viral") + 0.05;
const T_BUILDING = T_BUILD_PRESS + 0.14;

const TRENDS = [
  { name: "Rising lava obby", color: "#ff6a1f", pick: true },
  { name: "Pet tycoon", color: "#2f7bff" },
  { name: "Tower defense", color: "#b45cff" },
];
const trendCard = (i: number) => ({ x: BOX.x + i * (CARD.w + CARD.gap), y: TRENDS_Y + 60, w: CARD.w, h: CARD.h });

const BUILD_STEPS = ["Reading your idea", "Designing the map", "Writing the scripts", "Testing the game"];

/** Piecewise eased keyframes: [time, ...values]. */
function keyed(t: number, ks: number[][]): number[] {
  if (t <= ks[0][0]) return ks[0].slice(1);
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i][0]) {
      const a = ks[i - 1];
      const b = ks[i];
      const k = INOUT((t - a[0]) / (b[0] - a[0]));
      return a.slice(1).map((v, j) => lerp(v, b[j + 1], k));
    }
  }
  return ks[ks.length - 1].slice(1);
}

function uiCam(t: number) {
  const [s, fx, fy] = keyed(t, [
    [T_UI, 1.4, 540, 900],
    [T_UI + 0.55, 1.0, 540, 960],
    [T_URL_CLICK - 0.35, 1.0, 540, 960],
    [T_URL_CLICK + 0.1, 1.32, 560, 560],
    [T_ENTER + 0.1, 1.32, 560, 560],
    [T_LOADED + 0.35, 1.0, 540, 960],
    [T_BOX_CLICK - 0.3, 1.0, 540, 960],
    [T_BOX_CLICK + 0.15, 1.2, 540, 960],
    [T_TREND - 0.15, 1.2, 540, 960],
    [T_TREND + 0.35, 1.1, 540, 1110],
    [T_CHIP_CLICK + 0.5, 1.1, 540, 1110],
    [T_BUILD_PRESS - 0.45, 1.42, 770, 960],
    [T_BUILD_PRESS + 0.2, 1.42, 770, 960],
    [T_BUILD_PRESS + 0.6, 1.15, 540, 940],
    [UI_END - 0.32, 1.15, 540, 940],
    [UI_END, 3.4, 540, 920],
  ]);
  return { s, fx, fy };
}

type Pt = [number, number];
/** Cursor: moves [arriveAt, x, y] with a short eased glide (bezier arc) before each arrival. */
const MOVES: [number, Pt][] = [
  [T_URL_CLICK - 0.6, [880, 1820]],
  [T_URL_CLICK, [URL_BAR.x + 140, URL_BAR.y + 30]],
  [T_BOX_CLICK, [BOX.x + 230, BOX.y + 90]],
  [T_CHIP_CLICK, [trendCard(0).x + 150, trendCard(0).y + 110]],
  [T_BUILD_PRESS, [BUILD.x + 120, BUILD.y + 48]],
  [UI_END, [BUILD.x + 140, BUILD.y + 70]],
];
const CLICKS = [T_URL_CLICK, T_ENTER, T_BOX_CLICK, T_CHIP_CLICK, T_BUILD_PRESS];

function cursorPos(t: number): Pt {
  if (t <= MOVES[0][0]) return MOVES[0][1];
  for (let i = 1; i < MOVES.length; i++) {
    const [at, p] = MOVES[i];
    if (t <= at) {
      const prev = MOVES[i - 1];
      const dur = Math.min(0.55, at - prev[0]);
      const k = INOUT(Math.max(0, Math.min(1, (t - (at - dur)) / dur)));
      const a = prev[1];
      // gentle arc: bend perpendicular to the path
      const mx = (a[0] + p[0]) / 2 + (p[1] - a[1]) * 0.12;
      const my = (a[1] + p[1]) / 2 - (p[0] - a[0]) * 0.12;
      const x = (1 - k) * (1 - k) * a[0] + 2 * (1 - k) * k * mx + k * k * p[0];
      const y = (1 - k) * (1 - k) * a[1] + 2 * (1 - k) * k * my + k * k * p[1];
      return [x, y];
    }
  }
  return MOVES[MOVES.length - 1][1];
}

function Cursor({ t, scale }: { t: number; scale: number }) {
  if (t < MOVES[0][0] - 0.1) return null;
  const [x, y] = cursorPos(t);
  const press = Math.max(0, ...CLICKS.map((c) => (t >= c - 0.04 && t < c + 0.16 ? Math.sin(((t - c + 0.04) / 0.2) * Math.PI) : 0)));
  const appear = ez(t, MOVES[0][0] - 0.1, MOVES[0][0] + 0.2);
  return (
    <>
      {CLICKS.map((c) => {
        if (t < c || t > c + 0.5) return null;
        const k = ez(t, c, c + 0.5);
        const at = cursorPos(c);
        return <div key={c} style={{ position: "absolute", left: at[0], top: at[1], width: 120, height: 120, marginLeft: -60, marginTop: -60, borderRadius: 60, border: `${6 / scale}px solid ${LIME}`, opacity: 1 - k, transform: `scale(${lerp(0.2, 1.3, k) / scale})` }} />;
      })}
      <svg
        width={64}
        height={64}
        viewBox="0 0 32 32"
        style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `scale(${((1 - press * 0.18) * 1.3) / scale})`, opacity: appear, filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.55))" }}
      >
        <path d="M3 2 L3 25 L9.2 19.4 L13.2 28.6 L17.4 26.8 L13.5 17.8 L22 17.8 Z" fill="#ffffff" stroke="#0a0a0c" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    </>
  );
}

function typed(text: string, t: number, a: number, b: number) {
  if (t <= a) return "";
  if (t >= b) return text;
  // uneven rhythm: per-char jitter, but monotonic
  const u = (t - a) / (b - a);
  const n = Math.floor(text.length * Math.min(1, u + Math.sin(u * 23) * 0.025));
  return text.slice(0, Math.max(0, n));
}

function Caret({ on, h, color = LIME }: { on: boolean; h: number; color?: string }) {
  return <span style={{ display: "inline-block", width: 4, height: h, marginLeft: 3, background: color, verticalAlign: -h * 0.15, opacity: on ? 1 : 0 }} />;
}

function Sparkline({ color }: { color: string }) {
  return (
    <svg width={110} height={44} viewBox="0 0 110 44">
      <polyline points="2,38 20,34 38,36 56,26 74,22 92,10 108,4" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TrendIcon({ color }: { color: string }) {
  return (
    <div style={{ position: "relative", width: 64, height: 54 }}>
      <div style={{ position: "absolute", left: 0, top: 14, width: 64, height: 40, borderRadius: 8, background: color, boxShadow: "inset 0 -7px 0 rgba(0,0,0,0.25)" }} />
      {[8, 38].map((x) => (
        <div key={x} style={{ position: "absolute", left: x, top: 4, width: 18, height: 14, borderRadius: 4, background: color, boxShadow: "inset 0 -3px 0 rgba(0,0,0,0.2)" }} />
      ))}
    </div>
  );
}

function UIScene({ t }: { t: number }) {
  if (t < T_UI - 0.02 || t > UI_END + 0.02) return null;
  const cam = uiCam(t);
  const loaded = t >= T_LOADED;
  const page = ez(t, T_LOADED, T_LOADED + 0.35);
  const url = typed(URL_TEXT, t, T_URL_TYPE, T_SITE - 0.04);
  const urlFocus = t >= T_URL_CLICK && t < T_ENTER + 0.05;
  const loadBar = t >= T_ENTER && t < T_LOADED + 0.25 ? ez(t, T_ENTER, T_LOADED + 0.1, (x) => x) : 0;
  const prompt = typed(PROMPT, t, T_PROMPT, T_PROMPT_DONE);
  const boxFocus = t >= T_BOX_CLICK;
  const blink = Math.floor(t * 3.2) % 2 === 0;
  const trends = sp(t, T_TREND - 0.05, { damping: 16, stiffness: 200 });
  const picked = t >= T_CHIP_CLICK;
  const press = t >= T_BUILD_PRESS - 0.04 && t < T_BUILD_PRESS + 0.2 ? Math.sin(Math.min(1, (t - T_BUILD_PRESS + 0.04) / 0.24) * Math.PI) : 0;
  const building = t >= T_BUILDING;
  const buildK = ez(t, T_BUILDING, UI_END - 0.15, (x) => x);
  const fadeOut = ez(t, UI_END - 0.22, UI_END);
  return (
    <AbsoluteFill style={{ background: "#07080b", overflow: "hidden" }}>
      {/* stud grid */}
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(circle at 50% 50%, rgba(166,255,77,0.07) 0 7px, transparent 8px)", backgroundSize: "60px 60px", opacity: 0.9 }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 50% at 50% 45%, rgba(166,255,77,0.10), rgba(0,0,0,0) 70%)" }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: `translate(${540 - cam.fx * cam.s}px, ${960 - cam.fy * cam.s}px) scale(${cam.s})`, opacity: 1 - fadeOut }}>
        {/* browser window */}
        <div style={{ position: "absolute", left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, borderRadius: 30, background: "#0e1015", border: "2px solid rgba(255,255,255,0.1)", boxShadow: "0 14px 0 rgba(0,0,0,0.5), 0 50px 120px -30px rgba(0,0,0,0.9)", overflow: "hidden" }}>
          <div style={{ height: 102, background: "#171a21", borderBottom: "2px solid rgba(255,255,255,0.06)", position: "relative" }}>
            {["#ff5f57", "#febc2e", "#28c840"].map((c, i) => (
              <div key={c} style={{ position: "absolute", left: 30 + i * 30, top: 40, width: 18, height: 18, borderRadius: 9, background: c }} />
            ))}
            {loadBar > 0 && <div style={{ position: "absolute", left: 0, bottom: -2, height: 5, width: `${loadBar * 100}%`, background: LIME }} />}
          </div>
          {/* page */}
          {!loaded && (
            <div style={{ position: "absolute", left: 0, right: 0, top: 520, textAlign: "center", fontFamily: BODY, fontSize: 34, color: "rgba(255,255,255,0.28)" }}>New tab</div>
          )}
          {loaded && (
            <div style={{ position: "absolute", inset: 0, opacity: page, transform: `translate3d(0, ${(1 - page) * 24}px, 0)` }}>
              <div style={{ position: "absolute", left: 50, top: 140, display: "flex", alignItems: "center", gap: 14 }}>
                <LogoMark size={56} />
                <span style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 40, color: "#fff", letterSpacing: "-0.02em" }}>risebrick</span>
              </div>
              <div style={{ position: "absolute", right: 50, top: 144, padding: "10px 22px", borderRadius: 14, background: "rgba(255,255,255,0.08)", fontFamily: BODY, fontWeight: 600, fontSize: 24, color: "rgba(255,255,255,0.8)" }}>Coming soon</div>
              <div style={{ position: "absolute", left: 50, right: 50, top: 250, fontFamily: ROUND, fontWeight: 900, fontSize: 82, lineHeight: 1.02, letterSpacing: "-0.03em", color: "#fff" }}>
                What do you want to <span style={{ color: LIME }}>build?</span>
              </div>
            </div>
          )}
        </div>
        {/* URL bar (on top so the zoom reads) */}
        <div
          style={{
            position: "absolute",
            left: URL_BAR.x,
            top: URL_BAR.y,
            width: URL_BAR.w,
            height: URL_BAR.h,
            borderRadius: 27,
            background: "#0b0d11",
            border: `2px solid ${urlFocus ? LIME : "rgba(255,255,255,0.1)"}`,
            display: "flex",
            alignItems: "center",
            padding: "0 26px",
            gap: 14,
            fontFamily: BODY,
            fontWeight: 600,
            fontSize: 28,
            color: "#fff",
          }}
        >
          <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth={2.4}>
            <rect x="5" y="10" width="14" height="10" rx="2" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          </svg>
          {url || !urlFocus ? <span>{url || <span style={{ color: "rgba(255,255,255,0.35)" }}>Search or enter address</span>}</span> : null}
          {urlFocus && <Caret on={blink || url.length < URL_TEXT.length} h={30} />}
        </div>
        {loaded && (
          <div style={{ position: "absolute", inset: 0, opacity: page }}>
            {/* prompt box */}
            <div
              style={{
                position: "absolute",
                left: BOX.x,
                top: BOX.y,
                width: BOX.w,
                height: BOX.h,
                borderRadius: 26,
                background: "#13161c",
                border: `3px solid ${boxFocus ? LIME : "rgba(255,255,255,0.12)"}`,
                boxShadow: boxFocus ? "0 0 0 8px rgba(166,255,77,0.12)" : "none",
              }}
            >
              {!building && (
                <div style={{ position: "absolute", left: 34, right: 34, top: 28, fontFamily: ROUND, fontWeight: 800, fontSize: 44, lineHeight: 1.22, color: "#fff" }}>
                  {prompt || (!boxFocus && <span style={{ color: "rgba(255,255,255,0.32)" }}>Describe your game…</span>)}
                  {boxFocus && <Caret on={blink || (t > T_PROMPT && t < T_PROMPT_DONE)} h={46} />}
                </div>
              )}
              {building && (
                <div style={{ position: "absolute", left: 34, right: 34, top: 26 }}>
                  {BUILD_STEPS.map((s, i) => {
                    const at = T_BUILDING + i * 0.22;
                    const on = sp(t, at, { damping: 14, stiffness: 300 });
                    const done = t > at + 0.18;
                    return (
                      <div key={s} style={{ display: "flex", alignItems: "center", gap: 18, height: 52, opacity: Math.min(1, on * 2), transform: `translate3d(${(1 - on) * 30}px,0,0)` }}>
                        <div style={{ width: 36, height: 36, borderRadius: 9, background: done ? LIME : "rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          {done && (
                            <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={LIME_INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
                              <path d="M5 12.5l4.5 4.5L19 7.5" />
                            </svg>
                          )}
                        </div>
                        <span style={{ fontFamily: ROUND, fontWeight: 800, fontSize: 36, color: done ? "#fff" : "rgba(255,255,255,0.6)" }}>{s}</span>
                      </div>
                    );
                  })}
                </div>
              )}
              {/* bottom bar */}
              <div style={{ position: "absolute", left: 34, bottom: 52, fontFamily: BODY, fontWeight: 600, fontSize: 24, color: "rgba(255,255,255,0.4)" }}>
                {building ? "" : picked ? "Trend: Rising lava obby" : `${prompt.length}/500`}
              </div>
              {building && (
                <div style={{ position: "absolute", left: 34, bottom: 62, width: BUILD.x - BOX.x - 70, height: 14, borderRadius: 7, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
                  <div style={{ width: `${buildK * 100}%`, height: "100%", background: LIME }} />
                </div>
              )}
            </div>
            {/* Build button */}
            <div
              style={{
                position: "absolute",
                left: BUILD.x,
                top: BUILD.y + lerp(0, 7, press),
                width: BUILD.w,
                height: BUILD.h,
                borderRadius: 20,
                background: LIME,
                boxShadow: `0 ${lerp(9, 2, press)}px 0 ${LIME_DARK}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
                fontFamily: ROUND,
                fontWeight: 900,
                fontSize: 42,
                color: LIME_INK,
                transform: `scale(${1 + (t > T_BUILD_PRESS - 1.1 && t < T_BUILD_PRESS - 0.05 ? Math.sin((t - (T_BUILD_PRESS - 1.1)) * 9) * 0.03 : 0)})`,
              }}
            >
              {building ? "Building…" : "Build"}
            </div>
            {/* trends */}
            <div style={{ position: "absolute", left: BOX.x, top: TRENDS_Y, width: BOX.w, opacity: Math.min(1, trends * 2) * (building ? 0.35 : 1), transform: `translate3d(0, ${(1 - trends) * 50}px, 0)` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <span style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 38, color: "#fff" }}>…or pick a viral trend</span>
                <span style={{ padding: "6px 14px", borderRadius: 10, background: "rgba(255,255,255,0.1)", fontFamily: BODY, fontWeight: 600, fontSize: 22, color: "rgba(255,255,255,0.65)" }}>Example</span>
              </div>
            </div>
            {TRENDS.map((tr, i) => {
              const r = trendCard(i);
              const p = sp(t, T_TREND + 0.05 + i * 0.09, { damping: 14, stiffness: 240 });
              const sel = picked && tr.pick;
              const pop = sel ? sp(t, T_CHIP_CLICK, { damping: 9, stiffness: 380 }) : 0;
              return (
                <div
                  key={tr.name}
                  style={{
                    position: "absolute",
                    left: r.x,
                    top: r.y,
                    width: r.w,
                    height: r.h,
                    borderRadius: 22,
                    background: sel ? "#1a2410" : "#13161c",
                    border: `3px solid ${sel ? LIME : "rgba(255,255,255,0.1)"}`,
                    boxShadow: sel ? `0 8px 0 ${LIME_DARK}` : "0 8px 0 rgba(0,0,0,0.45)",
                    padding: 22,
                    opacity: Math.min(1, p * 2) * (building ? 0.35 : 1),
                    transform: `translate3d(0, ${(1 - p) * 60}px, 0) scale(${1 + Math.sin(Math.min(1, pop) * Math.PI) * 0.06})`,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <TrendIcon color={tr.color} />
                    <Sparkline color={LIME} />
                  </div>
                  <div style={{ marginTop: 26, fontFamily: ROUND, fontWeight: 900, fontSize: 32, lineHeight: 1.05, color: "#fff" }}>{tr.name}</div>
                  <div style={{ marginTop: 8, fontFamily: BODY, fontWeight: 600, fontSize: 22, color: LIME }}>Rising this week</div>
                </div>
              );
            })}
          </div>
        )}
        <Cursor t={t} scale={cam.s} />
      </div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------- world labels */

function ConceptLabel({ t }: { t: number }) {
  if (t < T_WORLD) return null;
  const p = ez(t, T_WORLD + 0.4, T_WORLD + 0.8);
  return (
    <div style={{ position: "absolute", right: 44, top: 96, padding: "10px 20px", borderRadius: 14, background: "rgba(8,10,14,0.62)", border: "2px solid rgba(255,255,255,0.18)", fontFamily: BODY, fontWeight: 600, fontSize: 26, color: "rgba(255,255,255,0.88)", opacity: p }}>
      Concept render
    </div>
  );
}

function CtaCard({ t }: { t: number }) {
  if (t < T_CTA) return null;
  const p = sp(t, T_CTA, { damping: 14, stiffness: 190 });
  const press = t >= T_JOIN - 0.04 && t < T_JOIN + 0.22 ? Math.sin(Math.min(1, (t - T_JOIN + 0.04) / 0.26) * Math.PI) : 0;
  const site = sp(t, wordAt("risebrick.com", 1) - 0.05, { damping: 10, stiffness: 320 });
  const ripple = t >= T_JOIN && t < T_JOIN + 0.55 ? ez(t, T_JOIN, T_JOIN + 0.55) : -1;
  const handIn = ez(t, T_JOIN - 0.7, T_JOIN - 0.05, INOUT);
  const handOut = ez(t, T_JOIN + 0.35, T_JOIN + 0.8);
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 200, opacity: Math.min(1, p * 2), transform: `translate3d(0, ${(1 - p) * -120}px, 0) scale(${lerp(0.88, 1, Math.min(1, p))})` }}>
      <div style={{ borderRadius: 34, background: "rgba(10,12,18,0.93)", border: "2px solid rgba(255,255,255,0.12)", boxShadow: "0 12px 0 rgba(0,0,0,0.4), 0 40px 90px -20px rgba(0,0,0,0.75)", padding: "38px 40px 42px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <LogoMark size={86} />
          <div>
            <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 64, lineHeight: 1, letterSpacing: "-0.03em", color: "#fff", transform: `scale(${1 + Math.sin(Math.min(1, site) * Math.PI) * 0.06})`, transformOrigin: "0 50%" }}>
              risebrick<span style={{ color: LIME }}>.com</span>
            </div>
            <div style={{ marginTop: 8, fontFamily: BODY, fontWeight: 600, fontSize: 28, color: "rgba(255,255,255,0.7)" }}>Roblox games from one sentence</div>
          </div>
        </div>
        <div style={{ position: "relative", marginTop: 34 }}>
          <div
            style={{
              height: 118,
              borderRadius: 26,
              background: LIME,
              boxShadow: `0 ${lerp(11, 2, press)}px 0 ${LIME_DARK}`,
              transform: `translate3d(0, ${lerp(0, 9, press)}px, 0)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: ROUND,
              fontWeight: 900,
              fontSize: 56,
              color: LIME_INK,
              letterSpacing: "-0.02em",
            }}
          >
            Join the waitlist
          </div>
          {ripple >= 0 && <div style={{ position: "absolute", left: "62%", top: 59, width: 200, height: 200, marginLeft: -100, marginTop: -100, borderRadius: 100, border: "8px solid #ffffff", opacity: 1 - ripple, transform: `scale(${lerp(0.2, 1.6, ripple)})` }} />}
          {handIn > 0 && handOut < 1 && (
            <svg width={84} height={84} viewBox="0 0 32 32" style={{ position: "absolute", left: `calc(62% + ${(1 - handIn) * 220}px)`, top: 60 + (1 - handIn) * 260, transformOrigin: "0 0", transform: `scale(${1 - press * 0.16})`, opacity: 1 - handOut, filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.55))" }}>
              <path d="M3 2 L3 25 L9.2 19.4 L13.2 28.6 L17.4 26.8 L13.5 17.8 L22 17.8 Z" fill="#ffffff" stroke="#0a0a0c" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
          )}
        </div>
        <div style={{ marginTop: 26, display: "flex", justifyContent: "space-between", fontFamily: BODY, fontWeight: 600, fontSize: 26, color: "rgba(255,255,255,0.6)" }}>
          <span>Launching soon</span>
          <span>Free to join · 18+</span>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- flashes */

function Flashes({ t }: { t: number }) {
  const flash = (a: number, inD: number, outD: number) => (t < a - inD || t > a + outD ? 0 : t < a ? ez(t, a - inD, a) : 1 - ez(t, a, a + outD));
  const white = Math.max(flash(T_UI, 0.08, 0.3) * 0.85, flash(T_WORLD - 0.05, 0.08, 0.35) * 0.9, flash(T_POP, 0.02, 0.18) * 0.35);
  return white > 0 ? <AbsoluteFill style={{ background: "#ffffff", opacity: white }} /> : null;
}

/** The CTA camera move brushes through a tree on the start island (about
 * 17.47–17.65 s in the Blender plate): hidden under a white pop. */
const T_TREE = 17.56;
function TreeCover({ t }: { t: number }) {
  if (t < T_TREE - 0.16 || t > T_TREE + 0.4) return null;
  const o = t < T_TREE - 0.1 ? ez(t, T_TREE - 0.16, T_TREE - 0.1) : t < T_TREE + 0.11 ? 1 : 1 - ez(t, T_TREE + 0.11, T_TREE + 0.4);
  return <AbsoluteFill style={{ background: "#ffffff", opacity: o }} />;
}

/* ------------------------------------------------------------------ audio */

const keyTimes = (a: number, b: number, n: number) => Array.from({ length: n }, (_, k) => a + ((b - a) * k) / n + Math.sin(k * 2.7) * 0.012);

const SFX: { at: number; file: string; volume: number }[] = [
  ...[0.22, 0.42, 0.61, 0.83, 1.05, 1.31, 1.6, 1.9].map((at, i) => ({ at, file: "impact", volume: i % 2 ? 0.16 : 0.22 })),
  { at: T_POP - 0.08, file: "whoosh", volume: 0.5 },
  { at: T_PUSH - 0.1, file: "whoosh-long", volume: 0.5 },
  { at: T_URL_CLICK - 0.03, file: "click", volume: 0.55 },
  ...keyTimes(T_URL_TYPE, T_SITE - 0.06, 8).map((at, k) => ({ at, file: `key-${(k % 4) + 1}`, volume: 0.32 })),
  { at: T_ENTER - 0.02, file: "click", volume: 0.6 },
  { at: T_BOX_CLICK - 0.03, file: "click", volume: 0.5 },
  ...keyTimes(T_PROMPT, T_PROMPT_DONE, 18).map((at, k) => ({ at, file: `key-${(k % 4) + 1}`, volume: 0.3 })),
  { at: T_TREND, file: "whoosh", volume: 0.3 },
  { at: T_CHIP_CLICK - 0.03, file: "click", volume: 0.55 },
  { at: T_BUILD_PRESS - 0.03, file: "click", volume: 0.75 },
  ...BUILD_STEPS.map((_, i) => ({ at: T_BUILDING + i * 0.22 + 0.18, file: "tick", volume: 0.4 })),
  { at: T_WORLD - 1.3, file: "riser", volume: 0.42 },
  { at: T_WORLD - 0.06, file: "impact", volume: 0.55 },
  { at: T_WORLD - 0.12, file: "whoosh-long", volume: 0.45 },
  { at: T_CTA - 0.05, file: "whoosh", volume: 0.4 },
  { at: T_TREE - 0.2, file: "whoosh", volume: 0.35 },
  { at: T_JOIN - 0.03, file: "click", volume: 0.75 },
];

function Sound({ music }: { music: boolean }) {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  // music ducks a little under the voice, swells into the world
  const vol = music ? interpolate(t, [0, 0.3, T_WORLD - 0.4, T_WORLD + 0.2, T_CTA, END - 1.2, END], [0, 0.16, 0.16, 0.3, 0.17, 0.17, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  return (
    <>
      <Audio src={staticFile("voiceover/howto.wav")} volume={1} />
      {music && <Audio src={staticFile("sfx/ad-beat.wav")} volume={vol} />}
      {SFX.map((s, i) => (
        <Sequence key={i} from={f(s.at)} durationInFrames={f(2.4)} layout="none">
          <Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} />
        </Sequence>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------- main */

/**
 * `plates`: the Blender renders (public/blender/howto-room.mp4 for frames
 * 0–291 and howto-world.mp4 from frame 810). Without them the three.js scene
 * renders live (preview).
 */
export function HowTo({ plates = false, music = true }: { plates?: boolean; music?: boolean }) {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const show3D = t < T_UI + 0.25 || t >= T_WORLD - 0.12;
  return (
    <AbsoluteFill style={{ background: "#060708", overflow: "hidden" }}>
      {plates ? (
        <>
          <Sequence from={0} durationInFrames={ROOM_END} layout="none">
            <AbsoluteFill>
              <OffthreadVideo src={staticFile("blender/howto-room.mp4")} muted />
            </AbsoluteFill>
          </Sequence>
          <Sequence from={WORLD_FROM} layout="none">
            <AbsoluteFill>
              <OffthreadVideo src={staticFile("blender/howto-world.mp4")} muted />
            </AbsoluteFill>
          </Sequence>
        </>
      ) : (
        show3D && <HowToStage t={t} />
      )}
      {show3D && <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.3) 100%)" }} />}
      <UIScene t={t} />
      <HookTitle t={t} />
      <StepChip t={t} />
      <TreeCover t={t} />
      <ConceptLabel t={t} />
      <CtaCard t={t} />
      <Captions t={t} />
      <Flashes t={t} />
      <Sound music={music} />
    </AbsoluteFill>
  );
}
