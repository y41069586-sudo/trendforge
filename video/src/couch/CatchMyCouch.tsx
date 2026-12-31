/**
 * "How to create Roblox games with AI" (9:16, 60 fps, 35.4 s): the way through Risebrick in three
 * steps and the game "Catch My Couch!" our engine built from that sentence. Look of src/guide.
 * Game pictures: engine/film-job.json, 60 a second, drawn in Blender from the running game (a preview
 * render, never Studio). Furniture, truck, map, code and sounds come from the same game. Website:
 * real clicks and typing on a local build. Risebrick is not out yet and the video says so.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Slab } from "../ai/CreateWithAi";
import { Cursor, RLogo, Stage, StepSlam, pop } from "../guide/Guide";
import { BG, Burst, Check, IN, INK, INOUT, LIME, LIME_INK, SANS, WavyGrid, caret, ez, lerp, sp, type } from "../short/kit";
import { episode } from "../two/kit";
import LAYOUT from "./layout.json";
import RAW from "./words.json";

export const COUCH_DURATION = 2124;
const END = COUCH_DURATION / 60;
type T = { t: number };
const { VO, WORDS, at: raw, Mascot } = episode({ raw: RAW, layout: LAYOUT, tips: {}, dir: "couch", frames: COUCH_DURATION, keywords: "" });
const at = (w: string, n = 1) => raw(w, n) - 0.05;
const DIR = "film/couch/";
const file = (n: string) => staticFile(DIR + n);
const RED = "#ff3b4e";
const EDGE = "#5fae1f";
const DARK = "#0a0b0d";
const SMOOTH = Easing.bezier(0.2, 0.9, 0.2, 1);
const pad = (n: number, l: number) => String(n).padStart(l, "0");
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const kick = (t: number, a: number, tau = 0.09) => (t < a ? 0 : ((t - a) / tau) * Math.exp(1 - (t - a) / tau));

const STEPS = [at("Step", 1), at("Step", 2), at("Step", 3)];
const BUILD = at("and", 3) - 0.02;
const GAME = at("And", 4);
const FULL = at("game") - 0.32;
const CORNER = GAME + 2.12;
const TIP = at("Dont") - 0.02;
const PIANO = at("And", 5);
const OUTRO = at("Its") - 0.1;

/* ------------------------------------------------------------ the game */

/** which second of the game is shown at which second of the video */
const world = (t: number) => (t < 1.5 ? 11.2 + t : t < 5.6 ? 39.45 + (t - 1.5) : t < CORNER ? 17.85 + (t - GAME) : t < TIP ? t + 5.72 : t < PIANO ? 11.12 + (t - TIP) : t + 12.35);
const SPANS = [[666, 761], [1068, 1199], [1626, 1865], [2316, 2579]];
function Play({ t, w, h, style }: T & { w: number; h: number; style?: React.CSSProperties }) {
  const n = Math.round(world(t) * 60);
  const s = SPANS.find(([a, b]) => n >= a - 40 && n <= b + 60) ?? SPANS[0];
  return <Img src={file(`g/${pad(Math.min(s[1], Math.max(s[0], n)), 5)}.jpg`)} style={{ position: "absolute", width: w, height: (w * 16) / 9, top: (h - (w * 16) / 9) / 2, left: 0, ...style }} />;
}

/** a model of the game; `n` is its turn in tenths of a degree steps, 18 looks at us */
const Thing = ({ n, turn = 18, size, x, y, tilt = 0, s = 1, z, shade = true }: { n: "piano" | "couch" | "truck" | "chair"; turn?: number; size: number; x: number; y: number; tilt?: number; s?: number; z?: number; shade?: boolean }) => (
  <Img src={file(`${n}/${pad(n === "truck" || n === "chair" ? turn : ((Math.round(turn) % 36) + 36) % 36, 3)}.webp`)} style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, transform: `rotate(${tilt.toFixed(2)}deg) scale(${s.toFixed(4)})`, zIndex: z, filter: shade ? "drop-shadow(0 26px 26px rgba(15,20,40,0.28))" : undefined }} />
);

/* ------------------------------------------------------------ words */

function Word({ t, w, a, size, color = INK, hop = 0 }: T & { w: string; a: number; size: number; color?: string; hop?: number }) {
  const k = ez(t, a, a + 0.38, SMOOTH);
  return (
    <span style={{ display: "inline-block", transform: `translateY(${(-hop).toFixed(1)}px) rotate(${(hop * 0.05).toFixed(2)}deg)` }}>
      <span style={{ display: "inline-block", overflow: k < 0.999 ? "hidden" : undefined, verticalAlign: "bottom", padding: `0 ${size * 0.05}px`, margin: `${-size * 0.05}px ${size * 0.1}px ${-size * 0.05}px ${size * 0.02}px` }}>
        <span style={{ display: "inline-block", ...type(size, color), letterSpacing: "-0.06em", transform: `translate3d(0, ${((1 - k) * 105).toFixed(2)}%, 0) rotate(${((1 - k) * 6).toFixed(2)}deg)` }}>{w}</span>
      </span>
    </span>
  );
}

const KEY = new Set("risebrickcom account idea furniture truck steep dropping risebrick map scripts sounds game couch tip piano questions".split(" "));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const GROUPS = (() => {
  const out: number[][] = [];
  let g: number[] = [];
  WORDS.forEach((w, i) => {
    g.push(i);
    if (/[.,!?]$/.test((RAW as { w: string }[])[i].w) || g.length >= 3) {
      out.push(g);
      g = [];
    }
  });
  return g.length ? [...out, g] : out;
})();
/** the spoken words, up to three at a time: beside the mascot, or in the sky of the game */
function Captions({ t }: T) {
  if (t < STEPS[0] - 0.05 || t > OUTRO) return null;
  const k = GROUPS.findIndex((g, j) => t >= WORDS[g[0]].s - 0.05 && (j + 1 >= GROUPS.length || t < WORDS[GROUPS[j + 1][0]].s - 0.05) && t < WORDS[g[g.length - 1]].e + 0.4);
  if (k < 0 || (t > FULL + 0.74 && t < at("Catch") - 0.02)) return null;
  const on = t > GAME;
  return (
    <div style={{ position: "absolute", left: on ? 50 : 420, right: on ? 50 : 60, top: on ? 400 : 1226, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "6px 38px", zIndex: 75 }}>
      {GROUPS[k].map((i) => {
        const word = (RAW as { w: string }[])[i].w.replace(/[.,!?]+$/, "");
        const key = KEY.has(norm(word));
        const p = pop(t, WORDS[i].s, 320);
        const size = on ? 112 : word.length > 11 ? 78 : key ? 100 : 90;
        return (
          <span key={i} style={{ ...type(size, key ? LIME_INK : on ? "#fff" : INK), display: "inline-block", textTransform: "uppercase", letterSpacing: "-0.04em", background: key ? LIME : undefined, padding: key ? "4px 18px 12px" : "4px 0 12px", borderRadius: 16, boxShadow: key ? `inset 0 -9px 0 ${EDGE}` : undefined, WebkitTextStroke: !key && on ? `18px ${INK}` : undefined, paintOrder: "stroke fill", textShadow: key || on ? undefined : "0 4px 0 rgba(255,255,255,0.9)", transform: `translate3d(0, ${((1 - Math.min(1, p)) * 50).toFixed(1)}px, 0) scale(${lerp(0.4, 1, p).toFixed(4)}) rotate(${key ? -2 : 0}deg)`, opacity: Math.min(1, p * 3) }}>{word}</span>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------ 0 hook */

function Hook({ t }: T) {
  const hit = at("AI") + 0.06;
  const hop = (i: number) => 58 * kick(t, hit + i * 0.022);
  const fall = clamp01((t - (hit - 0.46)) / 0.46);
  const wob = t > hit ? Math.sin((t - hit) * 17) * Math.exp(-(t - hit) * 4.5) : 0;
  const push = ez(t, hit, hit + 0.3);
  const card = sp(t, -0.35, { damping: 18, stiffness: 150 });
  const say = at("from");
  const save = at("Save");
  const p = pop(t, save, 240);
  const fill = ez(t, at("this", 1), at("this", 1) + 0.24);
  const shake = 14 * Math.exp(-Math.max(0, t - hit) * 9) * (t > hit ? Math.sin((t - hit) * 60) : 0);
  return (
    <AbsoluteFill style={{ transform: `translate3d(0, ${shake.toFixed(1)}px, 0)` }}>
      <div style={{ position: "absolute", left: 52, top: 668, width: 580, height: 1010, borderRadius: 48, border: "10px solid #fff", boxSizing: "border-box", overflow: "hidden", background: DARK, boxShadow: "0 50px 110px rgba(15,20,40,0.32)", transform: `translateY(${((1 - card) * 300).toFixed(1)}px) rotate(${(-2.4 + 0.5 * Math.sin(t * 1.3)).toFixed(2)}deg)` }}>
        <Play t={t} w={560} h={990} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", whiteSpace: "nowrap" }}>
        <div><Word t={t} w="How" a={-0.5} size={112} hop={hop(0)} /><Word t={t} w="to" a={-0.44} size={112} hop={hop(1)} /><Word t={t} w="create" a={-0.38} size={112} hop={hop(2)} /></div>
        <div style={{ marginTop: 2 }}><Word t={t} w="Roblox" a={-0.3} size={152} hop={hop(3)} /><Word t={t} w="games" a={-0.22} size={152} hop={hop(4)} /></div>
        <div style={{ marginTop: 10, transform: `translateX(${(-150 * push).toFixed(1)}px) rotate(${(-1.6 * push + wob * 2).toFixed(2)}deg)` }}>
          <Slab k={ez(t, -0.3, 0.12, SMOOTH)}><Word t={t} w="with" a={-0.26} size={164} color={LIME_INK} hop={hop(5)} /><Word t={t} w="AI" a={-0.2} size={164} color={LIME_INK} hop={hop(6)} /></Slab>
        </div>
      </div>
      {fall > 0 && <Thing n="piano" turn={18 + (1 - fall) * 30} size={430} x={862} y={lerp(-260, 556, fall * fall)} tilt={(1 - fall) * -70 + 5 * push + wob * 7} z={20} />}
      <Burst t={t} at={hit} x={862} y={690} n={20} />
      {t > say - 0.05 && t < save + 0.25 && (
        <div style={{ position: "absolute", left: 652, top: 800, zIndex: 25, opacity: 1 - ez(t, save - 0.05, save + 0.12) }}>
          <div><Word t={t} w="from one" a={say} size={92} /></div>
          <Slab k={ez(t, at("sentence") - 0.08, at("sentence") + 0.16)} style={{ padding: "0 14px 10px", marginTop: 6 }}><Word t={t} w="sentence" a={at("sentence")} size={86} color={LIME_INK} /></Slab>
        </div>
      )}
      {t > save - 0.05 && (
        <div style={{ position: "absolute", left: 628, top: 806, zIndex: 30, background: "#fff", boxShadow: "0 40px 90px rgba(15,20,40,0.22), inset 0 0 0 3px #e7e9ee", borderRadius: 36, padding: "20px 28px 24px 24px", display: "flex", alignItems: "center", gap: 16, transform: `scale(${lerp(0.3, 1, p).toFixed(4)}) rotate(${lerp(-14, 3, Math.min(1, p)).toFixed(2)}deg)`, opacity: Math.min(1, p * 3) }}>
          <svg width={54} height={66} viewBox="0 0 92 112" style={{ transform: `scale(${(1 + 0.3 * kick(t, at("this", 1), 0.08)).toFixed(3)})` }}>
            <defs><clipPath id="cbm"><rect x={0} y={112 - 112 * fill} width={92} height={112} /></clipPath></defs>
            {["#dfe2e7", "#ffc91f"].map((c, i) => <path key={c} d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill={c} clipPath={i ? "url(#cbm)" : undefined} />)}
          </svg>
          <div style={{ ...type(66), whiteSpace: "nowrap" }}>Save this</div>
        </div>
      )}
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ step bar */

function Progress({ t }: T) {
  if (t < STEPS[0] || t > GAME + 0.3) return null;
  const cur = STEPS.reduce((k, s, i) => (t >= s - 0.05 ? i : k), 0);
  const o = ez(t, STEPS[0], STEPS[0] + 0.2) * (1 - ez(t, GAME, GAME + 0.25));
  return (
    <div style={{ position: "absolute", top: 156, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 14, opacity: o, zIndex: 80 }}>
      {STEPS.map((s, i) => {
        const done = i < cur;
        const on = i === cur;
        const k = on ? pop(t, s, 300) : 1;
        return <div key={i} style={{ width: on ? 220 : 130, height: 78, borderRadius: 14, background: done ? LIME : on ? INK : "#e6e8ec", boxShadow: `inset 0 -7px 0 ${done ? EDGE : on ? "#000" : "#cfd3da"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${lerp(0.7, 1, k)})`, fontFamily: SANS, fontWeight: 850, fontSize: 38, color: done ? LIME_INK : on ? "#fff" : "#9aa0a8", letterSpacing: "-0.03em", paddingBottom: 6, boxSizing: "border-box" }}>{on ? `Step ${i + 1}` : i + 1}</div>;
      })}
    </div>
  );
}
/** small and always there: nobody should think it can be used today, or that this is Roblox itself */
function Peek({ t }: T) {
  if (t < STEPS[0] || t > OUTRO + 0.2) return null;
  const on = t > FULL + 0.2;
  const k = on ? ez(t, FULL + 0.3, FULL + 0.6) : ez(t, STEPS[0] + 0.3, STEPS[0] + 0.6) * (1 - ez(t, GAME, GAME + 0.2));
  return <div style={{ position: "absolute", right: 46, top: on ? 262 : 252, padding: "9px 18px 11px", borderRadius: 12, background: on ? "rgba(11,12,14,0.72)" : "#eceef2", color: on ? "#fff" : "#6a707a", fontFamily: SANS, fontSize: 27, fontWeight: 700, letterSpacing: "-0.01em", opacity: k * (1 - ez(t, OUTRO, OUTRO + 0.15)), zIndex: 85 }}>{on ? "Sneak peek, preview render" : "Sneak peek"}</div>;
}

/* ------------------------------------------------------------ the website */

const Z = 880 / 430;
const LEFT = 100;
const TOP = 300;
const BAR = 96;
const VIEW = 730;
const Page = ({ n, off, x = 0, y = 0, tall = 1760 }: { n: string; off: number; x?: number; y?: number; tall?: number }) => (
  <Img src={file(`site/${n}.jpg`)} style={{ position: "absolute", left: 0, top: 0, width: 880, height: (tall * 880) / 946, transform: `translate3d(${x.toFixed(1)}px, ${(y - off * Z).toFixed(1)}px, 0)` }} />
);
const px = (x: number, y: number, off: number): [number, number] => [LEFT + x * Z, TOP + BAR + (y - off) * Z];
function Browser({ url, typing, lock = true, children, style }: { url: React.ReactNode; typing?: boolean; lock?: boolean; children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ position: "absolute", left: LEFT, top: TOP, width: 880, height: BAR + VIEW, borderRadius: 40, overflow: "hidden", background: DARK, boxShadow: "0 50px 110px rgba(15,20,40,0.34), 0 0 0 8px #fff, 0 0 0 10px #e7e9ee", ...style }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: BAR, background: "#f1f2f5", zIndex: 5, display: "flex", alignItems: "center", padding: "0 20px", boxSizing: "border-box" }}>
        <div style={{ flex: 1, height: 68, borderRadius: 34, background: "#fff", display: "flex", alignItems: "center", gap: 16, padding: "0 28px", boxShadow: typing ? `inset 0 0 0 5px ${LIME}` : "inset 0 0 0 2px #e2e4e9", fontFamily: SANS, fontWeight: 700, fontSize: 40, letterSpacing: "-0.03em", color: INK, whiteSpace: "nowrap" }}>
          {lock && <svg width={26} height={30} viewBox="0 0 26 30"><rect x={2} y={12} width={22} height={16} rx={5} fill="#7b828d" /><path d="M7 13V9a6 6 0 0 1 12 0v4" fill="none" stroke="#7b828d" strokeWidth={3.6} /></svg>}
          {url}
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: BAR, height: VIEW, overflow: "hidden" }}>{children}</div>
    </div>
  );
}

const SITE = "risebrick.com";
const IDEA = "Stack furniture on a truck and drive down a steep hill without dropping anything";
const SAID: [string, number][] = [["Stack", 1], ["furniture", 1], ["on", 1], ["a", 1], ["truck", 1], ["and", 2], ["drive", 1], ["down", 1], ["a", 2], ["steep", 1], ["hill", 1], ["without", 1], ["dropping", 1], ["anything", 1]];
/** how many letters of the idea are typed: every word while it is spoken */
const letters = (t: number) => {
  let n = 0;
  for (const [w, k] of SAID) {
    const a = at(w, k);
    if (t < a) break;
    n += Math.min(w.length + 1, Math.ceil(((t - a) / 0.03) * 1));
  }
  return Math.min(IDEA.length, n);
};

const U0 = at("risebrickcom");
const LOAD = U0 + 0.54;
const SIGN = at("create", 2) + 0.16;
const MAIL = SIGN + 0.18;
const PASS = MAIL + 0.27;
const TICK = PASS + 0.25;
const MAKE = TICK + 0.24;
const TAB = STEPS[1] + 0.62;
const LENS = at("idea") - 0.02;
function Website({ t }: T) {
  const url = SITE.slice(0, Math.max(0, Math.ceil(((t - U0) / 0.5) * SITE.length)));
  const rise = pop(t, STEPS[0] + 0.42, 200);
  const home = ez(t, LOAD, LOAD + 0.28);
  const sign = ez(t, SIGN, SIGN + 0.26, INOUT);
  const dash = ez(t, MAKE + 0.1, MAKE + 0.36, INOUT);
  const idea = ez(t, TAB + 0.06, TAB + 0.32, INOUT);
  const form = t < MAIL ? 0 : t < PASS ? Math.min(18, Math.ceil((t - MAIL) / 0.013)) : t < TICK ? 18 + Math.min(11, Math.ceil((t - PASS) / 0.019)) : 30;
  const fo = lerp(90, 292, ez(t, SIGN + 0.05, SIGN + 0.45, INOUT));
  const dof = lerp(0, 443, ez(t, STEPS[1] + 0.12, STEPS[1] + 0.5, INOUT));
  const io = 262;
  const lens = sp(t, LENS, { damping: 19, stiffness: 150 });
  const gone = ez(t, LENS + 0.05, LENS + 0.4, INOUT);
  const press = (a: number) => 1 - 0.012 * kick(t, a, 0.05);
  const LY = 778;
  const lx = lerp(px(12, 0, 0)[0], 93, lens);
  const ly = lerp(px(0, 478, io)[1], LY, lens);
  const ls = lerp(Z / 2.2, 1, lens);
  return (
    <>
      {gone < 1 && (
        <div style={{ position: "absolute", inset: 0, opacity: 1 - gone, transform: `translateY(${((1 - Math.min(1, rise)) * 700 - gone * 120).toFixed(1)}px) scale(${(lerp(0.9, 1, Math.min(1.02, rise)) * press(MAKE) * press(TAB) * (1 - 0.08 * gone)).toFixed(4)})`, transformOrigin: "50% 40%" }}>
          <Browser url={<span>{url || <span style={{ color: "#a4aab4" }}>Search or type a URL</span>}{t < LOAD && url && caret(t * 1.5) ? <span style={{ color: EDGE }}>|</span> : null}</span>} typing={t < LOAD} lock={t > LOAD}>
            <div style={{ position: "absolute", inset: 0, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}><RLogo t={t} from={STEPS[0] + 0.75} size={330} /></div>
            {home > 0 && sign < 1 && <Page n="home" off={lerp(60, 90, ez(t, LOAD, SIGN + 0.3))} y={(1 - home) * VIEW} x={-260 * sign} />}
            {sign > 0 && dash < 1 && <Page n={`up-${form}`} off={fo} x={(1 - sign) * 880 - 260 * dash} />}
            {dash > 0 && idea < 1 && <Page n="dash" off={dof} x={(1 - dash) * 880 - 260 * idea} />}
            {idea > 0 && <Page n="id-0" off={io} x={(1 - idea) * 880} />}
          </Browser>
        </div>
      )}
      {t > LENS - 0.03 && (
        <>
          <Hill t={t} />
          <div style={{ position: "absolute", left: lx, top: ly, width: 893, height: 386, borderRadius: 34, overflow: "hidden", transform: `scale(${ls.toFixed(4)})`, transformOrigin: "0 0", boxShadow: `0 40px 90px rgba(15,20,40,${(0.36 * lens).toFixed(3)}), 0 0 0 ${(8 * lens).toFixed(1)}px #fff, 0 0 0 ${(10 * lens).toFixed(1)}px #e7e9ee`, background: DARK, zIndex: 10 }}>
            <Img src={file(`site/id-${letters(t)}.jpg`)} style={{ position: "absolute", left: -26, top: -1051, width: 946, height: 1760 }} />
          </div>
        </>
      )}
      {t < LENS + 0.1 && <Cursor t={t} path={[[U0 - 0.5, 800, 700], [U0 - 0.12, 560, 352, true], [LOAD, 700, 460], [SIGN - 0.02, 780, 640], [MAIL - 0.01, ...px(150, 415, 292), true], [PASS - 0.01, ...px(150, 505, 292), true], [TICK, ...px(57, 556, 292), true], [MAKE, ...px(250, 612, 292), true], [STEPS[1] + 0.25, 640, 640], [TAB, ...px(215, 752, 443), true], [LENS - 0.12, ...px(200, 530, io), true]]} />}
    </>
  );
}

/** what is typed happens above it, with the models of the game */
function Hill({ t }: T) {
  const come = sp(t, at("truck") - 0.34, { damping: 17, stiffness: 120 });
  const chair = sp(t, at("Stack") - 0.02, { damping: 13, stiffness: 210 });
  const couch = sp(t, at("furniture"), { damping: 13, stiffness: 210 });
  const land = at("truck") + 0.12;
  const drop = clamp01((t - (land - 0.2)) / 0.2) ** 2;
  const down = ez(t, at("drive"), at("steep") + 0.35, INOUT);
  const deg = 21 * down;
  const run = ez(t, at("drive"), at("anything") + 0.8, Easing.bezier(0.4, 0, 0.7, 0.8)) * 2600;
  const last = at("anything") + 0.16;
  const pf = clamp01((t - (last - 0.42)) / 0.42);
  const wob = (t > at("without") ? Math.sin((t - at("without")) * 8) * 4 * (1 - ez(t, last, last + 0.4)) : 0) + (t > last ? Math.sin((t - last) * 18) * Math.exp(-(t - last) * 5) * 4 : 0);
  const bump = 10 * kick(t, land) + 12 * kick(t, last) + (down > 0 ? 3 * Math.sin(t * 38) * down : 0);
  const out = ez(t, STEPS[2] - 0.2, STEPS[2] + 0.02, IN);
  const ok = pop(t, last + 0.18, 260);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 776, overflow: "hidden", opacity: 1 - out, zIndex: 2, WebkitMaskImage: "linear-gradient(to bottom, #000 0, #000 88%, transparent 100%)" }}>
      <div style={{ position: "absolute", inset: 0, transform: `rotate(${deg.toFixed(2)}deg) scale(0.92)`, transformOrigin: "540px 700px" }}>
        <div style={{ position: "absolute", left: -500, top: 706, width: 2100, height: 700, background: "#e2cfa4", borderTop: `14px solid ${INK}`, transform: `translateX(${((1 - Math.min(1, come)) * -1720).toFixed(1)}px)`, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: 24, width: 6000, height: 12, transform: `translateX(${(-(run % 180)).toFixed(1)}px)`, backgroundImage: "linear-gradient(to right, #fff 0 90px, transparent 90px 180px)", backgroundSize: "180px 12px" }} />
        </div>
        {down > 0.2 && [0, 1, 2, 3].map((i) => <div key={i} style={{ position: "absolute", left: 60 - ((run * 1.6 + i * 131) % 420), top: 440 + i * 66, width: 170, height: 9, borderRadius: 5, background: "#c9ced6", opacity: down * 0.9 }} />)}
        <div style={{ position: "absolute", inset: 0, transform: `translate3d(${((1 - Math.min(1.02, come)) * -900).toFixed(1)}px, ${(bump * 0.6).toFixed(1)}px, 0)` }}><Thing n="truck" turn={1} size={620} x={575} y={594} shade={false} /></div>
        <div style={{ position: "absolute", inset: 0, transform: `rotate(${wob.toFixed(2)}deg) translateY(${bump.toFixed(1)}px)`, transformOrigin: "450px 610px" }}>
          <Thing n="couch" size={300} x={lerp(470, 445, drop)} y={lerp(430, 545, drop)} s={couch} tilt={(1 - drop) * 5 * Math.sin(t * 4)} shade={drop < 1} />
          <Thing n="chair" turn={0} size={176} x={lerp(760, 462, drop)} y={lerp(430, 424, drop)} s={chair} tilt={(1 - drop) * 6 * Math.sin(t * 4 + 1) + drop * 6} shade={drop < 1} />
          {pf > 0 && <Thing n="piano" turn={18 + (1 - pf) * 24} size={232} x={448} y={lerp(-200, 324, pf * pf)} tilt={(1 - pf) * 60 - 7} shade={false} />}
        </div>
      </div>
      {ok > 0.01 && <div style={{ position: "absolute", left: 850, top: 372, transform: `scale(${ok.toFixed(4)})` }}><Check size={130} /></div>}
    </div>
  );
}

/* ------------------------------------------------------------ 3 questions */

const TAPS = [at("few") + 0.02, at("questions") + 0.04, BUILD - 0.1];
function Questions({ t }: T) {
  const s = STEPS[2];
  const rise = pop(t, s + 0.1, 200);
  const q1 = ez(t, TAPS[0] + 0.08, TAPS[0] + 0.3, INOUT);
  const q2 = ez(t, TAPS[1] + 0.08, TAPS[1] + 0.3, INOUT);
  const o0 = lerp(486, 716, ez(t, at("Answer") - 0.1, TAPS[0] - 0.08, INOUT));
  const tap = TAPS.reduce((v, a) => v + kick(t, a, 0.05), 0);
  const flash = (x: number, y: number, w: number, h: number, off: number, a: number) => <div style={{ position: "absolute", left: x * Z, top: (y - off) * Z, width: w * Z, height: h * Z, borderRadius: 24, boxShadow: `inset 0 0 0 7px ${LIME}`, background: "rgba(166,255,77,0.18)", opacity: ez(t, a - 0.02, a + 0.04) }} />;
  return (
    <>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${((1 - Math.min(1, rise)) * 600).toFixed(1)}px) scale(${(1 - 0.012 * tap).toFixed(4)})`, transformOrigin: "50% 40%" }}>
        <Browser url={SITE}>
          {q1 < 1 && <div style={{ position: "absolute", inset: 0, transform: `translateX(${(-880 * q1).toFixed(1)}px)` }}><Page n="p-0a" off={o0} tall={2860} />{flash(131, 996, 117, 40, o0, TAPS[0])}</div>}
          {q1 > 0 && q2 < 1 && <div style={{ position: "absolute", inset: 0, transform: `translateX(${(880 * (1 - q1) - 880 * q2).toFixed(1)}px)` }}><Page n="p-1a" off={486} tall={2860} />{flash(41, 601, 348, 58, 486, TAPS[1])}</div>}
          {q2 > 0 && <div style={{ position: "absolute", inset: 0, transform: `translateX(${(880 * (1 - q2)).toFixed(1)}px)` }}><Page n="p-5a" off={486} tall={2860} />{flash(41, 645, 348, 58, 486, TAPS[2])}</div>}
        </Browser>
      </div>
      <Cursor t={t} path={[[s + 0.6, 850, 940], [TAPS[0], ...px(195, 1016, 716), true], [TAPS[1], ...px(150, 632, 486), true], [TAPS[2], ...px(170, 676, 486), true]]} />
    </>
  );
}

/* ------------------------------------------------------------ Risebrick builds */

const CODE = ["function M.step(r: Pile, steer: number, ...)", "  r.v += (steer * 3.4 * roll - r.v * 2.2", "    + push * DRIFT) * dt", "  r.x += r.v * dt", "  if math.abs(r.x) > EDGE then", "    bump = r.v", "    r.dl -= r.v * 1.2", "  end", "  -- The pile answers late and swings,", "  -- the taller the slower and wider.", "  local tall = r.tall / (1 + r.heavy * 0.12)", "  local stiff = 14 / (1 + tall * 0.5)", "end", "function M.fresh(x: number): Pile", "  return { x = x, v = 0, lean = 0, tall = 0 }", "end"];
const Done = ({ t, a, text }: T & { a: number; text: string }) => {
  const k = pop(t, a, 280);
  return <div style={{ position: "absolute", left: 20, bottom: 20, display: "flex", alignItems: "center", gap: 14, background: "#fff", borderRadius: 18, padding: "10px 22px 12px 12px", ...type(44), boxShadow: "0 12px 30px rgba(0,0,0,0.3)", transform: `scale(${k.toFixed(4)})`, transformOrigin: "0 100%", whiteSpace: "nowrap" }}><Check size={50} />{text}</div>;
};
function Build({ t }: T) {
  const logo = at("Risebrick") - 0.06;
  const up = ez(t, at("The", 1) - 0.42, at("The", 1) - 0.06, INOUT);
  const m = at("map");
  const s = at("scripts");
  const n = at("sounds");
  const card = (a: number) => pop(t, a, 220);
  const steps = [logo + 0.2, m, s, n + 0.1];
  const done = steps.reduce((v, a, i) => v + ez(t, a, a + (i ? 0.4 : 0.9)) * [2, 3, 3, 2][i], 0);
  const box = (a: number, o: React.CSSProperties, inner: React.ReactNode) => {
    const k = card(a);
    return <div style={{ position: "absolute", borderRadius: 34, overflow: "hidden", background: DARK, boxShadow: "0 36px 80px rgba(15,20,40,0.28), 0 0 0 7px #fff, 0 0 0 9px #e7e9ee", transform: `translateY(${((1 - Math.min(1, k)) * 160).toFixed(1)}px) scale(${lerp(0.75, 1, k).toFixed(4)})`, opacity: Math.min(1, k * 2.5), ...o }}>{inner}</div>;
  };
  return (
    <>
      <div style={{ position: "absolute", left: lerp(360, 70, up), top: lerp(420, 296, up), transform: `scale(${lerp(1, 0.36, up).toFixed(4)})`, transformOrigin: "0 0" }}><RLogo t={t} from={logo} size={360} /></div>
      <div style={{ position: "absolute", left: 226, top: 292, opacity: up, transform: `translateX(${((1 - up) * 80).toFixed(1)}px)` }}>
        <div style={{ ...type(58), whiteSpace: "nowrap" }}>Risebrick builds it</div>
        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          {Array.from({ length: 10 }, (_, i) => {
            const k = clamp01(done - i);
            return <div key={i} style={{ width: 69, height: 40, borderRadius: 9, background: "#e3e6eb", boxShadow: "inset 0 -6px 0 #cfd3da", overflow: "hidden" }}><div style={{ width: "100%", height: "100%", borderRadius: 9, background: LIME, boxShadow: `inset 0 -6px 0 ${EDGE}`, transform: `translateY(${((1 - k) * -100).toFixed(1)}%)` }} /></div>;
          })}
        </div>
      </div>
      {box(at("The", 1), { left: 70, top: 452, width: 940, height: 356 }, <><Img src={file("map.jpg")} style={{ position: "absolute", width: 1120, left: lerp(-20, -130, clamp01((t - m) / 3)), top: -80 }} /><Done t={t} a={m + 0.22} text="Map" /></>)}
      {box(at("the", 2), { left: 70, top: 836, width: 456, height: 300, background: "#15171c" }, <>
        <div style={{ position: "absolute", left: 24, top: 18, transform: `translateY(${(-Math.max(0, t - s) * 90).toFixed(1)}px)`, fontFamily: "'Geist Mono', monospace", fontSize: 21, lineHeight: "31px", whiteSpace: "pre" }}>
          {CODE.map((l, i) => <div key={i} style={{ color: /--/.test(l) ? "#7d8591" : /function|local|return|if|end/.test(l) ? "#c5a8ff" : "#dfe4ec", opacity: ez(t, s - 0.2 + i * 0.045, s - 0.1 + i * 0.045) }}>{l}</div>)}
        </div>
        <Done t={t} a={s + 0.3} text="Scripts" /></>)}
      {box(at("even"), { left: 554, top: 836, width: 456, height: 300, background: LIME }, <>
        <div style={{ position: "absolute", left: 26, right: 26, top: 22, height: 170, display: "flex", alignItems: "center", gap: 7 }}>
          {Array.from({ length: 27 }, (_, i) => <div key={i} style={{ flex: 1, height: `${(12 + 88 * Math.abs(Math.sin(i * 0.9 + t * 9) * Math.sin(i * 0.37 + t * 5)) * ez(t, at("even"), at("even") + 0.5)).toFixed(1)}%`, borderRadius: 6, background: LIME_INK }} />)}
        </div>
        <Done t={t} a={n + 0.2} text="Sounds" /></>)}
    </>
  );
}

/* ------------------------------------------------------------ the game, full screen */

function Game({ t }: T) {
  if (t < GAME - 0.05 || t > OUTRO + 0.4) return null;
  const k = ez(t, FULL, FULL + 0.5, INOUT);
  const inn = pop(t, GAME, 200);
  const out = ez(t, OUTRO - 0.02, OUTRO + 0.32, INOUT);
  const x = lerp(70, 0, k), y = lerp(452, 0, k), w = lerp(940, 1080, k), h = lerp(640, 1920, k);
  const punch = 1 + 0.09 * [FULL + 0.45, CORNER, TIP, PIANO].reduce((v, a) => v + (t >= a ? Math.exp(-(t - a) * 7) : 0), 0) + 0.05 * kick(t, 28.02, 0.07);
  const shake = [TIP + 0.12, 28.02].reduce((v, a) => v + (t > a ? 16 * Math.exp(-(t - a) * 7) * Math.sin((t - a) * 55) : 0), 0);
  const name = pop(t, FULL + 0.78, 230);
  const nameOut = ez(t, at("Catch") - 0.24, at("Catch") - 0.04, IN);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: lerp(34, 0, k) + 80 * out, overflow: "hidden", background: DARK, zIndex: 50, boxShadow: `0 40px 90px rgba(15,20,40,0.3), 0 0 0 ${lerp(7, 0, k).toFixed(1)}px #fff`, transform: `translateY(${(-2000 * out).toFixed(1)}px) scale(${(lerp(0.7, 1, Math.min(1.03, inn)) * (1 - 0.12 * out)).toFixed(4)})`, opacity: Math.min(1, inn * 2.5) }}>
      <div style={{ position: "absolute", inset: 0, transform: `translate3d(${shake.toFixed(1)}px, ${(shake * 0.6).toFixed(1)}px, 0) scale(${punch.toFixed(4)})` }}><Play t={t} w={w} h={h} style={{ top: lerp(-560, 0, k) }} /></div>
      {t > FULL + 0.7 && nameOut < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 380, textAlign: "center", transform: `scale(${lerp(0.4, 1, name).toFixed(4)}) translateY(${(-300 * nameOut).toFixed(1)}px)`, opacity: Math.min(1, name * 3) * (1 - nameOut) }}>
          <div style={{ ...type(150, "#fff"), WebkitTextStroke: `22px ${INK}`, paintOrder: "stroke fill", letterSpacing: "-0.05em" }}>Catch My</div>
          <Slab style={{ marginTop: 4, transform: "rotate(-2deg)" }}><span style={{ ...type(190, LIME_INK), letterSpacing: "-0.055em" }}>Couch!</span></Slab>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ not out yet */

function Outro({ t }: T) {
  const no = at("not");
  const stamp = sp(t, no, { damping: 14, stiffness: 260 });
  const join = at("join");
  const url = at("risebrickcom", 2);
  const bar = pop(t, url - 0.12, 230);
  const n = Math.ceil(clamp01((t - url) / 0.75) * SITE.length);
  const sit = (a: number) => clamp01((t - (a - 0.4)) / 0.4);
  const wob = (a: number) => (t > a ? Math.sin((t - a) * 16) * Math.exp(-(t - a) * 5) * 7 : 0);
  const c = sit(join + 0.1), p = sit(at("waitlist") + 0.2);
  const go = url + 0.95;
  const beat = 1 + 0.03 * Math.max(0, Math.sin((t - go) * 7)) * ez(t, go, go + 0.3);
  return (
    <>
      <div style={{ position: "absolute", left: 455, top: 132 }}><RLogo t={t} from={OUTRO + 0.1} size={170} /></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 326, textAlign: "center" }}>
        {t > no - 0.02 && <div style={{ display: "inline-block", transform: `scale(${lerp(1.8, 1, stamp).toFixed(4)}) rotate(-4deg)`, opacity: Math.min(1, stamp * 2.5), border: `10px solid ${RED}`, borderRadius: 24, padding: "4px 34px 14px", background: "rgba(255,255,255,0.94)", ...type(118, RED), letterSpacing: "-0.04em", whiteSpace: "nowrap" }}>NOT OUT YET</div>}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 516, textAlign: "center", whiteSpace: "nowrap" }}>
        <div><Word t={t} w="Join" a={join} size={136} /><Word t={t} w="the" a={at("the", 7)} size={136} /></div>
        <Slab k={ez(t, at("waitlist") - 0.08, at("waitlist") + 0.18)} style={{ marginTop: 2 }}><Word t={t} w="waitlist" a={at("waitlist")} size={186} color={LIME_INK} /></Slab>
      </div>
      <div style={{ position: "absolute", left: 90, right: 90, top: 930, height: 148, borderRadius: 42, background: INK, boxShadow: "inset 0 -12px 0 #000, 0 30px 60px rgba(15,20,40,0.32)", display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 12, boxSizing: "border-box", transform: `scale(${(lerp(0.6, 1, bar) * beat * (1 - 0.05 * kick(t, go, 0.06))).toFixed(4)})`, opacity: Math.min(1, bar * 2), ...type(112, "#fff"), letterSpacing: "-0.055em", zIndex: 5 }}>
        {SITE.slice(0, Math.min(9, n))}<span style={{ color: LIME }}>{SITE.slice(9, n)}</span>{t < go && caret(t * 1.4) ? <span style={{ color: LIME }}>|</span> : null}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1122, textAlign: "center", whiteSpace: "nowrap" }}>{["to", "use", "it", "first"].map((w, i) => <Word key={w} t={t} w={w} a={at(w, w === "to" ? 3 : 1 + Number(w === "it"))} size={i === 3 ? 104 : 96} />)}</div>
      {c > 0 && <Thing n="couch" turn={18 + (1 - c) * 26} size={400} x={214} y={lerp(-300, 1610, c * c)} tilt={(1 - c) * -80 + wob(join + 0.1) - 4} />}
      {p > 0 && <Thing n="piano" turn={18 + (1 - p) * 26} size={360} x={890} y={lerp(-300, 1610, p * p)} tilt={(1 - p) * 80 + wob(at("waitlist") + 0.2) + 5} />}
      <Burst t={t} at={go} x={540} y={1000} n={30} z={4} />
      <Cursor t={t} path={[[url + 0.3, 980, 1300], [go, 800, 1010, true], [go + 0.7, 860, 1120]]} />
    </>
  );
}

/* ------------------------------------------------------------ camera, sound, film */

function camera(t: number) {
  let s = 1 + 0.008 * Math.sin(t * 0.5);
  for (const p of [...STEPS, at("sentence"), LOAD, SIGN, MAKE, LENS, BUILD, at("map"), at("scripts"), at("sounds"), at("not"), at("waitlist"), at("risebrickcom", 2)]) s += 0.018 * kick(t, p - 0.06, 0.12);
  return s;
}

function Sound() {
  const keys = (a: number, b: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / 0.085)) }, (_, i) => ({ at: a + i * 0.085, file: `sfx/key-${(i % 4) + 1}`, volume: 0.22 }));
  const s = (n: string) => (a: number, volume: number) => ({ at: a, file: `sfx/${n}`, volume });
  const hit = s("impact"), who = s("whoosh"), coin = s("coin"), click = s("click");
  /** the sounds Risebrick made for this game */
  const own = (n: string, a: number, volume: number) => ({ at: a, file: `${DIR}${n}`, volume });
  const land = at("truck") + 0.12, last = at("anything") + 0.16;
  const fx = [
    who(0, 0.25), who(at("AI") - 0.42, 0.5), hit(at("AI") + 0.05, 0.75), own("LandsOnPile-2", at("AI") + 0.05, 0.6), who(at("from") - 0.04, 0.3), hit(at("sentence") + 0.02, 0.34), own("BreaksOnStreet-1", 0.02, 0.5), own("LandsOnPile-1", 2.42, 0.4), who(at("Save") - 0.04, 0.34), coin(at("this", 1) + 0.04, 0.4),
    ...STEPS.flatMap((x) => [who(x - 0.08, 0.42), hit(x, 0.32)]),
    who(STEPS[0] + 0.4, 0.3), click(U0 - 0.12, 0.6), ...keys(U0, U0 + 0.5), who(LOAD, 0.4), who(SIGN, 0.34), click(MAIL, 0.5), ...keys(MAIL, PASS - 0.04), click(PASS, 0.5), ...keys(PASS, TICK - 0.06), click(TICK, 0.7), click(MAKE, 0.85), coin(MAKE + 0.1, 0.42),
    click(TAB, 0.8), who(TAB + 0.05, 0.3), click(LENS - 0.12, 0.6), who(LENS, 0.36), ...keys(at("Stack"), at("anything") + 0.25), who(at("truck") - 0.36, 0.3), own("LandsOnPile-1", land, 0.5), hit(land, 0.3), who(at("drive"), 0.34), own("Creak-1", at("without") - 0.05, 0.55), hit(last, 0.42), own("LandsOnPile-2", last, 0.55), coin(last + 0.2, 0.4),
    ...TAPS.flatMap((x) => [click(x, 0.85), who(x + 0.08, 0.24)]), hit(at("Risebrick") + 0.36, 0.45), ...[at("map"), at("scripts"), at("sounds")].flatMap((x) => [hit(x - 0.02, 0.32), coin(x + 0.24, 0.32)]), own("FloorBuilt-1", at("Risebrick") + 0.1, 0.3),
    who(GAME - 0.04, 0.34), who(FULL, 0.6), hit(FULL + 0.45, 0.6), coin(FULL + 0.8, 0.4), hit(FULL + 0.8, 0.35),
    own("LandsOnPile-1", GAME + 1.15, 0.6), who(CORNER - 0.05, 0.3), own("LandsOnPile-1", 24.72, 0.28), coin(25.1, 0.25), who(TIP - 0.05, 0.16), own("BreaksOnStreet-1", TIP + 0.1, 0.24), who(PIANO - 0.05, 0.3), own("Whistle-1", 27.6, 0.35), own("LandsOnPile-2", 28.0, 0.85), hit(28.0, 0.6), coin(28.1, 0.45), own("Creak-1", 28.35, 0.45),
    who(OUTRO, 0.5), hit(at("not") + 0.06, 0.6), hit(at("join") + 0.1, 0.35), hit(at("waitlist") + 0.2, 0.42), own("LandsOnPile-2", at("waitlist") + 0.2, 0.4), ...keys(at("risebrickcom", 2), at("risebrickcom", 2) + 0.72), click(at("risebrickcom", 2) + 0.95, 0.85), coin(at("risebrickcom", 2) + 0.98, 0.5),
  ];
  return (
    <>
      <Sequence from={Math.round(VO * 60)} layout="none"><Audio src={staticFile("voiceover/couch.mp3")} volume={1.25} /></Sequence>
      <Sequence from={Math.round((FULL + 0.2) * 60)} durationInFrames={Math.round((OUTRO - FULL) * 60)} layout="none"><Audio src={file("QuayMorning-1.wav")} volume={0.2} /></Sequence>
      {fx.map((e, i) => <Sequence key={i} from={Math.max(0, Math.round(e.at * 60))} durationInFrames={150} layout="none"><Audio src={staticFile(`${e.file}.wav`)} volume={e.volume} /></Sequence>)}
    </>
  );
}

export function CatchMyCouch({ sound = true, mascot = true }: { sound?: boolean; mascot?: boolean }) {
  const t = useCurrentFrame() / 60;
  const scenes: [(p: T) => React.JSX.Element | null, number][] = [[Hook, 0], [Website, STEPS[0]], [Questions, STEPS[2]], [Build, BUILD], [() => null, GAME], [Outro, OUTRO]];
  return (
    <AbsoluteFill style={{ background: BG }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: t > GAME && t < OUTRO ? undefined : `scale(${camera(t).toFixed(4)})`, transformOrigin: "50% 40%" }}>
        {scenes.map(([S, a], i) => <Stage key={i} t={t} a={a} b={scenes[i + 1]?.[1] ?? END + 1}>{S({ t })}</Stage>)}
        <Game t={t} />
        {STEPS.map((s, i) => <StepSlam key={i} t={t} n={i + 1} a={s} />)}
        {mascot && <AbsoluteFill style={{ zIndex: 60 }}><Mascot t={t} /></AbsoluteFill>}
        <Captions t={t} />
      </AbsoluteFill>
      <Peek t={t} />
      <Progress t={t} />
      {sound && <Sound />}
    </AbsoluteFill>
  );
}
