/**
 * "How to make Roblox games with Claude" (9:16, 60 fps, 34.5 s). Title and example come from a look
 * at what people search for (24.12.2026, YouTube search and TikTok discover pages): "how to make roblox
 * games" + "AI" / "Claude" gets far more views than "horror game"; "steal" games are among the most
 * played on Roblox. Look of the owner's best performing short (src/guide). The dragon game is a drawing,
 * not a generated game.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Captions, Cursor, RLogo, Stage, StepSlam, pop } from "../guide/Guide";
import { ClaudeIcon, Slab, Stamp, Up, card, typedAt } from "../ai/CreateWithAi";
import { Row, Word } from "../horror/HorrorGame";
import { StudioClicks, type Clicks } from "../lava/LavaObby";
import { BG, BLUE, Burst, Check, GREY, IN, INK, INOUT, LIME, LIME_INK, SANS, WavyGrid, caret, ez, lerp, sp, type } from "../short/kit";
import { episode } from "../two/kit";
import LAYOUT from "./layout.json";
import RAW from "./words.json";

export const STEAL_DURATION = 2070;
const END = STEAL_DURATION / 60;
type W = { w: string; s: number; e: number; sp?: string };
const { VO, WORDS, at: raw, Mascot } = episode({ raw: RAW, layout: LAYOUT, tips: {}, dir: "steal", frames: STEAL_DURATION, keywords: "" });
const at = (w: string, n = 1) => raw(w, n) - 0.05;
const TAKE: W[] = (RAW as W[]).map((w, i) => ({ ...w, ...WORDS[i], w: w.w }));
const EDGE = "#5fae1f";
const RED = "#ff3b4e";
const OUTEASE = Easing.bezier(0.2, 0.9, 0.2, 1);

const STEPS = [at("Step", 1), at("Step", 2), at("Step", 3)];
const STUDIO = at("Open") - 0.05;
const RISE = at("Or") - 0.04;
const PLAY = at("play") + 0.12;
const HEY = at("Hey") - 0.05;
const TRIP = at("back") + 0.05;
const SOON = at("Risebrick", 2) - 0.12;
const JOIN = at("Join", 2) - 0.05;
const ASK = at("So") - 0.05;
const LOOP = END - 0.3;
const CLICKS: Clicks = { start: STUDIO, icon: at("this", 2), open: at("icon") + 0.2, dots: at("dots") + 0.1, hint: at("dots") + 0.3, name: at("Manage"), manage: at("Servers") + 0.1, s1: at("switch") + 0.1, s2: at("Claude", 3) + 0.08, done: at("Claude", 3) + 0.3 };

/* ------------------------------------------------------------ thief, owner and dragon (feet at 0,0) */

export const THIEF = { shirt: "#2f7bff", pants: "#26304d", hair: "#8a4a26" };
export const OWNER = { shirt: "#e5394b", pants: "#3a2430", hair: "#2a2320" };
type Mood = "happy" | "angry" | "asleep" | "wow";

/** blocky player, about 150 high; swing = running phase, dir = where he looks (-1 left, 0 camera, 1 right) */
export function Guy({ look, dir = 0, swing = 0, amp = 0, arms, mood = "happy" }: { look: typeof THIEF; dir?: number; swing?: number; amp?: number; arms: "up" | "swing" | "reach" | "down"; mood?: Mood }) {
  const s = Math.sin(swing) * amp;
  const bob = -Math.abs(Math.cos(swing)) * 9 * amp;
  const arm = (k: number) => (arms === "up" ? 180 - k * 9 : arms === "reach" ? (dir === 0 ? 180 - k * (26 + 9 * s) : -dir * (86 + 12 * s * k)) : arms === "swing" ? 42 * s * k : k * -5);
  const leg = (k: number) => (dir === 0 ? <rect x={k < 0 ? -21 : 1} y={-46 - Math.max(0, k * s) * 16} width={20} height={46} rx={4} fill={look.pants} /> : <g transform={`translate(${k * 5} -44) rotate(${(-38 * s * k).toFixed(1)})`}><rect x={-10} y={0} width={20} height={45} rx={4} fill={look.pants} style={k < 0 ? { filter: "brightness(0.75)" } : undefined} /></g>);
  const ex = dir * 9;
  return (
    <g transform={`translate(0 ${bob.toFixed(1)}) rotate(${(dir * 8 * amp).toFixed(1)})`}>
      {leg(-1)}{leg(1)}
      {[-1, 1].map((k) => <g key={k} transform={`translate(${k * 32} -88) rotate(${arm(k).toFixed(1)})`}><rect x={-9} y={-6} width={18} height={52} rx={5} fill={look.shirt} style={{ filter: "brightness(0.86)" }} /><rect x={-9} y={34} width={18} height={14} rx={5} fill="#ffcf3f" /></g>)}
      <rect x={-23} y={-96} width={46} height={52} rx={5} fill={look.shirt} />
      <rect x={-23} y={-138} width={46} height={43} rx={8} fill="#ffcf3f" />
      <path d="M-27 -122v-16a10 10 0 0 1 10-10h34a10 10 0 0 1 10 10v16l-8-7h-38z" fill={look.hair} />
      {mood === "asleep" ? [-1, 1].map((k) => <path key={k} d={`M${ex + k * 10 - 6} -117q6 6 12 0`} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />) : [-1, 1].map((k) => <rect key={k} x={ex + k * 10 - 3.5} y={-122} width={7} height={mood === "wow" ? 13 : 11} rx={3} fill={INK} />)}
      {mood === "angry" && [-1, 1].map((k) => <path key={k} d={`M${ex + k * 4} -121l${k * 14} -8`} stroke={INK} strokeWidth={5} strokeLinecap="round" />)}
      {mood === "happy" && <path d={`M${ex - 8} -106q8 9 16 0`} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />}
      {mood === "angry" && <path d={`M${ex - 9} -100q9 -12 18 0z`} fill="#6b1420" stroke={INK} strokeWidth={3} strokeLinejoin="round" />}
      {mood === "wow" && <ellipse cx={ex} cy={-103} rx={6} ry={6} fill="#6b1420" />}
      {mood === "asleep" && <ellipse cx={ex} cy={-104} rx={4} ry={3} fill="#6b1420" />}
    </g>
  );
}

/** the little dragon, about 130 wide and 110 high, sits on 0,0 */
function Dragon({ t, flap = 1, asleep = false }: { t: number; flap?: number; asleep?: boolean }) {
  const f = Math.sin(t * 17) * flap;
  const wink = Math.sin(t * 2.1) > 0.97;
  return (
    <g transform={`translate(0 ${(3 * Math.sin(t * 8.5) * flap).toFixed(1)})`}>
      {[-1, 1].map((k) => <g key={k} transform={`translate(${k * 24} -46) scale(${k} 1) rotate(${(-12 - 30 * f).toFixed(1)})`}><path d="M0 0 22-38 62-44 54-22 66-8 44-4 40 12 20 6z" fill="#ff9a2e" stroke="#d9720f" strokeWidth={4} strokeLinejoin="round" /></g>)}
      <path d={`M20 -8q34 ${(6 * f).toFixed(1)} 40 -20l-9-2 14-12 6 17-7-1q-6 32-44 28z`} fill="#7a45e6" />
      <rect x={-30} y={-54} width={60} height={54} rx={16} fill="#8d5bff" /><rect x={-17} y={-40} width={34} height={38} rx={12} fill="#ffe08a" />
      {[-30, -20, -10].map((y) => <rect key={y} x={-15} y={y} width={30} height={3} fill="#eec25c" />)}
      {[-1, 1].map((k) => <rect key={k} x={k * 20 - 11} y={-12} width={22} height={13} rx={6} fill="#7a45e6" />)}
      <g transform={`rotate(${(3 * Math.sin(t * 4)).toFixed(1)} 0 -54)`}>
        {[-1, 1].map((k) => <path key={k} d={`M${k * 18} -100l${k * 13} -24 ${k * 5} 28z`} fill="#fff3d6" stroke="#e3cf9f" strokeWidth={3} strokeLinejoin="round" />)}
        <path d="M-7 -104 0 -122 7 -104z" fill="#ff9a2e" />
        <rect x={-37} y={-106} width={74} height={56} rx={18} fill="#8d5bff" /><rect x={-24} y={-74} width={48} height={26} rx={12} fill="#a883ff" />
        {[-1, 1].map((k) => (asleep || wink ? <path key={k} d={`M${k * 19 - 8} -84q8 7 16 0`} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" /> : <g key={k}><circle cx={k * 19} cy={-85} r={12} fill="#fff" /><circle cx={k * 18} cy={-84} r={7} fill={INK} /><circle cx={k * 18 + 3} cy={-87} r={2.5} fill="#fff" /></g>))}
        {[-1, 1].map((k) => <circle key={k} cx={k * 8} cy={-67} r={2.6} fill="#5a2fb8" />)}
        <path d="M-10 -58q10 8 20 0" stroke="#5a2fb8" strokeWidth={4} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
}

/* ------------------------------------------------------------ hook */

const ROW_A = ["games/1", "thumbs/08", "games/3", "games/6", "thumbs/00", "games/7", "games/0"];
const ROW_B = ["thumbs/09", "games/8", "games/2", "thumbs/07", "games/4", "thumbs/06", "games/5"];

/** the theft runs through the picture once, behind the mascot */
function Runners({ t, from, to }: { t: number; from: number; to: number }) {
  if (t < from || t > to) return null;
  const x = lerp(-240, 1700, (t - from) / (to - from));
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", zIndex: 25 }}>
      {[x, x - 470].map((q, i) => (
        <g key={i} transform={`translate(${q.toFixed(1)} 1420) scale(2.25)`}>
          <ellipse cx={0} cy={2} rx={42} ry={8} fill="rgba(10,20,30,0.25)" />
          {[0, 1, 2].map((k) => { const u = (t * 3.2 + k / 3) % 1; return <circle key={k} cx={-34 - 60 * u} cy={-6 - 16 * u} r={11 * (1 - u)} fill="#dfe3ea" />; })}
          <Guy look={i ? OWNER : THIEF} dir={1} swing={t * 21 + i} amp={1} arms={i ? "reach" : "up"} mood={i ? "angry" : "happy"} />
          {!i && <g transform={`translate(8 ${-150 - 6 * Math.abs(Math.cos(t * 21))}) rotate(8)`}><Dragon t={t} /></g>}
        </g>
      ))}
    </svg>
  );
}

function Hook({ t }: { t: number }) {
  const a = at("Claude");
  const hit = t > a ? Math.exp(-(t - a) * 8) : 0;
  const n0 = at("No");
  const n = pop(t, n0, 240);
  const cross = ez(t, at("coding") + 0.02, at("coding") + 0.26, INOUT);
  const s0 = at("Save");
  const p = pop(t, s0, 240);
  const fill = ez(t, s0 + 0.18, s0 + 0.4);
  return (
    <>
      <Row t={t} y={812} ids={ROW_A} dir={-1} />
      <Row t={t} y={1096} ids={ROW_B} dir={1} />
      <Runners t={t} from={0.42} to={2.5} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 206, textAlign: "center" }}>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="How" a={-0.3} size={150} /><Word t={t} w="to" a={-0.24} size={150} /><Word t={t} w="make" a={at("make")} size={150} /></div>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="Roblox" a={at("Roblox")} size={143} /><Word t={t} w="games" a={at("games")} size={143} /></div>
        <div style={{ marginTop: 14, whiteSpace: "nowrap", transform: `scale(${(1 + 0.07 * hit).toFixed(4)}) rotate(${(-1.5 * hit).toFixed(2)}deg)` }}>
          <Slab><Word t={t} w="with" a={at("with")} size={152} color={LIME_INK} ghost="#6fae35" /><Word t={t} w="Claude" a={a} size={152} color={LIME_INK} ghost="#6fae35" /></Slab>
        </div>
      </div>
      {t > n0 - 0.05 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 846, display: "flex", justifyContent: "center", zIndex: 31 }}>
          <div style={{ position: "relative", borderRadius: 40, padding: "20px 50px 32px", background: INK, boxShadow: "inset 0 -12px 0 #000, 0 40px 80px rgba(15,20,40,0.4)", transform: `scale(${lerp(0.3, 1, n).toFixed(4)}) rotate(${lerp(12, 2, Math.min(1, n)).toFixed(2)}deg)`, opacity: Math.min(1, n * 3), whiteSpace: "nowrap" }}>
            <span style={type(122, "#fff")}>No </span><span style={{ position: "relative", ...type(122, "#8d94a0") }}>coding<span style={{ position: "absolute", left: -10, right: -10, top: "54%", height: 16, borderRadius: 8, background: RED, transformOrigin: "0 50%", transform: `rotate(-4deg) scaleX(${cross.toFixed(4)})` }} /></span>
          </div>
        </div>
      )}
      {t > s0 - 0.05 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1072, display: "flex", justifyContent: "center", zIndex: 32 }}>
          <div style={{ ...card, borderRadius: 40, padding: "22px 48px 28px 38px", display: "flex", alignItems: "center", gap: 26, transform: `scale(${lerp(0.3, 1, p).toFixed(4)}) rotate(${lerp(-14, -3, Math.min(1, p)).toFixed(2)}deg)`, opacity: Math.min(1, p * 3) }}>
            <svg width={82} height={100} viewBox="0 0 92 112"><defs><clipPath id="bms"><rect x={0} y={112 - 112 * fill} width={92} height={112} /></clipPath></defs><path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill="#dfe2e7" /><path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill="#ffc91f" clipPath="url(#bms)" /></svg>
            <div style={type(108)}>Save this</div>
          </div>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------ step bar */

function Progress({ t }: { t: number }) {
  if (t < STEPS[0] + 0.12 || t > HEY + 0.3) return null;
  const cur = STEPS.reduce((k, s, i) => (t >= s - 0.05 ? i : k), 0);
  const o = ez(t, STEPS[0] + 0.12, STEPS[0] + 0.3) * (1 - ez(t, HEY, HEY + 0.25)) * (1 - ez(t, RISE - 0.05, RISE + 0.1) * (1 - ez(t, STEPS[1] - 0.05, STEPS[1] + 0.15)));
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

/* ------------------------------------------------------------ 1 Claude + Roblox Studio */

function Connect({ t }: { t: number }) {
  const c = pop(t, at("Claude", 2) - 0.12, 220);
  const s = pop(t, at("Roblox", 2) - 0.02, 220);
  const j = at("Studio", 1) + 0.16;
  const k = ez(t, j - 0.16, j, IN);
  const hit = t > j ? Math.exp(-(t - j) * 7) : 0;
  const gap = lerp(56, 0, k);
  const label = (w: string, p: number) => <div style={{ marginTop: 34, ...type(68), letterSpacing: "-0.05em", whiteSpace: "nowrap", opacity: Math.min(1, p * 2) }}>{w}</div>;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", ...type(150), transform: `scale(${lerp(0.6, 1, pop(t, at("Connect"), 230)).toFixed(4)})`, opacity: Math.min(1, pop(t, at("Connect"), 230) * 2) }}>Connect</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, display: "flex", justifyContent: "center", transform: `scale(${(1 + 0.05 * hit).toFixed(4)})` }}>
        <div style={{ width: 400, display: "flex", flexDirection: "column", alignItems: "center", transform: `translateX(${(-gap).toFixed(1)}px) scale(${lerp(0.3, 1, c).toFixed(4)})`, opacity: Math.min(1, c * 2) }}><ClaudeIcon size={320} spin={t * 40} />{label("Claude", c)}</div>
        <div style={{ width: 440, display: "flex", flexDirection: "column", alignItems: "center", transform: `translateX(${gap.toFixed(1)}px) scale(${lerp(0.3, 1, s).toFixed(4)})`, opacity: Math.min(1, s * 2) }}>
          <svg width={320} height={320} viewBox="0 0 320 320" style={{ filter: "drop-shadow(0 30px 45px rgba(15,20,40,0.28))" }}><rect width={320} height={320} rx={75} fill="#1f2126" /><rect x={42} y={56} width={236} height={208} rx={24} fill="#8accff" /><path d="M42 80a24 24 0 0 1 24-24h188a24 24 0 0 1 24 24v16H42z" fill="#3a3d45" />{[66, 88, 110].map((x) => <circle key={x} cx={x} cy={76} r={7} fill={["#ff5f57", "#febc2e", "#28c840"][(x - 66) / 22]} />)}<path d="M160 160l84 42-84 42-84-42z" fill="#57c763" /><path d="M160 132l34 17-34 17-34-17z" fill="#ff8a4c" /><path d="M126 149v30l34 17v-30z" fill="#c9511b" /><path d="M194 149v30l-34 17v-30z" fill="#e8662a" /></svg>
          {label("Roblox Studio", s)}
        </div>
      </div>
      {/* the plug between them */}
      <div style={{ position: "absolute", left: 472, top: 684, width: 96, height: 96, borderRadius: 48, background: LIME, boxShadow: `inset 0 -10px 0 ${EDGE}, 0 20px 40px rgba(60,120,20,0.35)`, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 5, transform: `scale(${pop(t, j, 300).toFixed(4)})` }}><Check size={64} /></div>
      <Burst t={t} at={j} x={518} y={730} n={22} />
    </>
  );
}

const Studio = ({ t }: { t: number }) => <StudioClicks t={t} k={CLICKS} />;

/* ------------------------------------------------------------ or wait for Risebrick */

function Instead({ t }: { t: number }) {
  const r = at("Risebrick");
  const name = pop(t, r, 220);
  const soon = pop(t, r + 0.36, 280);
  const field = pop(t, at("build") - 0.04, 220);
  const press = at("game", 2) + 0.06;
  const down = t > press && t < press + 0.14;
  const swap = ez(t, at("Just") - 0.1, at("Just") + 0.14, INOUT);
  const land = sp(t, at("let"), { damping: 13, stiffness: 120 });
  const w0 = at("Join", 1);
  const u0 = at("risebrickcom", 1);
  const bar = pop(t, u0 - 0.04, 220);
  const url = "risebrick.com".slice(0, Math.max(0, Math.floor((t - u0 + 0.06) / 0.04)));
  const pulse = 1 + 0.03 * Math.sin((t - u0) * 8) * ez(t, u0 + 0.55, u0 + 0.7);
  return (
    <>
      <div style={{ position: "absolute", left: 370, top: 286 }}><RLogo t={t} from={RISE + 0.04} size={340} /></div>
      {land > 0.005 && <svg width={1080} height={400} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}><g transform={`translate(${lerp(1200, 540, land).toFixed(1)} ${(292 - 150 * Math.sin(Math.PI * Math.min(1, land))).toFixed(1)}) scale(1.25)`}><Dragon t={t} flap={lerp(1, 0.25, Math.min(1, land))} /></g></svg>}
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, textAlign: "center", ...type(172), transform: `scale(${lerp(0.6, 1, name).toFixed(4)})`, opacity: Math.min(1, name * 2) }}>Risebrick</div>
      <div style={{ position: "absolute", left: 655, top: 566, zIndex: 9 }}>{soon > 0.01 && <Stamp k={soon} size={50}>NOT OUT YET</Stamp>}</div>
      {/* what it does: one idea in, a game out */}
      {field > 0.01 && swap < 1 && (
        <div style={{ position: "absolute", left: 60, right: 60, top: 880, height: 220, borderRadius: 44, ...card, boxShadow: `0 40px 90px rgba(15,20,40,0.18), inset 0 0 0 7px ${LIME}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 32px 0 48px", boxSizing: "border-box", transform: `translateY(${(-60 * swap).toFixed(1)}px) scale(${lerp(0.5, 1, field).toFixed(4)})`, opacity: Math.min(1, field * 2) * (1 - swap) }}>
          <div style={{ ...type(86), whiteSpace: "nowrap" }}>One idea{caret(t) && <span style={{ color: BLUE, fontWeight: 500 }}>|</span>}</div>
          <div style={{ padding: "22px 46px 36px", borderRadius: 30, background: LIME, boxShadow: `inset 0 ${down ? -4 : -12}px 0 ${EDGE}`, transform: `translateY(${down ? 8 : 0}px) scale(${down ? 0.95 : 1})`, ...type(80, LIME_INK) }}>Build</div>
        </div>
      )}
      <Burst t={t} at={press + 0.08} x={850} y={980} n={24} />
      {/* where to go */}
      {t > w0 - 0.05 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 846, textAlign: "center", whiteSpace: "nowrap", ...type(104), transform: `translateY(${(70 * (1 - Math.min(1, pop(t, w0, 230)))).toFixed(1)}px)`, opacity: Math.min(1, pop(t, w0, 230) * 2) }}>Join the <Slab k={ez(t, at("waitlist") - 0.05, at("waitlist") + 0.2)}><span style={type(104, LIME_INK)}>waitlist</span></Slab></div>
      )}
      {bar > 0.01 && (
        <div style={{ position: "absolute", left: 60, right: 60, top: 1000, height: 200, borderRadius: 48, background: INK, boxShadow: "inset 0 -14px 0 #000, 0 40px 80px rgba(15,20,40,0.35)", display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 14, boxSizing: "border-box", transform: `scale(${(lerp(0.5, 1, bar) * pulse).toFixed(4)})`, opacity: Math.min(1, bar * 2), ...type(136, "#fff"), letterSpacing: "-0.055em", whiteSpace: "nowrap" }}>{url}</div>
      )}
    </>
  );
}

/* ------------------------------------------------------------ 2 the idea */

const IDEA: [string, number][] = [["Sneak in, ", at("sneak")], ["steal a ", at("steal")], ["dragon ", at("dragon")], ["and ", at("and", 3)], ["run!", at("run")]];
const SENT = at("run") + 0.3;

function Idea({ t }: { t: number }) {
  const box = pop(t, STEPS[1] + 0.12, 220);
  const send = t > SENT;
  const txt = typedAt(IDEA, t);
  const view = pop(t, at("Type") - 0.05, 200);
  const grab = at("dragon") - 0.02;
  const run = at("run") - 0.04;
  const inn = ez(t, at("sneak") - 0.1, at("steal") + 0.08, INOUT);
  const off = Math.max(0, t - run);
  const x = lerp(-120, 420, inn) - 1500 * off * Math.min(1, off * 5);
  const k = ez(t, grab - 0.16, grab + 0.12, INOUT);
  const awake = t > run + 0.06;
  const zoom = 1 + 0.05 * ez(t, at("steal") - 0.1, grab + 0.1, INOUT) * (1 - ez(t, run, run + 0.25, INOUT));
  const dx = lerp(600, x, k);
  const dy = lerp(364, 470 - 146 * 1.55, k) - 70 * Math.sin(Math.PI * k);
  return (
    <>
      <div style={{ position: "absolute", left: 60, right: 60, top: 300, borderRadius: 34, ...card, padding: "30px 38px", transform: `scale(${lerp(0.7, 1, box)})`, opacity: Math.min(1, box * 2), zIndex: 20 }}>
        <div style={{ fontFamily: SANS, fontSize: 32, fontWeight: 700, color: GREY, marginBottom: 12 }}>Ask Claude</div>
        <div style={{ ...type(74), fontWeight: 700, letterSpacing: "-0.045em", lineHeight: 1.12, height: 172, width: 760 }}>{txt || <span style={{ color: "#b4b9c1" }}>Your game idea</span>}{!send && caret(t) && <span style={{ color: BLUE }}>|</span>}</div>
        <div style={{ position: "absolute", right: 28, bottom: 28, width: 96, height: 96, borderRadius: 26, background: send ? LIME : INK, boxShadow: `inset 0 -8px 0 ${send ? EDGE : "#000"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${send && t < SENT + 0.14 ? 0.84 : 1})` }}><Up size={50} color={send ? LIME_INK : "#fff"} /></div>
      </div>
      <div style={{ position: "absolute", left: 60, top: 632, width: 960, height: 540, borderRadius: 38, overflow: "hidden", background: "#8fd0ff", boxShadow: "0 40px 90px rgba(15,20,40,0.24)", transform: `translateY(${((1 - Math.min(1, view)) * 120).toFixed(1)}px) scale(${lerp(0.8, 1, view).toFixed(4)})`, opacity: Math.min(1, view * 2) }}>
        <svg width={960} height={540} viewBox="0 0 960 540" style={{ position: "absolute", inset: 0, transform: `scale(${zoom.toFixed(4)})`, transformOrigin: "55% 62%" }}>
          <rect width={960} height={540} fill="#8fd0ff" /><path d="M0 330h960v210H0z" fill="#5ec56a" />
          {[[70, 1], [215, 0.75]].map(([q, s]) => <g key={q} transform={`translate(${q} 352) scale(${s})`}><rect x={-13} y={-70} width={26} height={74} fill="#8a5a34" /><rect x={-58} y={-172} width={116} height={112} rx={12} fill="#3fae52" /><rect x={-36} y={-212} width={72} height={52} rx={10} fill="#4cc261" /></g>)}
          {/* the owner's base */}
          <path d="M330 84h560v300H330z" fill="#ffb84d" /><path d="M330 84h560v26H330z" fill="#ff9a2e" /><path d="M308 50h604v44H308z" fill="#e5394b" />{Array.from({ length: 9 }, (_, i) => <rect key={i} x={326 + i * 66} y={34} width={40} height={20} rx={5} fill="#f35a6a" />)}
          {[0, 1, 2, 3].map((r) => Array.from({ length: 5 }, (_, i) => <rect key={`${r}${i}`} x={344 + i * 110 + (r % 2) * 50} y={130 + r * 60} width={60} height={8} rx={4} fill="#ffa733" />))}
          <path d="M300 384h620v26H300z" fill="#c9cfd8" /><path d="M0 410h960v130H0z" fill="#dfe3e9" />
          {Array.from({ length: 13 }, (_, i) => <rect key={i} x={-20 + i * 80} y={410} width={40} height={130} fill="#d2d7df" />)}
          {/* golden stand */}
          <ellipse cx={600} cy={452} rx={104} ry={18} fill="rgba(10,20,30,0.18)" /><path d="M520 448h160l-16-40H536z" fill="#e8a90c" /><rect x={536} y={364} width={128} height={48} rx={6} fill="#ffc91f" /><rect x={526} y={356} width={148} height={18} rx={7} fill="#ffdd5c" />
          {/* owner sleeps, then notices */}
          <g transform={`translate(${(800 - 520 * Math.max(0, off - 0.22)).toFixed(1)} ${(470 - (awake ? 40 * Math.max(0, Math.sin(Math.min(1, (t - run - 0.06) / 0.22) * Math.PI)) : 0)).toFixed(1)}) scale(1.55) rotate(${awake ? 0 : 4 + 2 * Math.sin(t * 2.4)})`}><ellipse cx={0} cy={0} rx={38} ry={7} fill="rgba(10,20,30,0.2)" /><Guy look={OWNER} dir={awake ? -1 : 0} swing={t * 20} amp={off > 0.22 ? 1 : 0} arms={off > 0.22 ? "reach" : "down"} mood={awake ? "angry" : "asleep"} /></g>
          {!awake && [0, 1, 2].map((i) => { const u = (t * 0.7 + i / 3) % 1; return <text key={i} x={846 + 26 * Math.sin(u * 5)} y={236 - 110 * u} fontFamily="Geist" fontWeight={900} fontSize={26 + 30 * u} fill="#fff" opacity={Math.sin(u * Math.PI)}>Z</text>; })}
          {awake && <text x={800 - 520 * Math.max(0, off - 0.22)} y={210} textAnchor="middle" fontFamily="Geist" fontWeight={900} fontSize={110} fill={RED} stroke="#fff" strokeWidth={14} paintOrder="stroke">!</text>}
          {/* thief */}
          <g transform={`translate(${x.toFixed(1)} 470) scale(1.55)`}><ellipse cx={0} cy={0} rx={38} ry={7} fill="rgba(10,20,30,0.2)" /><Guy look={THIEF} dir={off > 0 ? -1 : 1} swing={off > 0 ? t * 24 : t * 9} amp={off > 0 ? 1 : inn > 0.01 && inn < 0.99 ? 0.6 : 0} arms={k > 0.2 ? "up" : inn > 0.95 ? "reach" : "swing"} mood="happy" /></g>
          <g transform={`translate(${dx.toFixed(1)} ${dy.toFixed(1)}) scale(1.45)`}><Dragon t={t} asleep={k <= 0 && t < at("steal")} flap={k > 0.05 ? 1 : 0.1} /></g>
          <text x={600} y={dy - 200} textAnchor="middle" fontFamily="Geist" fontWeight={900} fontSize={46} fill="#1c7a2c" stroke="#fff" strokeWidth={10} paintOrder="stroke" opacity={1 - ez(t, grab - 0.16, grab)}>$900/s</text>
        </svg>
      </div>
      <Burst t={t} at={grab} x={680} y={960} n={14} />
    </>
  );
}

/* ------------------------------------------------------------ 3 the chase, running towards the camera */

const BASES = ["#ff5a6b", "#3aa8ff", "#ffc91f", "#a66bff", "#2fcf83", "#ff8a3d"];

function Street({ t, run, chase, trip }: { t: number; run: number; chase: number; trip: number }) {
  const w = 960;
  const h = 880;
  const cx = w / 2 + 20 * Math.sin(run * 0.9);
  const cy = h * 0.36;
  const F = 420;
  const H = 470;
  const X = (x: number, z: number) => cx + (x * F) / z;
  const Y = (y: number, z: number) => cy + (y * H) / z;
  const P = (a: [number, number][]) => a.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");
  const step = 1.5;
  const G = 1;
  const zs = Array.from({ length: 11 }, (_, i) => i).reverse();
  const n0 = Math.floor(run / step);
  const box = (x0: number, x1: number, z0: number, z1: number, bh: number, c: string, key: string) => {
    const s = x0 > 0 ? x0 : x1; // inner side
    return <g key={key}><polygon points={P([[X(s, z0), Y(G, z0)], [X(s, z1), Y(G, z1)], [X(s, z1), Y(G - bh, z1)], [X(s, z0), Y(G - bh, z0)]])} fill={c} style={{ filter: "brightness(0.78)" }} /><polygon points={P([[X(x0, z0), Y(G - bh, z0)], [X(x1, z0), Y(G - bh, z0)], [X(x1, z1), Y(G - bh, z1)], [X(x0, z1), Y(G - bh, z1)]])} fill={c} style={{ filter: "brightness(1.12)" }} /><polygon points={P([[X(x0, z0), Y(G, z0)], [X(x1, z0), Y(G, z0)], [X(x1, z0), Y(G - bh, z0)], [X(x0, z0), Y(G - bh, z0)]])} fill={c} /></g>;
  };
  const oz = lerp(6, 1.62, chase) + 0.1 * Math.sin(t * 6) + trip * 1.5;
  const os = 2.45 / oz;
  const swing = run * 5.2;
  const ox = 215 + 24 * Math.sin(t * 3.1);
  const px = -165 * ez(run, 0.2, 5, INOUT) + 14 * Math.sin(t * 2.6);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", left: 0, top: 0, display: "block" }}>
      <defs><linearGradient id="sky3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#59b4ff" /><stop offset="1" stopColor="#d6efff" /></linearGradient></defs>
      <rect width={w} height={h} fill="url(#sky3)" />
      {[[120, 90, 1], [650, 60, 1.3], [880, 170, 0.8]].map(([a, b, s], i) => <g key={i} transform={`translate(${a} ${b}) scale(${s})`} fill="#fff" opacity={0.9}><rect x={-70} y={0} width={140} height={34} rx={10} /><rect x={-34} y={-24} width={80} height={40} rx={10} /></g>)}
      <rect y={cy} width={w} height={h - cy} fill="#5ec56a" />
      <polygon points={P([[X(-0.95, 0.5), Y(G, 0.5)], [X(0.95, 0.5), Y(G, 0.5)], [X(0.95, 30), Y(G, 30)], [X(-0.95, 30), Y(G, 30)]])} fill="#e3e6eb" />
      {zs.map((i) => {
        const z = 0.62 + i * step + (((run % step) + step) % step);
        const n = i - n0;
        const m = ((n % 6) + 6) % 6;
        const z1 = z + 0.95;
        return (
          <g key={i}>
            <polygon points={P([[X(-0.95, z), Y(G, z)], [X(0.95, z), Y(G, z)], [X(0.95, z + step / 2), Y(G, z + step / 2)], [X(-0.95, z + step / 2), Y(G, z + step / 2)]])} fill="#cfd4dc" />
            {[-1, 1].map((s) => {
              const c = BASES[(m + (s > 0 ? 3 : 0)) % 6];
              if ((n + (s > 0 ? 1 : 0)) % 2 === 0) return <g key={s}>{box(s < 0 ? -2.6 : 1.3, s < 0 ? -1.3 : 2.6, z, z1, 0.62, c, "b")}{box(s < 0 ? -1.85 : 1.5, s < 0 ? -1.5 : 1.85, z + 0.2, z + 0.5, 0.86, "#ffdd5c", "g")}</g>;
              return <g key={s}>{box(s * 1.6 - 0.09, s * 1.6 + 0.09, z + 0.3, z + 0.45, 0.5, "#8a5a34", "t")}<g transform={`translate(0 ${(-(0.42 * H) / (z + 0.2)).toFixed(1)})`}>{box(s * 1.6 - 0.42, s * 1.6 + 0.42, z + 0.05, z + 0.75, 0.7, "#3fae52", "l")}</g></g>;
            })}
          </g>
        );
      })}
      {chase > 0.01 && (
        <g transform={`translate(${(cx + ox).toFixed(1)} ${Y(G, oz).toFixed(1)}) scale(${(os * 1.5).toFixed(4)})`}>
          <ellipse cx={0} cy={2} rx={46} ry={10} fill="rgba(10,20,30,0.28)" />
          <g transform={`translate(0 ${(-20 * Math.sin(Math.PI * Math.min(1, trip * 1.6))).toFixed(1)}) rotate(${(-88 * Math.min(1, trip * 1.6)).toFixed(1)} 0 -20)`}><Guy look={OWNER} swing={swing + 1} amp={1 - trip} arms="reach" mood={trip > 0.2 ? "wow" : "angry"} /></g>
        </g>
      )}
      <g transform={`translate(${(cx + px).toFixed(1)} ${(h - 46).toFixed(1)}) scale(2.5)`}>
        <ellipse cx={0} cy={2} rx={46} ry={10} fill="rgba(10,20,30,0.28)" />
        <Guy look={THIEF} swing={swing} amp={run > 0 ? 1 : 0} arms="up" mood={chase > 0.4 && trip < 0.2 ? "wow" : "happy"} />
        <g transform={`translate(0 ${(-150 - 8 * Math.abs(Math.cos(swing))).toFixed(1)}) rotate(${(5 * Math.sin(swing)).toFixed(1)}) scale(1.05)`}><Dragon t={t} flap={run > 0 ? 1 : 0.3} /></g>
      </g>
    </svg>
  );
}

function Play({ t }: { t: number }) {
  const p = pop(t, STEPS[2] + 0.12, 200);
  const b = pop(t, STEPS[2] + 0.34, 240);
  const down = t > PLAY && t < PLAY + 0.14;
  const gone = ez(t, PLAY + 0.12, PLAY + 0.28, IN);
  const run = Math.max(0, t - PLAY - 0.12) * 4.2;
  const chase = t > HEY ? sp(t, HEY, { damping: 15, stiffness: 60 }) : 0;
  const trip = ez(t, TRIP, TRIP + 0.45, INOUT);
  const hey = t > HEY ? Math.exp(-(t - HEY) * 5) : 0;
  const cash = Math.floor(900 * Math.max(0, t - PLAY - 0.2));
  const goes = [1, 2, 3].map((n) => at("Go", n));
  const g = goes.filter((q) => t >= q).length;
  const got = pop(t, TRIP + 0.2, 260);
  return (
    <>
      <div style={{ position: "absolute", left: 60, top: 290, width: 960, height: 880, borderRadius: 42, overflow: "hidden", background: "#8fd0ff", boxShadow: "0 50px 110px rgba(15,20,40,0.3)", transform: `translate(${(16 * hey * Math.sin(t * 70)).toFixed(1)}px, ${(12 * hey * Math.sin(t * 57)).toFixed(1)}px) scale(${lerp(0.7, 1, p).toFixed(4)})`, opacity: Math.min(1, p * 2) }}>
        <Street t={t} run={run} chase={Math.min(1.05, chase)} trip={trip} />
        {gone < 1 && <div style={{ position: "absolute", inset: 0, background: `rgba(12,18,34,${(0.34 * (1 - gone)).toFixed(3)})` }} />}
        {gone >= 1 && <div style={{ position: "absolute", left: 28, top: 28, padding: "12px 30px 20px", borderRadius: 24, background: "rgba(10,12,18,0.72)", ...type(66, LIME), letterSpacing: "-0.04em" }}>${cash.toLocaleString("en-US")}</div>}
        {g > 0 && t < HEY && <div style={{ position: "absolute", left: 470, right: 0, top: 130, textAlign: "center" }}><span style={{ display: "inline-block", ...type(140 + g * 26, "#fff"), WebkitTextStroke: `22px ${INK}`, paintOrder: "stroke", transform: `scale(${lerp(0.5, 1, pop(t, goes[g - 1], 340)).toFixed(4)}) rotate(${[-6, 5, -4][g - 1]}deg)` }}>Go!</span></div>}
        {got > 0.01 && <div style={{ position: "absolute", left: 440, right: 10, top: 70, textAlign: "center", transform: `scale(${lerp(0.4, 1, got).toFixed(4)}) rotate(-3deg)`, opacity: Math.min(1, got * 3) }}><Slab><span style={type(128, LIME_INK)}>Got</span></Slab><br /><Slab><span style={type(128, LIME_INK)}>away!</span></Slab></div>}
      </div>
      {b > 0.01 && gone < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", zIndex: 20 }}>
          <div style={{ width: 420, height: 176, borderRadius: 44, background: LIME, boxShadow: `inset 0 ${down ? -6 : -18}px 0 ${EDGE}, 0 40px 80px rgba(0,0,0,0.4)`, display: "flex", alignItems: "center", justifyContent: "center", gap: 26, paddingBottom: down ? 0 : 14, boxSizing: "border-box", transform: `translateY(${down ? 12 : 0}px) scale(${(b * lerp(1, 0.3, gone)).toFixed(4)})`, opacity: 1 - gone }}>
            <svg width={76} height={86} viewBox="0 0 76 86"><path d="M8 8v70l60-35z" fill={LIME_INK} stroke={LIME_INK} strokeWidth={12} strokeLinejoin="round" /></svg><span style={type(112, LIME_INK)}>Play</span>
          </div>
        </div>
      )}
      {t < HEY && <Cursor t={t} path={[[STEPS[2] + 0.36, 860, 1120], [PLAY, 640, 770, true], [PLAY + 0.35, 900, 1080]]} />}
      <Burst t={t} at={TRIP + 0.22} x={540} y={520} n={26} />
    </>
  );
}

function Skeptic({ t }: { t: number }) {
  const list = TAKE.filter((w) => w.sp );
  const out = ez(t, SOON - 0.08, SOON + 0.12, IN);
  if (t < HEY || out >= 1) return null;
  const p = sp(t, HEY, { damping: 14, stiffness: 240 });
  return (
    <div style={{ position: "absolute", right: 50, top: 1196, width: 700, display: "flex", gap: 18, alignItems: "flex-end", flexDirection: "row-reverse", transform: `translate3d(${((1 - p) * 500 + out * 300).toFixed(1)}px, 0, 0) scale(${lerp(0.7, 1, p).toFixed(4)})`, transformOrigin: "100% 100%", opacity: Math.min(1, p * 2) * (1 - out), zIndex: 90 }}>
      <svg width={118} height={118} viewBox="0 0 40 40" style={{ flexShrink: 0 }}><rect x="2" y="2" width="36" height="36" rx="10" fill="#ffcf3f" /><circle cx="13" cy="16" r="5.4" fill="#fff" /><circle cx="27" cy="16" r="5.4" fill="#fff" /><circle cx="13" cy="16.6" r="2" fill={INK} /><circle cx="27" cy="16.6" r="2" fill={INK} /><ellipse cx="20" cy="29" rx="5" ry="4.6" fill={INK} /></svg>
      <div style={{ ...card, borderRadius: "34px 34px 8px 34px", padding: "24px 36px 30px", ...type(64), lineHeight: 1.12, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>{list.map((w, i) => <span key={i} style={{ opacity: t >= w.s - 0.05 ? 1 : 0.18 }}>{i === 4 && <br />}{w.w} </span>)}</div>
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
  const u0 = at("risebrickcom", 2);
  const url = "risebrick.com".slice(0, Math.max(0, Math.floor((t - u0 + 0.02) / 0.045)));
  const kick = 1 + 0.05 * Math.max(0, pop(t, u0, 200)) * (1 - ez(t, u0 + 0.75, u0 + 1.05));
  const ok = u0 + 0.86;
  const okp = pop(t, ok, 260);
  const done = okp > 0.02;
  const deal = pop(t, at("launch") - 0.06, 230);
  const pulse = 1 + 0.025 * Math.sin((t - at("discount")) * 9) * (t > at("discount") + 0.3 ? 1 : 0);
  const shine = ez(t, at("discount"), at("discount") + 0.55, INOUT);
  return (
    <>
      <div style={{ position: "absolute", left: 50, right: 50, top: 190, height: 990, borderRadius: 42, overflow: "hidden", ...card, transform: `translateY(${((1 - win) * 500).toFixed(1)}px) scale(${lerp(0.85, 1, win).toFixed(4)})`, opacity: Math.min(1, win * 2), textAlign: "center" }}>
        <div style={{ height: 64, background: "#eef0f4", display: "flex", alignItems: "center", gap: 14, padding: "0 34px" }}>{["#ff5f57", "#febc2e", "#28c840"].map((c) => <div key={c} style={{ width: 22, height: 22, borderRadius: 11, background: c }} />)}</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 100 }}><div style={{ ...type(108), whiteSpace: "nowrap" }}>Join the <Slab k={ez(t, at("waitlist", 2) - 0.05, at("waitlist", 2) + 0.22)}><span style={type(108, LIME_INK)}>waitlist</span></Slab></div></div>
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
      <Burst t={t} at={at("launch")} x={540} y={930} n={34} />
      <Cursor t={t} path={[[u0 + 0.1, 720, 1100], [ok, 900, 735, true], [ok + 0.4, 985, 1010]]} />
    </>
  );
}

/* ------------------------------------------------------------ what game would you make? */

function Question({ t }: { t: number }) {
  const land = sp(t, ASK + 0.25, { damping: 14, stiffness: 90 });
  const box = pop(t, at("game", 4) - 0.05, 230);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 206, textAlign: "center" }}>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="What" a={at("what") - 0.05} size={168} /><Word t={t} w="game" a={at("game", 4)} size={168} /></div>
        <div style={{ marginTop: 6 }}><Slab k={ez(t, at("would") - 0.12, at("would") + 0.12)}><Word t={t} w="would" a={at("would")} size={160} color={LIME_INK} /><Word t={t} w="you" a={at("you", 2)} size={160} color={LIME_INK} /></Slab></div>
        <div style={{ marginTop: 10 }}><Word t={t} w="make?" a={at("make", 2)} size={176} /></div>
      </div>
      <div style={{ position: "absolute", left: 80, right: 80, top: 808, height: 170, borderRadius: 85, ...card, display: "flex", alignItems: "center", gap: 28, padding: "0 40px", boxSizing: "border-box", transform: `scale(${lerp(0.6, 1, box).toFixed(4)})`, opacity: Math.min(1, box * 2) }}>
        <svg width={92} height={92} viewBox="0 0 48 48"><path d="M24 6C13 6 4 13 4 22c0 5 3 9 7 12l-2 9 10-6c2 .5 3 .5 5 .5 11 0 20-7 20-15.500S35 6 24 6z" fill={INK} />{[15, 24, 33].map((x) => <circle key={x} cx={x} cy={22} r={2.8} fill="#fff" />)}</svg>
        <div style={{ ...type(78, "#8d94a0"), fontWeight: 700, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>Comment your idea{caret(t) && <span style={{ color: BLUE }}>|</span>}</div>
      </div>
      <div style={{ position: "absolute", left: 190, right: 190, top: 1016, height: 140, borderRadius: 40, background: INK, boxShadow: "inset 0 -11px 0 #000, 0 30px 60px rgba(15,20,40,0.3)", display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 10, boxSizing: "border-box", transform: `scale(${lerp(0.6, 1, pop(t, ASK + 0.14, 240)).toFixed(4)})`, opacity: Math.min(1, pop(t, ASK + 0.14, 240) * 2), ...type(84, "#fff"), letterSpacing: "-0.055em" }}>risebrick.com</div>
      {land > 0.005 && <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}><g transform={`translate(${lerp(1300, 880, land).toFixed(1)} ${(1470 - 180 * Math.sin(Math.PI * Math.min(1, land)) + 14 * Math.sin(t * 5)).toFixed(1)}) scale(1.9)`}><Dragon t={t} /></g></svg>}
    </>
  );
}

/* ------------------------------------------------------------ camera, sound, main */

function camera(t: number) {
  let s = 1 + 0.01 * Math.sin(t * 0.5) + 0.07 * (1 - ez(t, 0, 0.5, OUTEASE));
  for (const p of [...STEPS, at("Claude"), at("Studio") + 0.16, CLICKS.done, RISE, PLAY, HEY, TRIP, at("out"), at("launch"), ASK]) {
    const k = t - p + 0.08;
    if (k > 0 && k < 1.2) s += 0.022 * (k / 0.12) * Math.exp(1 - k / 0.12);
  }
  return s;
}

function Sound() {
  const keys = (a: number, b: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / 0.085)) }, (_, i) => ({ at: a + i * 0.085, file: `key-${(i % 4) + 1}`, volume: 0.24 }));
  const feet = (a: number, b: number, v: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / 0.15)) }, (_, i) => ({ at: a + i * 0.15, file: "tick", volume: v }));
  const fx: { at: number; file: string; volume: number; len?: number }[] = [
    { at: 0, file: "impact", volume: 0.42 }, { at: 0.5, file: "whoosh", volume: 0.3 }, ...feet(0.55, 2.0, 0.3), { at: at("Claude") - 0.02, file: "impact", volume: 0.45 },
    { at: at("No") - 0.04, file: "whoosh", volume: 0.3 }, { at: at("coding") + 0.05, file: "click", volume: 0.6 }, { at: at("Save") - 0.04, file: "whoosh", volume: 0.3 }, { at: at("Save") + 0.2, file: "coin", volume: 0.36 },
    ...STEPS.flatMap((s) => [{ at: s - 0.08, file: "whoosh", volume: 0.42 }, { at: s, file: "impact", volume: 0.3 }]),
    { at: at("Claude", 2) - 0.1, file: "click", volume: 0.5 }, { at: at("Roblox", 2), file: "click", volume: 0.5 }, { at: at("Studio") + 0.15, file: "impact", volume: 0.44 }, { at: at("Studio") + 0.18, file: "coin", volume: 0.36 }, { at: STUDIO, file: "whoosh", volume: 0.32 },
    ...[CLICKS.open, CLICKS.dots, CLICKS.manage, CLICKS.s1, CLICKS.s2].map((a) => ({ at: a, file: "click", volume: 0.78 })), { at: CLICKS.done, file: "coin", volume: 0.42 },
    { at: RISE - 0.05, file: "whoosh", volume: 0.4 }, { at: at("Risebrick"), file: "impact", volume: 0.34 }, { at: at("build"), file: "whoosh", volume: 0.3 }, { at: at("game", 2) + 0.06, file: "click", volume: 0.75 }, { at: at("game", 2) + 0.16, file: "coin", volume: 0.42 }, { at: at("Join", 1) - 0.03, file: "whoosh", volume: 0.34 }, { at: at("risebrickcom", 1) - 0.02, file: "impact", volume: 0.42 }, ...keys(at("risebrickcom", 1), at("risebrickcom", 1) + 0.5),
    ...keys(at("sneak"), SENT - 0.1), { at: SENT, file: "click", volume: 0.7 }, { at: at("dragon") - 0.02, file: "coin", volume: 0.4 }, { at: at("run"), file: "whoosh", volume: 0.44 },
    { at: PLAY, file: "click", volume: 0.85 }, { at: PLAY + 0.08, file: "impact", volume: 0.42 }, ...feet(PLAY + 0.2, SOON - 0.1, 0.34), ...[1, 2, 3].map((n) => ({ at: at("Go", n), file: "impact", volume: 0.26 + n * 0.06 })),
    { at: HEY, file: "impact", volume: 0.6 }, { at: HEY - 0.04, file: "whoosh", volume: 0.42 }, { at: TRIP + 0.12, file: "impact", volume: 0.5 }, { at: TRIP + 0.24, file: "coin", volume: 0.5 },
    { at: SOON - 0.05, file: "whoosh", volume: 0.42 }, { at: at("out"), file: "impact", volume: 0.5 }, { at: JOIN, file: "whoosh", volume: 0.38 }, ...keys(at("risebrickcom", 2), at("risebrickcom", 2) + 0.65), { at: at("risebrickcom", 2) + 0.86, file: "click", volume: 0.6 }, { at: at("launch"), file: "impact", volume: 0.45 }, { at: at("launch") + 0.06, file: "coin", volume: 0.5 },
    { at: ASK, file: "whoosh", volume: 0.4 }, { at: at("would"), file: "impact", volume: 0.4 }, { at: LOOP - 0.08, file: "whoosh", volume: 0.32 },
  ];
  return (
    <>
      <Sequence from={Math.round(VO * 60)} layout="none"><Audio src={staticFile("voiceover/steal-dragon.mp3")} /></Sequence>
      {fx.map((s, i) => <Sequence key={i} from={Math.max(0, Math.round(s.at * 60))} durationInFrames={Math.round((s.len ?? 2) * 60)} layout="none"><Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} /></Sequence>)}
    </>
  );
}

export function StealDragon({ sound = true }: { sound?: boolean }) {
  const t = useCurrentFrame() / 60;
  const scenes: [React.FC<{ t: number }>, number][] = [[Hook, 0], [Connect, STEPS[0]], [Studio, STUDIO], [Instead, RISE], [Idea, STEPS[1]], [Play, STEPS[2]], [Soon, SOON], [Waitlist, JOIN], [Question, ASK]];
  const loud = t < STEPS[0] - 0.05 || (t > at("Just") - 0.06 && t < STEPS[1] - 0.05) || (t > at("Connect") - 0.06 && t < STUDIO) || t > at("Go") - 0.08;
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
