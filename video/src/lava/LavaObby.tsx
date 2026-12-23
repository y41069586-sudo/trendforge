/**
 * "How to make a Roblox game with AI" (9:16, 60 fps, 26.6 s), first post of the new account. Same
 * look as the owner's best performing short (src/guide) with its own story: connect Claude to
 * Roblox Studio (Assistant > Manage MCP Servers, see create.roblox.com docs), type one idea, press
 * Play and climb an obby while the lava keeps rising. Then Risebrick, which is not out yet.
 * The obby is a drawing, not a generated game.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Captions, Cursor, IsoBox, RLogo, Stage, StepSlam, Toggle, pop } from "../guide/Guide";
import { ClaudeIcon, Figure, Slab, Stamp, Strip, Up, card, typedAt } from "../ai/CreateWithAi";
import { BG, BLUE, Burst, Check, GREY, IN, INK, INOUT, LIME, LIME_INK, SANS, WavyGrid, caret, ez, lerp, sp, type } from "../short/kit";
import { episode } from "../two/kit";
import LAYOUT from "./layout.json";
import RAW from "./words.json";

export const LAVA_DURATION = 1596;
const END = LAVA_DURATION / 60;
type W = { w: string; s: number; e: number; sp?: string };
const { VO, WORDS, at: raw, Mascot } = episode({ raw: RAW, layout: LAYOUT, tips: {}, dir: "lava", frames: LAVA_DURATION, keywords: "" });
const at = (w: string, n = 1) => raw(w, n) - 0.05;
const TAKE: W[] = (RAW as W[]).map((w, i) => ({ ...w, ...WORDS[i], w: w.w }));
const EDGE = "#5fae1f";
const LAVA = "#ff6a1f";

const STEPS = [at("Step", 1), at("Step", 2), at("Step", 3)];
const PLAY = at("play") + 0.08;
const RUN = at("run") - 0.32;
const BRO = at("Bro") - 0.1;
const NOCODE = at("No") - 0.05;
const SOON = at("And", 3) - 0.02;
const NOT = at("not");
const JOIN = at("So") - 0.05;
const TELL = at("And", 4) - 0.02;
const LOOP = END - 0.42;

/* ------------------------------------------------------------ hook */

const ROW_A = ["games/5", "thumbs/09", "games/1", "thumbs/05", "games/6", "thumbs/08", "games/2"];
const ROW_B = ["thumbs/03", "games/4", "thumbs/01", "games/9", "thumbs/10", "games/7", "thumbs/07"];

/** every word rises out of its mask exactly when it is spoken */
function Word({ t, w, a, size, color = INK }: { t: number; w: string; a: number; size: number; color?: string }) {
  const k = ez(t, a, a + 0.34, Easing.bezier(0.2, 0.9, 0.2, 1));
  return (
    <span style={{ display: "inline-block", overflow: "hidden", verticalAlign: "bottom", padding: `0 ${size * 0.05}px`, margin: `${-size * 0.05}px ${size * 0.08}px ${-size * 0.05}px ${size * 0.08}px` }}>
      <span style={{ display: "inline-block", ...type(size, color), letterSpacing: "-0.06em", paddingBottom: size * 0.06, transform: `translate3d(0, ${((1 - k) * 105).toFixed(2)}%, 0) rotate(${((1 - k) * 6).toFixed(2)}deg)` }}>{w}</span>
    </span>
  );
}

function Hook({ t }: { t: number }) {
  const mark = ez(t, at("AI") - 0.05, at("AI") + 0.3, Easing.bezier(0.7, 0, 0.2, 1));
  const hit = t > at("AI") ? Math.exp(-(t - at("AI")) * 8) : 0;
  const s0 = at("save");
  const p = pop(t, s0, 240);
  const fill = ez(t, s0 + 0.2, s0 + 0.42);
  return (
    <>
      <Strip t={t} y={930} ids={ROW_A} dir={-1} from={0.3} />
      <Strip t={t} y={1210} ids={ROW_B} dir={1} from={0.45} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 222, textAlign: "center" }}>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="How" a={-0.3} size={116} /><Word t={t} w="to" a={-0.24} size={116} /><Word t={t} w="make" a={at("make")} size={116} /><Word t={t} w="a" a={at("a")} size={116} /></div>
        <div style={{ marginTop: 4 }}><Word t={t} w="Roblox" a={at("Roblox")} size={160} /></div>
        <div><Word t={t} w="game" a={at("game")} size={160} /></div>
        <div style={{ marginTop: 14, transform: `scale(${(1 + 0.07 * hit).toFixed(4)}) rotate(${(-1.5 * hit).toFixed(2)}deg)` }}>
          <Slab k={mark}><Word t={t} w="with" a={at("with")} size={150} color={LIME_INK} /><Word t={t} w="AI" a={at("AI")} size={150} color={LIME_INK} /></Slab>
        </div>
      </div>
      {t > s0 - 0.05 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 970, display: "flex", justifyContent: "center", zIndex: 30 }}>
          <div style={{ ...card, borderRadius: 40, padding: "24px 52px 30px 40px", display: "flex", alignItems: "center", gap: 28, transform: `scale(${lerp(0.3, 1, p).toFixed(4)}) rotate(${lerp(-14, -3, Math.min(1, p)).toFixed(2)}deg)`, opacity: Math.min(1, p * 3) }}>
            <svg width={92} height={112} viewBox="0 0 92 112">
              <defs><clipPath id="bml"><rect x={0} y={112 - 112 * fill} width={92} height={112} /></clipPath></defs>
              <path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill="#dfe2e7" />
              <path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill="#ffc91f" clipPath="url(#bml)" />
            </svg>
            <div style={type(108)}>Save this</div>
          </div>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------ step bar */

function Progress({ t }: { t: number }) {
  if (t < STEPS[0] + 0.12 || t > SOON + 0.3) return null;
  const cur = STEPS.reduce((k, s, i) => (t >= s - 0.05 ? i : k), 0);
  const all = t > at("any");
  const o = ez(t, STEPS[0] + 0.12, STEPS[0] + 0.3) * (1 - ez(t, SOON - 0.1, SOON + 0.2));
  return (
    <div style={{ position: "absolute", top: 172, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 14, opacity: o, zIndex: 80 }}>
      {STEPS.map((s, i) => {
        const done = i < cur || all;
        const active = i === cur && !all;
        const k = active ? pop(t, s, 300) : 1;
        return <div key={i} style={{ width: active ? 220 : 130, height: 78, borderRadius: 14, background: done ? LIME : active ? INK : "#e6e8ec", boxShadow: `inset 0 -7px 0 ${done ? EDGE : active ? "#000" : "#cfd3da"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${lerp(0.7, 1, k)})`, fontFamily: SANS, fontWeight: 850, fontSize: 38, color: done ? LIME_INK : active ? "#fff" : "#9aa0a8", letterSpacing: "-0.03em", paddingBottom: 6, boxSizing: "border-box" }}>{active ? `Step ${i + 1}` : i + 1}</div>;
      })}
    </div>
  );
}

/* ------------------------------------------------------------ 1 connect Claude to Studio */

/** a small green baseplate with one block stands for Studio (no Roblox logo) */
function StudioIcon({ size }: { size: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.235, background: "linear-gradient(#8fd0ff, #d3ecff)", boxShadow: `0 40px 90px rgba(15,20,40,0.22), inset 0 ${-size * 0.047}px 0 #a9cfe8`, overflow: "hidden" }}>
      <svg width={size} height={size} viewBox="0 0 200 200">
        <IsoBox x={100} y={158} w={140} d={140} h={16} c="#5cbd4f" />
        <IsoBox x={100} y={92} w={56} d={56} h={44} c="#ff5a4d" studs={4} />
      </svg>
    </div>
  );
}

function Connect({ t }: { t: number }) {
  const c0 = at("Connect");
  const s1 = at("Claude") + 0.24;
  const s2 = at("Studio") + 0.1;
  const on1 = ez(t, s1, s1 + 0.16);
  const on2 = ez(t, s2, s2 + 0.16);
  const cl = pop(t, STEPS[0] + 0.5, 220);
  const st = pop(t, c0 + 0.1, 220);
  const panel = pop(t, c0 - 0.05, 220);
  const link = ez(t, s2, s2 + 0.22, INOUT);
  const tick = pop(t, s2 + 0.12, 260);
  const row = (name: string, i: number, v: number) => (
    <div key={name} style={{ display: "flex", alignItems: "center", gap: 20, height: 118, padding: "0 28px", borderRadius: 24, background: v > 0.5 ? "#efffdc" : "#f5f6f8", boxShadow: v > 0.5 ? `inset 0 0 0 5px ${LIME}` : undefined }}>
      <div style={{ flex: 1, ...type(46), letterSpacing: "-0.035em", whiteSpace: "nowrap" }}>{name}</div><Toggle on={v} scale={1.3} />
    </div>
  );
  return (
    <>
      <svg width={1080} height={700} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d="M390 480H690" stroke="#dfe3e9" strokeWidth={26} strokeLinecap="round" opacity={Math.min(1, st)} />
        <path d="M390 480H690" stroke={LIME} strokeWidth={26} strokeLinecap="round" strokeDasharray={300} strokeDashoffset={300 * (1 - link)} opacity={link > 0 ? 1 : 0} />
      </svg>
      <div style={{ position: "absolute", left: 90, top: 320, transform: `scale(${lerp(0.3, 1, cl).toFixed(4)}) rotate(${lerp(-22, 0, Math.min(1, cl)).toFixed(2)}deg)`, opacity: Math.min(1, cl * 3) }}><ClaudeIcon size={320} spin={t * 40} /></div>
      <div style={{ position: "absolute", left: 670, top: 320, transform: `scale(${lerp(0.3, 1, st).toFixed(4)}) rotate(${lerp(22, 0, Math.min(1, st)).toFixed(2)}deg)`, opacity: Math.min(1, st * 3) }}><StudioIcon size={320} /></div>
      {tick > 0.01 && <div style={{ position: "absolute", left: 472, top: 412, width: 136, height: 136, borderRadius: 34, background: LIME, boxShadow: `inset 0 -10px 0 ${EDGE}, 0 20px 40px rgba(60,120,20,0.3)`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${tick.toFixed(4)})` }}><svg width={84} height={84} viewBox="0 0 24 24"><path d="M4 13l5.5 5.5L20.5 6" fill="none" stroke={LIME_INK} strokeWidth={4.4} strokeLinecap="round" strokeLinejoin="round" /></svg></div>}
      <div style={{ position: "absolute", left: 60, right: 60, top: 706, borderRadius: 38, ...card, padding: "26px 28px 28px", transform: `translateY(${((1 - Math.min(1, panel)) * 160).toFixed(1)}px)`, opacity: Math.min(1, panel * 2), display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ ...type(38), letterSpacing: "-0.03em", paddingLeft: 8 }}>Studio Assistant <span style={{ color: GREY, fontWeight: 650 }}>Manage MCP Servers</span></div>
        {row("Enable Studio as MCP server", 0, on1)}
        {row("Claude Desktop", 1, on2)}
      </div>
      <Burst t={t} at={s2 + 0.1} x={540} y={480} n={26} />
      <Cursor t={t} path={[[c0 + 0.05, 720, 1130], [s1, 930, 860, true], [s2, 930, 995, true], [s2 + 0.5, 990, 1110]]} />
    </>
  );
}

/* ------------------------------------------------------------ 2 one idea */

const IDEA: [string, number][] = [["An obby ", at("an")], ["where ", at("where")], ["the ", at("the")], ["lava ", at("lava")], ["keeps ", at("keeps")], ["rising", at("rising")]];
const SENT = at("rising") + 0.42;

function Idea({ t }: { t: number }) {
  const box = pop(t, STEPS[1] + 0.12, 220);
  const send = t > SENT;
  const txt = typedAt(IDEA, t);
  const view = pop(t, at("Type") - 0.02, 200);
  const ask = Math.min(1, pop(t, at("Type") + 0.12)) * (1 - ez(t, at("obby") - 0.12, at("obby") + 0.04, IN));
  const lava = ez(t, at("lava"), at("lava") + 0.3);
  const up = ez(t, at("keeps"), at("rising") + 0.55, INOUT);
  const h = 70 * lava + 170 * up;
  const PL = [[40, 292], [260, 232], [480, 172], [700, 112]];
  const hop = ez(t, at("keeps"), at("keeps") + 0.26, INOUT) + ez(t, at("rising"), at("rising") + 0.26, INOUT);
  const px = lerp(40, 260, Math.min(1, hop)) + 220 * Math.max(0, hop - 1) + 110;
  const py = 292 - 60 * hop - 70 * Math.abs(Math.sin(hop * Math.PI));
  const wave = (o: number, y: number) => `M-40 420V${y}` + Array.from({ length: 13 }, (_, i) => `Q${-40 + i * 80 + 20} ${y - 14 * Math.sin(t * 4 + i + o)} ${-40 + i * 80 + 40} ${y}T${-40 + (i + 1) * 80} ${y}`).join("") + "V420Z";
  return (
    <>
      <div style={{ position: "absolute", left: 60, right: 60, top: 300, borderRadius: 34, ...card, padding: "30px 38px", transform: `scale(${lerp(0.7, 1, box)})`, opacity: Math.min(1, box * 2), zIndex: 20 }}>
        <div style={{ fontFamily: SANS, fontSize: 32, fontWeight: 700, color: GREY, marginBottom: 12 }}>Ask Claude</div>
        <div style={{ ...type(74), fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.14, height: 172, width: 790 }}>
          {txt || <span style={{ color: "#b4b9c1" }}>Your game idea</span>}{!send && caret(t) && <span style={{ color: BLUE }}>|</span>}
        </div>
        <div style={{ position: "absolute", right: 28, bottom: 28, width: 96, height: 96, borderRadius: 26, background: send ? LIME : INK, boxShadow: `inset 0 -8px 0 ${send ? EDGE : "#000"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${send && t < SENT + 0.14 ? 0.84 : 1})` }}><Up size={50} color={send ? LIME_INK : "#fff"} /></div>
      </div>
      {/* the idea as a picture: platforms at "obby", lava at "lava", and it climbs while he says so */}
      <div style={{ position: "absolute", left: 60, top: 640, width: 960, height: 470, borderRadius: 34, overflow: "hidden", transform: `translateY(${((1 - Math.min(1, view)) * 120).toFixed(1)}px) scale(${lerp(0.8, 1, view).toFixed(4)})`, opacity: Math.min(1, view * 2), boxShadow: "0 40px 90px rgba(15,20,40,0.2)", background: "linear-gradient(#69bbff, #d5eeff)" }}>
        <svg width={960} height={470} viewBox="0 0 960 470">
          {[[120, 70, 1], [620, 46, 0.8]].map(([x, y, s], i) => <g key={i} transform={`translate(${x + 10 * Math.sin(t + i)} ${y}) scale(${s})`} fill="#fff" opacity={0.9}><rect x={0} y={20} width={150} height={44} rx={22} /><rect x={36} y={0} width={80} height={60} rx={30} /></g>)}
          {ask > 0.01 && <text x={480} y={330} textAnchor="middle" fontFamily="Geist" fontWeight={900} fontSize={300} fill="#fff" opacity={ask} transform={`translate(480 235) scale(${(ask * (1 + 0.04 * Math.sin(t * 6))).toFixed(4)}) rotate(${(5 * Math.sin(t * 3)).toFixed(2)}) translate(-480 -235)`}>?</text>}
          {PL.map(([x, y], i) => {
            const k = Math.max(0, pop(t, at("obby") + 0.04 + i * 0.07, 260));
            return <g key={i} transform={`translate(${x + 110} ${y + 60}) scale(${k.toFixed(4)})`}><rect x={-92} y={0} width={184} height={46} rx={8} fill={["#ffcf3f", "#59b7ff", "#a66bff", LIME][i]} /><rect x={-92} y={32} width={184} height={14} rx={7} fill="rgba(0,0,0,0.18)" />{[-60, -20, 20, 60].map((s) => <rect key={s} x={s - 13} y={-9} width={26} height={10} rx={3} fill={["#ffcf3f", "#59b7ff", "#a66bff", LIME][i]} />)}</g>;
          })}
          <g transform={`translate(${px.toFixed(1)} ${(py + 51).toFixed(1)}) scale(${Math.max(0, pop(t, at("obby") + 0.3)).toFixed(4)})`}>
            <rect x={-20} y={-34} width={18} height={34} rx={3} fill="#26304d" /><rect x={2} y={-34} width={18} height={34} rx={3} fill="#26304d" />
            <rect x={-22} y={-78} width={44} height={46} rx={5} fill="#2f7bff" /><rect x={-38} y={-78 - (hop % 1 > 0.05 ? 26 : 0)} width={14} height={42} rx={5} fill="#ffcf3f" /><rect x={24} y={-78 - (hop % 1 > 0.05 ? 26 : 0)} width={14} height={42} rx={5} fill="#ffcf3f" />
            <rect x={-20} y={-116} width={40} height={36} rx={7} fill="#ffcf3f" /><rect x={-22} y={-122} width={44} height={14} rx={6} fill="#8a4a26" /><rect x={-4} y={-104} width={6} height={9} fill={INK} /><rect x={9} y={-104} width={6} height={9} fill={INK} />
          </g>
          {h > 1 && <g transform="translate(0 50)"><path d={wave(0, 420 - h - 14)} fill="#ffb020" /><path d={wave(1.4, 420 - h)} fill={LAVA} /><path d={wave(2.6, 420 - h + 34)} fill="#e8480f" /></g>}
        </svg>
      </div>
      <Burst t={t} at={SENT + 0.02} x={920} y={520} n={14} />
    </>
  );
}

/* ------------------------------------------------------------ 3 press play: the obby */

const N = 11;
const RAD = 150;
const RISE = 50;
const COLORS = ["#ffcf3f", "#59b7ff", "#a66bff", "#ff7ab8", "#4fd18b"];
const spot = (i: number) => ({ x: Math.cos(i * 0.92 + 0.9) * RAD, y: Math.sin(i * 0.92 + 0.9) * RAD * 0.5 - i * RISE });

/** platforms wind upwards, the player jumps from one to the next and the lava follows */
function Game({ t }: { t: number }) {
  const b0 = STEPS[2] + 0.3;
  const base = sp(t, b0, { damping: 16, stiffness: 180 });
  const JUMP = 0.42;
  const prog = Math.max(0, Math.min(N - 1, (t - RUN) / JUMP));
  const i0 = Math.floor(prog);
  const u = INOUT(Math.min(1, (prog - i0) / 0.8));
  const A = spot(i0);
  const Z = spot(Math.min(N - 1, i0 + 1));
  const done = prog >= N - 1;
  const px = lerp(A.x, Z.x, u);
  const py = lerp(A.y, Z.y, u) - (done ? 22 * Math.abs(Math.sin((t - RUN) * 7)) : 62 * Math.sin(u * Math.PI));
  const rise = Math.max(0, t - PLAY - 0.1);
  const h = 8 + Math.min(N - 2.6, Math.max(0, (rise / JUMP) * 0.93 - 1.1)) * RISE * ez(t, PLAY, PLAY + 0.6);
  const cam = 26 * ez(t, RUN, RUN + 3);
  const plat = (i: number) => {
    const s = spot(i);
    const k = sp(t, b0 + 0.12 + i * 0.05, { damping: 13, stiffness: 230 });
    if (k <= 0.001 || i * RISE < h - 30) return null;
    const warn = i * RISE < h + 46 ? 0.35 + 0.3 * Math.sin(t * 22) : 0;
    const land = i === i0 && t > RUN ? 10 * Math.exp(-(prog - i0) * 7) : 0;
    const last = i === N - 1;
    return (
      <g key={i} opacity={Math.min(1, k * 3)} transform={`translate(${s.x.toFixed(1)} ${(s.y + (1 - Math.min(1, k)) * -240 + land).toFixed(1)})`}>
        <IsoBox x={0} y={34} w={last ? 150 : 124} d={last ? 150 : 124} h={26} c={last ? LIME : COLORS[i % COLORS.length]} studs={last ? 0 : 4} glow={warn} />
        {last && <g><rect x={38} y={-108} width={8} height={104} rx={3} fill="#c9ced6" /><path d={`M46-106q28 ${(8 * Math.sin(t * 6)).toFixed(1)} 58 0v40q-30 ${(8 * Math.sin(t * 6 + 1)).toFixed(1)}-58 0z`} fill="#ff3b4e" /></g>}
      </g>
    );
  };
  const ids = Array.from({ length: N }, (_, i) => i);
  const top = 118 - h;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <g transform={`translate(600 ${1012 + cam}) scale(1.06)`}>
        <g opacity={Math.min(1, base * 2)} transform={`scale(${lerp(0.6, 1, base).toFixed(4)})`}>
          <IsoBox x={0} y={140} w={560} d={560} h={34} c="#5b5563" />
          <IsoBox x={0} y={top} w={500} d={500} h={h} c={LAVA} glow={0.1 + 0.08 * Math.sin(t * 5)} />
          {/* sides: glowing waves on top, darker towards the bottom */}
          <defs>
            <linearGradient id="deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff8a1f" stopOpacity={0} /><stop offset="1" stopColor="#8f1408" stopOpacity={0.85} /></linearGradient>
            <clipPath id="walls"><path d={`M-250 ${top - 125}L0 ${top}L250 ${top - 125}V${top - 125 + h}L0 ${top + h}L-250 ${top - 125 + h}Z`} /></clipPath>
          </defs>
          <g clipPath="url(#walls)">
            <path d={`M-250 ${top - 125}L0 ${top}L250 ${top - 125}V${top - 125 + h}L0 ${top + h}L-250 ${top - 125 + h}Z`} fill="url(#deep)" />
            {[[74, "#ff7d1c", 0], [40, "#ff9f2a", 1.9], [15, "#ffd23f", 3.7]].map(([d, c, o]) => (
              <path key={c as string} fill={c as string} d={`M-250 ${top - 150}L0 ${top - 25}L250 ${top - 150}` + Array.from({ length: 51 }, (_, i) => { const x = 250 - i * 10; return `L${x} ${(top - Math.abs(x) * 0.5 + (d as number) * (0.75 + 0.42 * Math.sin(x * 0.042 + t * 2.6 + (o as number)) + 0.2 * Math.sin(x * 0.11 - t * 3.4))).toFixed(1)}`; }).join("") + "Z"} />
            ))}
          </g>
          {/* bright cracks and bubbles drift on the surface */}
          <g transform={`translate(0 ${top - 125})`}>
            {ids.map((i) => {
              const q = (t * 0.7 + i * 0.37) % 1;
              const a = i * 2.4;
              const r = 40 + ((i * 53) % 150);
              return <ellipse key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r * 0.5} rx={24 * Math.sin(q * Math.PI)} ry={12 * Math.sin(q * Math.PI)} fill={i % 2 ? "#ffc23a" : "#ff8f2e"} />;
            })}
          </g>
        </g>
        {ids.filter((i) => spot(i).y + i * RISE < 0).map(plat)}
        {ids.filter((i) => spot(i).y + i * RISE >= 0).map(plat)}
        {t > b0 + 0.35 && <Figure x={px} y={py - 4 - (1 - Math.min(1, sp(t, b0 + 0.35, { damping: 13, stiffness: 200 }))) * 300} s={0.86} shirt="#2f7bff" pants="#26304d" skin="#ffcf3f" hair="#8a4a26" walk={done ? 0 : prog * Math.PI * 2} />}
      </g>
    </svg>
  );
}

function Skeptic({ t }: { t: number }) {
  const list = TAKE.filter((w) => w.sp);
  const out = ez(t, NOCODE - 0.05, NOCODE + 0.18, IN);
  if (t < BRO || out >= 1) return null;
  const p = sp(t, BRO, { damping: 14, stiffness: 220 });
  return (
    <div style={{ position: "absolute", right: 50, top: 1196, width: 640, display: "flex", gap: 18, alignItems: "flex-end", flexDirection: "row-reverse", transform: `translate3d(${((1 - p) * 500 + out * 300).toFixed(1)}px, 0, 0) scale(${lerp(0.7, 1, p).toFixed(4)})`, transformOrigin: "100% 100%", opacity: Math.min(1, p * 2) * (1 - out), zIndex: 90 }}>
      <svg width={110} height={110} viewBox="0 0 40 40" style={{ flexShrink: 0 }}>
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#ffcf3f" /><rect x="10" y="13" width="6" height="7" rx="1.5" fill={INK} /><rect x="24" y="13" width="6" height="7" rx="1.5" fill={INK} />
        <path d="M12 29 Q20 25 28 29" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <rect x="8" y="9" width="10" height="2.4" rx="1.2" fill={INK} transform="rotate(-12 13 10)" /><rect x="22" y="9" width="10" height="2.4" rx="1.2" fill={INK} transform="rotate(12 27 10)" />
      </svg>
      <div style={{ ...card, borderRadius: "34px 34px 8px 34px", padding: "26px 32px", ...type(66), lineHeight: 1.1, letterSpacing: "-0.045em" }}>{list.map((w, i) => <span key={i} style={{ opacity: t >= w.s - 0.05 ? 1 : 0.18 }}>{w.w} </span>)}</div>
    </div>
  );
}

function Run({ t }: { t: number }) {
  const b = pop(t, STEPS[2] + 0.62, 240);
  const down = t > PLAY && t < PLAY + 0.14;
  const gone = ez(t, PLAY + 0.16, PLAY + 0.36, IN);
  return (
    <>
      <Game t={t} />
      {b > 0.01 && gone < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", zIndex: 20 }}>
          <div style={{ width: 420, height: 176, borderRadius: 44, background: LIME, boxShadow: `inset 0 ${down ? -6 : -18}px 0 ${EDGE}, 0 40px 80px rgba(15,20,40,0.35)`, display: "flex", alignItems: "center", justifyContent: "center", gap: 26, paddingBottom: down ? 0 : 14, boxSizing: "border-box", transform: `translateY(${down ? 12 : 0}px) scale(${(b * lerp(1, 0.3, gone)).toFixed(4)})`, opacity: 1 - gone }}>
            <svg width={76} height={86} viewBox="0 0 76 86"><path d="M8 8v70l60-35z" fill={LIME_INK} stroke={LIME_INK} strokeWidth={12} strokeLinejoin="round" /></svg><span style={type(112, LIME_INK)}>Play</span>
          </div>
        </div>
      )}
      <Cursor t={t} path={[[STEPS[2] + 0.6, 860, 1120], [PLAY, 640, 770, true], [PLAY + 0.4, 900, 1080]]} />
    </>
  );
}

/* ------------------------------------------------------------ Risebrick, not out yet */

const PARTS: [string, string, React.ReactNode][] = [
  ["Map", "build", <><path d="M4 30 24 40 44 30 24 20z" fill="#4fbf5a" /><path d="M4 30v6l20 10V40z" fill="#36913f" /><path d="M44 30v6L24 46V40z" fill="#3fa54a" /><path d="M16 20l8 4 8-4-8-4z" fill="#ff8a7d" /><path d="M16 20v8l8 4v-8z" fill="#d9483b" /><path d="M32 20v8l-8 4v-8z" fill="#ef5b4d" /></>],
  ["Scripts", "the", <><rect x={4} y={8} width={40} height={34} rx={6} fill="#17181c" /><path d="M14 19l6 6-6 6M25 32h10" stroke={LIME} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></>],
  ["Enemies", "whole", <><rect x={8} y={8} width={32} height={34} rx={7} fill="#8fcf7e" /><rect x={14} y={19} width={7} height={8} fill="#ff2a1a" /><rect x={27} y={19} width={7} height={8} fill="#ff2a1a" /><path d="M14 33h20l-3 5-3-4-4 4-4-4-3 4z" fill="#3b0d14" /></>],
  ["Shop", "game", <><path d="M8 20h32v22H8z" fill="#fff" stroke="#d6dae2" strokeWidth={2} /><path d="M5 10h38l3 12H2z" fill="#ff5a4d" /><path d="M14 10h7v12h-8zM28 10h7l1 12h-8z" fill="#fff" /><rect x={18} y={28} width={12} height={14} fill="#59b7ff" /></>],
];

const nth = (w: string) => (w === "the" || w === "game" ? 2 : 1);

function Soon({ t }: { t: number }) {
  const r = at("Risebrick");
  const name = pop(t, r + 0.05, 220);
  const stamp = pop(t, NOT, 300);
  return (
    <>
      <div style={{ position: "absolute", left: 380, top: 250 }}><RLogo t={t} from={SOON + 0.15} size={320} /></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 590, textAlign: "center", ...type(150), transform: `scale(${lerp(0.6, 1, name).toFixed(4)})`, opacity: Math.min(1, name * 2) }}>Risebrick</div>
      {PARTS.map(([label, w, icon], i) => {
        const a = at(w, nth(w));
        const p = pop(t, a, 260);
        return (
          <div key={label} style={{ position: "absolute", left: i % 2 ? 555 : 85, top: 800 + Math.floor(i / 2) * 172, width: 440, height: 150, borderRadius: 34, ...card, display: "flex", alignItems: "center", gap: 20, padding: "0 28px", boxSizing: "border-box", transform: `scale(${lerp(0.5, 1, p).toFixed(4)}) rotate(${lerp(i % 2 ? 8 : -8, 0, Math.min(1, p)).toFixed(2)}deg)`, opacity: Math.min(1, p * 2) }}>
            <svg width={92} height={92} viewBox="0 0 48 48">{icon}</svg><div style={{ ...type(62), letterSpacing: "-0.045em" }}>{label}</div>
          </div>
        );
      })}
      {stamp > 0.01 && <div style={{ position: "absolute", left: 0, right: 0, top: 830, display: "flex", justifyContent: "center", zIndex: 30 }}><Stamp k={stamp} size={138}>NOT OUT YET</Stamp></div>}
    </>
  );
}

function Waitlist({ t }: { t: number }) {
  const win = sp(t, JOIN, { damping: 16, stiffness: 170 });
  const mail = typedAt([["you@mail.com", at("join") - 0.02]], (t - at("join")) * 0.7 + at("join"));
  const ok = at("waitlist") + 0.3;
  const okp = pop(t, ok, 260);
  const big = pop(t, at("risebrickcom"), 240);
  const done = okp > 0.02;
  return (
    <>
      <div style={{ position: "absolute", left: 60, right: 60, top: 190, height: 930, borderRadius: 38, overflow: "hidden", ...card, transform: `translateY(${((1 - win) * 500).toFixed(1)}px) scale(${lerp(0.85, 1, win).toFixed(4)})`, opacity: Math.min(1, win * 2), textAlign: "center" }}>
        <div style={{ height: 118, background: "#eef0f4", display: "flex", alignItems: "center", gap: 14, padding: "0 32px" }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => <div key={c} style={{ width: 22, height: 22, borderRadius: 11, background: c }} />)}
          <div style={{ flex: 1, marginLeft: 18, height: 76, borderRadius: 22, background: "#fff", display: "flex", alignItems: "center", padding: "0 28px", ...type(48), letterSpacing: "-0.035em" }}>risebrick.com</div>
        </div>
        <div style={{ marginTop: 70, ...type(112) }}>Join the<br /><Slab k={ez(t, at("waitlist") - 0.05, at("waitlist") + 0.25)} style={{ marginTop: 12 }}><span style={type(140, LIME_INK)}>waitlist</span></Slab></div>
        <div style={{ margin: "60px 44px 0", height: 132, borderRadius: 32, background: done ? "#efffdc" : "#f5f6f8", boxShadow: `inset 0 0 0 4px ${done ? LIME : "#e3e6eb"}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px 0 36px", ...type(52), letterSpacing: "-0.035em" }}>
          {done ? <span style={{ display: "flex", alignItems: "center", gap: 20, margin: "0 auto", transform: `scale(${lerp(0.6, 1, okp).toFixed(4)})` }}><Check size={64} /> You&apos;re on the list</span> : <><span>{mail || <span style={{ color: "#a7acb4" }}>Your email</span>}{caret(t) && <span style={{ color: BLUE }}>|</span>}</span><span style={{ padding: "14px 34px 24px", borderRadius: 24, background: LIME, boxShadow: `inset 0 -10px 0 ${EDGE}`, color: LIME_INK }}>Join</span></>}
        </div>
        <div style={{ marginTop: 44, transform: `scale(${lerp(0.8, 1, big).toFixed(4)})`, opacity: Math.min(1, big * 2), ...type(104) }}>risebrick.com</div>
        <div style={{ marginTop: 20, fontFamily: SANS, fontSize: 27, fontWeight: 600, color: GREY }}>Risebrick is 18+. Not affiliated with Roblox or Anthropic.</div>
      </div>
      <Burst t={t} at={ok} x={540} y={600} n={24} />
      <Cursor t={t} path={[[at("join"), 720, 1100], [ok, 900, 795, true], [ok + 0.4, 970, 960]]} />
    </>
  );
}

/* ------------------------------------------------------------ question */

const NEXT = ["A shark with legs", "Toilet rocket race", "Haunted school"];
function Question({ t }: { t: number }) {
  const w0 = at("what");
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 216, textAlign: "center" }}>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="What" a={w0 - 0.3} size={128} /><Word t={t} w="should" a={at("should") - 0.14} size={128} /><Word t={t} w="I" a={at("I", 2)} size={128} /></div>
        <div style={{ marginTop: 10 }}><Slab k={ez(t, at("build", 2), at("build", 2) + 0.28)}><Word t={t} w="build" a={at("build", 2)} size={160} color={LIME_INK} /><Word t={t} w="next?" a={at("next")} size={160} color={LIME_INK} /></Slab></div>
      </div>
      {NEXT.map((s, i) => {
        const p = pop(t, TELL + 0.16 + i * 0.22, 240);
        return (
          <div key={s} style={{ position: "absolute", left: 110, right: 110, top: 620 + i * 172, height: 146, borderRadius: 38, ...card, display: "flex", alignItems: "center", gap: 26, padding: "0 34px", transform: `translateX(${((1 - Math.min(1, p)) * (i % 2 ? 300 : -300)).toFixed(1)}px) scale(${lerp(0.7, 1, p).toFixed(4)})`, opacity: Math.min(1, p * 2) }}>
            <div style={{ width: 86, height: 86, borderRadius: 26, background: ["#59b7ff", "#ffcf3f", "#a66bff"][i], position: "relative", flex: "none" }}><div style={{ position: "absolute", left: 22, top: 30, width: 13, height: 17, borderRadius: 4, background: INK }} /><div style={{ position: "absolute", right: 22, top: 30, width: 13, height: 17, borderRadius: 4, background: INK }} /><div style={{ position: "absolute", left: 27, top: 56, width: 32, height: 9, borderRadius: 5, background: INK }} /></div>
            <div style={{ flex: 1, ...type(60), letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>{s}</div>
          </div>
        );
      })}
    </>
  );
}

/* ------------------------------------------------------------ camera, sound, main */

function camera(t: number) {
  let s = 1 + 0.01 * Math.sin(t * 0.5);
  for (const p of [...STEPS, at("AI"), at("Studio") + 0.1, PLAY, at("Risebrick"), NOT, TELL]) {
    const k = t - p + 0.08;
    if (k > 0 && k < 1.2) s += 0.022 * (k / 0.12) * Math.exp(1 - k / 0.12);
  }
  return s;
}

function Sound() {
  const keys = (a: number, b: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / 0.085)) }, (_, i) => ({ at: a + i * 0.085, file: `key-${(i % 4) + 1}`, volume: 0.24 }));
  const fx = [
    { at: 0.24, file: "whoosh", volume: 0.4 }, { at: at("AI") - 0.02, file: "impact", volume: 0.5 },
    { at: at("save") - 0.06, file: "whoosh", volume: 0.3 }, { at: at("save") + 0.2, file: "coin", volume: 0.4 },
    ...STEPS.flatMap((s) => [{ at: s - 0.08, file: "whoosh", volume: 0.42 }, { at: s, file: "impact", volume: 0.3 }]),
    { at: at("Claude") + 0.24, file: "click", volume: 0.7 }, { at: at("Studio") + 0.1, file: "click", volume: 0.75 }, { at: at("Studio") + 0.18, file: "coin", volume: 0.42 },
    ...keys(at("an"), SENT - 0.1), { at: SENT, file: "click", volume: 0.7 },
    ...Array.from({ length: 11 }, (_, i) => ({ at: STEPS[2] + 0.44 + i * 0.05, file: "tick", volume: 0.2 })),
    { at: PLAY, file: "click", volume: 0.85 }, { at: PLAY + 0.08, file: "impact", volume: 0.42 },
    ...Array.from({ length: 10 }, (_, i) => ({ at: RUN + (i + 0.85) * 0.42, file: "tick", volume: 0.42 })), { at: RUN + 10 * 0.42, file: "coin", volume: 0.5 },
    { at: BRO, file: "whoosh", volume: 0.3 },
    { at: SOON - 0.05, file: "whoosh", volume: 0.42 }, { at: at("Risebrick"), file: "impact", volume: 0.36 },
    ...PARTS.map(([, w]) => ({ at: at(w, nth(w)), file: "tick", volume: 0.5 })),
    { at: NOT, file: "impact", volume: 0.5 }, { at: JOIN, file: "whoosh", volume: 0.38 }, ...keys(at("join"), at("waitlist")), { at: at("waitlist") + 0.3, file: "click", volume: 0.6 }, { at: at("waitlist") + 0.35, file: "coin", volume: 0.42 },
    { at: TELL, file: "whoosh", volume: 0.4 }, ...NEXT.map((_, i) => ({ at: TELL + 0.16 + i * 0.22, file: "tick", volume: 0.45 })), { at: at("next"), file: "impact", volume: 0.4 },
    { at: LOOP - 0.08, file: "whoosh", volume: 0.32 },
  ];
  return (
    <>
      <Sequence from={Math.round(VO * 60)} layout="none"><Audio src={staticFile("voiceover/lava-obby.mp3")} /></Sequence>
      {fx.map((s, i) => <Sequence key={i} from={Math.max(0, Math.round(s.at * 60))} durationInFrames={120} layout="none"><Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} /></Sequence>)}
    </>
  );
}

export function LavaObby({ sound = true }: { sound?: boolean }) {
  const t = useCurrentFrame() / 60;
  const scenes: [React.FC<{ t: number }>, number][] = [[Hook, 0], [Connect, STEPS[0]], [Idea, STEPS[1]], [Run, STEPS[2]], [Soon, SOON], [Waitlist, JOIN], [Question, TELL]];
  const loud = t < STEPS[0] - 0.05 || (t > BRO - 0.1 && t < NOCODE + 0.12) || (t > at("Risebrick") && t < at("will") - 0.05) || t > NOT - 0.05;
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: `scale(${camera(t).toFixed(4)})` }}>
        {scenes.map(([S, a], i) => <Stage key={i} t={t} a={a} b={scenes[i + 1]?.[1] ?? LOOP}><S t={t} /></Stage>)}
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
