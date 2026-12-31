/**
 * "How to make a Roblox horror game with AI" (9:16, 60 fps, 31.8 s). Built from the numbers of the
 * lava short: half the viewers left within two seconds and Risebrick came too late. So the whole
 * title and the pictures are there on the first frame, the lights go out after one second, there is
 * a reason to stay (count the monster), Risebrick shows up after twelve seconds and again at the end.
 * Look of the owner's best performing short (src/guide). Hallway and monster are drawings, not a
 * generated game. Our monster shows up in seven places: hook, Studio window, Risebrick logo, idea
 * picture, the game (with the scare), waitlist page, last shot.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Captions, Cursor, RLogo, Stage, StepSlam, pop } from "../guide/Guide";
import { Slab, Stamp, Up, card, typedAt } from "../ai/CreateWithAi";
import { StudioClicks, type Clicks } from "../lava/LavaObby";
import { BG, BLUE, Burst, Check, GREY, IN, INK, INOUT, LIME, LIME_INK, SANS, WavyGrid, caret, ez, lerp, sp, type } from "../short/kit";
import { episode } from "../two/kit";
import LAYOUT from "./layout.json";
import RAW from "./words.json";

export const HORROR_DURATION = 1908;
const END = HORROR_DURATION / 60;
type W = { w: string; s: number; e: number; sp?: string };
const { VO, WORDS, at: raw, Mascot } = episode({ raw: RAW, layout: LAYOUT, tips: {}, dir: "horror", frames: HORROR_DURATION, keywords: "" });
const at = (w: string, n = 1) => raw(w, n) - 0.05;
const TAKE: W[] = (RAW as W[]).map((w, i) => ({ ...w, ...WORDS[i], w: w.w }));
const EDGE = "#5fae1f";
const RED = "#ff3b4e";
const NIGHT = "#08070c";
const OUTEASE = Easing.bezier(0.2, 0.9, 0.2, 1);

const STEPS = [at("Step", 1), at("Step", 2), at("Step", 3)];
const DARK0 = at("horror") + 0.02;
const RISE = at("Or") - 0.04;
const PLAY = at("play") + 0.1;
const HUSH = at("And", 4) - 0.1;
const SCARE = at("Aaah") - 0.02;
const BRO = at("Bro") - 0.06;
const SOON = at("Risebrick", 2) - 0.12;
const JOIN = at("Join") - 0.05;
const ASK = at("So") - 0.05;
const LOOP = END - 0.34;
/** the lamps fail: [from, to]; every time the light is back the monster stands closer */
const OUT: [number, number][] = [[SCARE - 1.06, SCARE - 0.86], [SCARE - 0.58, SCARE - 0.38], [SCARE - 0.12, SCARE]];
const isOut = (t: number) => OUT.some(([a, b]) => t >= a && t < b);
const CLICKS: Clicks = { start: STEPS[0], icon: at("click"), open: at("icon") + 0.22, dots: at("dots") + 0.1, hint: at("dots") + 0.35, name: at("Manage"), manage: at("Servers") + 0.1, s1: at("switch") + 0.1, s2: at("Claude") + 0.1, done: at("Claude") + 0.34 };

/* ------------------------------------------------------------ the monster (own design: tall blocks, crooked horns, a wide grin) */

/** front view, 400 x 900, feet at the bottom; glow = only eyes and teeth (lights out) */
function Monster({ t, mouth = 0.15, reach = 0, glow = false, look = 0 }: { t: number; mouth?: number; reach?: number; glow?: boolean; look?: number }) {
  const sway = 3 * Math.sin(t * 1.7);
  const tw = Math.sin(t * 23) > 0.93 ? 5 : 0; // a short twitch now and then
  const B = "#1d1926";
  const L = "#352e47";
  const D = "#120f19";
  const arm = (s: number) => (
    <g key={s} transform={`translate(${200 + s * 74} 300) rotate(${(s * (-6 - 118 * reach) + sway * 0.6 * s).toFixed(2)})`}>
      <rect x={-19} y={-14} width={38} height={210} rx={10} fill={B} /><rect x={-19} y={-14} width={11} height={210} rx={5} fill={L} />
      <g transform={`translate(0 190) rotate(${(s * (7 - 26 * reach)).toFixed(2)})`}>
        <rect x={-17} y={-8} width={34} height={200} rx={9} fill={D} /><rect x={-17} y={-8} width={9} height={200} rx={4} fill={L} />
        {[-1, 0, 1].map((k) => <path key={k} d={`M${k * 13 - 8} 184h16l${k * 5 - 8} 62z`} fill={D} stroke={L} strokeWidth={2} />)}
      </g>
    </g>
  );
  const teeth = 9;
  const open = 26 + 74 * mouth;
  return (
    <svg width={400} height={900} viewBox="0 0 400 900" style={{ overflow: "visible", display: "block" }}>
      {!glow && (
        <g>
          {[-1, 1].map((s) => <g key={s}><rect x={200 + s * 38 - 21} y={560} width={42} height={340} rx={9} fill={B} /><rect x={200 + s * 38 - 21} y={560} width={11} height={340} rx={5} fill={L} /></g>)}
          <rect x={128} y={274} width={144} height={310} rx={22} fill={B} /><path d="M150 274h-1a21 21 0 0 0-21 21v268a21 21 0 0 0 20 21z" fill={L} />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={164} y={330 + i * 50} width={84 - i * 9} height={13} rx={6} fill={D} />)}
        </g>
      )}
      {!glow && [-1, 1].map(arm)}
      <g transform={`rotate(${(sway + tw).toFixed(2)} 200 270)`}>
        {!glow && (
          <g>
            <path d="M112 70 74 22 92-34 116-6 104 18 150 52z" fill={D} stroke={L} strokeWidth={4} strokeLinejoin="round" /><path d="M288 70l44-36-4-62-30 20 6 34-52 24z" fill={D} stroke={L} strokeWidth={4} strokeLinejoin="round" />
            <rect x={86} y={42} width={228} height={226} rx={34} fill={B} /><path d="M120 42a34 34 0 0 0-34 34v158a34 34 0 0 0 34 34h4V42z" fill={L} />
          </g>
        )}
        {[[148, 40], [252, 33]].map(([x, r]) => <g key={x}><circle cx={x} cy={124} r={r} fill="#fff" /><circle cx={x + 12 * look} cy={126} r={glow ? 7 : 9} fill={glow ? RED : INK} /></g>)}
        <g transform="translate(200 186)">
          <path d={`M-94 0Q0 26 94 0L86 ${open}Q0 ${open + 34 + 20 * mouth}-86 ${open}Z`} fill={glow ? "#3a0712" : "#4b0c18"} />
          {Array.from({ length: teeth }, (_, i) => { const u = (i / (teeth - 1)) * 2 - 1; const y = 13 * (1 - u * u); const w = 9; return <g key={i} fill="#fff"><path d={`M${u * 82 - w} ${y}h${2 * w}l-${w} ${20 + 14 * mouth}z`} /><path d={`M${u * 74 - w} ${open + (17 + 10 * mouth) * (1 - u * u)}h${2 * w}l-${w} -${16 + 14 * mouth}z`} /></g>; })}
        </g>
      </g>
    </svg>
  );
}

/** the monster peeks over or around something: only head and claws, box is the head */
function Peek({ t, x, y, s, rot = 0, look = 0 }: { t: number; x: number; y: number; s: number; rot?: number; look?: number }) {
  return <div style={{ position: "absolute", left: x, top: y, width: 400, height: 900, transformOrigin: "0 0", transform: `scale(${s}) rotate(${rot}deg)` }}><Monster t={t} look={look} /></div>;
}

/* ------------------------------------------------------------ a school hallway in first person */

function Hall({ t, id, w, h, cam, mz, show = 1, dark = false, mouth = 0.1, torch = 1 }: { t: number; id: string; w: number; h: number; cam: number; mz: number; show?: number; dark?: boolean; mouth?: number; torch?: number }) {
  const cx = w / 2;
  const cy = h * 0.43;
  const F = w * 0.56;
  const H = h * 0.62;
  const X = (x: number, z: number) => cx + (x * F) / z;
  const Y = (y: number, z: number) => cy + (y * H) / z; // y: 0.95 floor, -0.75 ceiling
  const zs = Array.from({ length: 13 }, (_, i) => i * 1.25 - (cam % 1.25) + 0.42).filter((z) => z > 0.4).reverse();
  const quad = (a: [number, number][], fill: string, key: string, o = 1) => <polygon key={key} points={a.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")} fill={fill} opacity={o} />;
  const n0 = Math.floor(cam / 1.25);
  const jit = Math.sin(t * 17) > 0.86 ? 0.45 : 1;
  const px = (1.62 * H) / mz; // monster height on screen
  const lx = cx + 26 * Math.sin(t * 1.3);
  const ly = cy + 30 + 16 * Math.sin(t * 1.9);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", left: 0, top: 0, display: "block" }}>
      <defs>
        <radialGradient id={`${id}t`} gradientUnits="userSpaceOnUse" cx={lx} cy={ly} r={w * 0.6}><stop offset="0" stopColor={NIGHT} stopOpacity={0.05} /><stop offset="0.38" stopColor={NIGHT} stopOpacity={0.12} /><stop offset="1" stopColor={NIGHT} stopOpacity={0.9 * torch} /></radialGradient>
        <radialGradient id={`${id}f`} gradientUnits="userSpaceOnUse" cx={cx} cy={cy + 6} r={w * 0.2}><stop offset="0" stopColor="#0a0d14" stopOpacity={0.96} /><stop offset="0.35" stopColor="#0a0d14" stopOpacity={0.6} /><stop offset="1" stopColor="#0a0d14" stopOpacity={0} /></radialGradient>
      </defs>
      <rect width={w} height={h} fill="#0a0d14" />
      {!dark && (
        <g>
          {quad([[X(-1, 0.4), Y(-0.75, 0.4)], [X(-1, 16), Y(-0.75, 16)], [X(-1, 16), Y(0.95, 16)], [X(-1, 0.4), Y(0.95, 0.4)]], "#4f7480", "wl")}
          {quad([[X(1, 0.4), Y(-0.75, 0.4)], [X(1, 16), Y(-0.75, 16)], [X(1, 16), Y(0.95, 16)], [X(1, 0.4), Y(0.95, 0.4)]], "#5d8691", "wr")}
          {quad([[X(-1, 0.4), Y(0.95, 0.4)], [X(1, 0.4), Y(0.95, 0.4)], [X(1, 16), Y(0.95, 16)], [X(-1, 16), Y(0.95, 16)]], "#8b8f86", "fl")}
          {quad([[X(-1, 0.4), Y(-0.75, 0.4)], [X(1, 0.4), Y(-0.75, 0.4)], [X(1, 16), Y(-0.75, 16)], [X(-1, 16), Y(-0.75, 16)]], "#39505a", "ce")}
          {zs.map((z, i) => {
            const n = n0 + zs.length - i;
            const z2 = z + 1.25;
            const a = z + 0.3;
            const b = z + 0.95;
            const lamp = n % 2 === 0;
            return (
              <g key={i}>
                {/* checkered floor, dado on the walls */}
                {[0, 1, 2, 3].map((k) => (k + n) % 2 === 0 && quad([[X(-1 + k / 2, z), Y(0.95, z)], [X(-0.5 + k / 2, z), Y(0.95, z)], [X(-0.5 + k / 2, z2), Y(0.95, z2)], [X(-1 + k / 2, z2), Y(0.95, z2)]], "#5c625f", `q${k}`))}
                {[-1, 1].map((s) => quad([[X(s, z), Y(0.42, z)], [X(s, z2), Y(0.42, z2)], [X(s, z2), Y(0.95, z2)], [X(s, z), Y(0.95, z)]], s < 0 ? "#2f4a55" : "#375662", `d${s}`))}
                {lamp && quad([[X(-0.3, a), Y(-0.75, a)], [X(0.3, a), Y(-0.75, a)], [X(0.3, b), Y(-0.75, b)], [X(-0.3, b), Y(-0.75, b)]], "#fff6cf", "lamp", n % 4 === 0 ? jit : 1)}
                {/* doors left and right in turn, lockers opposite */}
                {[-1, 1].map((s) => {
                  const door = (n + (s < 0 ? 0 : 1)) % 2 === 0;
                  if (door) return <g key={`o${s}`}>{quad([[X(s, a - 0.06), Y(-0.42, a - 0.06)], [X(s, b + 0.06), Y(-0.42, b + 0.06)], [X(s, b + 0.06), Y(0.95, b + 0.06)], [X(s, a - 0.06), Y(0.95, a - 0.06)]], "#1f2f38", "fr")}{quad([[X(s, a), Y(-0.36, a)], [X(s, b), Y(-0.36, b)], [X(s, b), Y(0.95, b)], [X(s, a), Y(0.95, a)]], "#b4503f", "dr")}{quad([[X(s, a + 0.18), Y(-0.24, a + 0.18)], [X(s, b - 0.18), Y(-0.24, b - 0.18)], [X(s, b - 0.18), Y(0.14, b - 0.18)], [X(s, a + 0.18), Y(0.14, a + 0.18)]], "#132028", "wi")}</g>;
                  return <g key={`o${s}`}>{[0, 1, 2].map((k) => { const p = z + 0.2 + k * 0.3; const q = p + 0.27; return <g key={k}>{quad([[X(s, p), Y(-0.3, p)], [X(s, q), Y(-0.3, q)], [X(s, q), Y(0.95, q)], [X(s, p), Y(0.95, p)]], k % 2 ? "#4b6fb0" : "#5b82c6", "lk")}{quad([[X(s, p + 0.06), Y(-0.18, p + 0.06)], [X(s, q - 0.06), Y(-0.18, q - 0.06)], [X(s, q - 0.06), Y(-0.06, q - 0.06)], [X(s, p + 0.06), Y(-0.06, p + 0.06)]], "#2f4a80", "sl")}</g>; })}</g>;
                })}
              </g>
            );
          })}
          <rect width={w} height={h} fill={`url(#${id}f)`} />
        </g>
      )}
      {show > 0.01 && (
        <g opacity={Math.min(1, show * 2)} transform={`translate(${cx} ${Y(0.95, mz).toFixed(1)}) scale(${((px / 900) * lerp(0.6, 1, Math.min(1, show))).toFixed(4)})`}>
          {!dark && <ellipse cx={0} cy={0} rx={190} ry={36} fill="rgba(0,0,0,0.5)" />}
          <g transform="translate(-200 -900)"><Monster t={t} glow={dark} mouth={mouth} /></g>
        </g>
      )}
      {!dark && <rect width={w} height={h} fill={`url(#${id}t)`} />}
    </svg>
  );
}

/* ------------------------------------------------------------ hook */

const ROW_A = ["horror/05", "horror/08", "thumbs/00", "horror/09", "horror/19", "horror/11", "horror/24"];
const ROW_B = ["horror/16", "horror/22", "horror/38", "thumbs/10", "horror/05", "thumbs/00", "horror/08"];

/** thumbnails of real Roblox horror games (reference only, not AI-made), moving from the first frame */
export function Row({ t, y, ids, dir }: { t: number; y: number; ids: string[]; dir: 1 | -1 }) {
  const w = 440;
  const L = ids.length * (w + 28);
  const x = ((t + 3.3) * 170) % L;
  return (
    <div style={{ position: "absolute", left: -120, top: y, width: 1320, height: 292, overflow: "hidden", transform: "rotate(-4deg)" }}>
      <div style={{ position: "absolute", left: 0, top: 10, display: "flex", gap: 28, transform: `translate3d(${(dir > 0 ? -x : x - L).toFixed(1)}px, 0, 0)` }}>
        {[...ids, ...ids, ...ids].map((id, i) => <div key={i} style={{ width: w, height: 248, boxSizing: "border-box", flex: "none", borderRadius: 14, overflow: "hidden", boxShadow: "0 18px 40px rgba(15,20,40,0.22)", border: "4px solid #fff" }}><Img src={staticFile(`props/${id}.${id.startsWith("horror") ? "webp" : "jpg"}`)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /></div>)}
      </div>
    </div>
  );
}

/** the whole title is readable from the first frame (grey); every word turns black when it is spoken */
export function Word({ t, w, a, size, color = INK, ghost = "#aeb5c0" }: { t: number; w: string; a: number; size: number; color?: string; ghost?: string }) {
  const k = ez(t, a, a + 0.3, OUTEASE);
  const base: React.CSSProperties = { ...type(size, color), letterSpacing: "-0.06em", paddingBottom: size * 0.06, display: "inline-block" };
  return (
    <span style={{ position: "relative", display: "inline-block", overflow: "hidden", verticalAlign: "bottom", padding: `0 ${size * 0.05}px`, margin: `${-size * 0.05}px ${size * 0.07}px ${-size * 0.05}px ${size * 0.07}px` }}>
      <span style={{ ...base, color: ghost, opacity: 1 - ez(t, a + 0.12, a + 0.28) }}>{w}</span>
      <span style={{ ...base, position: "absolute", left: size * 0.05, top: 0, transform: `translate3d(0, ${((1 - k) * 105).toFixed(2)}%, 0) rotate(${((1 - k) * 5).toFixed(2)}deg)` }}>{w}</span>
    </span>
  );
}

const hookDark = (t: number) => (t > DARK0 && t < DARK0 + 0.46 ? 1 : 0);
function Hook({ t }: { t: number }) {
  const d = hookDark(t);
  const hit = t > at("AI") ? Math.exp(-(t - at("AI")) * 8) : 0;
  const s0 = at("Save");
  const p = pop(t, s0, 240);
  const fill = ez(t, s0 + 0.18, s0 + 0.4);
  const c0 = at("count");
  const c = pop(t, c0, 240);
  const roll = Math.max(0, Math.min(5, Math.floor((t - at("many")) / 0.13) + 1));
  const ink = d ? "#4b4656" : INK;
  const gh = d ? "#2a2633" : undefined;
  return (
    <>
      <Row t={t} y={930} ids={ROW_A} dir={-1} />
      <Row t={t} y={1210} ids={ROW_B} dir={1} />
      {d > 0 && (
        <>
          <AbsoluteFill style={{ top: -300, bottom: -300, left: -200, right: -200, width: undefined, height: undefined, background: `radial-gradient(circle at 50% 52%, #8a2140, #2a0f22 38%, ${NIGHT} 66%)` }} />
          <div style={{ position: "absolute", left: 540, top: 790, transform: `scale(${(1.62 + 0.5 * (t - DARK0)).toFixed(4)}) translateX(-200px)`, transformOrigin: "0 0" }}><Monster t={t} mouth={0.35 + 0.9 * (t - DARK0)} reach={0.62} /></div>
        </>
      )}
      <div style={{ position: "absolute", left: 0, right: 0, top: 214, textAlign: "center" }}>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="How" a={-0.3} size={116} color={ink} ghost={gh} /><Word t={t} w="to" a={-0.24} size={116} color={ink} ghost={gh} /><Word t={t} w="make" a={at("make")} size={116} color={ink} ghost={gh} /><Word t={t} w="a" a={at("a")} size={116} color={ink} ghost={gh} /></div>
        <div style={{ marginTop: 4 }}><Word t={t} w="Roblox" a={at("Roblox")} size={160} color={ink} ghost={gh} /></div>
        <div style={{ whiteSpace: "nowrap", transform: `scale(${1 + 0.06 * d})` }}><Word t={t} w="horror" a={at("horror") - 0.06} size={160} color={d ? RED : INK} ghost={gh} /><Word t={t} w="game" a={at("game")} size={160} color={ink} ghost={gh} /></div>
        <div style={{ marginTop: 14, opacity: d ? 0.25 : 1, transform: `scale(${(1 + 0.07 * hit).toFixed(4)}) rotate(${(-1.5 * hit).toFixed(2)}deg)` }}>
          <Slab><Word t={t} w="with" a={at("with")} size={150} color={LIME_INK} ghost="#6fae35" /><Word t={t} w="AI" a={at("AI")} size={150} color={LIME_INK} ghost="#6fae35" /></Slab>
        </div>
      </div>
      {t > s0 - 0.05 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: lerp(990, 900, ez(t, c0 - 0.1, c0 + 0.15, INOUT)), display: "flex", justifyContent: "center", zIndex: 30 }}>
          <div style={{ ...card, borderRadius: 40, padding: "22px 48px 28px 38px", display: "flex", alignItems: "center", gap: 26, transform: `scale(${lerp(0.3, 1, p).toFixed(4)}) rotate(${lerp(-14, -3, Math.min(1, p)).toFixed(2)}deg)`, opacity: Math.min(1, p * 3) }}>
            <svg width={82} height={100} viewBox="0 0 92 112"><defs><clipPath id="bmh"><rect x={0} y={112 - 112 * fill} width={92} height={112} /></clipPath></defs><path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill="#dfe2e7" /><path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill="#ffc91f" clipPath="url(#bmh)" /></svg>
            <div style={type(100)}>Save this</div>
          </div>
        </div>
      )}
      {t > c0 - 0.05 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1108, display: "flex", justifyContent: "center", zIndex: 31 }}>
          <div style={{ borderRadius: 40, padding: "22px 26px 32px 44px", background: INK, boxShadow: "inset 0 -12px 0 #000, 0 40px 80px rgba(15,20,40,0.4)", display: "flex", alignItems: "center", gap: 32, transform: `scale(${lerp(0.3, 1, c).toFixed(4)}) rotate(${lerp(12, 2, Math.min(1, c)).toFixed(2)}deg)`, opacity: Math.min(1, c * 3) }}>
            <div style={{ ...type(84, "#fff"), whiteSpace: "nowrap" }}>Count the monster</div>
            <div style={{ width: 124, height: 124, borderRadius: 30, background: LIME, boxShadow: `inset 0 -10px 0 ${EDGE}`, display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 10, boxSizing: "border-box", ...type(98, LIME_INK) }}>{roll < 1 ? "0" : roll > 4 ? "?" : roll}</div>
          </div>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------ step bar */

function Progress({ t }: { t: number }) {
  if (t < STEPS[0] + 0.12 || t > HUSH + 0.3) return null;
  const cur = STEPS.reduce((k, s, i) => (t >= s - 0.05 ? i : k), 0);
  const o = ez(t, STEPS[0] + 0.12, STEPS[0] + 0.3) * (1 - ez(t, HUSH, HUSH + 0.25)) * (1 - ez(t, RISE - 0.05, RISE + 0.1) * (1 - ez(t, STEPS[1] - 0.05, STEPS[1] + 0.15)));
  return (
    <div style={{ position: "absolute", top: 172, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 14, opacity: o, zIndex: 80 }}>
      {STEPS.map((s, i) => {
        const done = i < cur;
        const active = i === cur;
        const k = active ? pop(t, s, 300) : 1;
        return <div key={i} style={{ width: active ? 220 : 130, height: 78, borderRadius: 14, background: done ? LIME : active ? INK : "#e6e8ec", boxShadow: `inset 0 -7px 0 ${done ? EDGE : active ? "#000" : "#cfd3da"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${lerp(0.7, 1, k)})`, fontFamily: SANS, fontWeight: 850, fontSize: 38, color: done ? LIME_INK : active ? "#fff" : "#9aa0a8", letterSpacing: "-0.03em", paddingBottom: 6, boxSizing: "border-box" }}>{active ? `Step ${i + 1}` : i + 1}</div>;
      })}
    </div>
  );
}

/* ------------------------------------------------------------ 1 the clicks in Roblox Studio */

function Studio({ t }: { t: number }) {
  const a = at("three") - 0.1;
  const up = sp(t, a, { damping: 15, stiffness: 120 }) * (1 - ez(t, a + 1.25, a + 1.45, IN));
  return (
    <>
      {up > 0.01 && <Peek t={t} x={810} y={lerp(300, 138, up)} s={0.55} rot={3} look={-0.8} />}
      <StudioClicks t={t} k={CLICKS} />
      {up > 0.5 && [838, 864, 890, 958, 984, 1010].map((x) => <div key={x} style={{ position: "absolute", left: x - 26, top: 280, width: 20, height: 46 * up, borderRadius: "8px 8px 10px 10px", background: "#1d1926", boxShadow: "inset 5px 0 0 #352e47" }} />)}
    </>
  );
}

/* ------------------------------------------------------------ or wait for Risebrick */

function Instead({ t }: { t: number }) {
  const r = at("Risebrick");
  const name = pop(t, r, 220);
  const soon = pop(t, r + 0.36, 280);
  const skip = at("skip");
  const field = pop(t, at("all") - 0.04, 220);
  const lid = sp(t, at("for") + 0.1, { damping: 14, stiffness: 110 }) * (1 - ez(t, at("that") + 0.02, at("that") + 0.2, IN));
  const items = ["Assistant", "3 dots", "MCP Servers"];
  return (
    <>
      {lid > 0.01 && <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 520, overflow: "hidden" }}><Peek t={t} x={396} y={lerp(310, 112, lid)} s={0.72} look={0.6} /></div>}
      <div style={{ position: "absolute", left: 370, top: 286 }}><RLogo t={t} from={RISE + 0.04} size={340} /></div>
      {lid > 0.5 && [410, 440, 470, 582, 612, 642].map((x) => <div key={x} style={{ position: "absolute", left: x, top: 266, width: 24, height: 58 * lid, borderRadius: "8px 8px 11px 11px", background: "#1d1926", boxShadow: "inset 6px 0 0 #352e47" }} />)}
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, textAlign: "center", ...type(172), transform: `scale(${lerp(0.6, 1, name).toFixed(4)})`, opacity: Math.min(1, name * 2) }}>Risebrick</div>
      <div style={{ position: "absolute", left: 655, top: 566, zIndex: 9 }}>{soon > 0.01 && <Stamp k={soon} size={50}>NOT OUT YET</Stamp>}</div>
      {/* the clicks fall off, one sentence is left */}
      {items.map((n, i) => {
        const k = pop(t, RISE + 0.12 + i * 0.07, 260);
        const g = Math.max(0, t - skip - i * 0.07);
        return <div key={n} style={{ position: "absolute", left: [60, 372, 634][i], width: [296, 246, 386][i], top: 884, height: 128, borderRadius: 30, background: "#e9ebef", boxShadow: "inset 0 -10px 0 #d3d7de", display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 10, boxSizing: "border-box", ...type(54, "#7d838c"), letterSpacing: "-0.045em", whiteSpace: "nowrap", opacity: Math.min(1, k * 2) * (1 - ez(g, 0.22, 0.42)), transform: `translate(${([-260, 40, 280][i] * g).toFixed(1)}px, ${(-330 * g + 1900 * g * g).toFixed(1)}px) rotate(${([-70, 40, 80][i] * g).toFixed(1)}deg) scale(${lerp(0.6, 1, k).toFixed(4)})` }}>{n}</div>;
      })}
      {field > 0.01 && (
        <div style={{ position: "absolute", left: 60, right: 60, top: 880, height: 220, borderRadius: 44, ...card, boxShadow: `0 40px 90px rgba(15,20,40,0.18), inset 0 0 0 7px ${LIME}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 32px 0 48px", boxSizing: "border-box", transform: `scale(${lerp(0.5, 1, field).toFixed(4)})`, opacity: Math.min(1, field * 2) }}>
          <div style={{ ...type(86), whiteSpace: "nowrap" }}>One idea{caret(t) && <span style={{ color: BLUE, fontWeight: 500 }}>|</span>}</div>
          <div style={{ padding: "22px 46px 36px", borderRadius: 30, background: LIME, boxShadow: `inset 0 -12px 0 ${EDGE}`, ...type(80, LIME_INK) }}>Build</div>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------ 2 one idea */

const IDEA: [string, number][] = [["A monster ", at("monster", 2)], ["that ", at("that", 2)], ["only ", at("only")], ["moves ", at("moves")], ["when ", at("when")], ["you ", at("you", 2)], ["look ", at("look", 1)], ["away", at("away", 1)]];
const SENT = at("away", 1) + 0.34;

function Idea({ t }: { t: number }) {
  const box = pop(t, STEPS[1] + 0.12, 220);
  const send = t > SENT;
  const txt = typedAt(IDEA, t);
  const view = pop(t, at("Type") - 0.05, 200);
  // the picture blinks like an eye; behind every blink the monster has moved
  const b1 = at("moves") + 0.14;
  const b2 = at("away", 1) + 0.02;
  const blink = Math.max(...[b1, b2].map((b) => Math.min(ez(t, b - 0.12, b), 1 - ez(t, b + 0.1, b + 0.22))));
  const mz = t < b1 + 0.05 ? 6.2 : t < b2 + 0.05 ? 3.3 : 1.62;
  const lid = 245 * blink;
  return (
    <>
      <div style={{ position: "absolute", left: 60, right: 60, top: 300, borderRadius: 34, ...card, padding: "30px 38px", transform: `scale(${lerp(0.7, 1, box)})`, opacity: Math.min(1, box * 2), zIndex: 20 }}>
        <div style={{ fontFamily: SANS, fontSize: 32, fontWeight: 700, color: GREY, marginBottom: 12 }}>Ask Claude</div>
        <div style={{ ...type(62), fontWeight: 700, letterSpacing: "-0.045em", lineHeight: 1.16, height: 172, width: 780 }}>{txt || <span style={{ color: "#b4b9c1" }}>Your game idea</span>}{!send && caret(t) && <span style={{ color: BLUE }}>|</span>}</div>
        <div style={{ position: "absolute", right: 28, bottom: 28, width: 96, height: 96, borderRadius: 26, background: send ? LIME : INK, boxShadow: `inset 0 -8px 0 ${send ? EDGE : "#000"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${send && t < SENT + 0.14 ? 0.84 : 1})` }}><Up size={50} color={send ? LIME_INK : "#fff"} /></div>
      </div>
      <div style={{ position: "absolute", left: 60, top: 632, width: 960, height: 540, borderRadius: 38, overflow: "hidden", background: NIGHT, boxShadow: "0 40px 90px rgba(15,20,40,0.28)", transform: `translateY(${((1 - Math.min(1, view)) * 120).toFixed(1)}px) scale(${lerp(0.8, 1, view).toFixed(4)})`, opacity: Math.min(1, view * 2) }}>
        <Hall t={t} id="idea" w={960} h={540} cam={0.5 + 0.25 * (t - STEPS[1])} mz={mz} show={pop(t, at("monster", 2) + 0.05, 200)} torch={0.7} mouth={mz < 2 ? 0.5 : 0.1} />
        {/* eyelids */}
        <svg width={960} height={540} style={{ position: "absolute", inset: 0 }}><path d={`M0 -10H960V${lid.toFixed(1)}Q480 ${(lid * 1.2).toFixed(1)} 0 ${lid.toFixed(1)}Z`} fill={NIGHT} /><path d={`M0 550H960V${(540 - lid).toFixed(1)}Q480 ${(540 - lid * 1.2).toFixed(1)} 0 ${(540 - lid).toFixed(1)}Z`} fill={NIGHT} /></svg>
      </div>
      <Burst t={t} at={SENT + 0.02} x={920} y={520} n={14} />
    </>
  );
}

/* ------------------------------------------------------------ 3 press play */

const HUSHW: [string, string, number][] = [["Don't", "dont", 1], ["look", "look", 2], ["away", "away", 2]];
const night = (t: number) => (t > HUSH && t < SOON ? ez(t, HUSH, HUSH + 0.5) * (1 - ez(t, BRO + 0.02, BRO + 0.12)) : 0);
const atw = (w: string, n: number) => at(w, n);

function Play({ t }: { t: number }) {
  const p = pop(t, STEPS[2] + 0.12, 200);
  const b = pop(t, STEPS[2] + 0.36, 240);
  const down = t > PLAY && t < PLAY + 0.14;
  const gone = ez(t, PLAY + 0.14, PLAY + 0.32, IN);
  const n = OUT.filter(([, e]) => t >= e).length;
  const out = isOut(t);
  const walk = Math.max(0, t - PLAY);
  const mz = [4.6, 2.5, 1.35, 1.35][n];
  const over = t >= BRO;
  const big = Math.min(1, Math.max(0, night(t)));
  const boo = t >= SCARE && !over;
  const u = t - SCARE;
  const k = boo ? ez(t, SCARE, SCARE + 0.13, Easing.bezier(0.2, 0.7, 0.2, 1.25)) : 0;
  const sh = boo ? Math.exp(-u * 1.8) : 0;
  return (
    <>
      <AbsoluteFill style={{ top: -300, bottom: -300, left: -300, right: -300, width: undefined, height: undefined, background: NIGHT, opacity: out ? 1 : 0.97 * big }} />
      <div style={{ position: "absolute", left: 60, top: 290, width: 960, height: 880, borderRadius: 42, overflow: "hidden", background: NIGHT, boxShadow: out ? undefined : "0 50px 110px rgba(15,20,40,0.34)", transform: `scale(${(lerp(0.7, 1, p) * (1 + 0.075 * big)).toFixed(4)})`, opacity: Math.min(1, p * 2) }}>
        <Hall t={t} id="game" w={960} h={880} cam={1.1 * walk * (over ? 0 : 1)} mz={mz} show={t > PLAY + 0.2 && !over ? 1 : 0} dark={out} mouth={[0.05, 0.25, 0.6, 1][n]} />
        {over && (
          <div style={{ position: "absolute", inset: 0, background: "rgba(8,7,12,0.55)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 34 }}>
            <div style={{ ...type(170, "#fff"), transform: `scale(${lerp(1.7, 1, Math.min(1, pop(t, BRO, 260))).toFixed(4)})`, textAlign: "center" }}>You<br /><span style={{ color: RED }}>blinked</span></div>
          </div>
        )}
        {t > HUSH + 0.05 && t < OUT[0][0] && <div style={{ position: "absolute", left: 0, right: 0, top: 58, textAlign: "center", whiteSpace: "nowrap" }}>{HUSHW.map(([w, key, i]) => { const q = ez(t, atw(key, i), atw(key, i) + 0.25, OUTEASE); return <span key={w} style={{ display: "inline-block", margin: "0 16px", ...type(122, "#fff"), textShadow: "0 6px 30px rgba(0,0,0,0.9)", opacity: q, transform: `translateY(${((1 - q) * 40).toFixed(1)}px)` }}>{w}</span>; })}</div>}
      </div>
      {b > 0.01 && gone < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", zIndex: 20 }}>
          <div style={{ width: 420, height: 176, borderRadius: 44, background: LIME, boxShadow: `inset 0 ${down ? -6 : -18}px 0 ${EDGE}, 0 40px 80px rgba(0,0,0,0.5)`, display: "flex", alignItems: "center", justifyContent: "center", gap: 26, paddingBottom: down ? 0 : 14, boxSizing: "border-box", transform: `translateY(${down ? 12 : 0}px) scale(${(b * lerp(1, 0.3, gone)).toFixed(4)})`, opacity: 1 - gone }}>
            <svg width={76} height={86} viewBox="0 0 76 86"><path d="M8 8v70l60-35z" fill={LIME_INK} stroke={LIME_INK} strokeWidth={12} strokeLinejoin="round" /></svg><span style={type(112, LIME_INK)}>Play</span>
          </div>
        </div>
      )}
      {t < HUSH && <Cursor t={t} path={[[STEPS[2] + 0.4, 860, 1120], [PLAY, 640, 770, true], [PLAY + 0.35, 900, 1080]]} />}
      {boo && (
        <>
          <AbsoluteFill style={{ top: -300, bottom: -300, left: -300, right: -300, width: undefined, height: undefined, background: `radial-gradient(circle at 50% 42%, #d02643, #5a0f20 48%, ${NIGHT} 84%)`, zIndex: 40 }} />
          <div style={{ position: "absolute", left: 540, top: 150, zIndex: 41, transform: `translate(${(30 * sh * Math.sin(t * 73)).toFixed(1)}px, ${(26 * sh * Math.sin(t * 59)).toFixed(1)}px) scale(${lerp(0.9, 3.5 + 0.35 * u, k).toFixed(4)}) translateX(-200px) rotate(${(3 * sh * Math.sin(t * 41)).toFixed(2)}deg)`, transformOrigin: "0 0" }}><Monster t={t} mouth={0.4 + 0.75 * k} reach={0.78} /></div>
        </>
      )}
    </>
  );
}

function Skeptic({ t }: { t: number }) {
  const list = TAKE.filter((w) => w.sp && !w.w.startsWith("Aaah"));
  const out = ez(t, SOON - 0.08, SOON + 0.12, IN);
  if (t < BRO || out >= 1) return null;
  const p = sp(t, BRO, { damping: 14, stiffness: 240 });
  return (
    <div style={{ position: "absolute", right: 50, top: 1212, width: 620, display: "flex", gap: 18, alignItems: "flex-end", flexDirection: "row-reverse", transform: `translate3d(${((1 - p) * 500 + out * 300).toFixed(1)}px, 0, 0) scale(${lerp(0.7, 1, p).toFixed(4)})`, transformOrigin: "100% 100%", opacity: Math.min(1, p * 2) * (1 - out), zIndex: 90 }}>
      <svg width={118} height={118} viewBox="0 0 40 40" style={{ flexShrink: 0 }}><rect x="2" y="2" width="36" height="36" rx="10" fill="#ffcf3f" /><circle cx="13" cy="16" r="5.4" fill="#fff" /><circle cx="27" cy="16" r="5.4" fill="#fff" /><circle cx="13" cy="16.6" r="2" fill={INK} /><circle cx="27" cy="16.6" r="2" fill={INK} /><ellipse cx="20" cy="29" rx="5" ry="4.6" fill={INK} /></svg>
      <div style={{ ...card, borderRadius: "34px 34px 8px 34px", padding: "24px 36px 30px", ...type(82), lineHeight: 1.1, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>{list.map((w, i) => <span key={i} style={{ opacity: t >= w.s - 0.05 ? 1 : 0.18 }}>{w.w} </span>)}</div>
    </div>
  );
}

/* ------------------------------------------------------------ Risebrick: not out yet, waitlist */

function Soon({ t }: { t: number }) {
  const name = pop(t, SOON + 0.1, 220);
  const stamp = pop(t, at("out"), 300);
  return (
    <>
      <div style={{ position: "absolute", left: 330, top: 270 }}><RLogo t={t} from={SOON - 0.12} size={420} /></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 730, textAlign: "center", ...type(190), transform: `scale(${lerp(0.6, 1, name).toFixed(4)})`, opacity: Math.min(1, name * 2) }}>Risebrick</div>
      {stamp > 0.01 && <div style={{ position: "absolute", left: 0, right: 0, top: 975, display: "flex", justifyContent: "center", zIndex: 30 }}><Stamp k={stamp} size={104}>NOT OUT YET</Stamp></div>}
    </>
  );
}

function Waitlist({ t }: { t: number }) {
  const win = sp(t, JOIN, { damping: 16, stiffness: 190 });
  const u0 = at("risebrickcom");
  const url = "risebrick.com".slice(0, Math.max(0, Math.floor((t - u0 + 0.02) / 0.045)));
  const kick = 1 + 0.05 * Math.max(0, pop(t, u0, 200)) * (1 - ez(t, u0 + 0.75, u0 + 1.05));
  const ok = u0 + 0.86;
  const okp = pop(t, ok, 260);
  const done = okp > 0.02;
  const deal = pop(t, at("launch") - 0.06, 230);
  const pulse = 1 + 0.025 * Math.sin((t - at("discount")) * 9) * (t > at("discount") + 0.3 ? 1 : 0);
  const shine = ez(t, at("discount"), at("discount") + 0.55, INOUT);
  const peek = sp(t, at("get"), { damping: 15, stiffness: 110 }) * (1 - ez(t, ASK - 0.12, ASK + 0.05, IN));
  return (
    <>
      <div style={{ position: "absolute", left: 50, right: 50, top: 190, height: 990, borderRadius: 42, overflow: "hidden", ...card, transform: `translateY(${((1 - win) * 500).toFixed(1)}px) scale(${lerp(0.85, 1, win).toFixed(4)})`, opacity: Math.min(1, win * 2), textAlign: "center" }}>
        <div style={{ height: 64, background: "#eef0f4", display: "flex", alignItems: "center", gap: 14, padding: "0 34px" }}>{["#ff5f57", "#febc2e", "#28c840"].map((c) => <div key={c} style={{ width: 22, height: 22, borderRadius: 11, background: c }} />)}</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 100 }}><div style={{ ...type(108), whiteSpace: "nowrap" }}>Join the <Slab k={ez(t, at("waitlist") - 0.05, at("waitlist") + 0.22)}><span style={type(108, LIME_INK)}>waitlist</span></Slab></div></div>
        <div style={{ position: "absolute", left: 34, right: 34, top: 262, height: 180, borderRadius: 38, background: "#f3f5f8", boxShadow: `inset 0 0 0 7px ${t > u0 ? LIME : "#e1e4ea"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${kick.toFixed(4)})`, ...type(122), letterSpacing: "-0.055em", whiteSpace: "nowrap" }}>{url || <span style={{ color: "#b9bec7" }}>Go to</span>}{t < u0 + 0.7 && caret(t) && <span style={{ color: BLUE, fontWeight: 500 }}>|</span>}</div>
        <div style={{ position: "absolute", left: 44, right: 44, top: 480, height: 130, borderRadius: 34, background: done ? "#efffdc" : "#f5f6f8", boxShadow: `inset 0 0 0 5px ${done ? LIME : "#e3e6eb"}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 18px 0 36px", ...type(56), letterSpacing: "-0.04em" }}>
          {done ? <span style={{ display: "flex", alignItems: "center", gap: 20, margin: "0 auto", transform: `scale(${lerp(0.6, 1, okp).toFixed(4)})` }}><Check size={66} /> You&apos;re on the list</span> : <><span>{typedAt([["you@mail.com", u0 + 0.12]], u0 + 0.12 + (t - u0 - 0.12) * 0.6) || <span style={{ color: "#a7acb4" }}>Your email</span>}</span><span style={{ padding: "12px 34px 22px", borderRadius: 24, background: LIME, boxShadow: `inset 0 -10px 0 ${EDGE}`, color: LIME_INK }}>Join</span></>}
        </div>
        <div style={{ position: "absolute", left: 44, right: 44, top: 650, height: 250, transform: `scale(${(lerp(0.3, 1, deal) * pulse).toFixed(4)}) rotate(${lerp(-12, -2, Math.min(1, deal)).toFixed(2)}deg)`, opacity: Math.min(1, deal * 3) }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 36, background: LIME, boxShadow: `inset 0 -16px 0 ${EDGE}, 0 30px 60px rgba(60,120,20,0.32)`, overflow: "hidden" }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 30, ...type(102, LIME_INK), whiteSpace: "nowrap" }}>Launch discount</div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 154, ...type(52, LIME_INK), letterSpacing: "-0.035em", fontWeight: 700 }}>for everyone on the waitlist</div>
            <div style={{ position: "absolute", top: -40, bottom: -40, left: -200, width: 120, background: "rgba(255,255,255,0.5)", transform: `translateX(${(1400 * shine).toFixed(1)}px) rotate(16deg)` }} />
          </div>
          {[-1, 1].map((k) => <div key={k} style={{ position: "absolute", top: 96, [k < 0 ? "left" : "right"]: -28, width: 56, height: 56, borderRadius: 28, background: "#fff" }} />)}
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 26, fontFamily: SANS, fontSize: 28, fontWeight: 600, color: GREY }}>Risebrick is 18+. Not affiliated with Roblox or Anthropic.</div>
      </div>
      {peek > 0.01 && <div style={{ position: "absolute", zIndex: 12, left: 0, top: 0 }}><Peek t={t} x={lerp(1120, 862, peek)} y={lerp(560, 640, peek)} s={0.72} rot={-24} look={-0.9} /></div>}
      <Burst t={t} at={at("launch")} x={540} y={930} n={34} />
      <Cursor t={t} path={[[u0 + 0.1, 720, 1100], [ok, 900, 735, true], [ok + 0.4, 985, 1010]]} />
    </>
  );
}

/* ------------------------------------------------------------ how many did you count? */

function Question({ t }: { t: number }) {
  const rise = sp(t, at("monsters") + 0.1, { damping: 16, stiffness: 60 });
  return (
    <>
      <div style={{ position: "absolute", left: 640, top: lerp(1700, 1010, rise), transform: "scale(1.05)", transformOrigin: "50% 0" }}><Monster t={t} look={-0.7} mouth={0.25} /></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 206, textAlign: "center" }}>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="How" a={at("How", 3) - 0.12} size={150} /><Word t={t} w="many" a={at("many", 2)} size={150} /></div>
        <div style={{ marginTop: 10 }}><Slab k={ez(t, at("monsters") - 0.05, at("monsters") + 0.24)}><Word t={t} w="monsters" a={at("monsters")} size={170} color={LIME_INK} /></Slab></div>
        <div style={{ marginTop: 18, whiteSpace: "nowrap" }}><Word t={t} w="did" a={at("did")} size={130} /><Word t={t} w="you" a={at("you", 3)} size={130} /><Word t={t} w="count?" a={at("count", 2)} size={130} /></div>
      </div>
      <div style={{ position: "absolute", left: 110, right: 110, top: 760, height: 190, borderRadius: 44, background: INK, boxShadow: "inset 0 -13px 0 #000, 0 30px 60px rgba(15,20,40,0.3)", display: "flex", alignItems: "center", justifyContent: "center", gap: 24, paddingBottom: 12, boxSizing: "border-box", transform: `scale(${lerp(0.6, 1, pop(t, ASK + 0.12, 240)).toFixed(4)})`, opacity: Math.min(1, pop(t, ASK + 0.12, 240) * 2) }}>
        <svg width={80} height={80} viewBox="0 0 24 24"><path d="M4 13l5.5 5.5L20.5 6" fill="none" stroke={LIME} strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" /></svg>
        <div style={{ ...type(102, "#fff"), letterSpacing: "-0.055em" }}>risebrick.com</div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ camera, sound, main */

function camera(t: number) {
  let s = 1 + 0.01 * Math.sin(t * 0.5) + 0.07 * (1 - ez(t, 0, 0.5, OUTEASE));
  for (const p of [...STEPS, at("AI"), CLICKS.done, RISE, PLAY, SCARE, SCARE + 0.1, at("out"), at("launch"), ASK]) {
    const k = t - p + 0.08;
    if (k > 0 && k < 1.2) s += 0.022 * (k / 0.12) * Math.exp(1 - k / 0.12);
  }
  return s;
}

function Sound() {
  const keys = (a: number, b: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / 0.085)) }, (_, i) => ({ at: a + i * 0.085, file: `key-${(i % 4) + 1}`, volume: 0.24 }));
  const fx: { at: number; file: string; volume: number; len?: number }[] = [
    { at: 0, file: "impact", volume: 0.42 }, { at: DARK0 - 0.02, file: "horror-buzz", volume: 0.5 }, { at: DARK0, file: "horror-sting", volume: 0.3, len: 0.5 }, { at: DARK0 + 0.46, file: "click", volume: 0.5 }, { at: at("AI") - 0.02, file: "impact", volume: 0.45 },
    { at: at("Save") - 0.06, file: "whoosh", volume: 0.3 }, { at: at("Save") + 0.2, file: "coin", volume: 0.36 }, { at: at("count") - 0.05, file: "whoosh", volume: 0.3 }, ...[0, 1, 2, 3, 4].map((i) => ({ at: at("many") + i * 0.13, file: "tick", volume: 0.42 })),
    ...STEPS.flatMap((s) => [{ at: s - 0.08, file: "whoosh", volume: 0.42 }, { at: s, file: "impact", volume: 0.3 }]),
    ...[CLICKS.open, CLICKS.dots, CLICKS.manage, CLICKS.s1, CLICKS.s2].map((a) => ({ at: a, file: "click", volume: 0.78 })), { at: CLICKS.done, file: "coin", volume: 0.42 }, { at: at("three") - 0.15, file: "horror-creep", volume: 0.24 },
    { at: RISE - 0.05, file: "whoosh", volume: 0.4 }, { at: at("Risebrick"), file: "impact", volume: 0.34 }, { at: at("skip"), file: "whoosh", volume: 0.36 }, { at: at("all"), file: "coin", volume: 0.34 }, { at: at("for") + 0.1, file: "horror-creep", volume: 0.2 },
    ...keys(at("monster", 2), SENT - 0.1), { at: SENT, file: "click", volume: 0.7 }, ...[at("moves") + 0.12, at("away", 1)].map((a) => ({ at: a, file: "horror-heart", volume: 0.55 })),
    { at: PLAY, file: "click", volume: 0.85 }, { at: PLAY + 0.08, file: "impact", volume: 0.42 },
    { at: SCARE - 3.0, file: "horror-drone", volume: 0.34, len: 3.0 }, ...[2.5, 1.75, 1.2, 0.8, 0.5, 0.25].map((d) => ({ at: SCARE - d, file: "horror-heart", volume: 0.62 })), ...OUT.map(([a]) => ({ at: a, file: "horror-buzz", volume: 0.5 })),
    { at: SCARE - 0.01, file: "horror-sting", volume: 0.62, len: 1.0 }, { at: SCARE, file: "impact", volume: 0.6 },
    { at: BRO, file: "click", volume: 0.6 }, { at: BRO + 0.02, file: "whoosh", volume: 0.3 },
    { at: SOON - 0.05, file: "whoosh", volume: 0.42 }, { at: at("out"), file: "impact", volume: 0.5 }, { at: JOIN, file: "whoosh", volume: 0.38 }, ...keys(at("risebrickcom"), at("risebrickcom") + 0.65), { at: at("risebrickcom") + 0.86, file: "click", volume: 0.6 }, { at: at("launch"), file: "impact", volume: 0.45 }, { at: at("launch") + 0.06, file: "coin", volume: 0.5 }, { at: at("get"), file: "horror-creep", volume: 0.2 },
    { at: ASK, file: "whoosh", volume: 0.4 }, { at: at("monsters"), file: "impact", volume: 0.4 }, { at: at("did"), file: "horror-creep", volume: 0.26 }, { at: LOOP - 0.08, file: "whoosh", volume: 0.32 },
  ];
  return (
    <>
      <Sequence from={Math.round(VO * 60)} layout="none"><Audio src={staticFile("voiceover/horror-game.mp3")} /></Sequence>
      {fx.map((s, i) => <Sequence key={i} from={Math.max(0, Math.round(s.at * 60))} durationInFrames={Math.round((s.len ?? 2) * 60)} layout="none"><Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} /></Sequence>)}
    </>
  );
}

export function HorrorGame({ sound = true }: { sound?: boolean }) {
  const t = useCurrentFrame() / 60;
  const scenes: [React.FC<{ t: number }>, number][] = [[Hook, 0], [Studio, STEPS[0]], [Instead, RISE], [Idea, STEPS[1]], [Play, STEPS[2]], [Soon, SOON], [Waitlist, JOIN], [Question, ASK]];
  const loud = t < STEPS[0] - 0.05 || (t > at("Risebrick") - 0.06 && t < at("and", 3) - 0.02) || t > HUSH - 0.1;
  const dim = hookDark(t) ? 0.55 : t >= SCARE && t < BRO ? 0.7 : isOut(t) ? 0.05 : lerp(1, 0.42, night(t));
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: `scale(${camera(t).toFixed(4)})` }}>
        {scenes.map(([S, a], i) => <Stage key={i} t={t} a={a} b={scenes[i + 1]?.[1] ?? LOOP}><S t={t} /></Stage>)}
        {STEPS.map((s, i) => <StepSlam key={i} t={t} n={i + 1} a={s} />)}
        {t > LOOP - 0.05 && <Stage t={t} a={LOOP} b={99}><Hook t={0} /></Stage>}
        <AbsoluteFill style={{ zIndex: 60, filter: dim < 0.999 ? `brightness(${dim.toFixed(3)})` : undefined }}><Mascot t={t} /></AbsoluteFill>
        {!loud && <Captions t={t} mascotCorner words={TAKE.filter((w) => !w.sp) as never} start={STEPS[0]} />}
        <Skeptic t={t} />
      </AbsoluteFill>
      <Progress t={t} />
      {sound && <Sound />}
    </AbsoluteFill>
  );
}
