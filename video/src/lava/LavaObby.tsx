/**
 * "How to make a Roblox game with AI" (9:16, 60 fps, 46.8 s), first post of the new account. Same
 * look as the owner's best performing short (src/guide) with its own story: connect Claude to
 * Roblox Studio with every click shown (Assistant > three dots > Manage MCP Servers, see
 * create.roblox.com docs), type one idea, press Play and climb an obby while the lava keeps rising,
 * let Claude fix a bug. Then Risebrick, which is not out yet, and its waitlist.
 * The obby is a drawing, not a generated game.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Captions, Cursor, IsoBox, RLogo, Stage, StepSlam, Toggle, Win, pop } from "../guide/Guide";
import { ClaudeIcon, Figure, Slab, Stamp, Strip, Up, card, typedAt } from "../ai/CreateWithAi";
import { BG, BLUE, Burst, Check, GREY, IN, INK, INOUT, LIME, LIME_INK, SANS, WavyGrid, caret, ez, lerp, sp, type } from "../short/kit";
import { episode } from "../two/kit";
import LAYOUT from "./layout.json";
import RAW from "./words.json";

export const LAVA_DURATION = 2808;
const END = LAVA_DURATION / 60;
type W = { w: string; s: number; e: number; sp?: string };
const { VO, WORDS, at: raw, Mascot } = episode({ raw: RAW, layout: LAYOUT, tips: {}, dir: "lava", frames: LAVA_DURATION, keywords: "" });
const at = (w: string, n = 1) => raw(w, n) - 0.05;
const TAKE: W[] = (RAW as W[]).map((w, i) => ({ ...w, ...WORDS[i], w: w.w === "Manage" ? "Manage," : w.w })); // the comma only splits the caption
const EDGE = "#5fae1f";
const LAVA = "#ff6a1f";

const STEPS = [at("Step", 1), at("Step", 2), at("Step", 3), at("Step", 4)];
const STUDIO = at("In") - 0.02;
const PLAY = at("play") + 0.08;
const RUN = at("run") - 0.32;
const BRO = at("Bro") - 0.1;
const NOCODE = at("No") - 0.05;
const SOON = at("soon") - 0.27;
const NOT = at("not");
const JOIN = at("So") - 0.05;
const TELL = at("tell", 2) - 0.12;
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
  const all = t > at("fixes") + 0.4;
  const o = ez(t, STEPS[0] + 0.12, STEPS[0] + 0.3) * (1 - ez(t, SOON - 0.1, SOON + 0.2));
  return (
    <div style={{ position: "absolute", top: 172, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 14, opacity: o, zIndex: 80 }}>
      {STEPS.map((s, i) => {
        const done = i < cur || all;
        const active = i === cur && !all;
        const k = active ? pop(t, s, 300) : 1;
        return <div key={i} style={{ width: active ? 220 : 120, height: 78, borderRadius: 14, background: done ? LIME : active ? INK : "#e6e8ec", boxShadow: `inset 0 -7px 0 ${done ? EDGE : active ? "#000" : "#cfd3da"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${lerp(0.7, 1, k)})`, fontFamily: SANS, fontWeight: 850, fontSize: 38, color: done ? LIME_INK : active ? "#fff" : "#9aa0a8", letterSpacing: "-0.03em", paddingBottom: 6, boxSizing: "border-box" }}>{active ? `Step ${i + 1}` : i + 1}</div>;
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
  const cl = pop(t, at("Claude") - 0.02, 220);
  const st = pop(t, at("Studio"), 220);
  const link = ez(t, at("to", 2) - 0.02, at("Studio") + 0.25, INOUT);
  const d0 = at("Download");
  const box = pop(t, c0 + 0.1, 220);
  const dl = ez(t, d0 + 0.05, at("log") - 0.02, INOUT);
  const ok = pop(t, at("log") + 0.05, 260);
  return (
    <>
      <svg width={1080} height={700} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d="M390 500H690" stroke={LIME} strokeWidth={26} strokeLinecap="round" strokeDasharray={300} strokeDashoffset={300 * (1 - link)} opacity={link > 0 ? 1 : 0} />
      </svg>
      <div style={{ position: "absolute", left: 84, top: 335, transform: `scale(${lerp(0.3, 1, cl).toFixed(4)}) rotate(${lerp(-22, 0, Math.min(1, cl)).toFixed(2)}deg)`, opacity: Math.min(1, cl * 3) }}><ClaudeIcon size={340} spin={t * 40} /></div>
      <div style={{ position: "absolute", left: 656, top: 335, transform: `scale(${lerp(0.3, 1, st).toFixed(4)}) rotate(${lerp(22, 0, Math.min(1, st)).toFixed(2)}deg)`, opacity: Math.min(1, st * 3) }}><StudioIcon size={340} /></div>
      <div style={{ position: "absolute", left: 70, right: 70, top: 770, height: 330, borderRadius: 42, ...card, padding: "36px 44px", boxSizing: "border-box", transform: `translateY(${((1 - Math.min(1, box)) * 160).toFixed(1)}px)`, opacity: Math.min(1, box * 2) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <ClaudeIcon size={112} spin={0} />
          <div style={{ flex: 1 }}><div style={{ ...type(70), letterSpacing: "-0.045em" }}>Claude app</div><div style={{ fontFamily: SANS, fontSize: 36, fontWeight: 650, color: GREY, marginTop: 8 }}>on your computer</div></div>
          <div style={{ position: "relative", width: 250, height: 110 }}>
            <div style={{ position: "absolute", inset: 0, borderRadius: 28, background: ok > 0.02 ? LIME : INK, boxShadow: `inset 0 -9px 0 ${ok > 0.02 ? EDGE : "#000"}`, display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 8, boxSizing: "border-box", transform: `scale(${ok > 0.02 ? lerp(0.7, 1, ok).toFixed(4) : t > d0 && t < d0 + 0.14 ? 0.9 : 1})`, ...type(ok > 0.02 ? 50 : 44, ok > 0.02 ? LIME_INK : "#fff"), letterSpacing: "-0.035em" }}>{ok > 0.02 ? "Log in" : "Download"}</div>
          </div>
        </div>
        <div style={{ marginTop: 40, height: 56, borderRadius: 18, background: "#e8eaee", overflow: "hidden" }}><div style={{ width: "100%", height: "100%", borderRadius: 18, background: LIME, boxShadow: `inset 0 -8px 0 ${EDGE}`, transform: `translateX(${(-100 + 100 * dl).toFixed(2)}%)` }} /></div>
      </div>
      <Cursor t={t} path={[[c0 + 0.5, 700, 1190], [d0 + 0.05, 900, 870, true], [at("log") + 0.18, 905, 875, true], [at("log") + 0.6, 960, 1010]]} />
    </>
  );
}

/* ------------------------------------------------------------ 1b where the switch is */

const DARK = "#24262b";
/** the Assistant button carries no text in Studio, only this mark (crossed orbits, top right) */
function AssistantIcon({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke={color} strokeWidth={3.6} strokeLinejoin="round">
      <ellipse cx={20} cy={20} rx={20} ry={8.4} transform="rotate(48 20 20)" /><ellipse cx={20} cy={20} rx={20} ry={8.4} transform="rotate(-48 20 20)" />
    </svg>
  );
}

export type Clicks = { start: number; icon: number; open: number; dots: number; hint: number; name: number; manage: number; s1: number; s2: number; done: number };
/** the way to the MCP switch in Roblox Studio, click by click; k holds the time of every click */
export function StudioClicks({ t, k: c }: { t: number; k: Clicks }) {
  const { open: tOpen, dots: tDots, manage: tManage, s1, s2, done: tDone } = c;
  const PATH_ROW: [string, number][] = [["Assistant", tOpen - 0.1], ["dots", tDots + 0.02], ["Manage MCP Servers", c.name]];
  const first = pop(t, c.start + 0.18, 230);
  const tag = pop(t, c.icon - 0.02, 250);
  const panel = sp(t, tOpen + 0.06, { damping: 19, stiffness: 190 });
  const menu = pop(t, tDots + 0.08, 300) * (1 - ez(t, tManage + 0.12, tManage + 0.26));
  const page = pop(t, tManage + 0.18, 220);
  const on1 = ez(t, s1, s1 + 0.18);
  const on2 = ez(t, s2, s2 + 0.18);
  const green = pop(t, s2 + 0.24, 240);
  const press = (a: number) => (t > a && t < a + 0.13 ? 0.93 : 1);
  const row = (name: string, on: number | null, hot: boolean) => (
    <div key={name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, padding: "0 24px", height: 104, borderRadius: 20, background: hot ? "#2f3f26" : "#30333a", boxShadow: hot ? `0 0 0 5px ${LIME}` : undefined, fontFamily: SANS, fontSize: 38, fontWeight: 700, letterSpacing: "-0.03em", color: "#fff", lineHeight: 1.08 }}>{name}{on !== null && <Toggle on={on} scale={1.12} />}</div>
  );
  return (
    <>
      <Win title="Roblox Studio" x={40} y={290} w={1000} h={790}>
        {/* toolbar */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 100, background: "#2b2e34", display: "flex", alignItems: "center", gap: 14, padding: "0 24px", boxSizing: "border-box", zIndex: 3 }}>
          {["Home", "Model", "UI"].map((n) => <div key={n} style={{ fontFamily: SANS, fontSize: 34, fontWeight: 650, color: "#9ea3ab", padding: "0 14px" }}>{n}</div>)}
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 22 }}>
            <div style={{ height: 62, padding: "0 24px", borderRadius: 14, background: "#2b4a94", display: "flex", alignItems: "center", fontFamily: SANS, fontSize: 32, fontWeight: 700, color: "#fff" }}>Collaborate</div>
            <div style={{ width: 80, height: 80, borderRadius: 20, background: t > c.icon ? LIME : "#444952", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${(press(tOpen) * (1 + 0.09 * Math.max(0, Math.sin((t - c.icon) * 11)) * (t < tOpen && t > c.icon ? 1 : 0))).toFixed(4)})` }}><AssistantIcon size={54} color={t > c.icon ? LIME_INK : "#fff"} /></div>
            <svg width={40} height={44} viewBox="0 0 24 26" fill="#d6d9de"><path d="M12 1a7 7 0 0 0-7 7v6l-3 5h20l-3-5V8a7 7 0 0 0-7-7zM9 21a3 3 0 0 0 6 0z" /></svg>
            <div style={{ width: 56, height: 56, borderRadius: 28, background: "#59b7ff", position: "relative" }}><div style={{ position: "absolute", left: 17, top: 20, width: 7, height: 11, borderRadius: 2, background: INK }} /><div style={{ position: "absolute", right: 17, top: 20, width: 7, height: 11, borderRadius: 2, background: INK }} /></div>
          </div>
        </div>
        {/* the place with a baseplate */}
        <div style={{ position: "absolute", left: 0, top: 100, right: 0, bottom: 0, background: "linear-gradient(#7cc4ff, #d3ecff)" }}>
          <svg width={1000} height={620} viewBox="0 0 1000 620"><g transform={`translate(${lerp(500, 175, panel).toFixed(1)} 0) scale(${lerp(1, 0.62, panel).toFixed(4)})`}>
            <IsoBox x={0} y={lerp(540, 760, panel)} w={520} d={520} h={40} c="#5cbd4f" />
            <IsoBox x={0} y={lerp(350, 570, panel)} w={130} d={130} h={26} c={LAVA} />
          </g></svg>
          <div style={{ position: "absolute", left: 0, right: 0, top: 40, display: "flex", justifyContent: "center", opacity: (1 - ez(t, c.icon - 0.12, c.icon + 0.04)) * Math.min(1, 2 * first), transform: `scale(${lerp(0.6, 1, first).toFixed(4)})` }}><div style={{ ...card, borderRadius: 26, padding: "18px 36px 24px", ...type(66), letterSpacing: "-0.045em" }}>Open any game first</div></div>
          {/* name tag for the icon */}
          {tag > 0.01 && t < tOpen + 0.3 && (
            <div style={{ position: "absolute", left: 798 - 215, top: 22, width: 430, display: "flex", flexDirection: "column", alignItems: "center", opacity: Math.min(1, tag * 2) * (1 - ez(t, tOpen + 0.06, tOpen + 0.2)), transform: `scale(${lerp(0.5, 1, tag).toFixed(4)})`, transformOrigin: "50% 0" }}>
              <div style={{ width: 0, height: 0, borderLeft: "34px solid transparent", borderRight: "34px solid transparent", borderBottom: `40px solid ${LIME}`, marginBottom: -4 }} />
              <div style={{ marginLeft: -54, padding: "14px 32px 26px", borderRadius: 26, background: LIME, boxShadow: `inset 0 -12px 0 ${EDGE}, 0 24px 50px rgba(10,20,40,0.3)`, ...type(78, LIME_INK), letterSpacing: "-0.05em", whiteSpace: "nowrap" }}>This icon</div>
            </div>
          )}
        </div>
        {/* assistant panel */}
        <div style={{ position: "absolute", top: 100, right: 0, width: 660, bottom: 0, background: "#202226", boxShadow: "-20px 0 50px rgba(0,0,0,0.35)", transform: `translateX(${((1 - panel) * 720).toFixed(1)}px)` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 104, padding: "0 28px", background: "#2a2d33", fontFamily: SANS, fontSize: 44, fontWeight: 800, letterSpacing: "-0.03em", color: "#fff" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}><AssistantIcon size={46} color="#fff" />Assistant</div>
            <div style={{ display: "flex", gap: 10, padding: "24px 20px", borderRadius: 16, background: t > tDots ? LIME : "#444952", transform: `scale(${press(tDots)})` }}>{[0, 1, 2].map((i) => <div key={i} style={{ width: 14, height: 14, borderRadius: 7, background: t > tDots ? LIME_INK : "#fff" }} />)}</div>
          </div>
          {menu > 0.01 && (
            <div style={{ position: "absolute", right: 24, top: 112, width: 520, borderRadius: 24, background: "#3a3e46", boxShadow: "0 30px 60px rgba(0,0,0,0.5)", transform: `scale(${lerp(0.6, 1, menu).toFixed(4)})`, transformOrigin: "100% 0", opacity: Math.min(1, menu * 2), padding: 12, zIndex: 5 }}>
              {["Manage API Keys", "Manage MCP Servers"].map((m, i) => <div key={m} style={{ padding: "26px 24px", borderRadius: 16, fontFamily: SANS, fontSize: 42, letterSpacing: "-0.03em", fontWeight: 750, color: i === 1 && t > c.name ? LIME_INK : "#fff", background: i === 1 && t > c.name ? LIME : undefined, transform: i === 1 ? `scale(${press(tManage)})` : undefined }}>{m}</div>)}
            </div>
          )}
          {menu > 0.01 && t > c.hint && (
            <div style={{ position: "absolute", left: 24, right: 24, bottom: 26, borderRadius: 24, background: "#30333a", padding: "24px 28px", opacity: Math.min(1, menu) * ez(t, c.hint, c.hint + 0.2), fontFamily: SANS, letterSpacing: "-0.03em", color: "#fff" }}>
              <div style={{ fontSize: 34, fontWeight: 650, color: "#b4b9c1" }}>Not there?</div>
              <div style={{ fontSize: 44, fontWeight: 800, marginTop: 4, display: "flex", alignItems: "center", gap: 14 }}>Settings<svg width={24} height={34} viewBox="0 0 24 34"><path d="M5 4l13 13L5 30" fill="none" stroke={LIME} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" /></svg>MCP Servers</div>
            </div>
          )}
          {page > 0.01 && (
            <div style={{ position: "absolute", left: 24, right: 24, top: 122, display: "flex", flexDirection: "column", gap: 14, opacity: Math.min(1, page * 2), transform: `translateY(${((1 - page) * 60).toFixed(1)}px)` }}>
              {row("Enable Studio as MCP server", on1, on1 > 0.5)}
              <div style={{ fontFamily: SANS, fontSize: 32, fontWeight: 700, color: "#9aa0a8", margin: "4px 0 -2px 6px" }}>Quick connect</div>
              {row("Claude Desktop", on2, on2 > 0.5)}
              <div style={{ position: "relative", height: 104 }}>
                {green <= 0.01 && <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", padding: "0 24px", borderRadius: 20, background: "#292c32", fontFamily: SANS, fontSize: 38, fontWeight: 700, letterSpacing: "-0.03em", color: "#8d929a" }}>Cursor</div>}
                {green > 0.01 && <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 22, padding: "0 28px", borderRadius: 20, background: "#1f4a2a", transform: `scale(${lerp(0.5, 1, green).toFixed(4)})` }}><div style={{ width: 34, height: 34, borderRadius: 17, background: "#2fd16b", boxShadow: "0 0 0 10px rgba(47,209,107,0.28)" }} /><div style={{ fontFamily: SANS, fontSize: 42, fontWeight: 800, letterSpacing: "-0.035em", color: "#d5f9df", whiteSpace: "nowrap" }}>Restart Claude. Connected!</div></div>}
              </div>
            </div>
          )}
        </div>
      </Win>
      {/* the way there, to pause and copy */}
      <div style={{ position: "absolute", left: 40, right: 40, top: 1106, height: 88, display: "flex", gap: 14, zIndex: 20 }}>
        {PATH_ROW.map(([n, a], i) => {
          const k = pop(t, a, 260);
          return (
            <div key={n} style={{ flex: i === 2 ? "1 1 0" : "none", width: i === 0 ? 318 : i === 1 ? 116 : undefined, borderRadius: 22, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, background: k > 0.02 ? LIME : "#e9ebef", boxShadow: `inset 0 -8px 0 ${k > 0.02 ? EDGE : "#d3d7de"}`, paddingBottom: 8, boxSizing: "border-box", transform: `scale(${k > 0.02 ? lerp(0.8, 1, k).toFixed(4) : 1})`, ...type(47, k > 0.02 ? LIME_INK : "#a3a9b2"), letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>{n === "dots" ? [0, 1, 2].map((d) => <div key={d} style={{ width: 15, height: 15, borderRadius: 8, background: k > 0.02 ? LIME_INK : "#a3a9b2" }} />) : <>{i === 0 && <AssistantIcon size={42} color={k > 0.02 ? LIME_INK : "#a3a9b2"} />}{n}</>}</div>
          );
        })}
      </div>
      <Burst t={t} at={tDone + 0.04} x={710} y={990} n={26} />
      <Cursor t={t} path={[[c.start + 0.1, 520, 800], [tOpen, 850, 425, true], [tDots, 965, 525, true], [tManage, 830, 705, true], [s1, 960, 648, true], [s2, 960, 828, true], [tDone + 0.1, 900, 940]]} />
    </>
  );
}

const CLICKS: Clicks = { start: STUDIO, icon: at("open"), open: at("Assistant") + 0.1, dots: at("dots") - 0.02, hint: at("then"), name: at("Manage"), manage: at("Servers") - 0.05, s1: at("Studio", 3) + 0.12, s2: at("Claude", 2) + 0.12, done: at("Done") };
const StudioScene = ({ t }: { t: number }) => <StudioClicks t={t} k={CLICKS} />;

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
      <div style={{ position: "absolute", left: 60, right: 60, top: 1000, display: "flex", gap: 18, zIndex: 25 }}>
        {([["Map", at("map"), 0], ["Scripts", at("scripts"), 1], ["Shop", at("shop"), 3]] as [string, number, number][]).map(([label, a, k], i) => {
          const p = pop(t, a, 260);
          return <div key={label} style={{ flex: 1, height: 170, borderRadius: 34, ...card, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, transform: `translateY(${((1 - Math.min(1, p)) * 90).toFixed(1)}px) scale(${lerp(0.5, 1, p).toFixed(4)}) rotate(${lerp([-10, 6, 10][i], 0, Math.min(1, p)).toFixed(2)}deg)`, opacity: Math.min(1, p * 2) }}><svg width={72} height={72} viewBox="0 0 48 48">{PARTS[k][1]}</svg><div style={{ ...type(52), letterSpacing: "-0.05em" }}>{label}</div></div>;
        })}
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

const PARTS: [string, React.ReactNode][] = [
  ["Map", <><path d="M4 30 24 40 44 30 24 20z" fill="#4fbf5a" /><path d="M4 30v6l20 10V40z" fill="#36913f" /><path d="M44 30v6L24 46V40z" fill="#3fa54a" /><path d="M16 20l8 4 8-4-8-4z" fill="#ff8a7d" /><path d="M16 20v8l8 4v-8z" fill="#d9483b" /><path d="M32 20v8l-8 4v-8z" fill="#ef5b4d" /></>],
  ["Scripts", <><rect x={4} y={8} width={40} height={34} rx={6} fill="#17181c" /><path d="M14 19l6 6-6 6M25 32h10" stroke={LIME} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></>],
  ["Enemies", <><rect x={8} y={8} width={32} height={34} rx={7} fill="#8fcf7e" /><rect x={14} y={19} width={7} height={8} fill="#ff2a1a" /><rect x={27} y={19} width={7} height={8} fill="#ff2a1a" /><path d="M14 33h20l-3 5-3-4-4 4-4-4-3 4z" fill="#3b0d14" /></>],
  ["Shop", <><path d="M8 20h32v22H8z" fill="#fff" stroke="#d6dae2" strokeWidth={2} /><path d="M5 10h38l3 12H2z" fill="#ff5a4d" /><path d="M14 10h7v12h-8zM28 10h7l1 12h-8z" fill="#fff" /><rect x={18} y={28} width={12} height={14} fill="#59b7ff" /></>],
];

function Soon({ t }: { t: number }) {
  const r = at("Risebrick");
  const name = pop(t, r + 0.02, 220);
  const box = pop(t, at("will") - 0.02, 220);
  const bar = ez(t, at("build") - 0.02, at("game", 2) + 0.2, INOUT);
  const stamp = pop(t, NOT, 300);
  const n = Math.min(4, Math.floor(bar * 4.4));
  return (
    <>
      <div style={{ position: "absolute", left: 350, top: 235 }}><RLogo t={t} from={SOON + 0.05} size={380} /></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, textAlign: "center", ...type(172), transform: `scale(${lerp(0.6, 1, name).toFixed(4)})`, opacity: Math.min(1, name * 2) }}>Risebrick</div>
      <div style={{ position: "absolute", left: 70, right: 70, top: 868, height: 306, borderRadius: 42, ...card, padding: "36px 44px", boxSizing: "border-box", transform: `translateY(${((1 - Math.min(1, box)) * 140).toFixed(1)}px)`, opacity: Math.min(1, box * 2) }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ ...type(62), letterSpacing: "-0.05em", whiteSpace: "nowrap" }}>Your whole game</div>
          <div style={{ display: "flex", gap: 10 }}>{PARTS.map(([label, icon], i) => <svg key={label} width={70} height={70} viewBox="0 0 48 48" style={{ opacity: i < n ? 1 : 0.16, transform: `scale(${i < n ? 1 : 0.8})` }}>{icon}</svg>)}</div>
        </div>
        <div style={{ marginTop: 44, height: 96, borderRadius: 26, background: "#e8eaee", overflow: "hidden" }}><div style={{ width: "100%", height: "100%", borderRadius: 26, background: LIME, boxShadow: `inset 0 -13px 0 ${EDGE}`, transform: `translateX(${(-100 + 100 * bar).toFixed(2)}%)` }} /></div>
      </div>
      {stamp > 0.01 && <div style={{ position: "absolute", left: 0, right: 0, top: 900, display: "flex", justifyContent: "center", zIndex: 30 }}><Stamp k={stamp} size={138}>NOT OUT YET</Stamp></div>}
    </>
  );
}

/* ------------------------------------------------------------ 4 Claude fixes a bug */

const BUGTEXT: [string, number][] = [["The lava ", at("Just")], ["doesn't ", at("tell")], ["burn", at("Claude", 3) - 0.05]];
function Fix({ t }: { t: number }) {
  const pic = pop(t, STEPS[3] + 0.3, 200);
  const sent = at("Claude", 3) + 0.34;
  const box = pop(t, at("Just") - 0.05, 220);
  const code = pop(t, at("finds") - 0.12, 220);
  const bug = pop(t, at("bug"), 260);
  const fx = at("fixes") + 0.06;
  const fixed = t > fx;
  const boom = Math.max(0, t - fx - 0.32);
  const q = pop(t, at("even"), 260) * (1 - ez(t, fx, fx + 0.15));
  const wave = (o: number, y: number) => `M-40 420V${y}` + Array.from({ length: 13 }, (_, i) => `Q${-20 + i * 80} ${y - 15 * Math.sin(t * 4 + i + o)} ${i * 80} ${y}T${40 + i * 80} ${y}`).join("") + "V420Z";
  const hp = fixed ? 1 - ez(t, fx + 0.02, fx + 0.32) : 1;
  const PX: [number, number, number, number, string, number, number][] = [[-20, -34, 18, 34, "#26304d", -220, -300], [2, -34, 18, 34, "#26304d", 240, -260], [-22, -78, 44, 46, "#2f7bff", -60, -480], [-38, -104, 14, 42, "#ffcf3f", -360, -420], [24, -104, 14, 42, "#ffcf3f", 380, -440]];
  const fly = (vx: number, vy: number, k: number) => (boom > 0 ? `translate(${(vx * boom).toFixed(1)} ${(vy * boom + 620 * boom * boom).toFixed(1)}) rotate(${(k * 380 * boom).toFixed(1)})` : "");
  const bob = 5 * Math.sin(t * 5);
  return (
    <>
      <div style={{ position: "absolute", left: 60, top: 290, width: 960, height: 420, borderRadius: 38, overflow: "hidden", background: "linear-gradient(#69bbff, #d5eeff)", boxShadow: "0 40px 90px rgba(15,20,40,0.2)", transform: `scale(${lerp(0.7, 1, pic).toFixed(4)})`, opacity: Math.min(1, pic * 2) }}>
        <svg width={960} height={420} viewBox="0 0 960 420">
          <rect x={40} y={250} width={200} height={50} rx={8} fill="#ffcf3f" /><rect x={720} y={250} width={200} height={50} rx={8} fill="#a66bff" />
          {[60, 104, 148, 192].map((x) => <g key={x}><rect x={x} y={240} width={28} height={12} rx={3} fill="#ffcf3f" /><rect x={x + 680} y={240} width={28} height={12} rx={3} fill="#a66bff" /></g>)}
          <path d={wave(0, 296)} fill="#ffb020" />
          <g transform={`translate(480 ${(340 + bob).toFixed(1)}) scale(1.75)`} opacity={1 - ez(boom, 0.45, 0.85)}>
            {PX.map(([x, y, w, h, c, vx, vy], i) => <g key={i} transform={fly(vx, vy, i % 2 ? 1 : -1)}><rect x={x} y={y} width={w} height={h} rx={5} fill={c} /></g>)}
            <g transform={fly(40, -560, 1)}><rect x={-20} y={-116} width={40} height={36} rx={7} fill="#ffcf3f" /><rect x={-22} y={-122} width={44} height={14} rx={6} fill="#8a4a26" /><rect x={-11} y={-104} width={6} height={9} fill={INK} /><rect x={6} y={-104} width={6} height={9} fill={INK} /><path d={fixed ? "M-7 -87Q1 -95 8 -87" : "M-8 -92Q1 -84 9 -92"} stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" /></g>
          </g>
          <path d={wave(1.4, 318)} fill={LAVA} /><path d={wave(2.6, 356)} fill="#e8480f" />
          <g transform="translate(330 44)"><rect width={300} height={36} rx={12} fill="rgba(10,11,13,0.55)" /><rect x={6} y={6} width={288 * hp} height={24} rx={8} fill={hp > 0.5 ? "#2fd16b" : "#ff3b4e"} /></g>
          {q > 0.01 && [[250, 200, -14], [690, 190, 12]].map(([x, y, a], i) => <text key={i} x={0} y={0} textAnchor="middle" fontFamily="Geist" fontWeight={900} fontSize={150} fill="#fff" transform={`translate(${x} ${y}) scale(${q.toFixed(4)}) rotate(${(a + 6 * Math.sin(t * 5 + i)).toFixed(1)})`}>?</text>)}
        </svg>
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 738, height: 150, borderRadius: 34, ...card, display: "flex", alignItems: "center", gap: 24, padding: "0 28px 0 34px", boxSizing: "border-box", transform: `translateY(${((1 - Math.min(1, box)) * 100).toFixed(1)}px)`, opacity: Math.min(1, box * 2) }}>
        <ClaudeIcon size={84} spin={0} />
        <div style={{ flex: 1, ...type(64), fontWeight: 750, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>{typedAt(BUGTEXT, t)}{t < sent && caret(t) && <span style={{ color: BLUE }}>|</span>}</div>
        <div style={{ width: 94, height: 94, borderRadius: 26, background: t > sent ? LIME : INK, boxShadow: `inset 0 -8px 0 ${t > sent ? EDGE : "#000"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${t > sent && t < sent + 0.14 ? 0.84 : 1})` }}><Up size={48} color={t > sent ? LIME_INK : "#fff"} /></div>
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 916, height: 256, borderRadius: 34, background: DARK, boxShadow: "0 40px 90px rgba(15,20,40,0.25)", padding: "30px 36px", boxSizing: "border-box", fontFamily: "'Geist Mono', ui-monospace, monospace", fontSize: 42, fontWeight: 600, letterSpacing: "-0.04em", lineHeight: "64px", color: "#d9dce2", whiteSpace: "pre", transform: `translateY(${((1 - Math.min(1, code)) * 100).toFixed(1)}px)`, opacity: Math.min(1, code * 2) }}>
        <div>lava.Touched:Connect(function(hit)</div>
        <div style={{ margin: "0 -16px", padding: "0 16px", borderRadius: 16, background: fixed ? "#2c4a1b" : bug > 0.02 ? "#5a1f27" : undefined, boxShadow: fixed ? `inset 0 0 0 4px ${LIME}` : bug > 0.02 ? "inset 0 0 0 4px #ff3b4e" : undefined, transform: `scale(${(1 + 0.05 * Math.max(0, bug - 1)).toFixed(4)})` }}>{"  burn(hit, "}<span style={{ color: fixed ? LIME : bug > 0.02 ? "#ff8a95" : undefined, fontWeight: 800 }}>{fixed ? "100" : "0"}</span>)</div>
        <div>end)</div>
      </div>
      <Burst t={t} at={fx + 0.02} x={760} y={1040} n={18} />
    </>
  );
}

function Waitlist({ t }: { t: number }) {
  const win = sp(t, JOIN, { damping: 16, stiffness: 170 });
  const u0 = at("risebrickcom");
  const url = "risebrick.com".slice(0, Math.max(0, Math.floor((t - u0 + 0.02) / 0.05)));
  const go = u0 + 0.78;
  const small = ez(t, go, go + 0.32, INOUT);
  const page = pop(t, go + 0.12, 200);
  const ok = at("waitlist") + 0.3;
  const okp = pop(t, ok, 260);
  const done = okp > 0.02;
  const deal = pop(t, at("discount") - 0.02, 230);
  const pulse = 1 + 0.025 * Math.sin((t - at("discount")) * 9) * (t > at("discount") + 0.4 ? 1 : 0);
  const shine = ez(t, at("day"), at("day") + 0.6, INOUT);
  return (
    <>
      <div style={{ position: "absolute", left: 50, right: 50, top: 190, height: 990, borderRadius: 42, overflow: "hidden", ...card, transform: `translateY(${((1 - win) * 500).toFixed(1)}px) scale(${lerp(0.85, 1, win).toFixed(4)})`, opacity: Math.min(1, win * 2), textAlign: "center" }}>
        <div style={{ height: 64, background: "#eef0f4", display: "flex", alignItems: "center", gap: 14, padding: "0 34px" }}>{["#ff5f57", "#febc2e", "#28c840"].map((c) => <div key={c} style={{ width: 22, height: 22, borderRadius: 11, background: c }} />)}</div>
        {/* the address, huge while he says it, then it moves up */}
        <div style={{ position: "absolute", left: 34, right: 34, top: 82, height: 170, borderRadius: 38, background: "#f3f5f8", boxShadow: `inset 0 0 0 6px ${t > u0 ? LIME : "#e1e4ea"}`, display: "flex", alignItems: "center", justifyContent: "center", transformOrigin: "50% 0", transform: `translateY(${(lerp(270, 0, small)).toFixed(1)}px)`, ...type(116), letterSpacing: "-0.055em", whiteSpace: "nowrap" }}>{url || <span style={{ color: "#b9bec7" }}>Search</span>}{small < 0.1 && caret(t) && <span style={{ color: BLUE, fontWeight: 500 }}>|</span>}</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 300, transform: `translateY(${((1 - Math.min(1, page)) * 120).toFixed(1)}px)`, opacity: Math.min(1, Math.max(0, page * 2)) }}>
          <div style={{ ...type(104), whiteSpace: "nowrap" }}>Join the <Slab k={ez(t, at("waitlist") - 0.05, at("waitlist") + 0.25)}><span style={type(104, LIME_INK)}>waitlist</span></Slab></div>
          <div style={{ margin: "44px 44px 0", height: 140, borderRadius: 34, background: done ? "#efffdc" : "#f5f6f8", boxShadow: `inset 0 0 0 5px ${done ? LIME : "#e3e6eb"}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px 0 36px", ...type(58), letterSpacing: "-0.04em" }}>
            {done ? <span style={{ display: "flex", alignItems: "center", gap: 20, margin: "0 auto", transform: `scale(${lerp(0.6, 1, okp).toFixed(4)})` }}><Check size={70} /> You&apos;re on the list</span> : <><span>{typedAt([["you@mail.com", at("join") - 0.02]], (t - at("join")) * 1.1 + at("join")) || <span style={{ color: "#a7acb4" }}>Your email</span>}{caret(t) && <span style={{ color: BLUE }}>|</span>}</span><span style={{ padding: "14px 34px 24px", borderRadius: 24, background: LIME, boxShadow: `inset 0 -10px 0 ${EDGE}`, color: LIME_INK }}>Join</span></>}
          </div>
        </div>
        {/* the reason to do it now */}
        <div style={{ position: "absolute", left: 44, right: 44, top: 640, height: 254, transform: `scale(${(lerp(0.3, 1, deal) * pulse).toFixed(4)}) rotate(${lerp(-12, -2, Math.min(1, deal)).toFixed(2)}deg)`, opacity: Math.min(1, deal * 3) }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 36, background: LIME, boxShadow: `inset 0 -16px 0 ${EDGE}, 0 30px 60px rgba(60,120,20,0.32)`, overflow: "hidden" }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 30, ...type(102, LIME_INK), whiteSpace: "nowrap" }}>Launch discount</div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 154, ...type(52, LIME_INK), letterSpacing: "-0.035em", fontWeight: 700 }}>for everyone on the waitlist</div>
            <div style={{ position: "absolute", top: -40, bottom: -40, left: -200, width: 120, background: "rgba(255,255,255,0.5)", transform: `translateX(${(1400 * shine).toFixed(1)}px) rotate(16deg)` }} />
          </div>
          {[-1, 1].map((k) => <div key={k} style={{ position: "absolute", top: 96, [k < 0 ? "left" : "right"]: -28, width: 56, height: 56, borderRadius: 28, background: "#fff" }} />)}
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 26, fontFamily: SANS, fontSize: 28, fontWeight: 600, color: GREY }}>Risebrick is 18+. Not affiliated with Roblox or Anthropic.</div>
      </div>
      <Burst t={t} at={ok} x={540} y={720} n={20} />
      <Burst t={t} at={at("discount")} x={540} y={930} n={34} />
      <Cursor t={t} path={[[go + 0.3, 720, 1100], [ok, 900, 740, true], [ok + 0.5, 985, 1010]]} />
    </>
  );
}

/* ------------------------------------------------------------ question */

const NEXT = ["A shark with legs", "Toilet rocket race"];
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
      <div style={{ position: "absolute", left: 110, right: 110, top: 976, height: 178, borderRadius: 40, background: INK, boxShadow: "inset 0 -13px 0 #000, 0 30px 60px rgba(15,20,40,0.3)", display: "flex", alignItems: "center", justifyContent: "center", gap: 24, paddingBottom: 12, boxSizing: "border-box", transform: `scale(${lerp(0.6, 1, pop(t, TELL + 0.05, 240)).toFixed(4)})`, opacity: Math.min(1, pop(t, TELL + 0.05, 240) * 2) }}>
        <svg width={76} height={76} viewBox="0 0 24 24"><path d="M4 13l5.5 5.5L20.5 6" fill="none" stroke={LIME} strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" /></svg>
        <div style={{ ...type(98, "#fff"), letterSpacing: "-0.055em" }}>risebrick.com</div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ camera, sound, main */

function camera(t: number) {
  let s = 1 + 0.01 * Math.sin(t * 0.5);
  for (const p of [...STEPS, at("AI"), at("Done"), PLAY, at("fixes"), at("Risebrick"), NOT, at("discount"), TELL]) {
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
    { at: at("Claude"), file: "tick", volume: 0.5 }, { at: at("Studio"), file: "tick", volume: 0.55 }, { at: at("Download") + 0.05, file: "click", volume: 0.65 }, { at: at("log") + 0.18, file: "click", volume: 0.65 },
    { at: STUDIO, file: "whoosh", volume: 0.32 }, { at: at("Assistant") + 0.1, file: "click", volume: 0.75 }, { at: at("dots") - 0.02, file: "click", volume: 0.75 }, { at: at("Servers") - 0.05, file: "click", volume: 0.75 },
    { at: at("Studio", 3) + 0.12, file: "click", volume: 0.8 }, { at: at("Claude", 2) + 0.12, file: "click", volume: 0.8 }, { at: at("Done") + 0.02, file: "coin", volume: 0.45 },
    ...["map", "scripts", "shop"].map((w) => ({ at: at(w), file: "tick", volume: 0.5 })),
    ...keys(at("an"), SENT - 0.1), { at: SENT, file: "click", volume: 0.7 },
    ...Array.from({ length: 11 }, (_, i) => ({ at: STEPS[2] + 0.44 + i * 0.05, file: "tick", volume: 0.2 })),
    { at: PLAY, file: "click", volume: 0.85 }, { at: PLAY + 0.08, file: "impact", volume: 0.42 },
    ...Array.from({ length: 10 }, (_, i) => ({ at: RUN + (i + 0.85) * 0.42, file: "tick", volume: 0.42 })), { at: RUN + 10 * 0.42, file: "coin", volume: 0.5 },
    { at: BRO, file: "whoosh", volume: 0.3 },
    { at: SOON - 0.05, file: "whoosh", volume: 0.42 }, { at: at("Risebrick"), file: "impact", volume: 0.36 },
    { at: at("build"), file: "riser", volume: 0.16 },
    ...keys(at("Just"), at("Claude", 3) + 0.2), { at: at("Claude", 3) + 0.34, file: "click", volume: 0.65 }, { at: at("bug"), file: "tick", volume: 0.55 }, { at: at("fixes") + 0.06, file: "coin", volume: 0.42 }, { at: at("fixes") + 0.38, file: "impact", volume: 0.4 },
    { at: NOT, file: "impact", volume: 0.5 }, { at: JOIN, file: "whoosh", volume: 0.38 }, ...keys(at("risebrickcom"), at("risebrickcom") + 0.7), ...keys(at("join"), at("waitlist")), { at: at("waitlist") + 0.3, file: "click", volume: 0.6 }, { at: at("discount"), file: "impact", volume: 0.45 }, { at: at("discount") + 0.06, file: "coin", volume: 0.5 },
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
  const scenes: [React.FC<{ t: number }>, number][] = [[Hook, 0], [Connect, STEPS[0]], [StudioScene, STUDIO], [Idea, STEPS[1]], [Run, STEPS[2]], [Fix, STEPS[3]], [Soon, SOON], [Waitlist, JOIN], [Question, TELL]];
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
