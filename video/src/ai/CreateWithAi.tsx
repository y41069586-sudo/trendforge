/**
 * "Want to create Roblox games with AI?" (9:16, 60 fps, 33.6 s). Same look as the owner's best
 * performing short ("How to build Roblox games with AI", src/guide): black Geist headlines, lime
 * slab, strips of real Roblox thumbnails (reference only), step bar, number slam, light panels with
 * a pointer, skeptic bubble, isometric build. New story: the Risebrick MCP in Claude, one idea, a
 * haunted school with a jumpscare, then the website for everyone without Claude and the waitlist.
 * Risebrick is not out yet and the video says so.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Captions, Cursor, IsoBox, RLogo, Stage, StepSlam, Toggle, pop } from "../guide/Guide";
import { BG, BLUE, Burst, Check, GREY, IN, INK, INOUT, LIME, LIME_INK, SANS, WavyGrid, caret, ez, lerp, sp, type } from "../short/kit";
import { episode } from "../two/kit";
import LAYOUT from "./layout.json";
import RAW from "./words.json";

export const AI_DURATION = 2016;
const END = AI_DURATION / 60;
type W = { w: string; s: number; e: number; sp?: string };
const { VO, WORDS, at: raw, Mascot } = episode({ raw: RAW, layout: LAYOUT, tips: {}, dir: "ai", frames: AI_DURATION, keywords: "" });
const at = (w: string, n = 1) => raw(w, n) - 0.05;
const TAKE: W[] = (RAW as W[]).map((w, i) => ({ ...w, ...WORDS[i], w: w.w }));
const RED = "#ff3b4e";
const EDGE = "#5fae1f";
const MONO = "'Geist Mono', ui-monospace, monospace";
const card: React.CSSProperties = { background: "#fff", boxShadow: "0 40px 90px rgba(15,20,40,0.18), inset 0 0 0 3px #e7e9ee" };

const STEPS = [at("Step", 1), at("Step", 2), at("Step", 3)];
const SCARE = at("jumpscare") + 0.02;
const BRO = at("Bro") - 0.12;
const EASY = at("Easy") - 0.03;
const JOIN = at("join");
const COMMENT = at("comment") - 0.05;
const LOOP = END - 0.42;

/* ------------------------------------------------------------ small parts */

const Slab = ({ children, k = 1, style }: { children: React.ReactNode; k?: number; style?: React.CSSProperties }) => (
  <span style={{ position: "relative", display: "inline-block", padding: "0 26px 14px", ...style }}>
    <span style={{ position: "absolute", left: 0, right: 0, top: 14, bottom: 0, background: LIME, borderRadius: 18, transformOrigin: "0 50%", transform: `scaleX(${k.toFixed(4)}) skewX(-8deg)`, boxShadow: `inset 0 -10px 0 ${EDGE}` }} />
    <span style={{ position: "relative", color: LIME_INK }}>{children}</span>
  </span>
);

const Up = ({ size = 44, color = "#fff" }: { size?: number; color?: string }) => <svg width={size} height={size} viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7" stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>;

function ClaudeIcon({ size, spin = 0 }: { size: number; spin?: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.235, background: "#f2efe8", boxShadow: `0 40px 90px rgba(15,20,40,0.22), inset 0 ${-size * 0.047}px 0 #e1dccf`, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 100 100" style={{ transform: `rotate(${spin}deg)` }}>
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x="46" y="8" width="8" height="40" rx="4" fill="#d9774e" transform={`rotate(${i * 36} 50 50)`} />)}
      </svg>
    </div>
  );
}

/** words of the prompt appear letter by letter while they are spoken */
function typedAt(list: [string, number][], t: number) {
  let out = "";
  for (const [w, a] of list) {
    const n = Math.round(Math.max(0, Math.min(1, (t - a) / Math.min(0.3, 0.034 * w.length + 0.04))) * w.length);
    out += w.slice(0, n);
    if (n < w.length) break;
  }
  return out;
}

const Stamp = ({ k, children, size = 54 }: { k: number; children: React.ReactNode; size?: number }) => (
  <div style={{ transform: `scale(${lerp(2.2, 1, k)}) rotate(-4deg)`, opacity: Math.min(1, k * 2.5), border: `7px solid ${RED}`, borderRadius: 16, padding: "4px 22px", ...type(size, RED), letterSpacing: "-0.02em", background: "rgba(255,255,255,0.94)", whiteSpace: "nowrap" }}>{children}</div>
);

/* ------------------------------------------------------------ hook */

const ROW_A = ["thumbs/00", "thumbs/06", "thumbs/02", "games/8", "thumbs/11", "thumbs/04", "games/0"];
const ROW_B = ["games/3", "thumbs/07", "games/7", "thumbs/03", "thumbs/01", "games/9", "thumbs/10"];

/** endless strip of thumbnails of real Roblox games (reference only, not AI-made) */
function Strip({ t, y, ids, dir }: { t: number; y: number; ids: string[]; dir: 1 | -1 }) {
  const w = 440;
  const gap = 28;
  const L = ids.length * (w + gap);
  const x = ((t + 3) * 150) % L;
  const inn = sp(t, -0.25, { damping: 18, stiffness: 110 });
  return (
    <div style={{ position: "absolute", left: -120, top: y + (1 - inn) * 160, width: 1320, height: 292, overflow: "hidden", transform: "rotate(-4deg)" }}>
      <div style={{ position: "absolute", left: 0, top: 10, display: "flex", gap, transform: `translate3d(${(dir > 0 ? -x : x - L).toFixed(1)}px, 0, 0)` }}>
        {[...ids, ...ids, ...ids].map((id, i) => (
          <div key={i} style={{ width: w, height: 248, boxSizing: "border-box", flex: "none", borderRadius: 14, overflow: "hidden", boxShadow: "0 18px 40px rgba(15,20,40,0.22)", border: "4px solid #fff" }}>
            <Img src={staticFile(`props/${id}.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Hook({ t }: { t: number }) {
  // the whole question stands almost at once (cover), every word kicks when it is spoken
  const word = (w: string, a: number, kick: number, size: number, color = INK) => {
    const k = ez(t, a, a + 0.32, Easing.bezier(0.2, 0.9, 0.2, 1));
    const j = t > kick ? Math.exp(-(t - kick) * 9) * Math.sin(Math.min(1, (t - kick) / 0.1) * Math.PI * 0.5) : 0;
    return (
      <span key={w} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "bottom", padding: `${size * 0.12}px ${size * 0.06}px 0`, margin: `${-size * 0.12}px ${size * 0.15}px 0 0` }}>
        <span style={{ display: "inline-block", ...type(size, color), letterSpacing: "-0.06em", paddingBottom: size * 0.1, transform: `translate3d(0, ${((1 - k) * 105 - j * 7).toFixed(2)}%, 0) rotate(${((1 - k) * 6).toFixed(2)}deg)` }}>{w}</span>
      </span>
    );
  };
  const mark = ez(t, 0.12, 0.5, Easing.bezier(0.7, 0, 0.2, 1));
  const hit = t > at("AI") ? Math.exp(-(t - at("AI")) * 8) : 0;
  const s0 = at("save");
  const p = pop(t, s0, 240);
  const fill = ez(t, s0 + 0.2, s0 + 0.42);
  return (
    <>
      <Strip t={t} y={900} ids={ROW_A} dir={1} />
      <Strip t={t} y={1180} ids={ROW_B} dir={-1} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 222, textAlign: "center" }}>
        <div style={{ whiteSpace: "nowrap" }}>{word("Want", -0.3, at("wanna"), 104)}{word("to", -0.27, at("wanna") + 0.12, 104)}{word("create", -0.24, at("create"), 104)}</div>
        <div style={{ marginTop: 2, whiteSpace: "nowrap" }}>{word("Roblox", -0.18, at("Roblox"), 146)}{word("games", -0.12, at("games"), 146)}</div>
        <div style={{ marginTop: 16, transform: `scale(${(1 + 0.09 * hit).toFixed(4)}) rotate(${(-1.5 * hit).toFixed(2)}deg)` }}>
          <Slab k={mark}><span style={{ ...type(188, LIME_INK), letterSpacing: "-0.06em", wordSpacing: "0.02em" }}>with AI?</span></Slab>
        </div>
      </div>
      {t > s0 - 0.05 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 872, display: "flex", justifyContent: "center", zIndex: 30 }}>
          <div style={{ ...card, borderRadius: 40, padding: "24px 52px 30px 40px", display: "flex", alignItems: "center", gap: 28, transform: `scale(${lerp(0.3, 1, p).toFixed(4)}) rotate(${lerp(-14, -3, Math.min(1, p)).toFixed(2)}deg)`, opacity: Math.min(1, p * 3) }}>
            <svg width={92} height={112} viewBox="0 0 92 112" style={{ transform: `scale(${(1 + 0.25 * Math.sin(Math.min(1, Math.max(0, (t - s0 - 0.2) / 0.25)) * Math.PI)).toFixed(3)})` }}>
              <defs><clipPath id="bm"><rect x={0} y={112 - 112 * fill} width={92} height={112} /></clipPath></defs>
              <path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill="#dfe2e7" />
              <path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill="#ffc91f" clipPath="url(#bm)" />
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
  if (t < STEPS[0] || t > EASY + 0.3) return null;
  const cur = STEPS.reduce((k, s, i) => (t >= s - 0.05 ? i : k), 0);
  const all = t > SCARE + 0.6;
  const o = ez(t, STEPS[0], STEPS[0] + 0.2) * (1 - ez(t, EASY - 0.1, EASY + 0.2));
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

/* ------------------------------------------------------------ 1 connect the Risebrick MCP */

function Connect({ t }: { t: number }) {
  const tC = at("Claude");
  const tR = at("Risebrick");
  const on = at("MCP") + 0.18;
  const claude = pop(t, tC - 0.3, 220);
  const plug = ez(t, tR - 0.12, tR + 0.3, INOUT);
  const plus = pop(t, tR + 0.2, 260);
  const panel = pop(t, at("connect"), 220);
  const sw = ez(t, on, on + 0.16);
  const green = pop(t, on + 0.1, 240);
  const hit = t > on ? Math.exp(-(t - on) * 8) : 0;
  const row = (name: string, i: number, icon: React.ReactNode, v: number, hot = false) => (
    <div key={name} style={{ display: "flex", alignItems: "center", gap: 26, padding: "20px 26px", borderRadius: 24, background: hot && sw > 0.5 ? "#efffdc" : "#f5f6f8", boxShadow: hot && sw > 0.5 ? `inset 0 0 0 5px ${LIME}` : undefined, opacity: Math.min(1, pop(t, at("connect") + 0.1 + i * 0.09) * 2), transform: `translateY(${((1 - Math.min(1, pop(t, at("connect") + 0.1 + i * 0.09))) * 50).toFixed(1)}px) scale(${hot ? (1 + 0.03 * hit).toFixed(4) : 1})` }}>
      {icon}
      <div style={{ flex: 1, ...type(hot ? 54 : 42, hot ? INK : "#9aa0a8"), letterSpacing: "-0.035em" }}>{name}</div>
      <Toggle on={v} scale={1.35} />
    </div>
  );
  return (
    <>
      <div style={{ position: "absolute", left: lerp(370, 100, plug), top: 310, transform: `scale(${(lerp(0.3, 1, claude) * lerp(1.05, 0.95, plug)).toFixed(4)}) rotate(${lerp(-22, 0, Math.min(1, claude)).toFixed(2)}deg)`, opacity: Math.min(1, claude * 3) }}><ClaudeIcon size={340} spin={t * 40} /></div>
      <div style={{ position: "absolute", left: 640, top: 310, transform: "scale(0.95)" }}><RLogo t={t} from={tR - 0.1} size={340} /></div>
      {plus > 0.01 && (
        <div style={{ position: "absolute", left: 470, top: 410, width: 140, height: 140, borderRadius: 34, background: LIME, boxShadow: `inset 0 -10px 0 ${EDGE}, 0 20px 40px rgba(60,120,20,0.3)`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${(plus * (1 + 0.2 * hit)).toFixed(4)}) rotate(${lerp(-180, 0, Math.min(1, plus)).toFixed(1)}deg)`, zIndex: 3 }}>
          {green > 0.3 ? <svg width={84} height={84} viewBox="0 0 24 24"><path d="M4 13l5.5 5.5L20.5 6" fill="none" stroke={LIME_INK} strokeWidth={4.4} strokeLinecap="round" strokeLinejoin="round" /></svg> : <svg width={80} height={80} viewBox="0 0 24 24"><path d="M12 4V20M4 12H20" stroke={LIME_INK} strokeWidth="4" strokeLinecap="round" /></svg>}
        </div>
      )}
      <div style={{ position: "absolute", left: 70, right: 70, top: 716, borderRadius: 38, ...card, padding: "28px 30px 30px", transform: `translateY(${((1 - Math.min(1, panel)) * 160).toFixed(1)}px)`, opacity: Math.min(1, panel * 2), display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ fontFamily: SANS, fontSize: 32, fontWeight: 700, color: GREY, paddingLeft: 8 }}>Connectors in Claude</div>
        {row("Risebrick MCP", 0, <Img src={staticFile("props/logo/p_0084.png")} style={{ width: 84, height: 84, objectFit: "contain" }} />, sw, true)}
        {row("Roblox Studio", 1, <div style={{ width: 84, height: 60, display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ width: 52, height: 52, borderRadius: 14, background: "#c9ced6" }} /></div>, 0)}
      </div>
      <Burst t={t} at={on + 0.05} x={540} y={480} n={28} />
      <Cursor t={t} path={[[at("connect") + 0.2, 700, 1085], [on, 922, 882, true], [on + 0.6, 960, 1000]]} />
    </>
  );
}

/* ------------------------------------------------------------ the teacher (own block character) */

/** front view, 400 x 460, mouth 0..1 */
function Teacher({ mouth = 0.3, t }: { mouth?: number; t: number }) {
  const lid = Math.sin(t * 31) > 0.9 ? 0.85 : 1;
  return (
    <svg width={400} height={520} viewBox="0 0 400 520" style={{ overflow: "visible", display: "block" }}>
      <circle cx={200} cy={34} r={62} fill="#59616f" /><circle cx={184} cy={18} r={20} fill="#7b8494" />
      <rect x={40} y={78} width={320} height={330} rx={44} fill="#9fcf8e" />
      <path d="M40 330v34a44 44 0 0 0 44 44h232a44 44 0 0 0 44-44v-34z" fill="#84b574" />
      <path d="M26 190V120a54 54 0 0 1 54-54h240a54 54 0 0 1 54 54v70h-44l-20-52H90l-20 52z" fill="#59616f" />
      <path d="M26 190V120a54 54 0 0 1 54-54h60C96 80 70 110 70 190z" fill="#6d7686" />
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(${200 + s * 74} 226)`}>
          <rect x={-56} y={-46} width={112} height={92} rx={20} fill="#17131a" />
          <circle r={30 * lid} fill="#ff2a1a" /><circle cx={-9} cy={-10} r={9} fill="#ffb3a8" />
          <rect x={-58} y={-76} width={116} height={24} rx={10} fill="#3f4552" transform={`rotate(${s * -17})`} />
        </g>
      ))}
      <rect x={180} y={216} width={40} height={14} fill="#17131a" />
      <g transform="translate(200 300)">
        <rect x={-92} y={0} width={184} height={lerp(24, 170, mouth)} rx={16} fill="#3b0d14" />
        <rect x={-58} y={lerp(12, 112, mouth)} width={116} height={lerp(8, 46, mouth)} rx={14} fill="#c43a4a" />
        {[-3, -1, 1, 3].map((k) => <path key={k} d={`M${k * 23 - 21} 0h42l-21 ${lerp(20, 46, mouth)}z`} fill="#fffdf2" />)}
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------ 2 one idea */

const IDEA: [string, number][] = [["A haunted ", at("haunted")], ["school ", at("school")], ["where ", at("where")], ["the ", at("the", 2)], ["teacher ", at("teacher")], ["hunts ", at("hunts")], ["you", at("you", 3)]];
const SENT = at("you", 3) + 0.24;

function Idea({ t }: { t: number }) {
  const box = pop(t, STEPS[1] + 0.12, 220);
  const send = t > SENT;
  const txt = typedAt(IDEA, t);
  const g = pop(t, at("haunted") + 0.1);
  const h = pop(t, at("school") + 0.1);
  const te = pop(t, at("teacher") + 0.05, 200);
  const hunt = ez(t, at("hunts"), at("hunts") + 0.2);
  const tilt = (a: number) => 3 * Math.sin(t * 2.4 + a);
  return (
    <>
      <div style={{ position: "absolute", left: 60, right: 60, top: 316, borderRadius: 34, ...card, padding: "32px 38px", transform: `scale(${lerp(0.7, 1, box)})`, opacity: Math.min(1, box * 2), zIndex: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: SANS, fontSize: 32, fontWeight: 700, color: GREY, marginBottom: 14 }}>Ask Claude<span style={{ marginLeft: 6, display: "inline-flex", alignItems: "center", gap: 10, padding: "5px 16px 8px", borderRadius: 12, background: "#efffdc", color: "#3f7d12" }}><Check size={28} /> Risebrick MCP</span></div>
        <div style={{ ...type(70), fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.14, height: 164, width: 800 }}>
          {txt || <span style={{ color: "#b4b9c1" }}>Your game idea</span>}
          {!send && caret(t) && <span style={{ color: BLUE }}>|</span>}
        </div>
        <div style={{ position: "absolute", right: 28, bottom: 28, width: 96, height: 96, borderRadius: 26, background: send ? LIME : INK, boxShadow: `inset 0 -8px 0 ${send ? EDGE : "#000"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${send && t < SENT + 0.14 ? 0.84 : 1})` }}><Up size={50} color={send ? LIME_INK : "#fff"} /></div>
      </div>
      {/* the words turn into pictures */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1200, transform: "translateY(26px) scale(1.1)", transformOrigin: "546px 900px" }}>
      <svg width={250} height={280} viewBox="0 0 200 224" style={{ position: "absolute", left: 90, top: 760 + 10 * Math.sin(t * 3), transform: `scale(${g.toFixed(4)}) rotate(${tilt(0).toFixed(2)}deg)`, overflow: "visible", filter: "drop-shadow(0 18px 22px rgba(15,20,40,0.2))" }}>
        <path d="M20 210V92a80 80 0 0 1 160 0v118l-27-24-26 24-27-24-27 24-26-24z" fill="#fff" stroke="#d6dae2" strokeWidth={5} strokeLinejoin="round" />
        <ellipse cx={72} cy={96} rx={13} ry={18} fill={INK} /><ellipse cx={128} cy={96} rx={13} ry={18} fill={INK} /><ellipse cx={100} cy={140} rx={15} ry={19} fill={INK} />
      </svg>
      <svg width={330} height={300} viewBox="0 0 330 300" style={{ position: "absolute", left: 374, top: 760, transform: `scale(${h.toFixed(4)}) rotate(${(tilt(1.7) * 0.5).toFixed(2)}deg)`, overflow: "visible", filter: "drop-shadow(0 18px 22px rgba(15,20,40,0.2))" }}>
        <rect x={10} y={130} width={310} height={160} rx={10} fill="#8674b8" /><rect x={100} y={90} width={130} height={200} rx={8} fill="#9a88cc" />
        <path d="M84 96 165 26l81 70z" fill="#3f2f61" stroke="#3f2f61" strokeWidth={10} strokeLinejoin="round" />
        <circle cx={165} cy={76} r={15} fill="#fff" /><path d="M165 66v10h7" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
        {[30, 66, 246, 282].map((x) => [156, 218].map((y) => <rect key={`${x}${y}`} x={x} y={y} width={24} height={36} rx={4} fill={Math.sin(t * 9 + x + y) > -0.6 ? "#ffd54a" : "#54457c"} />))}
        <rect x={136} y={212} width={58} height={78} rx={6} fill="#c0473a" /><path d="M165 212v78" stroke="#8d2f26" strokeWidth={5} />
        <rect x={112} y={150} width={106} height={36} rx={7} fill="#241a38" /><text x={165} y={177} textAnchor="middle" fontFamily="Geist" fontWeight={900} fontSize={25} fill="#ff6a5c">SCHOOL</text>
      </svg>
      <div style={{ position: "absolute", left: 742, top: 760, width: 260, height: 300, transform: `translateX(${(hunt * 5 * Math.sin(t * 50)).toFixed(1)}px) scale(${(te * lerp(0.62, 0.72, hunt)).toFixed(4)}) rotate(${(tilt(3) * (1 - hunt)).toFixed(2)}deg)`, transformOrigin: "50% 60%", filter: "drop-shadow(0 18px 22px rgba(15,20,40,0.24))" }}><div style={{ position: "absolute", left: -70, top: -70 }}><Teacher t={t} mouth={0.12 + 0.6 * hunt} /></div></div>
      </div>
      <Burst t={t} at={SENT + 0.02} x={920} y={560} n={14} />
    </>
  );
}

/* ------------------------------------------------------------ 3 the school */

const CODE = ["local Teacher = script.Parent", "Player.Footstep:Connect(hear)", "Teacher:WalkTo(lastNoise)", "Doors:SetAttribute(\"Locked\", true)", "Lights:Flicker(0.2)"];

type P3 = [number, number, number];
/** floor coordinates (a to the right, b to the left, z up) -> picture */
const iso = ([a, b, z]: P3): [number, number] => [(a - b) * 0.5, -(a + b) * 0.25 - z];

function Box3({ p, s, c, k = 1, drop = 260 }: { p: P3; s: P3; c: string; k?: number; drop?: number }) {
  if (k <= 0.001) return null;
  const [x, y] = iso([p[0], p[1], p[2] + s[2]]);
  return <g opacity={Math.min(1, k * 3)} transform={`translate(0 ${((1 - Math.min(1, k)) * -drop).toFixed(1)})`}><IsoBox x={x} y={y} w={s[0]} d={s[1]} h={s[2]} c={c} /></g>;
}
/** picture on the right-hand wall (faces the viewer, runs along a) */
const Wall = ({ a, b, z, children }: { a: number; b: number; z: number; children: React.ReactNode }) => {
  const [x, y] = iso([a, b, z]);
  return <g transform={`translate(${x} ${y}) matrix(0.5 -0.25 0 1 0 0)`}>{children}</g>;
};

function Figure({ x, y, s, shirt, pants, skin, hair, eyes = INK, walk = 0, children }: { x: number; y: number; s: number; shirt: string; pants: string; skin: string; hair: string; eyes?: string; walk?: number; children?: React.ReactNode }) {
  const l = Math.sin(walk) * 9;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(4)})`}>
      <ellipse cx={0} cy={-6} rx={44} ry={20} fill="rgba(10,20,30,0.22)" />
      <g transform="translate(0 0)">
        <Box3 p={[54, 2, 50 - l * 0.5]} s={[20, 26, 46]} c={shirt} />
        <Box3 p={[28, 2, Math.max(0, -l)]} s={[25, 28, 46]} c={pants} /><Box3 p={[1, 2, Math.max(0, l)]} s={[25, 28, 46]} c={pants} />
        <Box3 p={[0, 0, 46]} s={[54, 32, 52]} c={shirt} />
        <Box3 p={[-21, 2, 50 + l * 0.5]} s={[20, 26, 46]} c={shirt} />
        <Box3 p={[3, -6, 98]} s={[48, 44, 44]} c={skin} />
        <Wall a={3} b={-6} z={98}><rect x={10} y={-31} width={8} height={14} fill={eyes} /><rect x={30} y={-31} width={8} height={14} fill={eyes} /><rect x={16} y={-12} width={16} height={5} rx={2} fill={INK} /></Wall>
        <Box3 p={[0, -9, 134]} s={[54, 50, 16]} c={hair} />
        {children}
      </g>
    </g>
  );
}

function School({ t }: { t: number }) {
  const m = at("map") - 0.05;
  const k = (i: number) => sp(t, m + i * 0.055, { damping: 13, stiffness: 230 });
  const live = t > at("scripts");
  const WALL = "#8f7cc6";
  const DARK = "#46356b";
  const base = sp(t, at("build"), { damping: 16, stiffness: 180 });
  const te = at("teacher", 2);
  const doors = ez(t, te - 0.12, te + 0.1);
  const steps = [at("who"), at("hears"), at("every"), at("step", 4)];
  const done = steps.reduce((n, s) => n + ez(t, s, s + 0.17, INOUT), 0);
  const px = lerp(395, 40, done / 4);
  const [mx, my] = iso([px, -8, 0]);
  const near = done / 4;
  const out = sp(t, te, { damping: 14, stiffness: 150 });
  const [tx, ty] = iso([lerp(210, 170 - 30 * near, out), lerp(170, 92 - 20 * near, out), 0]);
  const win = (a: number, z: number, i: number, b: number) => {
    const on = !live || Math.sin(t * 10 + i * 2.1) * Math.sin(t * 6.3 + i) < 0.4;
    return <Wall key={`${a}${z}`} a={a} b={b} z={z}><rect x={0} y={-52} width={44} height={52} rx={3} fill="#f3edff" /><rect x={5} y={-47} width={34} height={42} fill={on ? "#ffd54a" : "#4a3c70"} /><path d="M22-47v42M5-26h34" stroke="#f3edff" strokeWidth={4} /></Wall>;
  };
  const tree = (a: number, b: number, i: number) => {
    const [x, y] = iso([a, b, 0]);
    const q = k(9 + i);
    return <g key={i} transform={`translate(${x} ${y}) scale(${Math.max(0, q).toFixed(3)})`}><path d="M0 0C-3-40 2-60 0-104M0-56c-14-8-24-22-28-40M0-70c14-6 24-18 30-38M0-92c-8-8-12-18-12-32" stroke="#4d3b45" strokeWidth={9} fill="none" strokeLinecap="round" /></g>;
  };
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <g transform="translate(540 1120) scale(1.52)">
        <g opacity={Math.min(1, base * 2)} transform={`scale(${lerp(0.6, 1, base).toFixed(4)})`}>
          <Box3 p={[-30, -50, -30]} s={[480, 440, 30]} c="#6fae5c" />
          <polygon points={[[190, -50, 0], [270, -50, 0], [270, 200, 0], [190, 200, 0]].map((q) => iso(q as P3).join(",")).join(" ")} fill="#d9cfe6" />
        </g>
        {tree(436, 150, 1)}
        {/* wings, then the middle with the door */}
        <Box3 p={[290, 205, 0]} s={[130, 130, 150]} c={WALL} k={k(0)} /><Box3 p={[284, 199, 150]} s={[142, 142, 20]} c={DARK} k={k(3)} />
        {k(3) > 0.9 && [0, 1].map((i) => [84, 22].map((z, j) => win(300 + i * 60, z, i * 2 + j, 205)))}
        <Box3 p={[165, 190, 0]} s={[130, 160, 215]} c="#a08fd6" k={k(1)} /><Box3 p={[158, 183, 215]} s={[144, 174, 22]} c={DARK} k={k(4)} /><Box3 p={[190, 215, 237]} s={[80, 100, 34]} c={DARK} k={k(5)} />
        <Box3 p={[40, 205, 0]} s={[130, 130, 150]} c={WALL} k={k(2)} /><Box3 p={[34, 199, 150]} s={[134, 142, 20]} c={DARK} k={k(5)} />
        {k(5) > 0.9 && [0, 1].map((i) => [84, 22].map((z, j) => win(52 + i * 60, z, i * 2 + j + 5, 205)))}
        {k(6) > 0.02 && (
          <g opacity={Math.min(1, k(6) * 2)}>
            <Wall a={165} b={190} z={0}>
              <rect x={12} y={-140} width={106} height={34} rx={5} fill="#241a38" /><text x={65} y={-115} textAnchor="middle" fontFamily="Geist" fontWeight={900} fontSize={25} fill="#ff6a5c">SCHOOL</text>
              <circle cx={65} cy={-178} r={23} fill="#fff" /><path d={`M65-178L${65 + 13 * Math.sin(t * (live ? 9 : 0.5))} ${-178 - 13 * Math.cos(t * (live ? 9 : 0.5))}`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
              <rect x={30} y={-92} width={70} height={92} fill="#17101f" />
              <rect x={30} y={-92} width={35 * (1 - 0.86 * doors)} height={92} fill="#c94c3e" stroke="#8d2f26" strokeWidth={3} /><rect x={65 + 35 * 0.86 * doors} y={-92} width={35 * (1 - 0.86 * doors)} height={92} fill="#c94c3e" stroke="#8d2f26" strokeWidth={3} />
            </Wall>
          </g>
        )}
        {/* the teacher comes out and gets closer with every step she hears */}
        {t > te && (
          <Figure x={tx} y={ty - 10 * Math.abs(Math.sin(t * 9)) * (1 - near)} s={lerp(0.5, 1.3 + 0.16 * near, out)} shirt="#51418a" pants="#3b2d63" skin="#9fcf8e" hair="#59616f" eyes="#ff2a1a" walk={t * 12}>
            <Box3 p={[14, 6, 150]} s={[26, 24, 20]} c="#59616f" />
          </Figure>
        )}
        {/* the player sneaks along the front; every step makes a ring */}
        {steps.map((s, i) => {
          const [x, y] = iso([lerp(395, 40, (i + 1) / 4), -8, 0]);
          return [0, 0.1].map((d) => {
            const u = ez(t, s + 0.14 + d, s + 0.75 + d);
            return u > 0 && u < 1 ? <ellipse key={`${i}${d}`} cx={x} cy={y - 6} rx={20 + 80 * u} ry={10 + 40 * u} fill="none" stroke={RED} strokeWidth={8 * (1 - u)} /> : null;
          });
        })}
        {t > m + 0.3 && <Figure x={mx} y={my - 16 * Math.abs(Math.sin(done * Math.PI)) - (1 - Math.min(1, sp(t, m + 0.35, { damping: 13, stiffness: 200 }))) * 400} s={0.82} shirt="#2f7bff" pants="#26304d" skin="#ffcf3f" hair="#8a4a26" walk={done * Math.PI * 2} />}
      </g>
    </svg>
  );
}

function Build({ t }: { t: number }) {
  const s0 = at("scripts");
  const code = pop(t, s0 - 0.08, 220) * (1 - ez(t, at("teacher", 2) - 0.18, at("teacher", 2)));
  const boo = ez(t, SCARE, SCARE + 0.14, Easing.bezier(0.3, 0, 0.2, 1.2));
  const shake = boo * Math.exp(-(t - SCARE) * 1.6);
  const flash = t > SCARE ? Math.exp(-(t - SCARE) * 5) : 0;
  const line = (n: number, a: number, txt: string) => t > a - 0.05 && <div key={n} style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 24px 16px", borderRadius: 18, background: "#fff", boxShadow: "inset 0 -7px 0 #e1e4ea, 0 20px 44px rgba(15,20,40,0.14)", transform: `scale(${pop(t, a, 300).toFixed(4)}) rotate(${n % 2 ? 2 : -2}deg)`, ...type(46), letterSpacing: "-0.02em", alignSelf: "flex-start" }}><Check size={40} /> {txt}</div>;
  return (
    <>
      <School t={t} />
      <div style={{ position: "absolute", left: 60, top: 300, display: "flex", flexDirection: "column", gap: 16, zIndex: 12 }}>{line(0, at("map"), "Map")}{line(1, s0, "Scripts")}{line(2, at("teacher", 2), "Teacher")}</div>
      {code > 0.01 && (
        <div style={{ position: "absolute", left: 330, right: 50, top: 306, borderRadius: 26, background: "#17181c", padding: "20px 26px", opacity: Math.min(1, code * 2), transform: `translateY(${((1 - Math.min(1, code)) * 80).toFixed(1)}px)`, boxShadow: "0 30px 70px rgba(15,20,40,0.3)", zIndex: 13 }}>
          {CODE.map((ln, i) => {
            const k = ez(t, s0 + i * 0.07, s0 + i * 0.07 + 0.18);
            return <div key={i} style={{ fontFamily: MONO, fontSize: 30, lineHeight: 1.5, color: i % 2 ? "#9fd3ff" : "#c6f59a", opacity: k, transform: `translateX(${(1 - k) * 30}px)`, whiteSpace: "nowrap" }}>{ln}</div>;
          })}
        </div>
      )}
      {boo > 0 && (
        <>
          <AbsoluteFill style={{ top: -400, bottom: -400, left: -200, right: -200, width: undefined, height: undefined, background: "radial-gradient(circle at 50% 40%, #5b1020, #12060c 65%)", opacity: Math.min(1, boo * 2), zIndex: 40 }} />
          <div style={{ position: "absolute", left: 340, top: 480, transform: `translate(${(26 * shake * Math.sin(t * 73)).toFixed(1)}px, ${(26 * shake * Math.sin(t * 59)).toFixed(1)}px) scale(${lerp(0.3, 2.45 + 0.12 * (t - SCARE), boo).toFixed(4)}) rotate(${(4 * shake * Math.sin(t * 41)).toFixed(2)}deg)`, zIndex: 41 }}><Teacher t={t} mouth={0.35 + 0.65 * boo} /></div>
          <AbsoluteFill style={{ top: -400, bottom: -400, left: -200, right: -200, width: undefined, height: undefined, background: "#fff", opacity: flash * 0.55, zIndex: 42 }} />
        </>
      )}
    </>
  );
}

/* ------------------------------------------------------------ no Claude: the website, then the waitlist */

function Skeptic({ t }: { t: number }) {
  const list = TAKE.filter((w) => w.sp);
  const out = ez(t, EASY - 0.1, EASY + 0.12, IN);
  if (t < BRO || out >= 1) return null;
  const p = sp(t, BRO, { damping: 14, stiffness: 220 });
  return (
    <div style={{ position: "absolute", right: 60, top: 810, width: 850, display: "flex", gap: 22, alignItems: "flex-end", flexDirection: "row-reverse", transform: `translate3d(${((1 - p) * 500 + out * 300).toFixed(1)}px, 0, 0) scale(${lerp(0.7, 1, p).toFixed(4)})`, transformOrigin: "100% 100%", opacity: Math.min(1, p * 2) * (1 - out), zIndex: 90 }}>
      <svg width={130} height={130} viewBox="0 0 40 40" style={{ flexShrink: 0 }}>
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#ffcf3f" /><rect x="10" y="13" width="6" height="7" rx="1.5" fill={INK} /><rect x="24" y="13" width="6" height="7" rx="1.5" fill={INK} />
        <path d="M12 29 Q20 25 28 29" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <rect x="8" y="9" width="10" height="2.4" rx="1.2" fill={INK} transform="rotate(-12 13 10)" /><rect x="22" y="9" width="10" height="2.4" rx="1.2" fill={INK} transform="rotate(12 27 10)" />
      </svg>
      <div style={{ ...card, borderRadius: "36px 36px 8px 36px", padding: "30px 38px", ...type(76), lineHeight: 1.1, letterSpacing: "-0.045em" }}>{list.map((w, i) => <span key={i} style={{ opacity: t >= w.s - 0.05 ? 1 : 0.18 }}>{w.w} </span>)}</div>
    </div>
  );
}

function NoClaude({ t }: { t: number }) {
  const p = pop(t, BRO + 0.05, 200);
  const x = pop(t, at("Claude", 2) + 0.05, 300);
  return (
    <div style={{ position: "absolute", left: 350, top: 330, transform: `scale(${lerp(0.4, 1.05, p).toFixed(4)}) rotate(${(3 * Math.sin(t * 5)).toFixed(2)}deg)`, opacity: Math.min(1, p * 2) }}>
      <div style={{ filter: `grayscale(${ez(t, at("dont"), at("dont") + 0.3).toFixed(3)})` }}><ClaudeIcon size={380} /></div>
      <svg width={190} height={190} viewBox="0 0 24 24" style={{ position: "absolute", right: -60, bottom: -40, transform: `scale(${x.toFixed(4)})` }}><rect x={1} y={1} width={22} height={22} rx={6} fill={RED} /><path d="M7 7l10 10M17 7 7 17" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" /></svg>
    </div>
  );
}

function Website({ t }: { t: number }) {
  const g = at("go");
  const url = at("risebrickcom");
  const win = sp(t, EASY + 0.02, { damping: 16, stiffness: 170 });
  const name = typedAt([["risebrick.com", url - 0.02]], (t - url) * 0.55 + url);
  const open = pop(t, url + 0.5, 200);
  const txt = typedAt([["haunted ", at("type", 2) - 0.05], ["school", at("it", 2) - 0.02]], t);
  const go = at("there") + 0.16;
  const pressed = t > go && t < go + 0.14;
  const stamp = pop(t, at("not"), 300);
  const j = ez(t, JOIN - 0.05, JOIN + 0.3, INOUT);
  const ok = at("waitlist") + 0.28;
  const okp = pop(t, ok, 260);
  const big = pop(t, at("risebrickcom", 2), 240);
  void g;
  return (
    <>
      <div style={{ position: "absolute", left: 60, right: 60, top: 190, height: 930, borderRadius: 38, overflow: "hidden", ...card, transform: `translateY(${((1 - win) * 500).toFixed(1)}px) scale(${lerp(0.85, 1, win).toFixed(4)})`, opacity: Math.min(1, win * 2) }}>
        <div style={{ height: 118, background: "#eef0f4", display: "flex", alignItems: "center", gap: 14, padding: "0 32px" }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => <div key={c} style={{ width: 22, height: 22, borderRadius: 11, background: c }} />)}
          <div style={{ flex: 1, marginLeft: 18, height: 76, borderRadius: 22, background: "#fff", display: "flex", alignItems: "center", padding: "0 28px", ...type(48), letterSpacing: "-0.035em", boxShadow: t > url - 0.1 && t < url + 0.7 ? `inset 0 0 0 5px ${LIME}` : undefined }}>{name || <span style={{ color: "#b4b9c1" }}>Search</span>}{t < url + 0.55 && caret(t) && <span style={{ color: BLUE }}>|</span>}</div>
        </div>
        {/* page 1: type the idea */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 118, bottom: 0, transform: `translateX(${(-100 * j).toFixed(2)}%)`, opacity: Math.min(1, open * 2) }}>
          <div style={{ display: "flex", justifyContent: "center", marginTop: 46 }}><RLogo t={t} from={url + 0.35} size={190} /></div>
          <div style={{ textAlign: "center", marginTop: 34, ...type(80) }}>What do you<br />want to build?</div>
          <div style={{ margin: "40px 44px 0", height: 200, borderRadius: 32, background: "#f5f6f8", boxShadow: `inset 0 0 0 4px ${txt ? LIME : "#e3e6eb"}`, position: "relative", padding: "30px 34px", boxSizing: "border-box", ...type(62), fontWeight: 700, letterSpacing: "-0.04em" }}>
            {txt || <span style={{ color: "#b4b9c1" }}>Your game idea</span>}{t < go && caret(t) && <span style={{ color: BLUE }}>|</span>}
            <div style={{ position: "absolute", right: 22, bottom: 22, padding: "12px 34px 22px", borderRadius: 22, background: LIME, boxShadow: `inset 0 ${pressed ? -3 : -10}px 0 ${EDGE}`, transform: `translateY(${pressed ? 7 : 0}px)`, ...type(54, LIME_INK) }}>Build</div>
          </div>
        </div>
        {/* page 2: the waitlist */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 118, bottom: 0, transform: `translateX(${(100 - 100 * j).toFixed(2)}%)`, textAlign: "center" }}>
          <div style={{ marginTop: 74, ...type(112) }}>Join the<br /><Slab k={ez(t, at("waitlist") - 0.05, at("waitlist") + 0.25)} style={{ marginTop: 12 }}><span style={type(140, LIME_INK)}>waitlist</span></Slab></div>
          <div style={{ margin: "62px 44px 0", height: 132, borderRadius: 32, background: okp > 0.02 ? "#efffdc" : "#f5f6f8", boxShadow: `inset 0 0 0 4px ${okp > 0.02 ? LIME : "#e3e6eb"}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px 0 36px", ...type(52, okp > 0.02 ? INK : "#a7acb4"), letterSpacing: "-0.035em" }}>
            {okp > 0.02 ? <span style={{ display: "flex", alignItems: "center", gap: 20, margin: "0 auto", transform: `scale(${lerp(0.6, 1, okp).toFixed(4)})` }}><Check size={64} /> You&apos;re on the list</span> : <><span>you@mail.com</span><span style={{ padding: "14px 34px 24px", borderRadius: 24, background: LIME, boxShadow: `inset 0 -10px 0 ${EDGE}`, color: LIME_INK }}>Join</span></>}
          </div>
          <div style={{ marginTop: 44, transform: `scale(${(lerp(0.8, 1, big) * (1 + 0.05 * Math.max(0, Math.sin((t - at("risebrickcom", 2)) * 8)) * Math.exp(-(t - at("risebrickcom", 2)) * 3))).toFixed(4)})`, opacity: Math.min(1, big * 2), ...type(104) }}>risebrick.com</div>
          <div style={{ marginTop: 20, fontFamily: SANS, fontSize: 27, fontWeight: 600, color: GREY }}>Risebrick is 18+. Not affiliated with Roblox or Anthropic.</div>
        </div>
      </div>
      {stamp > 0.01 && <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", transform: `translateX(${(-1080 * j).toFixed(1)}px)`, zIndex: 30 }}><Stamp k={stamp} size={128}>NOT OUT YET</Stamp></div>}
      <Burst t={t} at={ok} x={540} y={600} n={26} />
      <Cursor t={t} path={[[at("it", 2), 700, 1100], [go, 880, 1010, true], [go + 0.5, 930, 1120]]} />
      <Cursor t={t} path={[[JOIN + 0.2, 700, 1100], [ok, 900, 800, true], [ok + 0.4, 960, 960]]} />
    </>
  );
}

/* ------------------------------------------------------------ comments */

const IDEAS = ["A shark with legs", "UFO that steals cows", "Toilet rocket race"];
function Comments({ t }: { t: number }) {
  const best = at("best");
  const c0 = at("craziest");
  const win = ez(t, best, best + 0.35, INOUT);
  const nx = pop(t, at("next"), 240);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 200, textAlign: "center", ...type(116), lineHeight: 1.02 }}>
        <span style={{ display: "inline-block", transform: `scale(${pop(t, COMMENT + 0.05).toFixed(4)})` }}>Comment your</span><br />
        <span style={{ display: "inline-block", marginTop: 14, transform: `scale(${pop(t, c0).toFixed(4)}) rotate(-1.5deg)` }}><Slab><span style={type(140, LIME_INK)}>craziest idea</span></Slab></span>
      </div>
      {IDEAS.map((s, i) => {
        const a = c0 + 0.25 + i * 0.24;
        const p = pop(t, a, 240);
        const w = i === 1;
        const y = 560 + i * 176;
        return (
          <div key={s} style={{ position: "absolute", left: 90, right: 90, top: lerp(y, w ? 640 : y + (i ? 260 : -60), win), height: 150, borderRadius: 38, ...card, boxShadow: w && win > 0.3 ? `0 40px 90px rgba(15,20,40,0.2), inset 0 0 0 7px ${LIME}` : card.boxShadow, display: "flex", alignItems: "center", gap: 26, padding: "0 34px", transform: `translateX(${((1 - Math.min(1, p)) * (i % 2 ? 300 : -300)).toFixed(1)}px) scale(${(lerp(0.7, 1, p) * (w ? 1 + 0.1 * win : 1 - 0.1 * win)).toFixed(4)})`, opacity: Math.min(1, p * 2) * (w ? 1 : 1 - win), zIndex: w ? 5 : 1 }}>
            <div style={{ width: 88, height: 88, borderRadius: 26, background: ["#59b7ff", "#ffcf3f", "#a66bff"][i], position: "relative", flex: "none" }}>
              <div style={{ position: "absolute", left: 22, top: 32, width: 13, height: 17, borderRadius: 4, background: INK }} /><div style={{ position: "absolute", right: 22, top: 32, width: 13, height: 17, borderRadius: 4, background: INK }} /><div style={{ position: "absolute", left: 28, top: 58, width: 32, height: 9, borderRadius: 5, background: INK }} />
              {w && <svg width={104} height={70} viewBox="0 0 104 70" style={{ position: "absolute", left: -8, top: -52 - 30 * (1 - win), opacity: win, transform: "rotate(-8deg)" }}><path d="M8 60V14l22 20L52 4l22 30 22-20v46z" fill="#ffc91f" stroke="#d99a00" strokeWidth={5} strokeLinejoin="round" /></svg>}
            </div>
            <div style={{ flex: 1, ...type(60), letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>{s}</div>
          </div>
        );
      })}
      {nx > 0.01 && <div style={{ position: "absolute", left: 0, right: 0, top: 850, textAlign: "center", transform: `scale(${lerp(0.5, 1, nx).toFixed(4)}) rotate(-2deg)`, opacity: Math.min(1, nx * 2), ...type(96) }}>in my next video</div>}
      <Burst t={t} at={best + 0.3} x={540} y={720} n={26} />
    </>
  );
}

/* ------------------------------------------------------------ camera, sound, main */

function camera(t: number) {
  let s = 1 + 0.01 * Math.sin(t * 0.5);
  for (const p of [...STEPS, at("AI"), at("MCP") + 0.18, at("map"), EASY, at("not"), COMMENT, at("best") + 0.1]) {
    const k = t - p + 0.08;
    if (k > 0 && k < 1.2) s += 0.022 * (k / 0.12) * Math.exp(1 - k / 0.12);
  }
  return s;
}

function Sound() {
  const keys = (a: number, b: number) => Array.from({ length: Math.floor((b - a) / 0.085) }, (_, i) => ({ at: a + i * 0.085, file: `key-${(i % 4) + 1}`, volume: 0.24 }));
  const fx = [
    { at: 0, file: "whoosh", volume: 0.4 },
    { at: at("AI") - 0.02, file: "impact", volume: 0.5 },
    { at: at("save") - 0.06, file: "whoosh", volume: 0.3 }, { at: at("save") + 0.2, file: "coin", volume: 0.4 },
    ...STEPS.flatMap((s) => [{ at: s - 0.08, file: "whoosh", volume: 0.42 }, { at: s, file: "impact", volume: 0.3 }]),
    { at: at("Risebrick") + 0.15, file: "impact", volume: 0.35 }, { at: at("MCP") + 0.18, file: "click", volume: 0.75 }, { at: at("MCP") + 0.24, file: "coin", volume: 0.42 },
    ...keys(at("haunted"), SENT - 0.1), { at: SENT, file: "click", volume: 0.7 },
    ...Array.from({ length: 10 }, (_, i) => ({ at: at("map") + 0.05 + i * 0.055, file: "tick", volume: 0.26 })),
    ...Array.from({ length: 5 }, (_, i) => ({ at: at("scripts") + i * 0.07, file: "tick", volume: 0.2 })),
    { at: at("teacher", 2), file: "impact", volume: 0.34 }, ...[at("who"), at("hears"), at("every"), at("step", 4)].map((a) => ({ at: a + 0.14, file: "tick", volume: 0.7 })),
    { at: SCARE - 0.75, file: "riser", volume: 0.32 }, { at: SCARE - 0.02, file: "impact", volume: 0.75 },
    { at: BRO, file: "whoosh", volume: 0.32 }, { at: EASY - 0.05, file: "whoosh", volume: 0.42 },
    ...keys(at("risebrickcom"), at("risebrickcom") + 0.6), ...keys(at("type", 2), at("there")), { at: at("there") + 0.16, file: "click", volume: 0.7 },
    { at: at("not"), file: "impact", volume: 0.5 }, { at: JOIN - 0.05, file: "whoosh", volume: 0.35 }, { at: at("waitlist") + 0.28, file: "click", volume: 0.6 }, { at: at("waitlist") + 0.33, file: "coin", volume: 0.42 },
    { at: COMMENT, file: "whoosh", volume: 0.42 }, ...IDEAS.map((_, i) => ({ at: at("craziest") + 0.25 + i * 0.24, file: "tick", volume: 0.5 })), { at: at("best") + 0.3, file: "coin", volume: 0.5 },
    { at: LOOP - 0.08, file: "whoosh", volume: 0.35 },
  ];
  return (
    <>
      <Audio src={staticFile("sfx/ai-beat.wav")} volume={0.24} />
      <Sequence from={Math.round(VO * 60)} layout="none"><Audio src={staticFile("voiceover/create-with-ai.mp3")} /></Sequence>
      {fx.map((s, i) => <Sequence key={i} from={Math.max(0, Math.round(s.at * 60))} durationInFrames={120} layout="none"><Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} /></Sequence>)}
    </>
  );
}

export function CreateWithAi({ sound = true }: { sound?: boolean }) {
  const t = useCurrentFrame() / 60;
  const scenes: [React.FC<{ t: number }>, number][] = [[Hook, 0], [Connect, STEPS[0]], [Idea, STEPS[1]], [Build, STEPS[2]], [NoClaude, BRO], [Website, EASY], [Comments, COMMENT]];
  const scared = t > SCARE - 0.03 && t < BRO + 0.1;
  const loud = t < STEPS[0] - 0.05 || t > COMMENT - 0.1 || scared || (t > at("risebrickcom") - 0.1 && t < at("and", 3)) || (t > at("not") - 0.05 && t < COMMENT);
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: `scale(${camera(t).toFixed(4)})` }}>
        {scenes.map(([S, a], i) => <Stage key={i} t={t} a={a} b={scenes[i + 1]?.[1] ?? LOOP}><S t={t} /></Stage>)}
        {STEPS.map((s, i) => <StepSlam key={i} t={t} n={i + 1} a={s} />)}
        {t > LOOP - 0.05 && <Stage t={t} a={LOOP} b={99}><Hook t={0.6} /></Stage>}
        <AbsoluteFill style={{ zIndex: 60 }}><Mascot t={t} /></AbsoluteFill>
        {!loud && <Captions t={t} mascotCorner words={TAKE as never} start={STEPS[0]} />}
        <Skeptic t={t} />
      </AbsoluteFill>
      {!scared && <Progress t={t} />}
      {sound && <Sound />}
    </AbsoluteFill>
  );
}
