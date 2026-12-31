/**
 * "How to create Roblox games with AI" (9:16, 60 fps, about 47 s). Opens like the owner's best clip
 * (big title, two rows of pictures, "Bro, you can't even code"): every picture in the rows is a game
 * our engine built, none is from somebody else. Then the way through Risebrick in three
 * steps and the game "Catch My Couch!" our engine built from that sentence. Look of src/guide.
 * Game pictures: engine/film-job.json, 60 a second, drawn in Blender from the running game (a preview
 * render, never Studio). Furniture, truck, map, code and sounds come from the same game. Website:
 * real clicks and typing on a local build. Calm on purpose: one thing at a time, soft moves, no shakes.
 * Risebrick is not out yet and the video says so.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Slab } from "../ai/CreateWithAi";
import { Cursor, RLogo } from "../guide/Guide";
import { BG, Check, INK, INOUT, LIME, LIME_INK, SANS, WavyGrid, caret, ez, lerp, sp, type } from "../short/kit";
import { episode } from "../two/kit";
import LAYOUT from "./layout.json";
import RAW from "./words.json";

export const COUCH_DURATION = 2844;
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
/** comes to rest without a bounce, in about half a second */
const pop = (t: number, a: number) => sp(t, a, { damping: 24, stiffness: 110 });
const kick = (t: number, a: number, tau = 0.09) => (t < a ? 0 : ((t - a) / tau) * Math.exp(1 - (t - a) / tau));

const STEPS = [at("Step", 1), at("Step", 2), at("Step", 3)];
const BUILD = at("Risebrick") - 0.2;
const GAME = at("is") - 0.05;
const NAME = at("game");
const OUTRO = at("Its") - 0.1;

/* ------------------------------------------------------------ the game */

/** which second of the game is shown: the run with one soft cut */
const LANDS = 40.35;
const RUN_W = 30.4 - (at("couch") + 0.25 - GAME);
const CUT = at("Dont", 2) - 0.15;
const LAST_W = LANDS - (at("piano") + 0.45 - CUT);
const world = (t: number) => (t < CUT ? RUN_W + (t - GAME) : LAST_W + (t - CUT));
/** when a second of the run is seen in the video */
const seen = (w: number) => (w < LAST_W ? GAME + w - RUN_W : CUT + w - LAST_W);
function Play({ t, w, h, style, from = world(t) }: T & { from?: number; w: number; h: number; style?: React.CSSProperties }) {
  const n = Math.min(2712, Math.max(1627, Math.round(from * 60)));
  return <Img src={file(`g/${pad(n, 5)}.jpg`)} style={{ position: "absolute", width: w, height: (w * 16) / 9, top: (h - (w * 16) / 9) / 2, left: 0, ...style }} />;
}

/** a model of the game; `n` is its turn in tenths of a degree steps, 18 looks at us */
const Thing = ({ n, turn = 18, size, x, y, tilt = 0, s = 1, z, shade = true }: { n: "piano" | "couch" | "truck" | "chair"; turn?: number; size: number; x: number; y: number; tilt?: number; s?: number; z?: number; shade?: boolean }) => (
  <Img src={file(`${n}/${pad(n === "truck" || n === "chair" ? turn : ((Math.round(turn) % 36) + 36) % 36, 3)}.webp`)} style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, transform: `rotate(${tilt.toFixed(2)}deg) scale(${s.toFixed(4)})`, zIndex: z, filter: shade ? "drop-shadow(0 26px 26px rgba(15,20,40,0.28))" : undefined }} />
);

/* ------------------------------------------------------------ words */

function Word({ t, w, a, size, color = INK, hop = 0 }: T & { w: string; a: number; size: number; color?: string; hop?: number }) {
  const k = ez(t, a, a + 0.6, SMOOTH);
  return (
    <span style={{ display: "inline-block", transform: `translateY(${(-hop).toFixed(1)}px) rotate(${(hop * 0.05).toFixed(2)}deg)` }}>
      <span style={{ display: "inline-block", overflow: k < 0.999 ? "hidden" : undefined, verticalAlign: "bottom", padding: `0 ${size * 0.05}px`, margin: `${-size * 0.05}px ${size * 0.1}px ${-size * 0.05}px ${size * 0.02}px` }}>
        <span style={{ display: "inline-block", ...type(size, color), letterSpacing: "-0.06em", transform: `translate3d(0, ${((1 - k) * 105).toFixed(2)}%, 0) rotate(${((1 - k) * 6).toFixed(2)}deg)` }}>{w}</span>
      </span>
    </span>
  );
}

/** a line of the title: its letters rise out of the line one after another */
const Rise = ({ t, text, a, size, color = INK }: T & { text: string; a: number; size: number; color?: string }) => (
  <span style={{ display: "inline-flex", ...type(size, color), letterSpacing: "-0.06em" }}>
    {[...text].map((c, i) => {
      const k = ez(t, a + i * 0.03, a + i * 0.03 + 0.55, SMOOTH);
      return (
        <span key={i} style={{ display: "inline-block", overflow: k < 0.999 ? "hidden" : undefined, padding: "0.08em 0.06em 0.16em", margin: "-0.08em -0.06em -0.16em" }}>
          <span style={{ display: "inline-block", whiteSpace: "pre", transform: `translate3d(0, ${((1 - k) * 125).toFixed(2)}%, 0) rotate(${((1 - k) * 8).toFixed(2)}deg)` }}>{c}</span>
        </span>
      );
    })}
  </span>
);

const KEY = new Set("risebrickcom account idea furniture truck steep dropping risebrick map scripts sounds game couch tip piano questions".split(" "));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const GROUPS = (() => {
  const out: number[][] = [];
  let g: number[] = [];
  WORDS.forEach((w, i) => {
    g.push(i);
    const stop = (n: number) => /[.,!?]$/.test((RAW as { w: string }[])[n]?.w ?? ".");
    if (stop(i) || (g.length >= 3 && !stop(i + 1))) {
      out.push(g);
      g = [];
    }
  });
  return g.length ? [...out, g] : out;
})();
/** the spoken words, a few at a time and long enough to read: beside the mascot, or in the sky of the game */
function Captions({ t }: T) {
  if (t < STEPS[0] - 0.05 || t > OUTRO) return null;
  if (t > GAME - 0.1 && t < at("Catch") - 0.1) return null;
  const from = (j: number) => WORDS[GROUPS[j][0]].s - 0.05;
  const k = GROUPS.findIndex((_, j) => t >= from(j) && (j + 1 >= GROUPS.length || t < from(j + 1)));
  if (k < 0) return null;
  const g = GROUPS[k];
  const end = Math.min(k + 1 < GROUPS.length ? from(k + 1) : 1e9, WORDS[g[g.length - 1]].e + 1.3, t < GAME ? GAME - 0.1 : 1e9);
  const on = t > GAME;
  return (
    <div style={{ position: "absolute", left: on ? 50 : 420, right: on ? 50 : 60, top: on ? 400 : 1226, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "6px 38px", zIndex: 75, opacity: 1 - ez(t, end - 0.18, end) }}>
      {g.map((i) => {
        const word = (RAW as { w: string }[])[i].w.replace(/[.,!?]+$/, "");
        const key = KEY.has(norm(word));
        const p = ez(t, WORDS[i].s - 0.05, WORDS[i].s + 0.3, SMOOTH);
        const size = on ? 112 : word.length > 11 ? 78 : key ? 100 : 90;
        return (
          <span key={i} style={{ ...type(size, key ? LIME_INK : on ? "#fff" : INK), display: "inline-block", textTransform: "uppercase", letterSpacing: "-0.04em", background: key ? LIME : undefined, padding: key ? "4px 18px 12px" : "4px 0 12px", borderRadius: 16, boxShadow: key ? `inset 0 -9px 0 ${EDGE}` : undefined, WebkitTextStroke: !key && on ? `18px ${INK}` : undefined, paintOrder: "stroke fill", textShadow: key || on ? undefined : "0 4px 0 rgba(255,255,255,0.9)", transform: `translate3d(0, ${((1 - p) * 26).toFixed(1)}px, 0) rotate(${key ? -2 : 0}deg)`, opacity: p }}>{word}</span>
        );
      })}
    </div>
  );
}

/** a scene fades and rises in; the one before has left by then */
function Soft({ t, a, b, children }: T & { a: number; b: number; children: React.ReactNode }) {
  if (t < a || t > b) return null;
  const k = a <= 0 ? 1 : ez(t, a, a + 0.5, SMOOTH);
  const out = ez(t, b - 0.28, b, INOUT);
  return <AbsoluteFill style={{ opacity: k * (1 - out), transform: `translate3d(0, ${((1 - k) * 50).toFixed(1)}px, 0)` }}>{children}</AbsoluteFill>;
}

/* ------------------------------------------------------------ 0 hook */

type Shot = [file: string, title?: string];
const ROW_A: Shot[] = [["castle", "Keyboard Castle"], ["piano", "Catch My Couch!"], ["egg"], ["storm", "Eye of the Storm"], ["runway"], ["kitchen", "Eleven Stools"]];
const ROW_B: Shot[] = [["prism"], ["ant2"], ["park", "One Last Round"], ["flying", "Keep It Flying"], ["throne", "Keyboard Castle"], ["cockpit"]];
/** an endless, slow row of games our engine built */
function Row({ t, y, shots, dir, from }: T & { y: number; shots: Shot[]; dir: 1 | -1; from: number }) {
  const w = 440, gap = 28;
  const L = shots.length * (w + gap);
  const x = ((t + 2) * 90) % L;
  const k = ez(t, from, from + 0.8, SMOOTH);
  return (
    <div style={{ position: "absolute", left: -120, top: y + (1 - k) * 140, width: 1320, height: 310, overflow: "hidden", opacity: Math.min(1, k * 1.4), transform: "rotate(-4deg)" }}>
      <div style={{ position: "absolute", left: 0, top: 16, display: "flex", gap, transform: `translate3d(${(dir > 0 ? -x : x - L).toFixed(1)}px, 0, 0)` }}>
        {[...shots, ...shots, ...shots].map(([n, title], i) => (
          <div key={i} style={{ position: "relative", width: w, height: 248, boxSizing: "border-box", flex: "none", borderRadius: 14, overflow: "hidden", boxShadow: "0 18px 34px rgba(15,20,40,0.2)", border: "4px solid #fff" }}>
            <Img src={file(`own/${n}.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            {title && <div style={{ position: "absolute", left: 0, right: 0, bottom: 8, textAlign: "center", ...type(46, "#fff"), letterSpacing: "-0.03em", WebkitTextStroke: `11px ${INK}`, paintOrder: "stroke fill", whiteSpace: "nowrap" }}>{title}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

const BRO = at("Bro") - 0.1;
const NOPE = at("Dont") - 0.05;
function Hook({ t }: T) {
  const save = at("Save");
  const gone = ez(t, BRO - 0.1, BRO + 0.25, INOUT);
  const card = pop(t, save) * (1 - gone);
  const fill = ez(t, at("this", 1), at("this", 1) + 0.45, INOUT);
  const bro = pop(t, BRO);
  const swap = ez(t, NOPE - 0.15, NOPE + 0.15, INOUT);
  const said = (["Bro,", "you", "can\u2019t", "even", "code."] as const).map((w) => [w, at(norm(w))] as const);
  return (
    <>
      <Row t={t} y={870} shots={ROW_A} dir={1} from={0.15} />
      <Row t={t} y={1150} shots={ROW_B} dir={-1} from={0.3} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 196, textAlign: "center", whiteSpace: "nowrap", opacity: 1 - swap, transform: `translateY(${(-50 * swap).toFixed(1)}px)` }}>
        <div><Rise t={t} text="How to create" a={-0.12} size={112} /></div>
        <div style={{ marginTop: 4 }}><Rise t={t} text="Roblox" a={at("Roblox") - 0.15} size={168} /></div>
        <div style={{ marginTop: -8 }}><Rise t={t} text="games" a={at("games") - 0.15} size={168} /></div>
        <Slab k={ez(t, at("with") - 0.1, at("with") + 0.4, SMOOTH)} style={{ marginTop: 14 }}><Rise t={t} text="with AI" a={at("with") + 0.02} size={156} color={LIME_INK} /></Slab>
      </div>
      {t > NOPE - 0.1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 262, textAlign: "center", whiteSpace: "nowrap" }}>
          <div><Rise t={t} text={"Don\u2019t need to."} a={at("Dont")} size={138} /></div>
          <div style={{ marginTop: 34 }}><Rise t={t} text="I just" a={at("I")} size={120} /></div>
          <Slab k={ez(t, at("describe") - 0.1, at("describe") + 0.4, SMOOTH)} style={{ marginTop: 10 }}><Rise t={t} text="describe it" a={at("describe")} size={146} color={LIME_INK} /></Slab>
        </div>
      )}
      {t > save && gone < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 960, display: "flex", justifyContent: "center", zIndex: 30, opacity: Math.min(1, card * 1.5), transform: `translateY(${((1 - card) * 60).toFixed(1)}px)` }}>
          <div style={{ background: "#fff", boxShadow: "0 40px 90px rgba(15,20,40,0.28), inset 0 0 0 3px #e7e9ee", borderRadius: 40, padding: "24px 52px 30px 40px", display: "flex", alignItems: "center", gap: 28, transform: "rotate(-3deg)" }}>
            <svg width={82} height={100} viewBox="0 0 92 112">
              <defs><clipPath id="cbm"><rect x={0} y={112 - 112 * fill} width={92} height={112} /></clipPath></defs>
              {["#dfe2e7", "#ffc91f"].map((c, i) => <path key={c} d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill={c} clipPath={i ? "url(#cbm)" : undefined} />)}
            </svg>
            <div style={{ ...type(108), whiteSpace: "nowrap" }}>Save this</div>
          </div>
        </div>
      )}
      {t > BRO && (
        <div style={{ position: "absolute", right: 56, top: 900, display: "flex", gap: 22, alignItems: "flex-end", flexDirection: "row-reverse", zIndex: 40, opacity: Math.min(1, bro * 1.5), transform: `translate3d(${((1 - bro) * 260).toFixed(1)}px, 0, 0)` }}>
          <svg width={132} height={132} viewBox="0 0 40 40" style={{ flexShrink: 0, filter: "drop-shadow(0 16px 24px rgba(15,20,40,0.25))" }}>
            <rect x="2" y="2" width="36" height="36" rx="10" fill="#ffcf3f" />
            <rect x="10" y="13" width="6" height="7" rx="1.5" fill={INK} /><rect x="24" y="13" width="6" height="7" rx="1.5" fill={INK} />
            <path d="M12 29 Q20 25 28 29" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <rect x="8" y="9" width="10" height="2.4" rx="1.2" fill={INK} transform="rotate(12 13 10)" /><rect x="22" y="9" width="10" height="2.4" rx="1.2" fill={INK} transform="rotate(-12 27 10)" />
          </svg>
          <div style={{ background: "#fff", borderRadius: "40px 40px 10px 40px", padding: "28px 42px 34px", boxShadow: "0 40px 90px rgba(15,20,40,0.28), inset 0 0 0 3px #e7e9ee", ...type(84), lineHeight: 1.1, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>
            {[said.slice(0, 3), said.slice(3)].map((l, j) => <div key={j}>{l.map(([w, a]) => <span key={w} style={{ opacity: lerp(0.16, 1, ez(t, a - 0.03, a + 0.12)) }}>{w} </span>)}</div>)}
          </div>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------ step bar */

function Progress({ t }: T) {
  if (t < STEPS[0] || t > GAME) return null;
  const cur = STEPS.reduce((k, s, i) => (t >= s - 0.05 ? i : k), 0);
  const o = ez(t, STEPS[0], STEPS[0] + 0.5) * (1 - ez(t, GAME - 0.4, GAME));
  return (
    <div style={{ position: "absolute", top: 156, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 14, opacity: o, zIndex: 80 }}>
      {STEPS.map((s, i) => {
        const done = i < cur;
        const on = i === cur;
        const k = on ? pop(t, s) : 1;
        return <div key={i} style={{ width: on ? 220 : 130, height: 78, borderRadius: 14, background: done ? LIME : on ? INK : "#e6e8ec", boxShadow: `inset 0 -7px 0 ${done ? EDGE : on ? "#000" : "#cfd3da"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${lerp(0.9, 1, k)})`, fontFamily: SANS, fontWeight: 850, fontSize: 38, color: done ? LIME_INK : on ? "#fff" : "#9aa0a8", letterSpacing: "-0.03em", paddingBottom: 6, boxSizing: "border-box" }}>{on ? `Step ${i + 1}` : i + 1}</div>;
      })}
    </div>
  );
}
/** small and always there: nobody should think it can be used today, or that this is Roblox itself */
function Peek({ t }: T) {
  if (t < STEPS[0] || t > OUTRO + 0.2) return null;
  const on = t > GAME;
  const k = on ? ez(t, GAME + 0.6, GAME + 1) : ez(t, STEPS[0] + 0.3, STEPS[0] + 0.6) * (1 - ez(t, GAME - 0.4, GAME));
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
    n += Math.min(w.length + 1, Math.ceil((t - a) / 0.05));
  }
  return Math.min(IDEA.length, n);
};

const U0 = at("risebrickcom");
const TYPED = 0.9;
const LOAD = U0 + TYPED + 0.1;
const SIGN = at("create", 2) + 0.1;
const MAIL = SIGN + 0.75;
const PASS = MAIL + 0.72;
const TICK = PASS + 0.62;
const MAKE = TICK + 0.5;
const TAB = at("Type") + 0.05;
const LENS = at("idea") + 0.6;
/** one page slides over the other */
const SLIDE = 0.55;
function Website({ t }: T) {
  const url = SITE.slice(0, Math.max(0, Math.ceil(((t - U0) / TYPED) * SITE.length)));
  const rise = pop(t, STEPS[0] + 0.1);
  const home = ez(t, LOAD, LOAD + SLIDE, INOUT);
  const sign = ez(t, SIGN, SIGN + SLIDE, INOUT);
  const dash = ez(t, MAKE + 0.12, MAKE + 0.12 + SLIDE, INOUT);
  const idea = ez(t, TAB + 0.08, TAB + 0.08 + SLIDE, INOUT);
  const form = t < MAIL ? 0 : t < PASS ? Math.min(18, Math.max(0, Math.ceil((t - MAIL - 0.06) / 0.028))) : t < TICK ? 18 + Math.min(11, Math.max(0, Math.ceil((t - PASS - 0.06) / 0.035))) : 30;
  const fo = lerp(90, 292, ez(t, SIGN + 0.1, SIGN + 0.7, INOUT));
  const dof = lerp(0, 443, ez(t, STEPS[1] + 0.3, TAB - 0.1, INOUT));
  const io = 262;
  const lens = ez(t, LENS, LENS + 0.65, INOUT);
  const gone = ez(t, LENS + 0.05, LENS + 0.6, INOUT);
  const press = (a: number) => 1 - 0.012 * kick(t, a, 0.05);
  const LY = 778;
  const lx = lerp(px(12, 0, 0)[0], 93, lens);
  const ly = lerp(px(0, 478, io)[1], LY, lens);
  const ls = lerp(Z / 2.2, 1, lens);
  return (
    <>
      {gone < 1 && (
        <div style={{ position: "absolute", inset: 0, opacity: 1 - gone, transform: `translateY(${((1 - Math.min(1, rise)) * 160 - gone * 60).toFixed(1)}px) scale(${(lerp(0.96, 1, Math.min(1, rise)) * press(MAKE) * press(TAB) * (1 - 0.08 * gone)).toFixed(4)})`, transformOrigin: "50% 40%" }}>
          <Browser url={<span>{url || <span style={{ color: "#a4aab4" }}>Search or type a URL</span>}{t < LOAD && url && caret(t * 1.5) ? <span style={{ color: EDGE }}>|</span> : null}</span>} typing={t < LOAD} lock={t > LOAD}>
            <div style={{ position: "absolute", inset: 0, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}><RLogo t={t} from={-5} size={330} /></div>
            {home > 0 && sign < 1 && <Page n="home" off={lerp(60, 90, ez(t, LOAD, SIGN + 0.3, INOUT))} y={(1 - home) * VIEW} x={-260 * sign} />}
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
      {t < LENS + 0.1 && <Cursor t={t} path={[[U0 - 1.1, 800, 760], [U0 - 0.15, 560, 352, true], [LOAD, 700, 460], [SIGN, 780, 700], [MAIL, ...px(150, 415, 292), true], [PASS, ...px(150, 505, 292), true], [TICK, ...px(57, 556, 292), true], [MAKE, ...px(250, 612, 292), true], [STEPS[1] + 0.3, 640, 640], [TAB, ...px(215, 752, 443), true], [LENS - 0.1, ...px(200, 530, io), true]]} />}
    </>
  );
}

/** what is typed happens above it, with the models of the game */
function Hill({ t }: T) {
  const come = ez(t, at("on") - 0.35, at("truck") + 0.2, SMOOTH);
  const chair = pop(t, at("Stack") - 0.1);
  const couch = pop(t, at("furniture") - 0.05);
  const land = at("truck") + 0.65;
  const drop = ez(t, land - 0.45, land, INOUT);
  const down = ez(t, at("drive"), at("steep") + 0.7, INOUT);
  const deg = 21 * down;
  const run = ez(t, at("drive"), STEPS[2] + 1, Easing.bezier(0.3, 0, 0.8, 0.9)) * 2300;
  const last = at("anything") + 0.6;
  const pf = ez(t, last - 0.6, last, Easing.bezier(0.5, 0, 0.8, 0.6));
  const wob = t > at("without") ? Math.sin((t - at("without")) * 3.6) * 3 * (1 - ez(t, last, last + 0.8)) : 0;
  const bump = 6 * kick(t, last, 0.14) + (down > 0 ? 1.2 * Math.sin(t * 16) * down : 0);
  const ok = pop(t, last + 0.2);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 776, overflow: "hidden", zIndex: 2, WebkitMaskImage: "linear-gradient(to bottom, #000 0, #000 88%, transparent 100%)" }}>
      <div style={{ position: "absolute", inset: 0, transform: `rotate(${deg.toFixed(2)}deg) scale(0.92)`, transformOrigin: "540px 700px" }}>
        <div style={{ position: "absolute", left: -500, top: 706, width: 2100, height: 700, background: "#e2cfa4", borderTop: `14px solid ${INK}`, transform: `translateX(${((1 - come) * -1720).toFixed(1)}px)`, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: 24, width: 6000, height: 12, transform: `translateX(${(-(run % 180)).toFixed(1)}px)`, backgroundImage: "linear-gradient(to right, #fff 0 90px, transparent 90px 180px)", backgroundSize: "180px 12px" }} />
        </div>
        <div style={{ position: "absolute", inset: 0, transform: `translate3d(${((1 - come) * -900).toFixed(1)}px, ${(bump * 0.6).toFixed(1)}px, 0)` }}><Thing n="truck" turn={1} size={620} x={575} y={594} shade={false} /></div>
        <div style={{ position: "absolute", inset: 0, transform: `rotate(${wob.toFixed(2)}deg) translateY(${bump.toFixed(1)}px)`, transformOrigin: "450px 610px" }}>
          <Thing n="couch" size={300} x={lerp(470, 445, drop)} y={lerp(430, 545, drop)} s={couch} tilt={(1 - drop) * 5 * Math.sin(t * 2)} shade={drop < 1} />
          <Thing n="chair" turn={0} size={176} x={lerp(760, 462, drop)} y={lerp(430, 424, drop)} s={chair} tilt={(1 - drop) * 6 * Math.sin(t * 2 + 1) + drop * 6} shade={drop < 1} />
          {pf > 0 && <Thing n="piano" size={232} x={448} y={lerp(-200, 324, pf)} tilt={(1 - pf) * 14 - 7} shade={false} />}
        </div>
      </div>
      {ok > 0.01 && <div style={{ position: "absolute", left: 850, top: 372, transform: `scale(${ok.toFixed(4)})` }}><Check size={130} /></div>}
    </div>
  );
}

/* ------------------------------------------------------------ 3 questions */

const TAPS = [at("few") + 0.1, at("questions") + 0.75, at("questions") + 1.6];
function Questions({ t }: T) {
  const s = STEPS[2];
  const rise = pop(t, s + 0.1);
  const q1 = ez(t, TAPS[0] + 0.12, TAPS[0] + 0.62, INOUT);
  const q2 = ez(t, TAPS[1] + 0.12, TAPS[1] + 0.62, INOUT);
  const o0 = lerp(486, 716, ez(t, s + 0.45, TAPS[0] - 0.1, INOUT));
  const tap = TAPS.reduce((v, a) => v + kick(t, a, 0.05), 0);
  const flash = (x: number, y: number, w: number, h: number, off: number, a: number) => <div style={{ position: "absolute", left: x * Z, top: (y - off) * Z, width: w * Z, height: h * Z, borderRadius: 24, boxShadow: `inset 0 0 0 7px ${LIME}`, background: "rgba(166,255,77,0.18)", opacity: ez(t, a - 0.02, a + 0.15) }} />;
  return (
    <>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${((1 - Math.min(1, rise)) * 100).toFixed(1)}px) scale(${(1 - 0.008 * tap).toFixed(4)})`, transformOrigin: "50% 40%" }}>
        <Browser url={SITE}>
          {q1 < 1 && <div style={{ position: "absolute", inset: 0, transform: `translateX(${(-880 * q1).toFixed(1)}px)` }}><Page n="p-0a" off={o0} tall={2860} />{flash(131, 996, 117, 40, o0, TAPS[0])}</div>}
          {q1 > 0 && q2 < 1 && <div style={{ position: "absolute", inset: 0, transform: `translateX(${(880 * (1 - q1) - 880 * q2).toFixed(1)}px)` }}><Page n="p-1a" off={486} tall={2860} />{flash(41, 601, 348, 58, 486, TAPS[1])}</div>}
          {q2 > 0 && <div style={{ position: "absolute", inset: 0, transform: `translateX(${(880 * (1 - q2)).toFixed(1)}px)` }}><Page n="p-5a" off={486} tall={2860} />{flash(41, 645, 348, 58, 486, TAPS[2])}</div>}
        </Browser>
      </div>
      <Cursor t={t} path={[[s + 0.4, 850, 940], [TAPS[0], ...px(195, 1016, 716), true], [TAPS[1], ...px(150, 632, 486), true], [TAPS[2], ...px(170, 676, 486), true]]} />
    </>
  );
}

/* ------------------------------------------------------------ Risebrick builds */

const CODE = ["function M.step(r: Pile, steer: number, ...)", "  r.v += (steer * 3.4 * roll - r.v * 2.2", "    + push * DRIFT) * dt", "  r.x += r.v * dt", "  if math.abs(r.x) > EDGE then", "    bump = r.v", "    r.dl -= r.v * 1.2", "  end", "  -- The pile answers late and swings,", "  -- the taller the slower and wider.", "  local tall = r.tall / (1 + r.heavy * 0.12)", "  local stiff = 14 / (1 + tall * 0.5)", "end", "function M.fresh(x: number): Pile", "  return { x = x, v = 0, lean = 0, tall = 0 }", "end"];
const Done = ({ t, a, text }: T & { a: number; text: string }) => {
  const k = pop(t, a);
  return <div style={{ position: "absolute", left: 20, bottom: 20, display: "flex", alignItems: "center", gap: 14, background: "#fff", borderRadius: 18, padding: "10px 22px 12px 12px", ...type(44), boxShadow: "0 12px 30px rgba(0,0,0,0.3)", transform: `scale(${k.toFixed(4)})`, transformOrigin: "0 100%", whiteSpace: "nowrap" }}><Check size={50} />{text}</div>;
};
function Build({ t }: T) {
  const logo = BUILD + 0.1;
  const up = ez(t, at("The", 1) - 0.65, at("The", 1) - 0.05, INOUT);
  const m = at("map");
  const s = at("scripts");
  const n = at("sounds");
  const card = (a: number) => pop(t, a);
  const steps = [logo + 0.2, m, s, n + 0.1];
  const done = steps.reduce((v, a, i) => v + ez(t, a, a + (i ? 0.8 : 1.3)) * [2, 3, 3, 2][i], 0);
  const box = (a: number, o: React.CSSProperties, inner: React.ReactNode) => {
    const k = card(a);
    return <div style={{ position: "absolute", borderRadius: 34, overflow: "hidden", background: DARK, boxShadow: "0 36px 80px rgba(15,20,40,0.28), 0 0 0 7px #fff, 0 0 0 9px #e7e9ee", transform: `translateY(${((1 - Math.min(1, k)) * 60).toFixed(1)}px) scale(${lerp(0.95, 1, k).toFixed(4)})`, opacity: Math.min(1, k * 2.5), ...o }}>{inner}</div>;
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
      {box(at("The", 1), { left: 70, top: 452, width: 940, height: 356 }, <><Img src={file("map.jpg")} style={{ position: "absolute", width: 1120, left: lerp(-20, -130, clamp01((t - m) / 6)), top: -80 }} /><Done t={t} a={m + 0.22} text="Map" /></>)}
      {box(at("the", 2), { left: 70, top: 836, width: 456, height: 300, background: "#15171c" }, <>
        <div style={{ position: "absolute", left: 24, top: 18, transform: `translateY(${(-Math.max(0, t - s) * 26).toFixed(1)}px)`, fontFamily: "'Geist Mono', monospace", fontSize: 21, lineHeight: "31px", whiteSpace: "pre" }}>
          {CODE.map((l, i) => <div key={i} style={{ color: /--/.test(l) ? "#7d8591" : /function|local|return|if|end/.test(l) ? "#c5a8ff" : "#dfe4ec", opacity: ez(t, s - 0.1 + i * 0.07, s + 0.1 + i * 0.07) }}>{l}</div>)}
        </div>
        <Done t={t} a={s + 0.3} text="Scripts" /></>)}
      {box(at("even", 2), { left: 554, top: 836, width: 456, height: 300, background: LIME }, <>
        <div style={{ position: "absolute", left: 26, right: 26, top: 22, height: 170, display: "flex", alignItems: "center", gap: 7 }}>
          {Array.from({ length: 27 }, (_, i) => <div key={i} style={{ flex: 1, height: `${(12 + 88 * Math.abs(Math.sin(i * 0.9 + t * 4) * Math.sin(i * 0.37 + t * 2.3)) * ez(t, at("even", 2), at("even", 2) + 0.5)).toFixed(1)}%`, borderRadius: 6, background: LIME_INK }} />)}
        </div>
        <Done t={t} a={n + 0.2} text="Sounds" /></>)}
    </>
  );
}

/* ------------------------------------------------------------ the game, full screen */

function Game({ t }: T) {
  if (t < GAME || t > OUTRO + 0.6) return null;
  const k = ez(t, GAME, GAME + 0.8, SMOOTH);
  const out = ez(t, OUTRO - 0.1, OUTRO + 0.6, INOUT);
  const name = pop(t, NAME);
  const nameOut = ez(t, at("Catch") - 0.4, at("Catch") - 0.1, INOUT);
  return (
    <div style={{ position: "absolute", inset: 0, borderRadius: 70 * Math.max(1 - k, out), overflow: "hidden", background: DARK, zIndex: 50, transform: `scale(${(lerp(0.9, 1, k) - 0.1 * out).toFixed(4)})`, opacity: ez(t, GAME, GAME + 0.4) * (1 - out) }}>
      <Play t={t} w={1080} h={1920} />
      {t >= CUT && t < CUT + 0.4 && <Play t={t} w={1080} h={1920} from={RUN_W + t - GAME} style={{ opacity: 1 - ez(t, CUT, CUT + 0.4, INOUT) }} />}
      {t > NAME && nameOut < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 380, textAlign: "center", transform: `translateY(${((1 - name) * 50).toFixed(1)}px)`, opacity: Math.min(1, name) * (1 - nameOut) }}>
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
  const stamp = pop(t, no - 0.1);
  const join = at("join");
  const url = at("risebrickcom", 2);
  const bar = pop(t, url - 0.2);
  const n = Math.ceil(clamp01((t - url) / 1.1) * SITE.length);
  const c = pop(t, join), p = pop(t, at("waitlist"));
  const go = url + 1.4;
  const beat = 1 + 0.012 * Math.sin((t - go) * 3.5) * ez(t, go, go + 0.5);
  return (
    <>
      <div style={{ position: "absolute", left: 455, top: 132 }}><RLogo t={t} from={-5} size={170} /></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 326, textAlign: "center" }}>
        {t > no - 0.1 && <div style={{ display: "inline-block", transform: `scale(${lerp(1.12, 1, stamp).toFixed(4)}) rotate(-4deg)`, opacity: Math.min(1, stamp), border: `10px solid ${RED}`, borderRadius: 24, padding: "4px 34px 14px", background: "rgba(255,255,255,0.94)", ...type(118, RED), letterSpacing: "-0.04em", whiteSpace: "nowrap" }}>NOT OUT YET</div>}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 516, textAlign: "center", whiteSpace: "nowrap" }}>
        <div><Word t={t} w="Join" a={join} size={136} /><Word t={t} w="the" a={at("the", 7)} size={136} /></div>
        <Slab k={ez(t, at("waitlist") - 0.1, at("waitlist") + 0.4, SMOOTH)} style={{ marginTop: 2 }}><Word t={t} w="waitlist" a={at("waitlist")} size={186} color={LIME_INK} /></Slab>
      </div>
      <div style={{ position: "absolute", left: 90, right: 90, top: 930, height: 148, borderRadius: 42, background: INK, boxShadow: "inset 0 -12px 0 #000, 0 30px 60px rgba(15,20,40,0.32)", display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 12, boxSizing: "border-box", transform: `scale(${(lerp(0.94, 1, bar) * beat * (1 - 0.03 * kick(t, go, 0.06))).toFixed(4)})`, opacity: Math.min(1, bar), ...type(112, "#fff"), letterSpacing: "-0.055em", zIndex: 5 }}>
        {SITE.slice(0, Math.min(9, n))}<span style={{ color: LIME }}>{SITE.slice(9, n)}</span>{t < go && caret(t * 1.4) ? <span style={{ color: LIME }}>|</span> : null}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1122, textAlign: "center", whiteSpace: "nowrap" }}>{["to", "use", "it", "first"].map((w, i) => <Word key={w} t={t} w={w} a={at(w, w === "to" ? 4 : w === "it" ? 3 : 1)} size={i === 3 ? 104 : 96} />)}</div>
      <div style={{ opacity: Math.min(1, c) }}><Thing n="couch" size={400} x={214} y={lerp(1680, 1610, c)} tilt={-4} /></div>
      <div style={{ opacity: Math.min(1, p) }}><Thing n="piano" size={360} x={890} y={lerp(1680, 1610, p)} tilt={5} /></div>
      <Cursor t={t} path={[[url + 0.5, 960, 1260], [go, 800, 1010, true], [go + 1, 870, 1150]]} />
    </>
  );
}

/* ------------------------------------------------------------ camera, sound, film */

function Sound() {
  const keys = (a: number, b: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / 0.11)) }, (_, i) => ({ at: a + i * 0.11, file: `sfx/key-${(i % 4) + 1}`, volume: 0.13 }));
  const s = (n: string) => (a: number, volume: number) => ({ at: a, file: `sfx/${n}`, volume });
  const who = s("whoosh"), coin = s("coin"), click = s("click");
  /** the sounds Risebrick made for this game */
  const own = (n: string, a: number, volume: number) => ({ at: a, file: `${DIR}${n}`, volume });
  const url = at("risebrickcom", 2);
  const fx = [
    coin(at("this", 1) + 0.1, 0.16), who(BRO, 0.12), ...[...STEPS, BUILD, GAME, OUTRO].map((x) => who(x - 0.05, 0.14)),
    click(U0 - 0.15, 0.4), ...keys(U0, U0 + TYPED), click(MAIL, 0.4), ...keys(MAIL + 0.1, PASS - 0.15), click(PASS, 0.4), ...keys(PASS + 0.1, TICK - 0.2), click(TICK, 0.4), click(MAKE, 0.5), click(TAB, 0.5), click(LENS - 0.1, 0.4),
    ...keys(at("Stack"), at("truck") + 0.3), ...keys(at("and", 2), at("hill") + 0.2), ...keys(at("without"), at("anything") + 0.45), own("LandsOnPile-1", at("truck") + 0.65, 0.25), own("LandsOnPile-2", at("anything") + 0.6, 0.3), coin(at("anything") + 0.85, 0.2),
    ...TAPS.map((x) => click(x, 0.5)), ...[at("map"), at("scripts"), at("sounds")].map((x) => coin(x + 0.25, 0.16)),
    own("LandsOnPile-1", seen(30.4), 0.35), coin(seen(30.45), 0.16), own("Whistle-1", seen(39.3), 0.16), own("LandsOnPile-2", seen(LANDS), 0.55), coin(seen(LANDS) + 0.1, 0.2), own("Creak-1", seen(LANDS) + 0.6, 0.25),
    ...keys(url, url + 1.1), click(url + 1.4, 0.5),
  ];
  return (
    <>
      <Sequence from={Math.round(VO * 60)} layout="none"><Audio src={staticFile("voiceover/couch.mp3")} volume={1.25} /></Sequence>
      <Sequence from={Math.round(GAME * 60)} durationInFrames={Math.round((OUTRO - GAME) * 60)} layout="none"><Audio src={file("QuayMorning-1.wav")} loop volume={(f) => 0.24 * clamp01(f / 40) * clamp01(((OUTRO - GAME) * 60 - f) / 40)} /></Sequence>
      {fx.map((e, i) => <Sequence key={i} from={Math.max(0, Math.round(e.at * 60))} durationInFrames={150} layout="none"><Audio src={staticFile(`${e.file}.wav`)} volume={e.volume} /></Sequence>)}
    </>
  );
}

export function CatchMyCouch({ sound = true, mascot = true }: { sound?: boolean; mascot?: boolean }) {
  const t = useCurrentFrame() / 60;
  const scenes: [(p: T) => React.JSX.Element | null, number][] = [[Hook, 0], [Website, STEPS[0]], [Questions, STEPS[2]], [Build, BUILD], [() => null, GAME], [Outro, OUTRO]];
  /** he leaves the picture to the game */
  const away = ez(t, GAME - 0.1, GAME + 0.5, INOUT) * (1 - ez(t, OUTRO, OUTRO + 0.7, SMOOTH));
  return (
    <AbsoluteFill style={{ background: BG }}>
      <WavyGrid t={t} />
      <AbsoluteFill>
        {scenes.map(([S, a], i) => <Soft key={i} t={t} a={a} b={scenes[i + 1]?.[1] ?? END + 1}>{S({ t })}</Soft>)}
        <Game t={t} />
        {mascot && away < 1 && <AbsoluteFill style={{ zIndex: 60, transform: `translateY(${(away * 760).toFixed(1)}px)` }}><Mascot t={t} /></AbsoluteFill>}
        <Captions t={t} />
      </AbsoluteFill>
      <Peek t={t} />
      <Progress t={t} />
      {sound && <Sound />}
    </AbsoluteFill>
  );
}
