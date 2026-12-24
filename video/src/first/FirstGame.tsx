/**
 * "How to make your first Roblox game with AI" (9:16, 60 fps, 29.8 s). Look of the owner's best
 * performing short (src/guide), new story: a pizza shop that grows with every order, a customer who
 * complains, one sentence that fixes it, the first player. Risebrick is mentioned once, in passing.
 * The shop is a drawing, not a generated game.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Captions, Cursor, RLogo, Stage, StepSlam, pop } from "../guide/Guide";
import { ClaudeIcon, Slab, Stamp, Up, card, typedAt } from "../ai/CreateWithAi";
import { Row, Word } from "../horror/HorrorGame";
import { Guy, OWNER, THIEF } from "../steal/StealDragon";
import { BG, BLUE, Burst, Check, GREY, IN, INK, INOUT, LIME, LIME_INK, SANS, WavyGrid, caret, ez, lerp, sp, type } from "../short/kit";
import { episode } from "../two/kit";
import LAYOUT from "./layout.json";
import RAW from "./words.json";

export const FIRST_DURATION = 1788;
const END = FIRST_DURATION / 60;
type W = { w: string; s: number; e: number; sp?: string };
const { VO, WORDS, at: raw, Mascot } = episode({ raw: RAW, layout: LAYOUT, tips: {}, dir: "first", frames: FIRST_DURATION, keywords: "" });
const at = (w: string, n = 1) => raw(w, n) - 0.05;
const TAKE: W[] = (RAW as W[]).map((w, i) => ({ ...w, ...WORDS[i], w: w.w }));
const EDGE = "#5fae1f";
const RED = "#ff3b4e";
const OUTEASE = Easing.bezier(0.2, 0.9, 0.2, 1);

const STEPS = [at("Step", 1), at("Step", 2), at("Step", 3)];
const PLUG = at("MCP") + 0.12;
const RISE = at("Oh") - 0.04;
const PLAY = at("play") + 0.1;
const HEY = at("Hey") - 0.05;
const SLOW = at("Too") - 0.02;
const FAST = at("faster") + 0.12;
const PUB = at("Then") - 0.06;
const CLICK = at("publish") + 0.16;
const BOOM = at("boom");
const ASK = at("So") - 0.05;
const LOOP = END - 0.3;

const PEOPLE = [THIEF, OWNER, { shirt: "#8d5bff", pants: "#2b2350", hair: "#f0c04a" }, { shirt: "#1fb872", pants: "#1c3a33", hair: "#5a3520" }, { shirt: "#ff8a3d", pants: "#4a2b18", hair: "#241d1a" }];

/* ------------------------------------------------------------ pizza and the shop (ground at 0,0) */

/** whole pizza from above, radius 100 */
function Pizza() {
  return (
    <g>
      <circle r={100} fill="#c9762a" /><circle r={95} fill="#e39a45" /><circle r={80} fill="#d8402f" /><circle r={75} fill="#ffd257" />
      {[[-30, -34], [28, -42], [48, 14], [6, 2], [-48, 18], [-8, 48], [36, 54]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={15} fill="#b92f28" /><circle cx={x} cy={y} r={12} fill="#e24a3b" /></g>)}
      {[[-10, -58], [58, -16], [-28, 4], [22, 26], [-40, 46]].map(([x, y], i) => <rect key={i} x={x - 7} y={y - 3} width={14} height={7} rx={3} fill="#4fae4a" transform={`rotate(${i * 50} ${x} ${y})`} />)}
      <path d="M0 -76V76M-66 -38 66 38M-66 38 66 -38" stroke="#e8a93a" strokeWidth={3} opacity={0.75} />
    </g>
  );
}

/** a part drops in from above and lands with a small squash */
function Drop({ t, a, children, h = 340 }: { t: number; a: number; children: React.ReactNode; h?: number }) {
  if (t < a) return null;
  const k = ez(t, a, a + 0.24, IN);
  const land = t > a + 0.24 ? Math.exp(-(t - a - 0.24) * 11) * Math.cos((t - a - 0.24) * 26) : 0;
  return <g transform={`translate(0 ${(-h * (1 - k)).toFixed(1)}) scale(${(1 + 0.06 * land).toFixed(4)} ${(1 - 0.1 * land).toFixed(4)})`} opacity={ez(t, a, a + 0.08)}>{children}</g>;
}

const stripes = (x: number, y: number, w: number, h: number, n: number) => Array.from({ length: n }, (_, i) => <path key={i} d={`M${x + (i * w) / n} ${y}h${w / n}v${h - 12}a${w / n / 2} 14 0 0 1 ${-w / n} 0z`} fill={i % 2 ? "#fff" : "#e8392f"} />);
const windowAt = (x: number, y: number, w: number, h: number, on: number, key?: number) => <g key={key}><rect x={x} y={y} width={w} height={h} rx={7} fill="#7a3b1c" /><rect x={x + 7} y={y + 7} width={w - 14} height={h - 14} rx={4} fill={on > 0.5 ? "#ffe9a3" : "#5b7fa6"} /><path d={`M${x + w / 2} ${y + 7}v${h - 14}`} stroke="#7a3b1c" strokeWidth={6} /></g>;

/** g = start times of the three sizes: stand, shop, restaurant. About 560 wide and 760 high when complete */
function Shop({ t, g }: { t: number; g: [number, number, number] }) {
  const [a, b, c] = g;
  const bulbs = Math.floor(t * 5);
  return (
    <g>
      <ellipse cx={0} cy={6} rx={t > b ? 330 : 190} ry={20} fill="rgba(10,20,30,0.16)" />
      {/* 3: second floor, roof, big pizza */}
      <Drop t={t} a={c + 0.2}>
        <rect x={-214} y={-566} width={428} height={196} rx={10} fill="#ffb347" /><path d="M-214 -388h428v18h-428z" fill="#e8952a" />
        {[-180, -52, 76].map((x, i) => windowAt(x, -530, 104, 116, t > c + 0.7 + i * 0.09 ? 1 : 0, i))}
      </Drop>
      <Drop t={t} a={c + 0.34}><rect x={-240} y={-602} width={480} height={42} rx={9} fill="#e8392f" />{Array.from({ length: 7 }, (_, i) => <rect key={i} x={-222 + i * 65} y={-618} width={42} height={20} rx={6} fill="#ff5a4e" />)}</Drop>
      <Drop t={t} a={c + 0.46} h={460}><rect x={-9} y={-660} width={18} height={60} fill="#5d6470" /><g transform={`translate(0 -712) rotate(${(t * 40).toFixed(1)}) scale(0.95)`}><Pizza /></g></Drop>
      {/* 2: walls, roof, sign */}
      <Drop t={t} a={b}><rect x={-280} y={-290} width={160} height={290} rx={8} fill="#ffc266" /><rect x={-280} y={-26} width={160} height={26} fill="#e8952a" />{windowAt(-252, -214, 104, 124, 1)}</Drop>
      <Drop t={t} a={b + 0.1}><rect x={120} y={-290} width={160} height={290} rx={8} fill="#ffc266" /><rect x={120} y={-26} width={160} height={26} fill="#e8952a" />{windowAt(148, -214, 104, 124, 1)}</Drop>
      <Drop t={t} a={b + 0.22}>
        <rect x={-300} y={-326} width={600} height={42} rx={9} fill="#e8392f" /><rect x={-168} y={-404} width={336} height={104} rx={16} fill="#23262d" />
        <text x={0} y={-326} textAnchor="middle" fontFamily="Geist" fontWeight={900} fontSize={82} letterSpacing={-3} fill="#ffd84d">PIZZA</text>
        {Array.from({ length: 11 }, (_, i) => <circle key={i} cx={-150 + i * 30} cy={-400} r={6} fill={(i + bulbs) % 2 ? "#fff3b0" : "#ff8a3d"} />)}
      </Drop>
      {/* 1: the stand */}
      <Drop t={t} a={a}><rect x={-120} y={-236} width={240} height={236} fill="#9c5a2c" /><path d="M-120 -236h240v60h-240z" fill="#7a431f" /><rect x={-62} y={-196} width={124} height={104} rx={52} fill="#3a2016" /><path d={`M-40 -96q10 ${-46 - 10 * Math.sin(t * 13)} 24 -30q8 ${-34 - 12 * Math.sin(t * 17)} 24 -4q10 ${-26 + 8 * Math.sin(t * 15)} 32 34z`} fill="#ff8a2a" /><path d={`M-22 -96q8 ${-26 - 8 * Math.sin(t * 16)} 20 -10q8 -20 24 10z`} fill="#ffd84d" /></Drop>
      <Drop t={t} a={a + 0.1}><rect x={-136} y={-96} width={272} height={96} rx={8} fill="#c9762a" /><rect x={-146} y={-108} width={292} height={24} rx={8} fill="#f0a94f" />{[-92, 0, 92].map((x) => <rect key={x} x={x - 32} y={-70} width={64} height={52} rx={6} fill="#b5651f" />)}<g transform="translate(-86 -118) scale(0.34 0.2)"><Pizza /></g></Drop>
      <Drop t={t} a={a + 0.2}><rect x={-150} y={-262} width={300} height={24} rx={8} fill="#c22c23" />{stripes(-150, -240, 300, 56, 8)}</Drop>
    </g>
  );
}

/* ------------------------------------------------------------ hook */

const ROW_A = ["thumbs/09", "games/6", "games/3", "games/1", "thumbs/11", "games/0", "games/5"];
const ROW_B = ["games/7", "thumbs/08", "games/2", "thumbs/06", "games/4", "games/8", "thumbs/07"];

function Hook({ t }: { t: number }) {
  const a = at("AI");
  const hit = t > a ? Math.exp(-(t - a) * 8) : 0;
  const n0 = at("zero");
  const n = pop(t, at("Even"), 240);
  const roll = ez(t, n0, n0 + 0.5, INOUT);
  const lines = Math.round(4812 * (1 - roll));
  const zero = pop(t, n0 + 0.46, 320);
  const s0 = at("Save");
  const p = pop(t, s0, 240);
  const fill = ez(t, s0 + 0.18, s0 + 0.4);
  const G: [number, number, number] = [-2, 0.12, 0.72];
  return (
    <>
      <Row t={t} y={836} ids={ROW_A} dir={-1} />
      <Row t={t} y={1120} ids={ROW_B} dir={1} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", zIndex: 24 }}>
        <g transform="translate(540 1452) scale(0.8)" style={{ filter: "drop-shadow(0 18px 24px rgba(15,20,40,0.3))" }}><Shop t={t} g={G} /></g>
        {[0, 1, 2, 3].map((i) => {
          const s = i % 2 ? -1 : 1;
          const x = lerp(s > 0 ? -160 - i * 90 : 1240 + i * 90, s > 0 ? 170 + i * 24 : 930 - (i - 1) * 24, ez(t, 0.15 + i * 0.22, 1.5 + i * 0.28, Easing.linear));
          const going = t < 1.5 + i * 0.28;
          return <g key={i} transform={`translate(${x.toFixed(1)} ${1452 + (i > 1 ? 34 : 0) - (going ? 0 : 26 * Math.abs(Math.sin(t * 7 + i)))}) scale(1.5)`}><ellipse cx={0} cy={2} rx={36} ry={7} fill="rgba(10,20,30,0.2)" /><Guy look={PEOPLE[i + 1]} dir={going ? s : 0} swing={t * 17 + i} amp={going ? 1 : 0} arms={going ? "swing" : "up"} /></g>;
        })}
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 176, textAlign: "center", zIndex: 26 }}>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="How" a={-0.3} size={140} /><Word t={t} w="to" a={-0.24} size={140} /><Word t={t} w="make" a={at("make")} size={140} /></div>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="your" a={at("your")} size={140} /><Word t={t} w="first" a={at("first")} size={140} /></div>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="Roblox" a={at("Roblox")} size={140} /><Word t={t} w="game" a={at("game")} size={140} /></div>
        <div style={{ marginTop: 10, whiteSpace: "nowrap", transform: `scale(${(1 + 0.08 * hit).toFixed(4)}) rotate(${(-1.5 * hit).toFixed(2)}deg)` }}>
          <Slab><Word t={t} w="with" a={at("with")} size={146} color={LIME_INK} ghost="#6fae35" /><Word t={t} w="AI" a={a} size={146} color={LIME_INK} ghost="#6fae35" /></Slab>
        </div>
      </div>
      {t > at("Even") - 0.05 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 880, display: "flex", justifyContent: "center", zIndex: 31 }}>
          <div style={{ width: 900, borderRadius: 40, padding: "18px 0 30px", background: INK, boxShadow: "inset 0 -12px 0 #000, 0 40px 80px rgba(15,20,40,0.45)", transform: `scale(${(lerp(0.3, 1, n) * (1 + 0.06 * (zero > 0.02 ? Math.exp(-(t - n0 - 0.46) * 9) : 0))).toFixed(4)}) rotate(${lerp(10, -2, Math.min(1, n)).toFixed(2)}deg)`, opacity: Math.min(1, n * 3), whiteSpace: "nowrap", display: "flex", alignItems: "center", justifyContent: "center", gap: 34 }}>
            <span style={type(84, "#fff")}>Lines of code</span><span style={{ ...type(112, zero > 0.02 ? LIME : "#8d94a0"), fontVariantNumeric: "tabular-nums", minWidth: 90, textAlign: "center" }}>{lines.toLocaleString("en-US")}</span>
          </div>
        </div>
      )}
      {t > s0 - 0.05 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1110, display: "flex", justifyContent: "center", zIndex: 32 }}>
          <div style={{ ...card, borderRadius: 40, padding: "22px 48px 28px 38px", display: "flex", alignItems: "center", gap: 26, transform: `scale(${lerp(0.3, 1, p).toFixed(4)}) rotate(${lerp(-14, 3, Math.min(1, p)).toFixed(2)}deg)`, opacity: Math.min(1, p * 3) }}>
            <svg width={82} height={100} viewBox="0 0 92 112"><defs><clipPath id="bmf"><rect x={0} y={112 - 112 * fill} width={92} height={112} /></clipPath></defs><path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill="#dfe2e7" /><path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill="#ffc91f" clipPath="url(#bmf)" /></svg>
            <div style={type(108)}>Save this</div>
          </div>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------ step bar */

function Progress({ t }: { t: number }) {
  if (t < STEPS[0] + 0.12 || t > PUB + 0.3) return null;
  const cur = STEPS.reduce((k, s, i) => (t >= s - 0.05 ? i : k), 0);
  const o = ez(t, STEPS[0] + 0.12, STEPS[0] + 0.3) * (1 - ez(t, PUB, PUB + 0.25)) * (1 - ez(t, RISE - 0.05, RISE + 0.1) * (1 - ez(t, STEPS[1] - 0.05, STEPS[1] + 0.15)));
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

/* ------------------------------------------------------------ 1 one cable between Claude and Studio */

function Connect({ t }: { t: number }) {
  const c = pop(t, STEPS[0] + 0.5, 220);
  const s = pop(t, at("Connect") + 0.16, 220);
  const k = ez(t, PLUG - 0.34, PLUG, IN);
  const on = t > PLUG;
  const hit = on ? Math.exp(-(t - PLUG) * 7) : 0;
  const half = lerp(118, 0, k);
  const sag = lerp(150, 92, k) + 14 * Math.sin(t * 5) * (1 - k) + 40 * hit * Math.sin((t - PLUG) * 30);
  const Y = 590;
  const left = (x: number) => `M240 ${Y + 130}C240 ${Y + 130 + sag * 2.2} ${x - Math.min(170, (x - 240) * 0.62)} ${Y + 210 + sag} ${x} ${Y + 210 + sag}`;
  const chips: [string, number, number][] = [["AI icon", 300, at("Studio") + 0.18], ["\u2022\u2022\u2022", 150, at("Studio") + 0.36], ["Manage MCP Servers", 500, PLUG + 0.02]];
  const label = (w: string, p: number) => <div style={{ marginTop: 26, ...type(64), letterSpacing: "-0.05em", whiteSpace: "nowrap", opacity: Math.min(1, p * 2) }}>{w}</div>;
  const yc = Y + 210 + sag;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {([[1, c], [-1, s]] as const).map(([d, p]) => (
          <g key={d} transform={d < 0 ? "translate(1080 0) scale(-1 1)" : undefined} opacity={Math.min(1, p * 2)}>
            <path d={left(540 - half - 60)} fill="none" stroke={on ? LIME : "#23262d"} strokeWidth={26} strokeLinecap="round" /><path d={left(540 - half - 60)} fill="none" stroke={on ? "#d6ffac" : "#4a4f5a"} strokeWidth={7} strokeLinecap="round" strokeDasharray={on ? "26 44" : undefined} strokeDashoffset={on ? -d * t * 420 : 0} />
            <rect x={540 - half - 74} y={yc - 40} width={76} height={80} rx={14} fill="#23262d" /><rect x={540 - half - 60} y={yc - 26} width={12} height={52} rx={6} fill="#4a4f5a" />
            {d > 0 ? [-18, 18].map((y) => <rect key={y} x={540 - half} y={yc + y - 6} width={36 * (1 - k) + 2} height={12} rx={4} fill="#ffc91f" />) : null}
          </g>
        ))}
      </svg>
      <div style={{ position: "absolute", left: 60, width: 360, top: 330, display: "flex", flexDirection: "column", alignItems: "center", transform: `translateX(${(-160 * (1 - c)).toFixed(1)}px) scale(${(lerp(0.4, 1, c) * (1 + 0.05 * hit)).toFixed(4)})`, opacity: Math.min(1, c * 2) }}><ClaudeIcon size={290} spin={t * 40} />{label("Claude", c)}</div>
      <div style={{ position: "absolute", right: 40, width: 420, top: 330, display: "flex", flexDirection: "column", alignItems: "center", transform: `translateX(${(160 * (1 - s)).toFixed(1)}px) scale(${(lerp(0.4, 1, s) * (1 + 0.05 * hit)).toFixed(4)})`, opacity: Math.min(1, s * 2) }}>
        <svg width={290} height={290} viewBox="0 0 320 320" style={{ filter: "drop-shadow(0 30px 45px rgba(15,20,40,0.28))" }}><rect width={320} height={320} rx={75} fill="#1f2126" /><rect x={42} y={56} width={236} height={208} rx={24} fill="#8accff" /><path d="M42 80a24 24 0 0 1 24-24h188a24 24 0 0 1 24 24v16H42z" fill="#3a3d45" />{[66, 88, 110].map((x, i) => <circle key={x} cx={x} cy={76} r={7} fill={["#ff5f57", "#febc2e", "#28c840"][i]} />)}<path d="M160 160l84 42-84 42-84-42z" fill="#57c763" /><path d="M160 132l34 17-34 17-34-17z" fill="#ff8a4c" /><path d="M126 149v30l34 17v-30z" fill="#c9511b" /><path d="M194 149v30l-34 17v-30z" fill="#e8662a" /></svg>
        {label("Roblox Studio", s)}
      </div>
      {on && <div style={{ position: "absolute", left: 0, right: 0, top: yc - 74, display: "flex", justifyContent: "center", zIndex: 6 }}><div style={{ padding: "14px 40px 26px", borderRadius: 32, background: LIME, boxShadow: `inset 0 -12px 0 ${EDGE}, 0 24px 50px rgba(60,120,20,0.4)`, ...type(92, LIME_INK), display: "flex", alignItems: "center", gap: 20, transform: `scale(${pop(t, PLUG, 320).toFixed(4)}) rotate(${(-4 * hit).toFixed(2)}deg)` }}><Check size={72} />MCP</div></div>}
      {/* where it is in Studio */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1060, display: "flex", justifyContent: "center", gap: 18 }}>
        {chips.map(([w, wd, a], i) => { const q = pop(t, a, 280); return <div key={i} style={{ width: wd, height: 104, borderRadius: 26, background: INK, boxShadow: "inset 0 -9px 0 #000, 0 18px 40px rgba(15,20,40,0.25)", display: "flex", alignItems: "center", justifyContent: "center", gap: 16, paddingBottom: 8, boxSizing: "border-box", ...type(44, "#fff"), letterSpacing: "-0.04em", whiteSpace: "nowrap", transform: `scale(${lerp(0.4, 1, q).toFixed(4)})`, opacity: Math.min(1, q * 2) }}>{i === 0 && <svg width={50} height={50} viewBox="0 0 40 40"><g fill="none" stroke={LIME} strokeWidth={3.4}><ellipse cx={20} cy={20} rx={17} ry={7.5} transform="rotate(45 20 20)" /><ellipse cx={20} cy={20} rx={17} ry={7.5} transform="rotate(-45 20 20)" /></g></svg>}{w}</div>; })}
      </div>
      <Burst t={t} at={PLUG} x={540} y={yc} n={30} />
    </>
  );
}

/* ------------------------------------------------------------ by the way: Risebrick */

function Risebrick({ t }: { t: number }) {
  const inn = sp(t, RISE + 0.04, { damping: 15, stiffness: 150 });
  const soon = pop(t, at("way") + 0.05, 280);
  const w0 = at("join");
  const u0 = at("risebrickcom");
  const bar = pop(t, u0 - 0.04, 220);
  const url = "risebrick.com".slice(0, Math.max(0, Math.floor((t - u0 + 0.06) / 0.045)));
  const p0 = at("type") - 0.06;
  const box = pop(t, p0, 220);
  const txt = typedAt([["A pizza ", at("one")], ["tycoon", at("prompt")]], t);
  const go = at("prompt") + 0.38;
  const down = t > go && t < go + 0.14;
  const grow = go + 0.1;
  const up = ez(t, p0 - 0.12, p0 + 0.3, INOUT);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 1920, transform: `translateY(${lerp(150, 0, up).toFixed(1)}px)` }}>
        <div style={{ position: "absolute", left: 60, right: 60, top: 190, height: 606, borderRadius: 56, ...card, transform: `translateX(${(1100 * (1 - inn)).toFixed(1)}px) rotate(${(5 * (1 - Math.min(1, inn))).toFixed(2)}deg)` }}>
          <div style={{ position: "absolute", left: 38, top: 36 }}><RLogo t={t} from={RISE + 0.1} size={190} /></div>
          <div style={{ position: "absolute", left: 262, top: 58, ...type(136), whiteSpace: "nowrap" }}>Risebrick</div>
          <div style={{ position: "absolute", right: 34, top: 186, zIndex: 9 }}>{soon > 0.01 && <Stamp k={soon} size={46}>NOT OUT YET</Stamp>}</div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 256, textAlign: "center", whiteSpace: "nowrap", ...type(100), transform: `translateY(${(60 * (1 - Math.min(1, pop(t, w0, 230)))).toFixed(1)}px)`, opacity: Math.min(1, pop(t, w0, 230) * 2) }}>Join the <Slab k={ez(t, at("waitlist") - 0.05, at("waitlist") + 0.2)}><span style={type(100, LIME_INK)}>waitlist</span></Slab></div>
          {bar > 0.01 && <div style={{ position: "absolute", left: 36, right: 36, top: 384, height: 146, borderRadius: 40, background: INK, boxShadow: "inset 0 -12px 0 #000", display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 12, boxSizing: "border-box", transform: `scale(${lerp(0.5, 1, bar).toFixed(4)})`, opacity: Math.min(1, bar * 2), ...type(108, "#fff"), letterSpacing: "-0.055em", whiteSpace: "nowrap" }}>{url}</div>}
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 20, textAlign: "center", fontFamily: SANS, fontSize: 30, fontWeight: 600, color: "#7b828d", letterSpacing: "-0.02em" }}>Risebrick is 18+. Not affiliated with Roblox or Anthropic.</div>
        </div>
      </div>
      {box > 0.01 && (
        <div style={{ position: "absolute", left: 60, right: 60, top: 826, height: 164, borderRadius: 44, background: "#fff", boxShadow: `0 40px 90px rgba(15,20,40,0.18), inset 0 0 0 7px ${LIME}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 26px 0 44px", boxSizing: "border-box", transform: `scale(${lerp(0.5, 1, box).toFixed(4)})`, opacity: Math.min(1, box * 2), zIndex: 12 }}>
          <div style={{ ...type(76), whiteSpace: "nowrap" }}>{txt || <span style={{ color: "#b4b9c1" }}>One prompt</span>}{t < go && caret(t) && <span style={{ color: BLUE, fontWeight: 500 }}>|</span>}</div>
          <div style={{ padding: "16px 40px 28px", borderRadius: 28, background: LIME, boxShadow: `inset 0 ${down ? -4 : -11}px 0 ${EDGE}`, transform: `translateY(${down ? 7 : 0}px) scale(${down ? 0.95 : 1})`, ...type(70, LIME_INK) }}>Build</div>
        </div>
      )}
      {t > grow && (
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, clipPath: "inset(960px 0 0 0)" }}>
          <g transform="translate(748 1480) scale(0.58)" style={{ filter: "drop-shadow(0 20px 26px rgba(15,20,40,0.25))" }}><Shop t={t} g={[grow - 0.1, grow, grow + 0.08]} /></g>
        </svg>
      )}
      <Burst t={t} at={grow + 0.62} x={748} y={1080} n={26} />
    </>
  );
}

/* ------------------------------------------------------------ 2 the idea: the shop grows */

const IDEA: [string, number][] = [["A pizza ", at("pizza", 1)], ["shop that ", at("shop")], ["grows with ", at("grows")], ["every ", at("every")], ["order", at("order")]];
const SENT = at("order") + 0.36;
const ORDERS = [at("shop") + 0.2, at("that") + 0.16, at("grows") + 0.24, at("with", 4) + 0.12, at("every") + 0.14, at("order") + 0.02, at("order") + 0.2, at("order") + 0.38];

function Town({ w, h, ground, t }: { w: number; h: number; ground: number; t: number }) {
  return (
    <>
      <rect width={w} height={h} fill="#8fd0ff" />
      {[[140, 70, 1], [560, 40, 0.8], [860, 110, 1.1]].map(([x, y, s], i) => <g key={i} transform={`translate(${(((x + t * 14) % (w + 200)) - 100).toFixed(1)} ${y}) scale(${s})`} fill="#fff" opacity={0.92}><rect x={-70} y={0} width={140} height={34} rx={10} /><rect x={-34} y={-24} width={80} height={40} rx={10} /></g>)}
      <path d={`M0 ${ground - 70}h${w}v${h}H0z`} fill="#5ec56a" />
      {[[70, 1], [905, 1.1]].map(([q, s]) => <g key={q} transform={`translate(${q} ${ground - 44}) scale(${s})`}><rect x={-13} y={-70} width={26} height={74} fill="#8a5a34" /><rect x={-58} y={-172} width={116} height={112} rx={12} fill="#3fae52" /><rect x={-36} y={-212} width={72} height={52} rx={10} fill="#4cc261" /></g>)}
      <path d={`M0 ${ground - 24}h${w}v${h}H0z`} fill="#dfe3e9" />{Array.from({ length: 13 }, (_, i) => <rect key={i} x={-20 + i * 80} y={ground - 24} width={40} height={h} fill="#d2d7df" />)}
    </>
  );
}

function Idea({ t }: { t: number }) {
  const box = pop(t, STEPS[1] + 0.12, 220);
  const send = t > SENT;
  const txt = typedAt(IDEA, t);
  const view = pop(t, at("Tell") - 0.05, 200);
  const a = at("shop") - 0.1;
  const b = at("grows") - 0.02;
  const c = at("every") - 0.06;
  const z = lerp(lerp(1.15, 0.86, ez(t, b - 0.1, b + 0.35, INOUT)), 0.56, ez(t, c - 0.05, c + 0.45, INOUT));
  const n = ORDERS.filter((o) => t >= o).length;
  const last = ORDERS[Math.max(0, n - 1)];
  return (
    <>
      <div style={{ position: "absolute", left: 60, right: 60, top: 300, borderRadius: 34, ...card, padding: "30px 38px", transform: `scale(${lerp(0.7, 1, box)})`, opacity: Math.min(1, box * 2), zIndex: 20 }}>
        <div style={{ fontFamily: SANS, fontSize: 32, fontWeight: 700, color: GREY, marginBottom: 12 }}>Ask Claude</div>
        <div style={{ ...type(72), fontWeight: 700, letterSpacing: "-0.045em", lineHeight: 1.12, height: 168, width: 780 }}>{txt || <span style={{ color: "#b4b9c1" }}>Your game idea</span>}{!send && caret(t) && <span style={{ color: BLUE }}>|</span>}</div>
        <div style={{ position: "absolute", right: 28, bottom: 28, width: 96, height: 96, borderRadius: 26, background: send ? LIME : INK, boxShadow: `inset 0 -8px 0 ${send ? EDGE : "#000"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${send && t < SENT + 0.14 ? 0.84 : 1})` }}><Up size={50} color={send ? LIME_INK : "#fff"} /></div>
      </div>
      <div style={{ position: "absolute", left: 60, top: 624, width: 960, height: 560, borderRadius: 38, overflow: "hidden", background: "#8fd0ff", boxShadow: "0 40px 90px rgba(15,20,40,0.24)", transform: `translateY(${((1 - Math.min(1, view)) * 120).toFixed(1)}px) scale(${lerp(0.8, 1, view).toFixed(4)})`, opacity: Math.min(1, view * 2) }}>
        <svg width={960} height={560} viewBox="0 0 960 560" style={{ position: "absolute", inset: 0 }}>
          <Town w={960} h={560} ground={470} t={t} />
          <g transform={`translate(480 470) scale(${z.toFixed(4)})`}>
            {t < a && <rect x={-150} y={-262} width={300} height={262} rx={14} fill="rgba(255,255,255,0.28)" stroke="#fff" strokeWidth={6} strokeDasharray="22 16" strokeDashoffset={-t * 40} />}
            <Shop t={t} g={[a, b, c]} />
            {ORDERS.map((o, i) => { const s = i % 2 ? 1 : -1; const end = s * (200 + Math.floor(i / 2) * 104); const k = ez(t, o - 0.55, o, OUTEASE); return k > 0 && <g key={i} transform={`translate(${lerp(s * 900, end, k).toFixed(1)} ${(34 + (i % 3) * 12 - (k >= 1 ? 22 * Math.abs(Math.sin((t - o) * 8)) : 0)).toFixed(1)}) scale(1.35)`}><Guy look={PEOPLE[i % 5]} dir={k < 1 ? -s : 0} swing={t * 18 + i} amp={k < 0.97 ? 1 : 0} arms={k < 0.97 ? "swing" : "up"} /></g>; })}
          </g>
        </svg>
        <div style={{ position: "absolute", left: 24, top: 22, padding: "10px 28px 18px", borderRadius: 22, background: "rgba(10,12,18,0.78)", ...type(58, LIME), letterSpacing: "-0.04em", transform: `scale(${(1 + 0.12 * (n ? Math.exp(-(t - last) * 12) : 0)).toFixed(4)})`, transformOrigin: "0 0", opacity: n ? 1 : 0 }}>{n} {n === 1 ? "order" : "orders"}</div>
      </div>
      <Burst t={t} at={c + 0.7} x={540} y={860} n={26} />
    </>
  );
}

/* ------------------------------------------------------------ 3 play, complain, fix */

const SEATS = [150, 370, 590, 810];
const CMD: [string, number][] = [["Make ", at("make", 2)], ["the ", at("the", 4)], ["pizzas ", at("pizzas")], ["faster!", at("faster")]];

function Counter({ t }: { t: number }) {
  const live = Math.max(0, t - PLAY - 0.1);
  const quick = Math.max(0, t - FAST);
  const roll = live * 26 + quick * 620 * Math.min(1, quick * 3);
  const angry = t > HEY && t < FAST;
  const done = SEATS.map((_, i) => FAST + 0.24 + i * 0.13);
  const shakeOven = t > FAST ? 4 * Math.sin(t * 60) : 0;
  return (
    <svg width={960} height={880} viewBox="0 0 960 880" style={{ position: "absolute", left: 0, top: 0 }}>
      <rect width={960} height={880} fill="#ffcf8a" />
      {Array.from({ length: 6 }, (_, r) => Array.from({ length: 11 }, (_, i) => <rect key={`${r}${i}`} x={i * 100 - (r % 2) * 50 + 4} y={r * 70 + 4} width={92} height={62} rx={6} fill={(i + r) % 3 ? "#ffd89f" : "#ffc97d"} />))}
      <path d="M0 520h960v360H0z" fill="#e6ded2" />{Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${i * 200 - 60} 880l${110 - i * 22} -300h70l${-30 - i * 4} 300z`} fill="#dbd1c2" />)}
      {/* oven */}
      <g transform={`translate(${shakeOven.toFixed(1)} 0)`}><rect x={26} y={210} width={250} height={270} rx={22} fill="#8f4a2a" /><rect x={26} y={210} width={250} height={44} rx={16} fill="#6f3720" /><path d="M64 470v-78a87 87 0 0 1 174 0v78z" fill="#2a150e" /><path d={`M84 470q14 ${-80 - 20 * Math.sin(t * 13)} 44 -50q14 ${-60 - 20 * Math.sin(t * 17)} 44 -4q14 ${-40 + 12 * Math.sin(t * 15)} 46 54z`} fill="#ff8a2a" /><path d={`M112 470q14 ${-44 - 14 * Math.sin(t * 16)} 34 -16q14 -34 42 16z`} fill="#ffd84d" /><rect x={118} y={90} width={66} height={130} fill="#6f3720" />
        {[0, 1, 2].map((i) => { const u = (t * (t > FAST ? 1.7 : 0.45) + i / 3) % 1; return <circle key={i} cx={151 + 26 * Math.sin(u * 5 + i)} cy={84 - 120 * u} r={16 + 26 * u} fill="#fff" opacity={0.6 * (1 - u)} />; })}</g>
      {/* belt */}
      <rect x={150} y={452} width={830} height={62} rx={18} fill="#3a3f49" /><rect x={150} y={452} width={830} height={20} rx={10} fill="#5a606c" />
      {Array.from({ length: 16 }, (_, i) => <rect key={i} x={150 + ((i * 56 + roll) % 880)} y={480} width={26} height={26} rx={6} fill="#4b515d" />)}
      {t > PLAY && Array.from({ length: 7 }, (_, i) => { const x = 230 + roll - i * 190; return x > 226 && x < 1080 && <g key={i} transform={`translate(${x.toFixed(1)} 448) scale(0.66 0.26)`}><Pizza /></g>; })}
      {t > PLAY && t < FAST && <g transform={`translate(${(360 + live * 26).toFixed(1)} 446)`}>{/* a snail overtakes the pizza */}<path d="M-52 4q-6 -24 18 -24h60q12 -2 14 -26q12 0 12 18q0 32 -30 32z" fill="#8bd05a" /><circle cx={-8} cy={-34} r={32} fill="#c9762a" /><circle cx={-8} cy={-34} r={20} fill="#e39a45" /><circle cx={-8} cy={-34} r={9} fill="#c9762a" /><circle cx={36} cy={-50} r={6} fill="#fff" /><circle cx={49} cy={-50} r={6} fill="#fff" /><circle cx={37} cy={-50} r={3} fill={INK} /><circle cx={50} cy={-50} r={3} fill={INK} /></g>}
      {/* flying pizzas */}
      {SEATS.map((x, i) => [0, 1].map((r) => { const u = (t - done[i] + 0.34 - r * 0.42) / 0.34; return u > 0 && u < 1 && <g key={`${i}${r}`} transform={`translate(${lerp(190, x, u).toFixed(1)} ${(lerp(440, 520, u) - 330 * Math.sin(Math.PI * u)).toFixed(1)}) rotate(${(u * 540).toFixed(0)}) scale(0.62)`}><Pizza /></g>; }))}
      {/* customers */}
      {SEATS.map((x, i) => {
        const got = t > done[i];
        const me = i === 2;
        const rage = me && angry;
        const inn = ez(t, STEPS[2] + 0.1 + i * 0.06, STEPS[2] + 0.5 + i * 0.06, OUTEASE);
        const j = got ? 40 * Math.abs(Math.sin((t - done[i]) * 8)) : rage ? 12 * Math.abs(Math.sin(t * 16)) : 0;
        const stack = t > done[i] + 0.42 ? 2 : 1;
        return (
          <g key={i} transform={`translate(${(x + (1 - inn) * 900).toFixed(1)} ${(836 - j).toFixed(1)}) scale(${me ? 2.05 : 1.75})`}>
            <ellipse cx={0} cy={2 + j / 2} rx={38} ry={8} fill="rgba(10,20,30,0.2)" />
            <Guy look={rage ? { ...PEOPLE[1], shirt: "#ff3b4e" } : PEOPLE[[3, 0, 1, 2][i]]} arms={got ? "up" : rage ? "reach" : "down"} swing={t * 18} amp={rage ? 0.35 : 0} mood={got ? "happy" : rage ? "angry" : t > FAST ? "wow" : t > PLAY + 0.3 ? "asleep" : "happy"} />
            {rage && [0, 1, 2, 3].map((q) => { const u = (t * 2.4 + q / 4) % 1; const s = q % 2 ? 1 : -1; return <circle key={q} cx={s * (32 + 34 * u)} cy={-132 - 30 * u} r={5 + 10 * u} fill="#fff" opacity={0.9 * (1 - u)} />; })}
            {got && Array.from({ length: stack }, (_, q) => <g key={q} transform={`translate(0 ${-160 - q * 16}) scale(0.52 0.2)`}><Pizza /></g>)}
          </g>
        );
      })}
    </svg>
  );
}

function Play({ t }: { t: number }) {
  const p = pop(t, STEPS[2] + 0.12, 200);
  const b = pop(t, STEPS[2] + 0.56, 240);
  const down = t > PLAY && t < PLAY + 0.14;
  const gone = ez(t, PLAY + 0.1, PLAY + 0.24, IN);
  const hey = t > HEY ? Math.exp(-(t - HEY) * 5) : 0;
  const wow = t > FAST ? Math.exp(-(t - FAST) * 4) : 0;
  const ask = pop(t, SLOW + 0.06, 230);
  const txt = typedAt(CMD, t);
  const sent = FAST - 0.02;
  const lift = ez(t, sent + 0.16, sent + 0.4, IN);
  const cash = t > FAST ? 3 + Math.floor(Math.max(0, t - FAST - 0.2) * 640) : 3;
  const zoom = 1 + 0.5 * ez(t, HEY - 0.04, HEY + 0.16, OUTEASE) * (1 - ez(t, SLOW - 0.04, SLOW + 0.3, INOUT));
  return (
    <>
      <div style={{ position: "absolute", left: 60, top: 290, width: 960, height: 880, borderRadius: 42, overflow: "hidden", background: "#ffcf8a", boxShadow: "0 50px 110px rgba(15,20,40,0.3)", transform: `translate(${((16 * hey + 9 * wow) * Math.sin(t * 70)).toFixed(1)}px, ${((12 * hey + 7 * wow) * Math.sin(t * 57)).toFixed(1)}px) scale(${lerp(0.7, 1, p).toFixed(4)})`, opacity: Math.min(1, p * 2) }}>
        <div style={{ position: "absolute", inset: 0, transform: `scale(${zoom.toFixed(4)})`, transformOrigin: "62% 78%" }}><Counter t={t} /></div>
        {gone < 1 && <div style={{ position: "absolute", inset: 0, background: `rgba(12,18,34,${(0.34 * (1 - gone)).toFixed(3)})` }} />}
        {gone >= 1 && <div style={{ position: "absolute", right: 28, top: 28, padding: "12px 30px 20px", borderRadius: 24, background: "rgba(10,12,18,0.78)", ...type(70, t > FAST ? LIME : "#fff"), letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }}>${cash.toLocaleString("en-US")}</div>}
        {t > SLOW && lift < 1 && (
          <div style={{ position: "absolute", left: 36, right: 36, top: 150, height: 196, borderRadius: 40, ...card, boxShadow: `0 40px 90px rgba(15,20,40,0.35), inset 0 0 0 7px ${LIME}`, padding: "24px 36px", boxSizing: "border-box", transform: `translateY(${(-420 * lift).toFixed(1)}px) scale(${lerp(0.5, 1, ask).toFixed(4)})`, opacity: Math.min(1, ask * 2) }}>
            <div style={{ fontFamily: SANS, fontSize: 32, fontWeight: 700, color: GREY, marginBottom: 6 }}>Ask Claude</div>
            <div style={{ ...type(74), fontWeight: 700, letterSpacing: "-0.05em", whiteSpace: "nowrap" }}>{txt || <span style={{ color: "#b4b9c1" }}>What should change?</span>}{t < sent && caret(t) && <span style={{ color: BLUE }}>|</span>}</div>
          </div>
        )}
      </div>
      {b > 0.01 && gone < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", zIndex: 20 }}>
          <div style={{ width: 420, height: 176, borderRadius: 44, background: LIME, boxShadow: `inset 0 ${down ? -6 : -18}px 0 ${EDGE}, 0 40px 80px rgba(0,0,0,0.4)`, display: "flex", alignItems: "center", justifyContent: "center", gap: 26, paddingBottom: down ? 0 : 14, boxSizing: "border-box", transform: `translateY(${down ? 12 : 0}px) scale(${(b * lerp(1, 0.3, gone)).toFixed(4)})`, opacity: 1 - gone }}>
            <svg width={76} height={86} viewBox="0 0 76 86"><path d="M8 8v70l60-35z" fill={LIME_INK} stroke={LIME_INK} strokeWidth={12} strokeLinejoin="round" /></svg><span style={type(112, LIME_INK)}>Play</span>
          </div>
        </div>
      )}
      {t < HEY && <Cursor t={t} path={[[STEPS[2] + 0.6, 860, 1120], [PLAY, 640, 770, true], [PLAY + 0.3, 920, 1080]]} />}
      <Burst t={t} at={FAST + 0.3} x={540} y={640} n={34} />
    </>
  );
}

function Skeptic({ t }: { t: number }) {
  const list = TAKE.filter((w) => w.sp);
  const out = ez(t, SLOW - 0.06, SLOW + 0.16, IN);
  if (t < HEY || out >= 1) return null;
  const p = sp(t, HEY, { damping: 14, stiffness: 240 });
  return (
    <div style={{ position: "absolute", right: 50, top: 1196, width: 700, display: "flex", gap: 18, alignItems: "flex-end", flexDirection: "row-reverse", transform: `translate3d(${((1 - p) * 500 + out * 300).toFixed(1)}px, 0, 0) scale(${lerp(0.7, 1, p).toFixed(4)})`, transformOrigin: "100% 100%", opacity: Math.min(1, p * 2) * (1 - out), zIndex: 90 }}>
      <svg width={118} height={118} viewBox="0 0 40 40" style={{ flexShrink: 0 }}><rect x="2" y="2" width="36" height="36" rx="10" fill="#ffcf3f" /><circle cx="13" cy="16" r="5.4" fill="#fff" /><circle cx="27" cy="16" r="5.4" fill="#fff" /><circle cx="13" cy="16.6" r="2" fill={INK} /><circle cx="27" cy="16.6" r="2" fill={INK} /><ellipse cx="20" cy="29" rx="5" ry="4.6" fill={INK} /></svg>
      <div style={{ ...card, borderRadius: "34px 34px 8px 34px", padding: "24px 36px 30px", ...type(70), lineHeight: 1.12, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>{list.map((w, i) => <span key={i} style={{ opacity: t >= w.s - 0.05 ? 1 : 0.18 }}>{i === 1 && <br />}{w.w} </span>)}</div>
    </div>
  );
}

/* ------------------------------------------------------------ publish: the first player */

function Publish({ t }: { t: number }) {
  const b = pop(t, PUB + 0.08, 240);
  const down = t > CLICK && t < CLICK + 0.14;
  const gone = ez(t, CLICK + 0.12, CLICK + 0.3, IN);
  const view = sp(t, CLICK + 0.1, { damping: 16, stiffness: 150 });
  const roll = sp(t, BOOM, { damping: 12, stiffness: 170 });
  const land = BOOM + 0.34;
  const fall = ez(t, BOOM - 0.02, land, IN);
  const ring = ez(t, land, land + 0.6, OUTEASE);
  const hop = t > land ? 34 * Math.abs(Math.sin((t - land) * 7)) : 0;
  const sq = t > land ? Math.exp(-(t - land) * 10) : 0;
  const shake = t > land ? Math.exp(-(t - land) * 6) : 0;
  const lab = pop(t, at("your", 3) - 0.02, 250);
  return (
    <>
      {gone < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 590, display: "flex", justifyContent: "center" }}>
          <div style={{ width: 760, height: 260, borderRadius: 64, background: "#2f7bff", boxShadow: `inset 0 ${down ? -8 : -26}px 0 #1a55c4, 0 50px 100px rgba(30,80,200,0.4)`, display: "flex", alignItems: "center", justifyContent: "center", gap: 34, paddingBottom: down ? 0 : 20, boxSizing: "border-box", transform: `translateY(${down ? 18 : 0}px) scale(${(b * lerp(1, 1.5, gone)).toFixed(4)})`, opacity: 1 - gone }}>
            <svg width={120} height={120} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" style={{ transform: `translateY(${(-6 * Math.abs(Math.sin(t * 7))).toFixed(1)}px)` }}><path d="M12 16V4M6 9l6-6 6 6M4 20h16" /></svg><span style={type(152, "#fff")}>Publish</span>
          </div>
        </div>
      )}
      {view > 0.005 && (
        <div style={{ position: "absolute", left: 60, top: 430, width: 960, height: 760, borderRadius: 42, overflow: "hidden", background: "#8fd0ff", boxShadow: "0 50px 110px rgba(15,20,40,0.3)", transform: `translate(${(12 * shake * Math.sin(t * 60)).toFixed(1)}px, ${((1 - view) * 700 + 14 * shake * Math.sin(t * 47)).toFixed(1)}px)`, opacity: Math.min(1, view * 2) }}>
          <svg width={960} height={760} viewBox="0 0 960 760" style={{ position: "absolute", inset: 0 }}>
            <Town w={960} h={760} ground={600} t={t} />
            <g transform="translate(620 600) scale(0.56)"><Shop t={t} g={[-9, -9, -9]} /></g>
            {t > BOOM - 0.02 && <g opacity={1 - ez(t, land, land + 0.4)}><rect x={150} y={0} width={180} height={690} fill="#fff" opacity={0.35} /><rect x={190} y={0} width={100} height={690} fill="#fff" opacity={0.5} /></g>}
            {ring > 0 && ring < 1 && [1, 0.6].map((s) => <ellipse key={s} cx={240} cy={690} rx={260 * ring * s} ry={56 * ring * s} fill="none" stroke="#fff" strokeWidth={14 * (1 - ring)} />)}
            {t > BOOM - 0.02 && <g transform={`translate(240 ${(690 - 760 * (1 - fall) - hop).toFixed(1)}) scale(${(2.5 * (1 + 0.16 * sq)).toFixed(4)} ${(2.5 * (1 - 0.22 * sq)).toFixed(4)})`}><ellipse cx={0} cy={2 + hop / 2.5} rx={38} ry={8} fill="rgba(10,20,30,0.22)" /><Guy look={PEOPLE[0]} arms={t > land ? "up" : "down"} mood={t > land ? "happy" : "wow"} /></g>}
          </svg>
          {lab > 0.01 && <div style={{ position: "absolute", left: 0, right: 0, top: 54, textAlign: "center", whiteSpace: "nowrap", transform: `scale(${lerp(0.4, 1, lab).toFixed(4)}) rotate(-2deg)`, opacity: Math.min(1, lab * 3) }}><Slab><span style={type(100, LIME_INK)}>Your first player!</span></Slab></div>}
        </div>
      )}
      {view > 0.005 && (
        <div style={{ position: "absolute", left: 60, right: 60, top: 206, height: 190, borderRadius: 44, background: INK, boxShadow: "inset 0 -14px 0 #000, 0 30px 70px rgba(15,20,40,0.35)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 56px 12px", boxSizing: "border-box", transform: `translateY(${((1 - view) * -420).toFixed(1)}px) scale(${(1 + 0.07 * shake).toFixed(4)})` }}>
          <span style={type(100, "#fff")}>Players online</span>
          <span style={{ position: "relative", width: 130, height: 150, overflow: "hidden" }}><span style={{ position: "absolute", left: 0, right: 0, top: 10, textAlign: "center", ...type(146, "#8d94a0"), transform: `translateY(${(-150 * roll).toFixed(1)}px)` }}>0</span><span style={{ position: "absolute", left: 0, right: 0, top: 10, textAlign: "center", ...type(146, LIME), transform: `translateY(${(150 * (1 - roll)).toFixed(1)}px)` }}>1</span></span>
        </div>
      )}
      <Cursor t={t} path={[[PUB + 0.12, 900, 1120], [CLICK, 700, 760, true], [CLICK + 0.24, 940, 1040]]} />
      <Burst t={t} at={land} x={300} y={1080} n={46} />
      <Burst t={t} at={land + 0.12} x={760} y={620} n={30} />
    </>
  );
}

/* ------------------------------------------------------------ what would your first game be? */

function Question({ t }: { t: number }) {
  const box = pop(t, ASK + 0.42, 230);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 206, textAlign: "center" }}>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="What" a={at("what") - 0.05} size={160} /><Word t={t} w="would" a={at("would")} size={160} /></div>
        <div style={{ marginTop: 6 }}><Slab k={ez(t, at("your", 4) - 0.1, at("your", 4) + 0.14)}><Word t={t} w="your" a={at("your", 4)} size={160} color={LIME_INK} /><Word t={t} w="first" a={at("first", 3)} size={160} color={LIME_INK} /></Slab></div>
        <div style={{ marginTop: 10, whiteSpace: "nowrap" }}><Word t={t} w="game" a={at("game", 3)} size={168} /><Word t={t} w="be?" a={at("be")} size={168} /></div>
      </div>
      <div style={{ position: "absolute", left: 80, right: 80, top: 808, height: 170, borderRadius: 85, ...card, display: "flex", alignItems: "center", gap: 28, padding: "0 40px", boxSizing: "border-box", transform: `scale(${lerp(0.6, 1, box).toFixed(4)})`, opacity: Math.min(1, box * 2) }}>
        <svg width={92} height={92} viewBox="0 0 48 48"><path d="M24 6C13 6 4 13 4 22c0 5 3 9 7 12l-2 9 10-6c2 .5 3 .5 5 .5 11 0 20-7 20-15.500S35 6 24 6z" fill={INK} />{[15, 24, 33].map((x) => <circle key={x} cx={x} cy={22} r={2.8} fill="#fff" />)}</svg>
        <div style={{ ...type(78, "#8d94a0"), fontWeight: 700, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>Comment your idea{caret(t) && <span style={{ color: BLUE }}>|</span>}</div>
      </div>
      <div style={{ position: "absolute", left: 190, right: 190, top: 1016, height: 140, borderRadius: 40, background: INK, boxShadow: "inset 0 -11px 0 #000, 0 30px 60px rgba(15,20,40,0.3)", display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 10, boxSizing: "border-box", transform: `scale(${lerp(0.6, 1, pop(t, ASK + 0.14, 240)).toFixed(4)})`, opacity: Math.min(1, pop(t, ASK + 0.14, 240) * 2), ...type(84, "#fff"), letterSpacing: "-0.055em" }}>risebrick.com</div>
      {[[140, 1, 0], [955, -1, 0.12]].map(([x, d, o], i) => { const l = sp(t, ASK + 0.2 + o, { damping: 13, stiffness: 90 }); return l > 0.005 && <svg key={i} width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}><g transform={`translate(${(x - d * 420 * (1 - l)).toFixed(1)} ${(1300 + 16 * Math.sin(t * 4 + i * 2)).toFixed(1)}) rotate(${(d * t * 50).toFixed(1)}) scale(${i ? 1.05 : 0.9})`}><Pizza /></g></svg>; })}
    </>
  );
}

/* ------------------------------------------------------------ camera, sound, main */

function camera(t: number) {
  let s = 1 + 0.01 * Math.sin(t * 0.5) + 0.07 * (1 - ez(t, 0, 0.5, OUTEASE));
  for (const p of [...STEPS, at("AI"), at("zero") + 0.46, PLUG, at("risebrickcom"), at("whole"), at("grows"), at("every"), PLAY, HEY, FAST, CLICK, BOOM + 0.34, ASK]) {
    const k = t - p + 0.08;
    if (k > 0 && k < 1.2) s += 0.022 * (k / 0.12) * Math.exp(1 - k / 0.12);
  }
  return s;
}

function Sound() {
  const keys = (a: number, b: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / 0.085)) }, (_, i) => ({ at: a + i * 0.085, file: `key-${(i % 4) + 1}`, volume: 0.24 }));
  const ticks = (a: number, b: number, d: number, v: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / d)) }, (_, i) => ({ at: a + i * d, file: "tick", volume: v }));
  const thud = (g: [number, number, number], v: number) => [g[0] + 0.24, g[0] + 0.44, g[1] + 0.24, g[1] + 0.46, g[2] + 0.44, g[2] + 0.7].map((a) => ({ at: a, file: "impact", volume: v }));
  const u0 = at("risebrickcom");
  const whole = at("prompt") + 0.48;
  const fx: { at: number; file: string; volume: number; len?: number }[] = [
    { at: 0, file: "impact", volume: 0.42 }, ...thud([-2, 0.12, 0.72], 0.26).filter((s) => s.at > 0.1), { at: at("AI") - 0.02, file: "impact", volume: 0.42 }, { at: at("AI") + 0.05, file: "coin", volume: 0.34 },
    { at: at("Even") - 0.04, file: "whoosh", volume: 0.32 }, ...ticks(at("zero"), at("zero") + 0.46, 0.05, 0.4), { at: at("zero") + 0.46, file: "impact", volume: 0.42 }, { at: at("Save") - 0.04, file: "whoosh", volume: 0.3 }, { at: at("Save") + 0.2, file: "coin", volume: 0.36 },
    ...STEPS.flatMap((s) => [{ at: s - 0.08, file: "whoosh", volume: 0.42 }, { at: s, file: "impact", volume: 0.3 }]),
    { at: STEPS[0] + 0.5, file: "click", volume: 0.5 }, { at: at("Connect") + 0.16, file: "click", volume: 0.5 }, { at: at("Studio") + 0.18, file: "click", volume: 0.42 }, { at: at("Studio") + 0.36, file: "click", volume: 0.42 }, { at: PLUG - 0.3, file: "whoosh", volume: 0.34 }, { at: PLUG, file: "impact", volume: 0.55 }, { at: PLUG + 0.06, file: "coin", volume: 0.44 },
    { at: RISE, file: "whoosh", volume: 0.42 }, { at: at("way"), file: "impact", volume: 0.26 }, { at: at("waitlist"), file: "click", volume: 0.5 }, ...keys(u0, u0 + 0.6), { at: at("type") - 0.08, file: "whoosh", volume: 0.28 }, ...keys(at("one", 2), at("prompt") + 0.3), { at: at("prompt") + 0.38, file: "click", volume: 0.8 }, ...thud([whole - 0.1, whole, whole + 0.08], 0.22), { at: whole + 0.64, file: "coin", volume: 0.42 },
    ...keys(at("pizza", 1), SENT - 0.1), ...ORDERS.map((a) => ({ at: a, file: "coin", volume: 0.2 })), ...thud([at("shop") - 0.1, at("grows") - 0.02, at("every") - 0.06], 0.24), { at: SENT, file: "click", volume: 0.7 },
    { at: PLAY, file: "click", volume: 0.85 }, ...ticks(PLAY + 0.2, HEY - 0.1, 0.2, 0.3), { at: HEY - 0.04, file: "whoosh", volume: 0.42 }, { at: HEY, file: "impact", volume: 0.6 }, { at: SLOW, file: "whoosh", volume: 0.3 }, ...keys(at("make", 2), FAST - 0.1), { at: FAST - 0.02, file: "click", volume: 0.8 }, { at: FAST + 0.1, file: "whoosh", volume: 0.5 }, ...[0, 1, 2, 3].map((i) => ({ at: FAST + 0.24 + i * 0.13, file: "coin", volume: 0.34 })),
    { at: PUB - 0.04, file: "whoosh", volume: 0.36 }, { at: CLICK, file: "click", volume: 0.9 }, { at: CLICK + 0.08, file: "whoosh", volume: 0.42 }, { at: BOOM + 0.33, file: "impact", volume: 0.72 }, { at: BOOM + 0.42, file: "coin", volume: 0.55 }, { at: at("your", 3), file: "click", volume: 0.4 },
    { at: ASK, file: "whoosh", volume: 0.4 }, { at: at("first", 3), file: "impact", volume: 0.4 }, { at: LOOP - 0.08, file: "whoosh", volume: 0.32 },
  ];
  return (
    <>
      <Sequence from={Math.round(VO * 60)} layout="none"><Audio src={staticFile("voiceover/first-game.mp3")} /></Sequence>
      {fx.map((s, i) => <Sequence key={i} from={Math.max(0, Math.round(s.at * 60))} durationInFrames={Math.round((s.len ?? 2) * 60)} layout="none"><Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} /></Sequence>)}
    </>
  );
}

export function FirstGame({ sound = true }: { sound?: boolean }) {
  const t = useCurrentFrame() / 60;
  const scenes: [React.FC<{ t: number }>, number][] = [[Hook, 0], [Connect, STEPS[0]], [Risebrick, RISE], [Idea, STEPS[1]], [Play, STEPS[2]], [Publish, PUB], [Question, ASK]];
  const loud = t < STEPS[0] - 0.05 || (t > RISE - 0.02 && t < STEPS[1] - 0.05) || (t > HEY && t < SLOW) || t > BOOM - 0.06;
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
