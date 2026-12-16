/**
 * Stickman skit for the new TikTok account: "Making a Roblox game with ONE
 * sentence" (Risebrick, Part 1). 9:16, 60 fps, ~44.6 s.
 *
 *  0–3.2 s   cold open (flash-forward): Stick and Brick run from rising lava
 *  3.2–3.8   freeze frame, "1 sentence earlier…"
 *  3.8–14.4  the room: Brick crashes through the window, "by HAND?"
 * 14.4–22.4  the Risebrick builder (step 1 URL, step 2 prompt or a trend)
 * 22.4–28.8  the lounge: "so it copies other games?" "Only the mechanic."
 * 28.8–31.1  step 3: Build, bricks burst out of the screen
 * 31.1–end   the lava obby (our own concept render, labelled as such), the
 *            lava rises, they run up the tower, waitlist, Part 2 bait
 *
 * 3D in StickStage.tsx (rendered in Blender at 30 fps: STAGE=stickman FPS=30
 * blender/export-monster.mjs + build_scene.py), voices ElevenLabs (timing.ts).
 */
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, Freeze, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { LogoMark } from "../components/Logo";
import { BODY, ez, lerp, sp } from "../ad/kit";
import { StickStage } from "./StickStage";
import {
  DURATION,
  END,
  FPS,
  PLATE_FPS,
  T_BUILD,
  T_BURST,
  T_COMMENT,
  T_CRASH,
  T_CTA,
  T_DIVE,
  T_FOUR,
  T_FREEZE,
  T_HAND,
  T_LAND,
  T_LOUNGE,
  T_MAP,
  T_MECH,
  T_NAME,
  T_NOPE,
  T_PART2,
  T_PROMPT,
  T_ROOM,
  T_RUMBLE,
  T_RUN,
  T_SITE,
  T_STEP1,
  T_STEP2,
  T_STEP3,
  T_TOP,
  T_TREND,
  T_TWIST,
  T_UI,
  T_UI2,
  T_WORLD,
  T_YEP,
  WORDS,
  line,
  wordIn,
} from "./timing";

export const STICKMAN_FPS = FPS;
export const STICKMAN_DURATION = DURATION;

const f = (s: number) => Math.round(s * FPS);
const ROUND = "Nunito, ui-rounded, sans-serif";
const LIME = "#a6ff4d";
const LIME_DARK = "#3f8a12";
const LIME_INK = "#0b1404";
const RED = "#ff4d5e";
const INOUT = Easing.bezier(0.65, 0, 0.35, 1);

/* ------------------------------------------------------------ 3D windows */

/** Time ranges shown in 3D (everything else is the UI insert). */
const IN_3D = (t: number) => t < T_UI + 0.25 || (t >= T_LOUNGE - 0.02 && t < T_UI2 + 0.06) || t >= T_WORLD - 0.12;

/** Blender plates: frames of the 30 fps render, cut into clips. */
export const PLATES = [
  { name: "cold", a: 0, b: T_FREEZE },
  { name: "room", a: T_ROOM, b: T_UI + 0.3 },
  { name: "mid", a: T_LOUNGE - 0.05, b: T_UI2 + 0.1 },
  { name: "world", a: T_WORLD - 0.15, b: END },
].map((p) => ({ ...p, fa: Math.floor(p.a * PLATE_FPS), fb: Math.min(Math.ceil(END * PLATE_FPS), Math.ceil(p.b * PLATE_FPS)) }));
const FREEZE_AT = PLATES[0].fb - PLATES[0].fa - 1;

function ColdPlate() {
  // the cold open clip, held on its last frame through the freeze
  const fr = useCurrentFrame();
  const n = (PLATES[0].fb - PLATES[0].fa) * 2;
  const video = <OffthreadVideo src={staticFile("blender/stick-cold.mp4")} muted />;
  return <AbsoluteFill>{fr >= n - 2 ? <Freeze frame={FREEZE_AT * 2}>{video}</Freeze> : video}</AbsoluteFill>;
}

function Plates() {
  return (
    <>
      <Sequence from={0} durationInFrames={f(T_ROOM)} layout="none">
        <ColdPlate />
      </Sequence>
      {PLATES.slice(1).map((p) => (
        <Sequence key={p.name} from={p.fa * 2} durationInFrames={(p.fb - p.fa) * 2} layout="none">
          <AbsoluteFill>
            <OffthreadVideo src={staticFile(`blender/stick-${p.name}.mp4`)} muted />
          </AbsoluteFill>
        </Sequence>
      ))}
    </>
  );
}

/* --------------------------------------------------------------- captions */

type Mark = "lime" | "red";
interface Chunk {
  from: number;
  to: number;
  marks?: Record<number, Mark>;
}
const L = "lime" as const;
const R = "red" as const;
// word indices into WORDS (see timing.ts)
const CHUNKS: Chunk[] = [
  { from: 0, to: 2 },
  { from: 3, to: 4, marks: { 4: R } },
  { from: 5, to: 6, marks: { 6: L } },
  { from: 7, to: 9 },
  { from: 10, to: 10, marks: { 10: R } },
  { from: 11, to: 13 },
  { from: 14, to: 16, marks: { 16: R } },
  { from: 17, to: 19 },
  { from: 20, to: 22 },
  { from: 23, to: 25 },
  { from: 26, to: 27, marks: { 26: R } },
  { from: 28, to: 28, marks: { 28: R } },
  { from: 29, to: 30 },
  { from: 31, to: 32, marks: { 31: L, 32: L } },
  { from: 33, to: 34 },
  { from: 35, to: 37, marks: { 35: L, 36: L, 37: L } },
  { from: 38, to: 40 },
  { from: 41, to: 44, marks: { 44: L } },
  { from: 45, to: 47, marks: { 46: L, 47: L } },
  { from: 48, to: 52, marks: { 52: L } },
  { from: 53, to: 57, marks: { 54: L, 55: L } },
  { from: 58, to: 58 },
  { from: 59, to: 63, marks: { 61: R } },
  { from: 64, to: 64 },
  { from: 65, to: 67, marks: { 67: L } },
  { from: 68, to: 69, marks: { 69: L } },
  { from: 70, to: 71, marks: { 71: L } },
  { from: 72, to: 73, marks: { 73: L } },
  { from: 74, to: 75 },
  { from: 76, to: 77, marks: { 77: L } },
  { from: 78, to: 79 },
  { from: 80, to: 82, marks: { 81: L } },
  { from: 83, to: 83 },
  { from: 84, to: 87 },
  { from: 88, to: 90 },
  { from: 91, to: 92, marks: { 91: R, 92: R } },
  { from: 93, to: 95, marks: { 93: L } },
  { from: 96, to: 99, marks: { 97: L } },
  { from: 100, to: 102, marks: { 100: L, 101: L, 102: L } },
  { from: 103, to: 104 },
  { from: 105, to: 109, marks: { 109: L } },
  { from: 110, to: 112, marks: { 110: L } },
  { from: 113, to: 115 },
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

/** Caption line (centre, px): inside TikTok's safe zone, clear of the bottom text and the right rail. */
function captionTop(t: number) {
  if (!IN_3D(t)) return 1470;
  if (t >= T_CTA - 0.1 && t < T_PART2 - 0.1) return 1340;
  return 1250;
}

function Captions({ t }: { t: number }) {
  if (t >= T_FREEZE && t < T_ROOM) return null;
  const idx = CHUNKS.findIndex((c, i) => {
    const start = WORDS[c.from].start - 0.06;
    const next = CHUNKS[i + 1];
    const end = Math.min(next ? WORDS[next.from].start - 0.06 : END, WORDS[c.to].end + 0.7);
    return t >= start && t < end;
  });
  if (idx < 0) return null;
  const chunk = CHUNKS[idx];
  const words = WORDS.slice(chunk.from, chunk.to + 1);
  const chars = words.reduce((n, w) => n + w.text.length + 1, 0);
  const size = chars <= 8 ? 140 : chars <= 14 ? 118 : chars <= 20 ? 102 : 90;
  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 110,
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

/* ------------------------------------------------------- hook and freeze */

function HookTitle({ t }: { t: number }) {
  if (t > T_FREEZE + 0.05) return null;
  const a = sp(t, 0, { damping: 13, stiffness: 260 });
  const b = sp(t, 0.12, { damping: 13, stiffness: 260 });
  const c = sp(t, 0.3, { damping: 11, stiffness: 300 });
  const row = (txt: string, p: number, color: string, size: number) => (
    <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: size, lineHeight: 1.02, letterSpacing: "-0.025em", color, textShadow: outline(size), opacity: Math.min(1, p * 2), transform: `translate3d(0, ${lerp(-40, 0, p)}px, 0) scale(${lerp(0.7, 1, Math.min(1, p))})` }}>{txt}</div>
  );
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 200, textAlign: "center" }}>
      {row("Making a Roblox game", a, "#ffffff", 86)}
      <div style={{ height: 8 }} />
      {row("with ONE sentence", b, LIME, 104)}
      <div style={{ display: "flex", justifyContent: "center", marginTop: 26 }}>
        <PartChip n={1} p={c} />
      </div>
    </div>
  );
}

function PartChip({ n, p, size = 44 }: { n: number; p: number; size?: number }) {
  return (
    <div
      style={{
        padding: `${size * 0.22}px ${size * 0.6}px ${size * 0.28}px`,
        borderRadius: size * 0.34,
        background: "#ffffff",
        color: "#0a0a0c",
        fontFamily: ROUND,
        fontWeight: 900,
        fontSize: size,
        letterSpacing: "0.02em",
        boxShadow: `0 ${size * 0.16}px 0 #b8bcc8, 0 ${size * 0.5}px ${size}px -${size * 0.3}px rgba(0,0,0,0.6)`,
        transform: `rotate(-2deg) scale(${lerp(0.4, 1, Math.min(1.06, p))})`,
        opacity: Math.min(1, p * 2),
      }}
    >
      PART {n}
    </div>
  );
}

function FreezeCard({ t }: { t: number }) {
  if (t < T_FREEZE || t >= T_ROOM) return null;
  const p = sp(t, T_FREEZE, { damping: 12, stiffness: 320 });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <AbsoluteFill style={{ background: "rgba(10,10,14,0.45)" }} />
      <div style={{ textAlign: "center", transform: `rotate(-3deg) scale(${lerp(1.5, 1, Math.min(1, p))})`, opacity: Math.min(1, p * 2.5) }}>
        <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 96, lineHeight: 1.02, color: "#fff", textShadow: outline(96) }}>1 sentence</div>
        <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 96, lineHeight: 1.02, color: LIME, textShadow: outline(96) }}>earlier…</div>
      </div>
    </AbsoluteFill>
  );
}

/* --------------------------------------------------------------- step chip */

const STEPS = [
  { n: 1, at: T_STEP1 - 0.06 },
  { n: 2, at: T_STEP2 },
  { n: 3, at: T_STEP3 },
];

function StepChip({ t }: { t: number }) {
  if (t < STEPS[0].at || t > T_WORLD - 0.02) return null;
  if (t >= T_LOUNGE - 0.02 && t < T_STEP3) return null;
  const cur = [...STEPS].reverse().find((s) => t >= s.at)!;
  const p = sp(t, cur.at, { damping: 10, stiffness: 320 });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          padding: "14px 38px 16px",
          borderRadius: 22,
          background: LIME,
          color: LIME_INK,
          fontFamily: ROUND,
          fontWeight: 900,
          fontSize: 70,
          letterSpacing: "-0.01em",
          boxShadow: `0 10px 0 ${LIME_DARK}, 0 26px 50px -14px rgba(0,0,0,0.7)`,
          transform: `rotate(-3deg) scale(${lerp(0.45, 1, Math.min(1.08, p))})`,
          opacity: Math.min(1, p * 2),
        }}
      >
        STEP {cur.n}
        <span style={{ display: "inline-flex", gap: 8 }}>
          {[1, 2, 3].map((k) => (
            <span key={k} style={{ width: 20, height: 20, borderRadius: 5, background: k <= cur.n ? LIME_INK : "rgba(11,20,4,0.25)" }} />
          ))}
        </span>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- the UI */

// layout (UI space, 1080 x 1920); the window stays above the caption line
const WIN = { x: 60, y: 300, w: 960, h: 1060 };
const URL_BAR = { x: 190, y: 324, w: 760, h: 54 };
const BOX = { x: 110, y: 640, w: 860, h: 270 };
const BUILD = { x: BOX.x + BOX.w - 30 - 210, y: BOX.y + BOX.h - 28 - 82, w: 210, h: 82 };
const TRENDS_Y = 950;
const CARD = { w: 272, h: 200, gap: 22 };

const URL_TEXT = "risebrick.com";
const PROMPT = "A lava obby where the lava rises every 10 seconds";
const T_URL_TYPE = T_UI + 0.12;
const T_ENTER = T_SITE + 0.14;
const T_LOADED = T_ENTER + 0.3;
const T_BOX_CLICK = T_PROMPT - 0.28;
const T_PROMPT_DONE = line("s_prompt").end - 0.25;
const T_CHIP_CLICK = wordIn("b_trend", "blowing") + 0.05;
const T_BUILDING = T_BUILD + 0.12;
const UI_A_END = T_LOUNGE - 0.02;
const UI_B_END = T_WORLD - 0.02;

const TRENDS = [
  { name: "Rising lava obby", color: "#ff6a1f", pick: true },
  { name: "Pet tycoon", color: "#2f7bff" },
  { name: "Tower defense", color: "#b45cff" },
];
const trendCard = (i: number) => ({ x: BOX.x + i * (CARD.w + CARD.gap), y: TRENDS_Y + 58, w: CARD.w, h: CARD.h });
const BUILD_STEPS = ["Reading your idea", "Designing the map", "Writing the scripts"];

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
    [T_UI, 1.6, 560, 520],
    [T_UI + 0.35, 1.3, 560, 520],
    [T_ENTER + 0.05, 1.3, 560, 520],
    [T_LOADED + 0.35, 1.0, 540, 900],
    [T_BOX_CLICK - 0.25, 1.0, 540, 900],
    [T_BOX_CLICK + 0.15, 1.22, 540, 780],
    [T_TREND - 0.15, 1.22, 540, 780],
    [T_TREND + 0.35, 1.08, 540, 1000],
    [UI_A_END, 1.12, 540, 1000],
    // second visit: the Build button
    [T_UI2, 1.05, 540, 860],
    [T_BUILD - 0.25, 1.45, 780, 840],
    [T_BUILD + 0.2, 1.45, 780, 840],
    [T_BUILD + 0.5, 1.2, 540, 820],
    [T_BURST, 1.2, 540, 820],
    [UI_B_END, 2.6, 540, 780],
  ]);
  return { s, fx, fy };
}

type Pt = [number, number];
const MOVES: [number, Pt][] = [
  [T_UI, [URL_BAR.x + 140, URL_BAR.y + 30]],
  [T_BOX_CLICK, [BOX.x + 230, BOX.y + 90]],
  [T_CHIP_CLICK, [trendCard(0).x + 150, trendCard(0).y + 110]],
  [T_UI2 + 0.05, [trendCard(0).x + 200, trendCard(0).y + 60]],
  [T_BUILD, [BUILD.x + 115, BUILD.y + 46]],
  [UI_B_END, [BUILD.x + 140, BUILD.y + 70]],
];
const CLICKS = [T_ENTER, T_BOX_CLICK, T_CHIP_CLICK, T_BUILD];

function cursorPos(t: number): Pt {
  if (t <= MOVES[0][0]) return MOVES[0][1];
  for (let i = 1; i < MOVES.length; i++) {
    const [at, p] = MOVES[i];
    if (t <= at) {
      const prev = MOVES[i - 1];
      const dur = Math.min(0.55, at - prev[0]);
      const k = INOUT(Math.max(0, Math.min(1, (t - (at - dur)) / dur)));
      const a = prev[1];
      const mx = (a[0] + p[0]) / 2 + (p[1] - a[1]) * 0.12;
      const my = (a[1] + p[1]) / 2 - (p[0] - a[0]) * 0.12;
      return [(1 - k) * (1 - k) * a[0] + 2 * (1 - k) * k * mx + k * k * p[0], (1 - k) * (1 - k) * a[1] + 2 * (1 - k) * k * my + k * k * p[1]];
    }
  }
  return MOVES[MOVES.length - 1][1];
}

const ARROW = "M3 2 L3 25 L9.2 19.4 L13.2 28.6 L17.4 26.8 L13.5 17.8 L22 17.8 Z";

function Cursor({ t, scale }: { t: number; scale: number }) {
  const [x, y] = cursorPos(t);
  const press = Math.max(0, ...CLICKS.map((c) => (t >= c - 0.04 && t < c + 0.16 ? Math.sin(((t - c + 0.04) / 0.2) * Math.PI) : 0)));
  return (
    <>
      {CLICKS.map((c) => {
        if (t < c || t > c + 0.5) return null;
        const k = ez(t, c, c + 0.5);
        const at = cursorPos(c);
        return <div key={c} style={{ position: "absolute", left: at[0], top: at[1], width: 120, height: 120, marginLeft: -60, marginTop: -60, borderRadius: 60, border: `${6 / scale}px solid ${LIME}`, opacity: 1 - k, transform: `scale(${lerp(0.2, 1.3, k) / scale})` }} />;
      })}
      <svg width={64} height={64} viewBox="0 0 32 32" style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `scale(${((1 - press * 0.18) * 1.3) / scale})`, filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.55))" }}>
        <path d={ARROW} fill="#ffffff" stroke="#0a0a0c" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    </>
  );
}

function typed(text: string, t: number, a: number, b: number) {
  if (t <= a) return "";
  if (t >= b) return text;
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

function Check({ size = 24, color = LIME_INK }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/** Bricks that burst out of the screen toward the camera at T_BURST. */
function Burst({ t }: { t: number }) {
  if (t < T_BURST - 0.05 || t > T_WORLD + 0.1) return null;
  const cols = ["#ff6a1f", LIME, "#2f7bff", "#ffc928", "#e8473a", "#b45cff"];
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * Math.PI * 2 + Math.sin(i * 7.1) * 0.3;
        const d = T_BURST + (i % 5) * 0.025;
        const k = ez(t, d, d + 0.45, (x) => x * x);
        const r = lerp(40, 1300, k);
        const s = lerp(0.3, 3.2, k);
        const w = 90 + (i % 3) * 30;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 540 + Math.cos(a) * r - w / 2,
              top: 820 + Math.sin(a) * r * 1.2 - w * 0.35,
              width: w,
              height: w * 0.62,
              borderRadius: 10,
              background: cols[i % cols.length],
              boxShadow: "inset 0 -12px 0 rgba(0,0,0,0.25), 0 0 0 4px #0a0a0c",
              transform: `rotate(${(i * 47) % 360 + k * 160}deg) scale(${s})`,
              opacity: t < d ? 0 : 1,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
}

function UIScene({ t }: { t: number }) {
  const inA = t >= T_UI - 0.02 && t < UI_A_END + 0.02;
  const inB = t >= T_UI2 - 0.02 && t < UI_B_END + 0.02;
  if (!inA && !inB) return null;
  const cam = uiCam(t);
  const loaded = t >= T_LOADED;
  const page = inB ? 1 : ez(t, T_LOADED, T_LOADED + 0.35);
  const url = typed(URL_TEXT, t, T_URL_TYPE, T_SITE - 0.04);
  const urlFocus = inA && t < T_ENTER + 0.05;
  const loadBar = t >= T_ENTER && t < T_LOADED + 0.25 ? ez(t, T_ENTER, T_LOADED + 0.1, (x) => x) : 0;
  const prompt = typed(PROMPT, t, T_PROMPT, T_PROMPT_DONE);
  const boxFocus = t >= T_BOX_CLICK;
  const blink = Math.floor(t * 3.2) % 2 === 0;
  const trends = inB ? 1 : sp(t, T_TREND - 0.05, { damping: 16, stiffness: 200 });
  const picked = t >= T_CHIP_CLICK;
  const press = t >= T_BUILD - 0.04 && t < T_BUILD + 0.2 ? Math.sin(Math.min(1, (t - T_BUILD + 0.04) / 0.24) * Math.PI) : 0;
  const building = t >= T_BUILDING;
  const buildK = ez(t, T_BUILDING, T_BURST, (x) => x);
  const wobble = inB && t > T_UI2 + 0.2 && t < T_BUILD - 0.05 ? Math.sin((t - T_UI2) * 10) * 0.03 : 0;
  const shake = t >= T_BURST - 0.15 && t < T_BURST ? Math.sin(t * 90) * 6 : 0;
  const fadeIn = inA ? ez(t, T_UI - 0.02, T_UI + 0.12) : ez(t, T_UI2 - 0.02, T_UI2 + 0.1);
  return (
    <AbsoluteFill style={{ background: "#07080b", overflow: "hidden", opacity: fadeIn }}>
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(circle at 50% 50%, rgba(166,255,77,0.07) 0 7px, transparent 8px)", backgroundSize: "60px 60px", opacity: 0.9 }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 50% at 50% 45%, rgba(166,255,77,0.10), rgba(0,0,0,0) 70%)" }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: `translate(${540 - cam.fx * cam.s + shake}px, ${960 - cam.fy * cam.s}px) scale(${cam.s})` }}>
        <div style={{ position: "absolute", left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, borderRadius: 30, background: "#0e1015", border: "2px solid rgba(255,255,255,0.1)", boxShadow: "0 14px 0 rgba(0,0,0,0.5), 0 50px 120px -30px rgba(0,0,0,0.9)", overflow: "hidden" }}>
          <div style={{ height: 102, background: "#171a21", borderBottom: "2px solid rgba(255,255,255,0.06)", position: "relative" }}>
            {["#ff5f57", "#febc2e", "#28c840"].map((c, i) => (
              <div key={c} style={{ position: "absolute", left: 30 + i * 30, top: 40, width: 18, height: 18, borderRadius: 9, background: c }} />
            ))}
            {loadBar > 0 && <div style={{ position: "absolute", left: 0, bottom: -2, height: 5, width: `${loadBar * 100}%`, background: LIME }} />}
          </div>
          {!loaded && <div style={{ position: "absolute", left: 0, right: 0, top: 460, textAlign: "center", fontFamily: BODY, fontSize: 34, color: "rgba(255,255,255,0.28)" }}>New tab</div>}
          {loaded && (
            <div style={{ position: "absolute", inset: 0, opacity: page, transform: `translate3d(0, ${(1 - page) * 24}px, 0)` }}>
              <div style={{ position: "absolute", left: 50, top: 132, display: "flex", alignItems: "center", gap: 14 }}>
                <LogoMark size={54} />
                <span style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 40, color: "#fff", letterSpacing: "-0.02em" }}>risebrick</span>
              </div>
              <div style={{ position: "absolute", right: 50, top: 136, padding: "10px 22px", borderRadius: 14, background: "rgba(255,255,255,0.08)", fontFamily: BODY, fontWeight: 600, fontSize: 24, color: "rgba(255,255,255,0.8)" }}>Launching soon</div>
              <div style={{ position: "absolute", left: 50, right: 50, top: 232, fontFamily: ROUND, fontWeight: 900, fontSize: 66, lineHeight: 1.02, letterSpacing: "-0.03em", color: "#fff", whiteSpace: "nowrap" }}>
                What will you <span style={{ color: LIME }}>build?</span>
              </div>
            </div>
          )}
        </div>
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
          <span>{inB ? URL_TEXT : url || (!urlFocus && <span style={{ color: "rgba(255,255,255,0.35)" }}>Search or enter address</span>)}</span>
          {urlFocus && <Caret on={blink || url.length < URL_TEXT.length} h={30} />}
        </div>
        {loaded && (
          <div style={{ position: "absolute", inset: 0, opacity: page }}>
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
                <div style={{ position: "absolute", left: 32, right: 32, top: 26, fontFamily: ROUND, fontWeight: 800, fontSize: 42, lineHeight: 1.22, color: "#fff" }}>
                  {prompt || (!boxFocus && <span style={{ color: "rgba(255,255,255,0.32)" }}>Describe your game…</span>)}
                  {boxFocus && !inB && <Caret on={blink || (t > T_PROMPT && t < T_PROMPT_DONE)} h={44} />}
                </div>
              )}
              {building && (
                <div style={{ position: "absolute", left: 32, right: 32, top: 24 }}>
                  {BUILD_STEPS.map((s, i) => {
                    const at = T_BUILDING + i * 0.15;
                    const on = sp(t, at, { damping: 14, stiffness: 300 });
                    const done = t > at + 0.13;
                    return (
                      <div key={s} style={{ display: "flex", alignItems: "center", gap: 18, height: 52, opacity: Math.min(1, on * 2), transform: `translate3d(${(1 - on) * 30}px,0,0)` }}>
                        <div style={{ width: 36, height: 36, borderRadius: 9, background: done ? LIME : "rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>{done && <Check />}</div>
                        <span style={{ fontFamily: ROUND, fontWeight: 800, fontSize: 36, color: done ? "#fff" : "rgba(255,255,255,0.6)" }}>{s}</span>
                      </div>
                    );
                  })}
                </div>
              )}
              <div style={{ position: "absolute", left: 32, bottom: 50, fontFamily: BODY, fontWeight: 600, fontSize: 24, color: "rgba(255,255,255,0.4)" }}>
                {building ? "" : picked ? "Trend: Rising lava obby" : `${prompt.length}/500`}
              </div>
              {building && (
                <div style={{ position: "absolute", left: 32, bottom: 58, width: BUILD.x - BOX.x - 66, height: 14, borderRadius: 7, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
                  <div style={{ width: `${buildK * 100}%`, height: "100%", background: LIME }} />
                </div>
              )}
            </div>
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
                fontFamily: ROUND,
                fontWeight: 900,
                fontSize: 42,
                color: LIME_INK,
                transform: `scale(${1 + wobble})`,
              }}
            >
              {building ? "Building…" : "Build"}
            </div>
            <div style={{ position: "absolute", left: BOX.x, top: TRENDS_Y, width: BOX.w, opacity: Math.min(1, trends * 2) * (building ? 0.35 : 1), transform: `translate3d(0, ${(1 - trends) * 50}px, 0)` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <span style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 38, color: "#fff" }}>…or start from a trend</span>
                <span style={{ padding: "6px 14px", borderRadius: 10, background: "rgba(255,255,255,0.1)", fontFamily: BODY, fontWeight: 600, fontSize: 22, color: "rgba(255,255,255,0.65)" }}>Example</span>
              </div>
            </div>
            {TRENDS.map((tr, i) => {
              const r = trendCard(i);
              const p = inB ? 1 : sp(t, T_TREND + 0.05 + i * 0.09, { damping: 14, stiffness: 240 });
              const sel = picked && tr.pick;
              const pop = sel && !inB ? sp(t, T_CHIP_CLICK, { damping: 9, stiffness: 380 }) : 0;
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
                  <div style={{ marginTop: 22, fontFamily: ROUND, fontWeight: 900, fontSize: 32, lineHeight: 1.05, color: "#fff" }}>{tr.name}</div>
                  <div style={{ marginTop: 8, fontFamily: BODY, fontWeight: 600, fontSize: 22, color: LIME }}>Rising this week</div>
                </div>
              );
            })}
          </div>
        )}
        <Cursor t={t} scale={cam.s} />
      </div>
      <Burst t={t} />
    </AbsoluteFill>
  );
}

/* ---------------------------------------------------- lounge: kept vs new */

function MechanicPanel({ t }: { t: number }) {
  if (t < T_MECH - 0.1 || t >= T_STEP3) return null;
  const p = sp(t, T_MECH - 0.1, { damping: 14, stiffness: 240 });
  const out = ez(t, T_STEP3 - 0.25, T_STEP3);
  const items = [
    { at: T_NAME, label: "Your name" },
    { at: T_MAP, label: "Your map" },
    { at: T_TWIST, label: "Your twist" },
  ];
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 210, opacity: Math.min(1, p * 2) * (1 - out), transform: `translate3d(0, ${(1 - p) * -90}px, 0)` }}>
      <div style={{ display: "flex", gap: 18 }}>
        <div style={{ flex: 1, borderRadius: 26, background: "rgba(10,12,18,0.9)", border: "2px solid rgba(255,255,255,0.14)", boxShadow: "0 10px 0 rgba(0,0,0,0.4)", padding: "24px 26px" }}>
          <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 26, color: "rgba(255,255,255,0.6)" }}>Kept</div>
          <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: "rgba(255,255,255,0.16)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Check color="#ffffff" />
            </div>
            <span style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 38, color: "#fff" }}>The mechanic</span>
          </div>
        </div>
        <div style={{ flex: 1, borderRadius: 26, background: "rgba(10,12,18,0.9)", border: `2px solid ${LIME}`, boxShadow: `0 10px 0 ${LIME_DARK}`, padding: "24px 26px" }}>
          <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 26, color: LIME }}>New</div>
          {items.map((it) => {
            const q = sp(t, it.at - 0.05, { damping: 11, stiffness: 340 });
            return (
              <div key={it.label} style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 14, opacity: Math.min(1, q * 2), transform: `translate3d(${(1 - Math.min(1, q)) * 40}px, 0, 0)` }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: LIME, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Check />
                </div>
                <span style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 38, color: "#fff" }}>{it.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- world cards */

function ConceptLabel({ t }: { t: number }) {
  if (t < T_WORLD || t >= T_CTA - 0.1) return null;
  const p = ez(t, T_WORLD + 0.4, T_WORLD + 0.8);
  return (
    <div style={{ position: "absolute", left: 44, top: 200, padding: "10px 20px", borderRadius: 14, background: "rgba(8,10,14,0.62)", border: "2px solid rgba(255,255,255,0.18)", fontFamily: BODY, fontWeight: 600, fontSize: 26, color: "rgba(255,255,255,0.88)", opacity: p }}>
      Concept render
    </div>
  );
}

function CtaCard({ t }: { t: number }) {
  if (t < T_CTA || t >= T_PART2 - 0.05) return null;
  const p = sp(t, T_CTA, { damping: 14, stiffness: 190 });
  const out = ez(t, T_PART2 - 0.3, T_PART2 - 0.05);
  const site = sp(t, wordIn("b_cta", "risebrick", 1) - 0.05, { damping: 10, stiffness: 320 });
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 220, opacity: Math.min(1, p * 2) * (1 - out), transform: `translate3d(0, ${(1 - p) * -120 - out * 80}px, 0) scale(${lerp(0.88, 1, Math.min(1, p))})` }}>
      <div style={{ borderRadius: 34, background: "rgba(10,12,18,0.93)", border: "2px solid rgba(255,255,255,0.12)", boxShadow: "0 12px 0 rgba(0,0,0,0.4), 0 40px 90px -20px rgba(0,0,0,0.75)", padding: "34px 38px 38px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <LogoMark size={80} />
          <div>
            <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 62, lineHeight: 1, letterSpacing: "-0.03em", color: "#fff", transform: `scale(${1 + Math.sin(Math.min(1, site) * Math.PI) * 0.06})`, transformOrigin: "0 50%" }}>
              risebrick<span style={{ color: LIME }}>.com</span>
            </div>
            <div style={{ marginTop: 8, fontFamily: BODY, fontWeight: 600, fontSize: 28, color: "rgba(255,255,255,0.7)" }}>Roblox games from one sentence</div>
          </div>
        </div>
        <div style={{ marginTop: 30, height: 108, borderRadius: 26, background: LIME, boxShadow: `0 10px 0 ${LIME_DARK}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: ROUND, fontWeight: 900, fontSize: 54, color: LIME_INK, letterSpacing: "-0.02em" }}>
          Join the waitlist
        </div>
        <div style={{ marginTop: 24, display: "flex", justifyContent: "space-between", fontFamily: BODY, fontWeight: 600, fontSize: 26, color: "rgba(255,255,255,0.6)" }}>
          <span>Launching soon</span>
          <span>Free to join · 18+</span>
        </div>
      </div>
    </div>
  );
}

/** Part 2 bait: big chip, then an arrow toward the comment button on the right rail. */
function Part2Card({ t }: { t: number }) {
  if (t < T_PART2 - 0.05) return null;
  const p = sp(t, T_PART2, { damping: 10, stiffness: 300 });
  const arrow = sp(t, T_COMMENT, { damping: 12, stiffness: 260 });
  const bob = Math.sin((t - T_COMMENT) * 9) * 12 * Math.min(1, arrow);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 260, display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
        <PartChip n={2} p={p} size={92} />
        <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 64, color: "#fff", textShadow: outline(64), opacity: Math.min(1, sp(t, T_PART2 + 0.25, { damping: 14, stiffness: 260 }) * 2) }}>
          we make it go <span style={{ color: LIME }}>viral</span>
        </div>
      </div>
      {t >= T_COMMENT - 0.05 && (
        <div style={{ position: "absolute", right: 140, top: 1010 + bob, opacity: Math.min(1, arrow * 2), transform: `scale(${lerp(0.4, 1, Math.min(1, arrow))})`, transformOrigin: "100% 50%" }}>
          <svg width={180} height={120} viewBox="0 0 180 120">
            <path d="M10 60 H130" stroke="#0a0a0c" strokeWidth={30} strokeLinecap="round" />
            <path d="M110 20 L165 60 L110 100" fill="none" stroke="#0a0a0c" strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10 60 H130" stroke={LIME} strokeWidth={16} strokeLinecap="round" />
            <path d="M110 20 L165 60 L110 100" fill="none" stroke={LIME} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- flashes */

function Flashes({ t }: { t: number }) {
  const flash = (a: number, inD: number, outD: number) => (t < a - inD || t > a + outD ? 0 : t < a ? ez(t, a - inD, a) : 1 - ez(t, a, a + outD));
  const white = Math.max(flash(T_UI, 0.08, 0.3) * 0.85, flash(T_WORLD - 0.05, 0.1, 0.4) * 0.95, flash(T_CRASH, 0.02, 0.16) * 0.5, flash(T_FREEZE, 0.01, 0.12) * 0.7);
  return white > 0 ? <AbsoluteFill style={{ background: "#ffffff", opacity: white }} /> : null;
}

/* ------------------------------------------------------------------ audio */

const keyTimes = (a: number, b: number, n: number) => Array.from({ length: n }, (_, k) => a + ((b - a) * k) / n + Math.sin(k * 2.7) * 0.012);

const SFX: { at: number; file: string; volume: number }[] = [
  { at: 0, file: "whoosh", volume: 0.45 },
  { at: WORDS[4].start, file: "impact", volume: 0.3 },
  { at: T_FREEZE - 0.02, file: "tick", volume: 0.8 },
  { at: T_FREEZE, file: "whoosh-long", volume: 0.45 },
  { at: T_CRASH - 0.02, file: "impact", volume: 0.8 },
  { at: T_CRASH + 0.04, file: "click", volume: 0.5 },
  { at: T_LAND, file: "impact", volume: 0.45 },
  { at: T_HAND - 0.08, file: "whoosh", volume: 0.4 },
  { at: T_FOUR - 0.08, file: "whoosh", volume: 0.45 },
  { at: T_DIVE, file: "whoosh-long", volume: 0.5 },
  ...keyTimes(T_URL_TYPE, T_SITE - 0.06, 9).map((at, k) => ({ at, file: `key-${(k % 4) + 1}`, volume: 0.32 })),
  { at: T_ENTER - 0.02, file: "click", volume: 0.6 },
  { at: T_BOX_CLICK - 0.03, file: "click", volume: 0.5 },
  ...keyTimes(T_PROMPT, T_PROMPT_DONE, 22).map((at, k) => ({ at, file: `key-${(k % 4) + 1}`, volume: 0.28 })),
  { at: T_TREND, file: "whoosh", volume: 0.3 },
  { at: T_CHIP_CLICK - 0.03, file: "click", volume: 0.55 },
  { at: T_LOUNGE - 0.06, file: "whoosh", volume: 0.45 },
  { at: T_NOPE - 0.03, file: "tick", volume: 0.5 },
  { at: T_MECH - 0.1, file: "whoosh", volume: 0.3 },
  ...[T_NAME, T_MAP, T_TWIST].map((at) => ({ at: at - 0.05, file: "tick", volume: 0.45 })),
  { at: T_STEP3 - 0.06, file: "whoosh", volume: 0.4 },
  { at: T_UI2 - 0.06, file: "whoosh", volume: 0.35 },
  { at: T_BUILD - 0.03, file: "click", volume: 0.8 },
  ...BUILD_STEPS.map((_, i) => ({ at: T_BUILDING + i * 0.15 + 0.13, file: "tick", volume: 0.4 })),
  { at: T_WORLD - 1.3, file: "riser", volume: 0.45 },
  { at: T_WORLD - 0.12, file: "whoosh-long", volume: 0.45 },
  { at: T_WORLD - 0.06, file: "impact", volume: 0.6 },
  ...[0, 0.28, 0.55, 0.85].map((d, i) => ({ at: T_RUMBLE + d, file: "impact", volume: 0.22 - i * 0.03 })),
  { at: T_RUN - 0.04, file: "whoosh", volume: 0.45 },
  { at: T_CTA - 0.05, file: "whoosh", volume: 0.35 },
  { at: T_TOP - 0.05, file: "whoosh", volume: 0.35 },
  { at: T_PART2 - 0.02, file: "impact", volume: 0.4 },
  { at: T_COMMENT - 0.03, file: "click", volume: 0.6 },
];

function Sound({ music }: { music: boolean }) {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const vol = music
    ? interpolate(t, [0, 0.2, T_FREEZE - 0.05, T_FREEZE, T_ROOM, T_ROOM + 0.6, T_WORLD - 0.4, T_WORLD + 0.3, T_YEP, T_RUN, T_CTA, END - 1.2, END], [0, 0.2, 0.2, 0, 0, 0.13, 0.13, 0.26, 0.15, 0.24, 0.16, 0.16, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;
  return (
    <>
      <Audio src={staticFile("voiceover/stickman.wav")} volume={1} />
      {music && <Audio src={staticFile("sfx/ad-beat.wav")} volume={vol} loop />}
      {SFX.map((s, i) => (
        <Sequence key={i} from={Math.max(0, f(s.at))} durationInFrames={f(2.4)} layout="none">
          <Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} />
        </Sequence>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------- main */

/**
 * `plates`: the Blender renders (public/blender/stick-{cold,room,mid,world}.mp4,
 * frame ranges in PLATES). Without them the three.js stage renders live.
 */
export function Stickman({ plates = false, music = true }: { plates?: boolean; music?: boolean }) {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const show3D = IN_3D(t);
  const frozen = t >= T_FREEZE && t < T_ROOM;
  return (
    <AbsoluteFill style={{ background: "#060708", overflow: "hidden" }}>
      <AbsoluteFill style={{ filter: frozen ? "grayscale(0.85) contrast(1.08)" : undefined }}>
        {plates ? <Plates /> : show3D && <StickStage t={frozen ? T_FREEZE - 1 / FPS : t} />}
      </AbsoluteFill>
      {show3D && <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.3) 100%)" }} />}
      <UIScene t={t} />
      <HookTitle t={t} />
      <StepChip t={t} />
      <MechanicPanel t={t} />
      <ConceptLabel t={t} />
      <CtaCard t={t} />
      <Part2Card t={t} />
      <FreezeCard t={t} />
      <Captions t={t} />
      <Flashes t={t} />
      <Sound music={music} />
    </AbsoluteFill>
  );
}
