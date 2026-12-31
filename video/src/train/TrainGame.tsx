/**
 * "How to create a Roblox game with AI" (9:16, 60 fps, 31.4 s). Opening and look of the owner's best
 * performing short (src/guide): bold title over the running game thumbnails, "Bro, I can't even code!",
 * "Save this". New story: a desert train. Claude is the engine, Roblox Studio the wagon, MCP couples them.
 * Doing it alone takes weeks, Risebrick does it from one prompt (not out yet, waitlist on risebrick.com).
 * Train and desert are drawings, not a generated game.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Captions, Cursor, RLogo, Stage, StepSlam, pop } from "../guide/Guide";
import { ClaudeIcon, Slab, Stamp, Up, card, typedAt } from "../ai/CreateWithAi";
import { Row, Word } from "../horror/HorrorGame";
import { Guy } from "../steal/StealDragon";
import { BG, BLUE, Burst, Check, GREY, IN, INK, INOUT, LIME, LIME_INK, SANS, WavyGrid, caret, ez, lerp, sp, type } from "../short/kit";
import { episode } from "../two/kit";
import { Calendar, Desert, PEOPLE, RED, Rails, Train } from "./art";
import LAYOUT from "./layout.json";
import RAW from "./words.json";

export const TRAIN_DURATION = 1944;
const END = TRAIN_DURATION / 60;
type W = { w: string; s: number; e: number; sp?: string };
const { VO, WORDS, at: raw, Mascot } = episode({ raw: RAW, layout: LAYOUT, tips: {}, dir: "train", frames: TRAIN_DURATION, keywords: "" });
const at = (w: string, n = 1) => raw(w, n) - 0.05;
const TAKE: W[] = (RAW as W[]).map((w, i) => ({ ...w, ...WORDS[i], w: w.w }));
const EDGE = "#5fae1f";
const OUTEASE = Easing.bezier(0.2, 0.9, 0.2, 1);

const STEPS = [at("Step", 1), at("Step", 2), at("Step", 3)];
const BRO = at("Bro") - 0.04;
const YOU = at("You") - 0.03;
const SAVE = at("Save");
const PLUG = at("MCP") + 0.1;
const PLAY = at("play") + 0.08;
const DAYS = at("But") - 0.1;
const OR = at("Risebrick") - 0.06;
const ONE = at("One", 3) - 0.05;
const BUILD = at("and", 2) + 0.06;
const WAIT = at("It's") - 0.06;
const ASK = at("What") - 0.05;
const LOOP = END - 0.3;

/* ------------------------------------------------------------ hook: stacked title with air around it, two rows of thumbnails */

const ROW_A = ["games/3", "thumbs/09", "games/6", "thumbs/11", "games/1", "games/5", "games/0"];
const ROW_B = ["thumbs/08", "games/7", "games/2", "games/8", "thumbs/06", "games/4", "thumbs/07"];
function Hook({ t }: { t: number }) {
  const a = at("AI");
  const hit = t > a ? Math.exp(-(t - a) * 8) : 0;
  const no = pop(t, YOU + 0.02, 250);
  const noOut = ez(t, SAVE - 0.1, SAVE + 0.08, IN);
  const p = pop(t, SAVE, 240);
  const fill = ez(t, SAVE + 0.18, SAVE + 0.4);
  return (
    <>
      <Row t={t} y={948} ids={ROW_A} dir={-1} />
      <Row t={t} y={1238} ids={ROW_B} dir={1} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 236, textAlign: "center", zIndex: 26 }}>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="How" a={-0.3} size={112} /><Word t={t} w="to" a={-0.24} size={112} /><Word t={t} w="create" a={at("create")} size={112} /></div>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="a" a={at("a")} size={150} /><Word t={t} w="Roblox" a={at("Roblox")} size={150} /></div>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="game" a={at("game")} size={150} /></div>
        <div style={{ marginTop: 14, whiteSpace: "nowrap", transform: `scale(${(1 + 0.08 * hit).toFixed(4)}) rotate(${(-1.5 * hit).toFixed(2)}deg)` }}>
          <Slab><Word t={t} w="with" a={at("with")} size={134} color={LIME_INK} ghost="#6fae35" /><Word t={t} w="AI" a={a} size={134} color={LIME_INK} ghost="#6fae35" /></Slab>
        </div>
      </div>
      {no > 0.01 && noOut < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1020, display: "flex", justifyContent: "center", zIndex: 31 }}>
          <div style={{ borderRadius: 40, padding: "16px 48px 32px", background: INK, boxShadow: "inset 0 -12px 0 #000, 0 40px 80px rgba(15,20,40,0.45)", transform: `scale(${(lerp(0.3, 1, no) * (1 - 0.4 * noOut)).toFixed(4)}) rotate(${lerp(9, -2, Math.min(1, no)).toFixed(2)}deg)`, opacity: Math.min(1, no * 3) * (1 - noOut), whiteSpace: "nowrap", ...type(98, "#fff") }}>You <span style={{ color: LIME }}>don{"\u2019"}t</span> have to!</div>
        </div>
      )}
      {t > SAVE - 0.05 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 985, display: "flex", justifyContent: "center", zIndex: 32 }}>
          <div style={{ ...card, borderRadius: 48, padding: "30px 64px 40px 50px", display: "flex", alignItems: "center", gap: 34, transform: `scale(${lerp(0.3, 1, p).toFixed(4)}) rotate(${lerp(-14, 2.5, Math.min(1, p)).toFixed(2)}deg)`, opacity: Math.min(1, p * 3) }}>
            <svg width={116} height={142} viewBox="0 0 92 112"><defs><clipPath id="bmt"><rect x={0} y={112 - 112 * fill} width={92} height={112} /></clipPath></defs><path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill="#dfe2e7" /><path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill="#ffc91f" clipPath="url(#bmt)" /></svg>
            <div style={type(150)}>Save this</div>
          </div>
        </div>
      )}
      <Burst t={t} at={SAVE + 0.26} x={250} y={1080} n={22} z={30} />
    </>
  );
}

function Skeptic({ t }: { t: number }) {
  const list = TAKE.filter((w) => w.sp);
  const out = ez(t, YOU - 0.08, YOU + 0.1, IN);
  if (t < BRO || out >= 1) return null;
  const p = sp(t, BRO, { damping: 14, stiffness: 240 });
  return (
    <div style={{ position: "absolute", right: 34, top: 930, display: "flex", gap: 18, alignItems: "flex-end", flexDirection: "row-reverse", transform: `translate3d(${((1 - p) * 600 + out * 500).toFixed(1)}px, 0, 0) scale(${lerp(0.7, 1, p).toFixed(4)})`, transformOrigin: "100% 100%", opacity: Math.min(1, p * 2) * (1 - out), zIndex: 90 }}>
      <svg width={138} height={138} viewBox="0 0 40 40" style={{ flexShrink: 0 }}><rect x="2" y="2" width="36" height="36" rx="10" fill="#ffcf3f" /><circle cx="13" cy="16" r="5.4" fill="#fff" /><circle cx="27" cy="16" r="5.4" fill="#fff" /><circle cx="13" cy="16.6" r="2" fill={INK} /><circle cx="27" cy="16.6" r="2" fill={INK} /><ellipse cx="20" cy="29" rx="5" ry={2.4 + 2.6 * Math.abs(Math.sin(t * 15))} fill={INK} /></svg>
      <div style={{ ...card, borderRadius: "38px 38px 8px 38px", padding: "20px 38px 30px", ...type(88), lineHeight: 1.06, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>{list.map((w, i) => <span key={i} style={{ opacity: t >= w.s - 0.05 ? 1 : 0.18 }}>{i === 3 && <br />}{w.w} </span>)}</div>
    </div>
  );
}

/* ------------------------------------------------------------ step bar */

function Progress({ t }: { t: number }) {
  if (t < STEPS[0] + 0.12 || t > DAYS + 0.3) return null;
  const cur = STEPS.reduce((k, s, i) => (t >= s - 0.05 ? i : k), 0);
  const o = ez(t, STEPS[0] + 0.12, STEPS[0] + 0.3) * (1 - ez(t, DAYS, DAYS + 0.2));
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

/* ------------------------------------------------------------ 1 two app icons, MCP is the cable between them */

/** own block icon for Roblox Studio: a tilted 2x2 brick from above (on purpose not the Roblox logo) */
function StudioIcon({ size }: { size: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.235, background: "linear-gradient(160deg, #35a5ff, #0b6cf0)", boxShadow: `0 40px 90px rgba(15,20,40,0.22), inset 0 ${-size * 0.047}px 0 #0954bd`, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={size * 0.68} height={size * 0.68} viewBox="0 0 100 100" style={{ marginTop: -size * 0.03 }}>
        <g transform="rotate(14 50 50)"><rect x={15} y={19} width={70} height={70} rx={9} fill="#0a4fae" opacity={0.55} /><rect x={15} y={13} width={70} height={70} rx={9} fill="#fff" />{[34, 66].flatMap((x) => [32, 64].map((y) => <g key={`${x}${y}`}><circle cx={x} cy={y + 2.6} r={10.500} fill="#b9cbe2" /><circle cx={x} cy={y} r={10.500} fill="#e6eef9" /></g>))}</g>
      </svg>
    </div>
  );
}

function Connect({ t }: { t: number }) {
  const SZ = 330;
  const TOP = 402;
  const MID = TOP + SZ / 2;
  const on = t > PLUG;
  const d = Math.max(0, t - PLUG);
  const hit = on ? Math.exp(-d * 6) * Math.cos(d * 22) : 0;
  const inL = pop(t, at("Claude") - 0.12, 200);
  const inS = pop(t, at("Roblox", 2) - 0.08, 200);
  const line = ez(t, at("Roblox", 2) + 0.1, PLUG - 0.02, INOUT);
  const mcp = pop(t, PLUG, 300);
  const L = 66 + SZ;
  const R = 1080 - 66 - SZ;
  const chips: [string, number, number][] = [["AI icon", 300, at("Studio") + 0.05], ["\u2022\u2022\u2022", 150, at("Studio") + 0.28], ["Manage MCP Servers", 500, PLUG + 0.04]];
  const app = (x: number, k: number, w: string, icon: React.ReactNode, push: number) => (
    <div style={{ position: "absolute", left: x, top: TOP, width: SZ, transform: `translate(${push.toFixed(1)}px, ${((1 - Math.min(1, k)) * 90).toFixed(1)}px) scale(${lerp(0.5, 1, k).toFixed(4)})`, opacity: Math.min(1, k * 2) }}>
      {icon}
      <div style={{ marginTop: 34, marginLeft: -100, width: SZ + 200, textAlign: "center", ...type(60), letterSpacing: "-0.05em", whiteSpace: "nowrap" }}>{w}</div>
    </div>
  );
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        {line > 0 && <path d={`M${L - 20} ${MID}H${lerp(L - 20, R + 20, line).toFixed(1)}`} stroke={on ? LIME : "#c3c9d3"} strokeWidth={on ? 26 : 16} strokeLinecap="round" strokeDasharray={on ? undefined : "2 34"} />}
        {on && [0, 1, 2].map((i) => { const u = (d * 1.1 + i / 3) % 1; return <circle key={i} cx={lerp(L, R, u)} cy={MID} r={7} fill={LIME_INK} opacity={Math.sin(Math.PI * u)} />; })}
      </svg>
      {app(66, inL, "Claude", <ClaudeIcon size={SZ} spin={t * 30} />, 26 * hit)}
      {app(R, inS, "Roblox Studio", <StudioIcon size={SZ} />, -26 * hit)}
      {on && <div style={{ position: "absolute", left: 540 - 260, width: 520, top: MID - 74, display: "flex", justifyContent: "center", zIndex: 6 }}><div style={{ padding: "14px 38px 26px", borderRadius: 34, background: LIME, boxShadow: `inset 0 -12px 0 ${EDGE}, 0 0 0 12px ${BG}, 0 24px 50px rgba(60,120,20,0.35)`, ...type(92, LIME_INK), display: "flex", alignItems: "center", gap: 18, transform: `scale(${mcp.toFixed(4)})` }}>MCP</div></div>}
      <div style={{ position: "absolute", left: 0, right: 0, top: 960, display: "flex", justifyContent: "center", gap: 18 }}>
        {chips.map(([w, wd, a], i) => { const q = pop(t, a, 280); return <div key={i} style={{ width: wd, height: 104, borderRadius: 26, background: INK, boxShadow: "inset 0 -9px 0 #000, 0 18px 40px rgba(15,20,40,0.25)", display: "flex", alignItems: "center", justifyContent: "center", gap: 16, paddingBottom: 8, boxSizing: "border-box", ...type(44, "#fff"), letterSpacing: "-0.04em", whiteSpace: "nowrap", transform: `scale(${lerp(0.4, 1, q).toFixed(4)})`, opacity: Math.min(1, q * 2) }}>{i === 0 && <svg width={50} height={50} viewBox="0 0 40 40"><g fill="none" stroke={LIME} strokeWidth={3.4}><ellipse cx={20} cy={20} rx={17} ry={7.5} transform="rotate(45 20 20)" /><ellipse cx={20} cy={20} rx={17} ry={7.5} transform="rotate(-45 20 20)" /></g></svg>}{w}</div>; })}
      </div>
      <Burst t={t} at={PLUG} x={540} y={MID} n={30} />
    </>
  );
}

/* ------------------------------------------------------------ 2 the idea becomes a world */

const IDEA: [string, number][] = [["A train ", at("train")], ["that ", at("that")], ["crosses ", at("crosses")], ["the ", at("the")], ["whole ", at("whole")], ["desert", at("desert")]];
const SENT = at("desert") + 0.36;

function Idea({ t }: { t: number }) {
  const box = pop(t, STEPS[1] + 0.12, 220);
  const send = t > SENT;
  const txt = typedAt(IDEA, t);
  const view = pop(t, at("Tell") - 0.05, 200);
  const g = (a: number) => sp(t, a, { damping: 15, stiffness: 120 });
  const grow: [number, number, number] = [ez(t, at("Tell") - 0.02, at("Tell") + 0.4), g(at("your") - 0.02), g(at("idea"))];
  const T0 = at("train") - 0.1;
  const come = sp(t, T0, { damping: 17, stiffness: 70 });
  const go = Math.max(0, t - T0);
  const roll = 520 * go;
  const z = lerp(1.32, 0.56, ez(t, at("the") - 0.1, at("whole") + 0.55, INOUT));
  const wag = (i: number) => ez(t, at("that") - 0.05 + i * 0.13, at("that") + 0.4 + i * 0.13, OUTEASE);
  const nx = lerp(620, 1010, ez(t, at("the") - 0.1, at("whole") + 0.55, INOUT));
  return (
    <>
      <div style={{ position: "absolute", left: 60, right: 60, top: 300, borderRadius: 34, ...card, padding: "30px 38px", transform: `scale(${lerp(0.7, 1, box)})`, opacity: Math.min(1, box * 2), zIndex: 20 }}>
        <div style={{ fontFamily: SANS, fontSize: 32, fontWeight: 700, color: GREY, marginBottom: 12 }}>Ask Claude</div>
        <div style={{ ...type(76), fontWeight: 700, letterSpacing: "-0.045em", lineHeight: 1.1, height: 172, width: 790 }}>{txt || <span style={{ color: "#b4b9c1" }}>Your game idea</span>}{!send && caret(t) && <span style={{ color: BLUE }}>|</span>}</div>
        <div style={{ position: "absolute", right: 28, bottom: 28, width: 96, height: 96, borderRadius: 26, background: send ? LIME : INK, boxShadow: `inset 0 -8px 0 ${send ? EDGE : "#000"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${send && t < SENT + 0.14 ? 0.84 : 1})` }}><Up size={50} color={send ? LIME_INK : "#fff"} /></div>
      </div>
      <div style={{ position: "absolute", left: 60, top: 630, width: 960, height: 560, borderRadius: 38, overflow: "hidden", background: "#e9edf3", boxShadow: "0 40px 90px rgba(15,20,40,0.24)", transform: `translateY(${((1 - Math.min(1, view)) * 120).toFixed(1)}px) scale(${lerp(0.8, 1, view).toFixed(4)})`, opacity: Math.min(1, view * 2) }}>
        <svg width={960} height={560} viewBox={`${(480 - 480 / z).toFixed(1)} ${(450 - 450 / z).toFixed(1)} ${(960 / z).toFixed(1)} ${(560 / z).toFixed(1)}`} style={{ position: "absolute", inset: 0 }}>
          {grow[0] < 1 && Array.from({ length: 60 }, (_, i) => <circle key={i} cx={40 + (i % 12) * 80} cy={40 + Math.floor(i / 12) * 110} r={5} fill="#c9d0da" />)}
          <g transform="translate(-420 -420)"><Desert w={1800} h={1200} ground={870} roll={roll} grow={grow} /></g>
          <g transform={`translate(-420 450) translate(0 ${((1 - grow[2]) * 300).toFixed(1)})`}><Rails w={1800} roll={roll} /></g>
          {go > 0 && <g transform={`translate(${(nx - (1 - come) * 1100).toFixed(1)} 450)`}><Train t={t} roll={roll + come * 1100} wagons={4} k={wag} /></g>}
        </svg>
      </div>
      <Burst t={t} at={at("desert") + 0.1} x={540} y={860} n={30} />
    </>
  );
}

/* ------------------------------------------------------------ 3 play, three bugs, three messages */

const FIX = [at("the", 2) + 0.1, at("one", 2) + 0.2, at("at") + 0.14];
const BUG = [PLAY + 0.12, at("bugs") + 0.18, at("message") + 0.06];
const MSG: [string, number][] = [["The wheels are square", at("fix") - 0.12], ["It\u2019s upside down", at("one", 2) - 0.12], ["Why does it fly?", at("message") + 0.2]];
const MORE = ["Now the train is tiny", "The cactus talks", "It fell off the map", "Still broken", "Try again", "And again", "One more bug", "Almost\u2026"];

function Play({ t }: { t: number }) {
  const p = pop(t, STEPS[2] + 0.12, 200);
  const b = pop(t, STEPS[2] + 0.72, 300);
  const down = t > PLAY && t < PLAY + 0.14;
  const gone = ez(t, PLAY + 0.1, PLAY + 0.24, IN);
  const live = Math.max(0, t - PLAY - 0.1);
  const roll = 430 * live;
  const square = t < FIX[0] ? 1 : 1 - ez(t, FIX[0], FIX[0] + 0.14);
  const flip = ez(t, BUG[1], BUG[1] + 0.16, INOUT) * (1 - sp(t, FIX[1], { damping: 13, stiffness: 260 }));
  const fly = sp(t, BUG[2], { damping: 14, stiffness: 120 }) * (1 - ez(t, FIX[2], FIX[2] + 0.2, IN));
  const land = t > FIX[2] + 0.2 ? Math.exp(-(t - FIX[2] - 0.2) * 7) : 0;
  const bump = square * live * 0 + (square > 0.05 && live > 0 ? 24 * square * Math.abs(Math.sin(roll / 46)) : 0);
  const n = BUG.filter((x) => t >= x).length;
  const bad = n > 0 && t < FIX[n - 1];
  const S1 = at("time") + 0.02;
  const extra = Math.max(0, Math.min(MORE.length, Math.floor((t - S1) / 0.075) + 1));
  const all: [string, number][] = [...MSG, ...MORE.slice(0, extra).map((m, i) => [m, S1 + i * 0.075] as [string, number])].filter(([, a]) => t >= a);
  const count = all.length <= 3 ? all.length : 3 + (all.length - 3) * 6 - 1;
  const tag = pop(t, bad ? BUG[n - 1] : n ? FIX[n - 1] : 99, 320);
  const shift = all.reduce((s, [, a], i) => (i > 0 ? s + ez(t, a, a + 0.12) : s), 0);
  return (
    <>
      <div style={{ position: "absolute", left: 60, top: 290, width: 960, height: 880, borderRadius: 42, overflow: "hidden", background: "#ffc57a", boxShadow: "0 50px 110px rgba(15,20,40,0.3)", transform: `translate(${(10 * land * Math.sin(t * 70)).toFixed(1)}px, ${(12 * land * Math.sin(t * 57)).toFixed(1)}px) scale(${lerp(0.7, 1, p).toFixed(4)})`, opacity: Math.min(1, p * 2) }}>
        <svg width={960} height={880} viewBox="0 0 960 880" style={{ position: "absolute", inset: 0 }}>
          <Desert w={960} h={880} ground={560} roll={roll} />
          <g transform="translate(0 560)"><Rails w={960} roll={roll} /></g>
          {fly > 0.02 && <ellipse cx={440} cy={572} rx={330 * (1 - 0.3 * fly)} ry={14} fill="rgba(90,40,0,0.3)" />}
          <g transform={`translate(790 ${(560 - bump - 118 * fly).toFixed(1)}) scale(1.28) rotate(${(180 * flip + (square > 0.05 && live > 0 ? 2.6 * Math.sin(roll / 23) : 0) - 13 * fly + 5 * fly * Math.sin(t * 9)).toFixed(2)} -240 -120)`}>
            <Train t={t} roll={roll} wagons={2} square={square} smoke={live > 0 ? 1 : 0.1} />
            {fly > 0.02 && [-190, -470].map((x) => <g key={x} transform={`translate(${x} -226) scale(1 ${(Math.cos(t * 30) * fly).toFixed(3)})`}><path d="M0 0q-60 -120 -150 -120q30 90 110 126z" fill="#fff" stroke="#d6dbe4" strokeWidth={6} /></g>)}
          </g>
        </svg>
        {gone < 1 && <div style={{ position: "absolute", inset: 0, background: `rgba(12,18,34,${(0.34 * (1 - gone)).toFixed(3)})` }} />}
        {n > 0 && <div style={{ position: "absolute", left: 28, top: 28, padding: "10px 34px 22px", borderRadius: 26, background: bad ? RED : LIME, boxShadow: `inset 0 -10px 0 ${bad ? "#b81a2c" : EDGE}`, ...type(84, bad ? "#fff" : LIME_INK), transform: `scale(${lerp(0.6, 1, tag).toFixed(4)}) rotate(-2deg)`, transformOrigin: "0 0" }}>{bad ? `Bug ${n}` : "Fixed"}</div>}
        {count > 0 && <div style={{ position: "absolute", right: 28, top: 28, padding: "12px 30px 22px", borderRadius: 26, background: "rgba(10,12,18,0.82)", ...type(66, "#fff"), letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }}>{count} {count === 1 ? "message" : "messages"}</div>}
      </div>
      {/* the chat grows, one message at a time */}
      <div style={{ position: "absolute", left: 60, width: 960, top: 880, height: 290, overflow: "hidden", borderRadius: "0 0 42px 42px", zIndex: 12 }}>
        {all.map(([m, a], i) => { const q = pop(t, a, 300); const y = 180 - (shift - i) * 104; return y > -120 && <div key={i} style={{ position: "absolute", right: 28, top: y, height: 90, padding: "0 36px 8px", borderRadius: "30px 30px 8px 30px", background: "#fff", boxShadow: "0 14px 30px rgba(60,30,0,0.28)", display: "flex", alignItems: "center", ...type(56), fontWeight: 750, letterSpacing: "-0.045em", whiteSpace: "nowrap", transform: `scale(${lerp(0.5, 1, q).toFixed(4)})`, transformOrigin: "100% 100%", opacity: Math.min(1, q * 3) }}>{m}</div>; })}
      </div>
      {b > 0.01 && gone < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", zIndex: 20 }}>
          <div style={{ width: 420, height: 176, borderRadius: 44, background: LIME, boxShadow: `inset 0 ${down ? -6 : -18}px 0 ${EDGE}, 0 40px 80px rgba(0,0,0,0.4)`, display: "flex", alignItems: "center", justifyContent: "center", gap: 26, paddingBottom: down ? 0 : 14, boxSizing: "border-box", transform: `translateY(${down ? 12 : 0}px) scale(${(b * lerp(1, 0.3, gone)).toFixed(4)})`, opacity: 1 - gone }}>
            <svg width={76} height={86} viewBox="0 0 76 86"><path d="M8 8v70l60-35z" fill={LIME_INK} stroke={LIME_INK} strokeWidth={12} strokeLinejoin="round" /></svg><span style={type(112, LIME_INK)}>Play</span>
          </div>
        </div>
      )}
      {t < PLAY + 0.7 && <Cursor t={t} path={[[STEPS[2] + 0.7, 860, 1120], [PLAY, 640, 770, true], [PLAY + 0.3, 920, 1080]]} />}
    </>
  );
}

/* ------------------------------------------------------------ creating a whole game takes days, or even weeks */

const crossed = (t: number) => 3 * ez(t, at("whole", 2), at("take"), Easing.linear) + 4 * ez(t, at("days"), at("days") + 0.6, Easing.linear) + 21 * ez(t, at("even", 2), at("weeks") + 0.5, Easing.in(Easing.quad));
const CAL: React.CSSProperties = { position: "absolute", left: 130, top: 372 };

function Weeks({ t }: { t: number }) {
  const inn = sp(t, DAYS + 0.08, { damping: 15, stiffness: 150 });
  const head = pop(t, at("creating") - 0.06, 230);
  const c = crossed(t);
  const w = t > at("weeks") ? Math.exp(-(t - at("weeks")) * 3) : 0;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 182, display: "flex", justifyContent: "center", ...type(118), whiteSpace: "nowrap", transform: `translateY(${(50 * (1 - Math.min(1, head))).toFixed(1)}px) scale(${lerp(0.7, 1, head).toFixed(4)})`, opacity: Math.min(1, head * 2) }}>Creating a game</div>
      <div style={{ ...CAL, transform: `translate(${(8 * w * Math.sin(t * 64)).toFixed(1)}px, ${((1 - inn) * 900).toFixed(1)}px) rotate(${((1 - inn) * -8).toFixed(2)}deg)`, transformOrigin: "50% 60%", filter: "drop-shadow(0 40px 50px rgba(15,20,40,0.22))" }}><Calendar w={820} crossed={c} day={Math.max(1, Math.ceil(c))} /></div>
    </>
  );
}
/** the calendar drops out of the frame when Risebrick arrives */
function Fall({ t }: { t: number }) {
  const d = t - OR;
  if (d < 0 || d > 0.8) return null;
  return <div style={{ ...CAL, zIndex: 40, transform: `translate(${(-120 * d).toFixed(1)}px, ${(-420 * d + 4600 * d * d).toFixed(1)}px) rotate(${(-46 * d).toFixed(1)}deg) `, transformOrigin: "50% 60%" }}><Calendar w={820} crossed={28} day={28} /></div>;
}

/* ------------------------------------------------------------ Risebrick does it all */

function Risebrick({ t }: { t: number }) {
  const r = at("Risebrick");
  const name = pop(t, r + 0.02, 230);
  const all = at("all");
  const tag = pop(t, r + 0.3, 260);
  const few = pop(t, at("just"), 240);
  const dim = ez(t, at("just") - 0.06, at("just") + 0.14);
  const parts: [string, React.ReactNode][] = [
    ["Map", <path key="m" d="M4 9l10-5 12 5 10-5v27l-10 5-12-5-10 5zM14 4v27M26 9v27" />],
    ["Scripts", <path key="s" d="M13 10L4 20l9 10M27 10l9 10-9 10M23 6l-6 28" />],
    ["Shop", <path key="h" d="M6 14h28l-3 20H9zM13 14a7 7 0 0 1 14 0" />],
    ["Menus", <path key="u" d="M5 8h30v24H5zM5 16h30M11 24h10" />],
  ];
  return (
    <>
      <div style={{ position: "absolute", left: 340, top: 206 }}><RLogo t={t} from={OR + 0.06} size={400} /></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 616, textAlign: "center", ...type(196), whiteSpace: "nowrap", transform: `translateY(${(70 * (1 - Math.min(1, name))).toFixed(1)}px) scale(${lerp(0.8, 1, name).toFixed(4)})`, opacity: Math.min(1, name * 2) }}>Risebrick</div>
      <div style={{ position: "absolute", right: 74, top: 250, transform: `rotate(6deg) scale(${tag.toFixed(4)})`, padding: "10px 28px 18px", borderRadius: 22, background: INK, ...type(50, "#fff"), letterSpacing: "-0.04em" }}>Coming soon</div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 878, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, opacity: 1 - 0.72 * dim }}>
        {parts.map(([w, icon], i) => {
          const a = at("does") + i * 0.1;
          const q = pop(t, a, 250);
          const ok = pop(t, all + 0.14 + i * 0.13, 320);
          return (
            <div key={w} style={{ height: 136, borderRadius: 34, ...card, display: "flex", alignItems: "center", gap: 26, padding: "0 30px", transform: `scale(${lerp(0.4, 1, q).toFixed(4)})`, opacity: Math.min(1, q * 2) }}>
              <svg width={70} height={70} viewBox="0 0 40 40" fill="none" stroke={INK} strokeWidth={3.8} strokeLinecap="round" strokeLinejoin="round">{icon}</svg>
              <div style={{ ...type(74), flex: 1 }}>{w}</div>
              <div style={{ width: 72, height: 72, borderRadius: 20, background: LIME, boxShadow: `inset 0 -7px 0 ${EDGE}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${ok.toFixed(4)})` }}><Check size={48} /></div>
            </div>
          );
        })}
      </div>
      {few > 0.01 && <div style={{ position: "absolute", left: 0, right: 0, top: 918, display: "flex", justifyContent: "center", zIndex: 8, transform: `scale(${lerp(0.3, 1, few).toFixed(4)}) rotate(${lerp(8, -3, Math.min(1, few)).toFixed(2)}deg)`, opacity: Math.min(1, few * 3) }}><Slab><span style={type(150, LIME_INK)}>A few hours</span></Slab></div>}
      <Burst t={t} at={OR + 0.5} x={540} y={420} n={34} z={2} />
      <Burst t={t} at={at("few")} x={540} y={1000} n={30} z={2} />
    </>
  );
}

/* ------------------------------------------------------------ one prompt, the whole game */

function OneShot({ t }: { t: number }) {
  const box = pop(t, ONE + 0.04, 230);
  const txt = typedAt([["A desert ", ONE + 0.1], ["train game", at("prompt")]], t);
  const down = t > BUILD && t < BUILD + 0.14;
  const open = ez(t, BUILD + 0.04, BUILD + 0.6, INOUT);
  const frame = pop(t, ONE + 0.12, 200);
  const roll = 720 * Math.max(0, t - BUILD);
  const come = sp(t, BUILD + 0.2, { damping: 17, stiffness: 80 });
  const G = 560;
  const shot = pop(t, at("whole", 3), 300);
  return (
    <>
      <div style={{ position: "absolute", left: 50, right: 50, top: 206, height: 176, borderRadius: 48, background: "#fff", boxShadow: `0 40px 90px rgba(15,20,40,0.18), inset 0 0 0 8px ${LIME}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 26px 0 42px", boxSizing: "border-box", transform: `scale(${lerp(0.5, 1, box).toFixed(4)})`, opacity: Math.min(1, box * 2), zIndex: 12 }}>
        <div style={{ ...type(70), whiteSpace: "nowrap" }}>{txt || <span style={{ color: "#b4b9c1" }}>One prompt</span>}{t < BUILD && caret(t) && <span style={{ color: BLUE, fontWeight: 500 }}>|</span>}</div>
        <div style={{ padding: "18px 40px 32px", borderRadius: 30, background: LIME, boxShadow: `inset 0 ${down ? -4 : -12}px 0 ${EDGE}`, transform: `translateY(${down ? 7 : 0}px) scale(${down ? 0.94 : 1})`, ...type(74, LIME_INK) }}>Build</div>
      </div>
      <div style={{ position: "absolute", left: 50, top: 418, width: 980, height: 770, transform: `scale(${lerp(0.8, 1, frame).toFixed(4)})`, opacity: Math.min(1, frame * 2) }}>
        <svg width={980} height={770} style={{ position: "absolute", inset: 0 }}><rect x={6} y={6} width={968} height={758} rx={42} fill="rgba(255,255,255,0.75)" stroke="#aeb5c0" strokeWidth={7} strokeDasharray="30 22" strokeDashoffset={-t * 60} /></svg>
        <div style={{ position: "absolute", inset: 0, borderRadius: 42, overflow: "hidden", clipPath: `circle(${(open * 1300).toFixed(1)}px at 830px -110px)` }}>
          <svg width={980} height={770} viewBox="0 0 980 770" style={{ position: "absolute", inset: 0 }}>
            <Desert w={980} h={770} ground={G} roll={roll} />
            <g transform={`translate(0 ${G})`}><Rails w={980} roll={roll} /></g>
            <g transform={`translate(${(640 - (1 - come) * 1100).toFixed(1)} ${G}) scale(1.24)`}><Train t={t} roll={roll + come * 900} wagons={2} /></g>
            {[0, 1, 2, 3].map((i) => { const jump = 40 * Math.abs(Math.sin(t * 7 + i)); const q = pop(t, BUILD + 0.5 + i * 0.09, 260); return q > 0.01 && <g key={i} transform={`translate(${470 + i * 128} ${(724 - jump + 200 * (1 - q)).toFixed(1)}) scale(1.05)`}><Guy look={PEOPLE[i + 1]} arms="up" /></g>; })}
          </svg>
          {shot > 0.01 && <div style={{ position: "absolute", left: 0, right: 0, top: 44, display: "flex", justifyContent: "center", opacity: Math.min(1, shot * 3), transform: `scale(${lerp(0.3, 1, shot).toFixed(4)}) rotate(-2deg)` }}><Slab><span style={type(140, LIME_INK)}>Whole game</span></Slab></div>}
        </div>
      </div>
      {t < BUILD + 0.8 && <Cursor t={t} path={[[ONE + 0.3, 700, 620], [BUILD, 910, 310, true], [BUILD + 0.3, 1000, 560]]} />}
      <Burst t={t} at={BUILD + 0.6} x={540} y={700} n={34} />
    </>
  );
}

/* ------------------------------------------------------------ a train ticket for the waitlist */

function Waitlist({ t }: { t: number }) {
  const inn = sp(t, WAIT + 0.02, { damping: 16, stiffness: 140 });
  const stamp = pop(t, at("not"), 300);
  const j = pop(t, at("so"), 230);
  const u0 = at("risebrickcom");
  const bar = pop(t, u0 - 0.06, 230);
  const url = "risebrick.com".slice(0, Math.max(0, Math.floor((t - u0 + 0.06) / 0.045)));
  const hit = t > at("not") ? Math.exp(-(t - at("not") - 0.06) * 9) : 0;
  const pulse = t > u0 + 0.6 ? 0.018 * Math.sin((t - u0 - 0.6) * 9) : 0;
  const H = 930;
  const cut = 318;
  const notch = `radial-gradient(circle 38px at 0 ${cut}px, transparent 37px, #000 38px) left / 51% 100% no-repeat, radial-gradient(circle 38px at 100% ${cut}px, transparent 37px, #000 38px) right / 51% 100% no-repeat`;
  return (
    <div style={{ position: "absolute", left: 44, right: 44, top: 178, height: H, filter: "drop-shadow(0 40px 50px rgba(15,20,40,0.22))", transform: `translate(${(1150 * (1 - inn) + 8 * hit * Math.sin(t * 60)).toFixed(1)}px, 0) rotate(${(7 * (1 - Math.min(1, inn)) - 1.2 * hit).toFixed(2)}deg)` }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 56, background: "#fff", WebkitMask: notch, mask: notch }}>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 22, background: LIME }} />
        <svg width={992} height={12} style={{ position: "absolute", left: 0, top: cut - 6 }}><path d="M62 6h868" stroke="#c9ced7" strokeWidth={8} strokeDasharray="26 20" strokeLinecap="round" /></svg>
      </div>
      <div style={{ position: "absolute", left: 44, top: 44 }}><RLogo t={t} from={WAIT - 0.4} size={226} /></div>
      <div style={{ position: "absolute", left: 306, top: 34, ...type(150), whiteSpace: "nowrap" }}>Risebrick</div>
      <div style={{ position: "absolute", left: 312, top: 196 }}>{stamp > 0.01 && <Stamp k={stamp} size={76}>NOT OUT YET</Stamp>}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 356, textAlign: "center", transform: `translateY(${(60 * (1 - Math.min(1, j))).toFixed(1)}px)`, opacity: Math.min(1, j * 2), whiteSpace: "nowrap" }}>
        <div style={type(132)}>Join the</div>
        <Slab k={ez(t, at("waitlist") - 0.05, at("waitlist") + 0.2)}><span style={type(172, LIME_INK)}>waitlist</span></Slab>
      </div>
      {bar > 0.01 && <div style={{ position: "absolute", left: 40, right: 40, top: 690, height: 156, borderRadius: 42, background: INK, boxShadow: "inset 0 -13px 0 #000", display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 14, boxSizing: "border-box", transform: `scale(${(lerp(0.5, 1, bar) + pulse).toFixed(4)})`, opacity: Math.min(1, bar * 2), ...type(122, LIME), letterSpacing: "-0.055em", whiteSpace: "nowrap" }}>{url}</div>}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 34, textAlign: "center", fontFamily: SANS, fontSize: 30, fontWeight: 600, color: "#7b828d", letterSpacing: "-0.02em" }}>Risebrick is 18+. Not affiliated with Roblox or Anthropic.</div>
    </div>
  );
}

/* ------------------------------------------------------------ what game would you create? */

function Question({ t }: { t: number }) {
  const box = pop(t, ASK + 0.36, 230);
  const url = pop(t, ASK + 0.14, 240);
  const x = -40 + 900 * (t - ASK);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - ez(t, LOOP - 0.14, LOOP + 0.03) }}>
      <Row t={t} y={1136} ids={ROW_B} dir={1} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}><g transform={`translate(-60 1390)`}><Rails w={1200} roll={0} /></g><g transform={`translate(${x.toFixed(1)} 1390)`} style={{ filter: "drop-shadow(0 16px 20px rgba(15,20,40,0.3))" }}><Train t={t} roll={x} wagons={3} /></g></svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 186, textAlign: "center" }}>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="What" a={at("What")} size={172} /><Word t={t} w="game" a={at("game", 4)} size={172} /></div>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="would" a={at("would")} size={172} /><Word t={t} w="you" a={at("you", 4)} size={172} /></div>
        <div style={{ marginTop: 8 }}><Slab k={ez(t, at("create", 2) - 0.12, at("create", 2) + 0.12)}><Word t={t} w="create?" a={at("create", 2)} size={186} color={LIME_INK} /></Slab></div>
      </div>
      <div style={{ position: "absolute", left: 80, right: 80, top: 800, height: 164, borderRadius: 82, ...card, display: "flex", alignItems: "center", gap: 28, padding: "0 40px", boxSizing: "border-box", transform: `scale(${lerp(0.6, 1, box).toFixed(4)})`, opacity: Math.min(1, box * 2) }}>
        <svg width={92} height={92} viewBox="0 0 48 48"><path d="M24 6C13 6 4 13 4 22c0 5 3 9 7 12l-2 9 10-6c2 .5 3 .5 5 .5 11 0 20-7 20-15.500S35 6 24 6z" fill={INK} />{[15, 24, 33].map((q) => <circle key={q} cx={q} cy={22} r={2.8} fill="#fff" />)}</svg>
        <div style={{ ...type(78, "#8d94a0"), fontWeight: 700, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>Comment your idea{caret(t) && <span style={{ color: BLUE }}>|</span>}</div>
      </div>
      <div style={{ position: "absolute", left: 190, right: 190, top: 990, height: 130, borderRadius: 40, background: INK, boxShadow: "inset 0 -11px 0 #000, 0 30px 60px rgba(15,20,40,0.3)", display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 10, boxSizing: "border-box", transform: `scale(${lerp(0.6, 1, url).toFixed(4)})`, opacity: Math.min(1, url * 2), ...type(84, "#fff"), letterSpacing: "-0.055em" }}>risebrick.com</div>
    </div>
  );
}

/* ------------------------------------------------------------ camera, sound, main */

function camera(t: number) {
  let s = 1 + 0.01 * Math.sin(t * 0.5) + 0.03 * (1 - ez(t, 0, 0.5, OUTEASE));
  for (const p of [...STEPS, at("AI"), SAVE, PLUG, at("whole"), PLAY, FIX[2] + 0.2, at("weeks"), OR + 0.3, at("just"), BUILD, at("not"), at("risebrickcom"), at("create", 2)]) {
    const k = t - p + 0.08;
    if (k > 0 && k < 1.2) s += 0.022 * (k / 0.12) * Math.exp(1 - k / 0.12);
  }
  return s;
}

function Sound() {
  const keys = (a: number, b: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / 0.085)) }, (_, i) => ({ at: a + i * 0.085, file: `key-${(i % 4) + 1}`, volume: 0.24 }));
  /** steam engine: puffs that follow the wheels */
  const chug = (a: number, b: number, d: number, v: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / d)) }, (_, i) => ({ at: a + i * d, file: "tick", volume: i % 2 ? v * 0.6 : v }));
  const x = (a: number, file: string, volume: number) => ({ at: a, file, volume });
  const u0 = at("risebrickcom");
  const days = Array.from({ length: 28 }, (_, i) => { for (let q = DAYS; q < OR; q += 0.01) if (crossed(q) > i + 0.05) return q; return OR; });
  const fx: { at: number; file: string; volume: number }[] = [
    x(0, "impact", 0.42), x(at("AI") - 0.02, "impact", 0.42), x(at("AI") + 0.05, "coin", 0.34),
    x(BRO - 0.04, "whoosh", 0.34), x(YOU, "whoosh", 0.34), x(at("have"), "impact", 0.4), x(SAVE - 0.04, "whoosh", 0.3), x(SAVE + 0.2, "coin", 0.4),
    ...STEPS.flatMap((s) => [x(s - 0.08, "whoosh", 0.42), x(s, "impact", 0.3)]),
    x(at("Claude") - 0.1, "whoosh", 0.3), x(at("Roblox", 2) - 0.08, "whoosh", 0.3), x(at("Studio") + 0.05, "click", 0.42), x(at("Studio") + 0.28, "click", 0.42), x(PLUG, "impact", 0.62), x(PLUG + 0.06, "coin", 0.44),
    x(at("your"), "whoosh", 0.32), x(at("idea") + 0.2, "impact", 0.24), ...keys(at("train"), SENT - 0.1), x(at("train") - 0.06, "impact", 0.3), ...chug(at("that"), STEPS[2] - 0.1, 0.16, 0.2), x(at("whole"), "whoosh-long", 0.28), x(at("desert") + 0.1, "coin", 0.4), x(SENT, "click", 0.7),
    x(PLAY, "click", 0.85), ...chug(PLAY + 0.2, FIX[0], 0.12, 0.5), ...BUG.slice(1).map((a) => x(a, "whoosh", 0.36)), ...MSG.map(([, a]) => x(a, "click", 0.5)), ...FIX.map((a) => x(a + 0.04, "coin", 0.4)), x(FIX[2] + 0.2, "impact", 0.5), ...MORE.map((_, i) => x(at("time") + 0.02 + i * 0.075, "click", 0.3)),
    x(DAYS, "whoosh", 0.4), ...days.map((a) => x(a, "tick", 0.55)), x(at("weeks") + 0.6, "impact", 0.4),
    x(OR, "whoosh", 0.45), x(OR + 0.3, "impact", 0.5), x(OR + 0.5, "coin", 0.4), ...[0, 1, 2, 3].flatMap((i) => [x(at("does") + i * 0.1, "click", 0.34), x(at("all") + 0.14 + i * 0.13, "coin", 0.2)]), x(at("just"), "impact", 0.5), x(at("hours"), "coin", 0.4),
    x(ONE - 0.04, "whoosh", 0.36), ...keys(ONE + 0.1, BUILD - 0.12), x(BUILD, "click", 0.9), x(BUILD + 0.08, "whoosh-long", 0.36), x(BUILD + 0.6, "coin", 0.5), ...chug(BUILD + 0.6, WAIT - 0.05, 0.13, 0.26), x(at("whole", 3), "impact", 0.4),
    x(WAIT - 0.04, "whoosh", 0.4), x(at("not") + 0.05, "impact", 0.5), x(at("waitlist"), "click", 0.5), ...keys(u0, u0 + 0.6), x(u0 + 0.62, "coin", 0.4),
    x(ASK, "whoosh", 0.4), x(at("create", 2), "impact", 0.42), ...chug(ASK + 0.1, LOOP, 0.15, 0.2), x(LOOP - 0.08, "whoosh", 0.32),
  ];
  return (
    <>
      <Sequence from={Math.round(VO * 60)} layout="none"><Audio src={staticFile("voiceover/train-game.mp3")} /></Sequence>
      {fx.map((s, i) => <Sequence key={i} from={Math.max(0, Math.round(s.at * 60))} durationInFrames={120} layout="none"><Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} /></Sequence>)}
    </>
  );
}

export function TrainGame({ sound = true }: { sound?: boolean }) {
  const t = useCurrentFrame() / 60;
  const scenes: [React.FC<{ t: number }>, number][] = [[Hook, 0], [Connect, STEPS[0]], [Idea, STEPS[1]], [Play, STEPS[2]], [Weeks, DAYS], [Risebrick, OR], [OneShot, ONE], [Waitlist, WAIT], [Question, ASK]];
  const loud = t < STEPS[0] - 0.05 || t > WAIT - 0.1;
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: `scale(${camera(t).toFixed(4)})` }}>
        {scenes.map(([S, a], i) => { if (S === Weeks && t >= OR) return null; return <Stage key={i} t={t} a={a} b={scenes[i + 1]?.[1] ?? LOOP}><S t={t} /></Stage>; })}
        <Fall t={t} />
        {STEPS.map((s, i) => <StepSlam key={i} t={t} n={i + 1} a={s} />)}
        {t > LOOP - 0.05 && <Stage t={t} a={LOOP} b={99}><Hook t={0} /></Stage>}
        <AbsoluteFill style={{ zIndex: 60 }}><Mascot t={t} /></AbsoluteFill>
        {!loud && <Captions t={t} mascotCorner words={TAKE.filter((w) => !w.sp) as never} start={STEPS[0]} />}
        <Skeptic t={t} />
      </AbsoluteFill>
      <Progress t={t} />
      {sound && <Sound />}
    </AbsoluteFill>
  );
}
