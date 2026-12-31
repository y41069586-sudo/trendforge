/**
 * "Stop scripting Roblox games by hand" (9:16, 60 fps, 37 s). A wall of code turns into a pirate
 * island (Blender, mascot/stop_scene.py): what Risebrick is planned to do, clearly marked as not
 * out yet. Until then: Claude plus the MCP server that is built into Roblox Studio (Assistant >
 * Manage MCP Servers > Enable Studio as MCP server > Quick connect, see create.roblox.com docs).
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { BG, WavyGrid } from "../short/kit";
import { CLAY, EXPO, INK, LIME, LIME_D, RBrick, UI, episode, ez, lerp, pulse, sp, wide } from "../two/kit";
import CLIPS from "./clips.json";
import LAYOUT from "./layout.json";
import RAW from "./words.json";

export const STOP_DURATION = 2240;
const END = STOP_DURATION / 60;
const { VO, at, stand, Mascot, Captions } = episode({
  raw: RAW, layout: LAYOUT, tips: {}, dir: "stop", frames: STOP_DURATION,
  keywords: "risebrickcom idea pirate treasure away map scripts shop problem claude assistant mcp server door walk broke go one whole waitlist",
});
const pad = (n: number) => String(n).padStart(4, "0");
const px = (n: number) => `${n.toFixed(1)}px`;
const RED = "#ff4438";
const RED_D = "#a81f15";

const SOON = at("Soon") - 0.14;
const TYPE = at("type") - 0.12;
const SEND = at("away") + 0.36;
const PROBLEM = at("By", 2) - 0.05;
const NOT = at("not") - 0.05;
/** the first call for the waitlist, right after "it's not out yet" */
const LIST = at("join") - 0.12;
const URL2 = at("risebrickcom", 2);
const UNTIL = at("then") - 0.16;
const ASK = at("Then", 2) - 0.02;
const NOPE = at("Nope");
const RB2 = at("Risebrick") - 0.12;
const JOIN = at("join", 2) - 0.12;
const COMMENT = at("comment") - 0.12;
const LOOP = END - 0.5;

/* ------------------------------------------------------------ 3D scenes */

type Site = "hook" | "isle" | "link" | "door" | "end";
const RANGE = Object.fromEntries((CLIPS as [string, number, number][]).map(([n, a, b]) => [n.replace("stop_", ""), [a, b]])) as Record<Site, [number, number]>;

const tall = (site: Site) => (site === "hook" ? 1600 : 1200);
function Scene({ t, site, x = 0, y = 0, s = 1, grey = 0, shadow = true }: { t: number; site: Site; x?: number; y?: number; s?: number; grey?: number; shadow?: boolean }) {
  const [a, b] = RANGE[site];
  const n = Math.min(b, Math.max(a, Math.floor(t * 30 + 0.01) + 1));
  return (
    <div style={{ position: "absolute", left: 0, top: site === "hook" ? 32 : 40, width: 1080, height: tall(site), transform: `translate(${px(x)}, ${px(y)}) scale(${s.toFixed(4)})`, transformOrigin: "50% 65%" }}>
      {shadow && <div style={{ position: "absolute", left: 160, top: site === "hook" ? 1270 : 1040, width: 760, height: 80, background: "radial-gradient(closest-side, rgba(30,40,60,0.18), rgba(30,40,60,0))" }} />}
      <Img src={staticFile(`props/stop/stop_${site}_${pad(n)}.webp`)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: tall(site), filter: grey > 0.001 ? `grayscale(${grey.toFixed(3)}) brightness(${(1 + 0.12 * grey).toFixed(3)}) contrast(${(1 - 0.25 * grey).toFixed(3)})` : shadow ? undefined : "drop-shadow(0 16px 16px rgba(30,40,60,0.26))" }} />
    </div>
  );
}

const bob = (t: number) => 5 * Math.sin(t * 2.1);

function Scenes({ t }: { t: number }) {
  const go = (a: number) => ez(t, a - 0.1, a + 0.4, EXPO);
  const o1 = go(SOON);
  const o2 = go(UNTIL);
  const o3 = go(ASK);
  const o4 = go(RB2);
  const grey = ez(t, PROBLEM + 0.1, NOT + 0.1) * (1 - ez(t, LIST, LIST + 0.45));
  const zoom = ez(t, at("Wait") - 0.2, at("Wait") + 0.9, Easing.inOut(Easing.cubic)) * (1 - ez(t, at("tell") - 0.1, at("tell") + 0.6, Easing.inOut(Easing.cubic)));
  return (
    <>
      {o1 < 1 && <Scene t={t} site="hook" x={-1150 * o1} />}
      {t > at("island") - 0.14 && o2 < 1 && <Scene t={t} site="isle" x={-1150 * o2} y={bob(t)} s={1 - 0.05 * grey} grey={grey} />}
      {t > UNTIL && o3 < 1 && <Scene t={t} site="link" x={-1150 * o3} shadow={false} />}
      {o3 > 0 && o4 < 1 && <Scene t={t} site="door" x={1150 * (1 - o3) - 1150 * o4} y={bob(t) - 26} s={1 + 0.04 * zoom + 0.03 * pulse(t, NOPE + 0.3, 0.09)} />}
      {o4 > 0 && <Scene t={t} site="end" x={1150 * (1 - o4)} y={bob(t) - 38} s={1 + 0.05 * sp(t, at("whole") - 0.05, { damping: 14, stiffness: 160 })} />}
    </>
  );
}

/* ------------------------------------------------------------ small parts */

const NAVY = "#141a33";
const FILL = { red: ["#ff8a3d", "#ff2a2a"], yellow: ["#ffe94d", "#ffa800"], lime: ["#cdff6a", "#6fdc1e"], white: ["#ffffff", "#d3e2ff"] } as const;
/** letters like a game logo: gradient, thick dark outline, chunky foot (the 2D twin of logo() in stop_scene.py) */
function Toy({ children, size, c = "yellow", style, pop }: { children: string; size: number; c?: keyof typeof FILL; style?: React.CSSProperties; pop?: { t: number; at: number; step?: number } }) {
  const o = size * 0.085;
  const foot = Array.from({ length: 6 }, (_, i) => `0 ${px((size * 0.13 * (i + 1)) / 6)} 0 ${NAVY}`).join(", ");
  const base: React.CSSProperties = { fontFamily: "Titan One", fontWeight: 400, fontSize: size, lineHeight: 1.04, letterSpacing: "0.012em", whiteSpace: "pre" };
  const lines = children.split("\n");
  // two passes: all outlines first, so no outline covers the face of its neighbour
  const row = (line: string, li: number, back: boolean) => (
    <div style={{ display: "flex", justifyContent: "center", ...(back ? {} : { position: "absolute", inset: 0 }) }}>
      {[...line].map((ch, i) => {
        const k = lines.slice(0, li).join("").length + i;
        const p = pop ? sp(pop.t, pop.at + k * (pop.step ?? 0.022), { damping: 13, stiffness: 230 }) : 1;
        const skin: React.CSSProperties = back
          ? { color: NAVY, WebkitTextStroke: `${px(o * 2)} ${NAVY}`, textShadow: foot, strokeLinejoin: "round" }
          : { background: `linear-gradient(${FILL[c][0]} 36%, ${FILL[c][1]} 76%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" };
        return <span key={i} style={{ display: "inline-block", transform: `translateY(${px((1 - p) * size * 0.7)}) scale(${Math.max(0, p).toFixed(4)}) rotate(${((k % 2 ? 1.6 : -1.6) + (1 - p) * 14).toFixed(2)}deg)`, ...skin }}>{ch}</span>;
      })}
    </div>
  );
  return (
    <div style={{ display: "inline-block", padding: `0 ${px(o)} ${px(size * 0.14)}`, ...style }}>
      {lines.map((line, li) => <div key={li} style={{ position: "relative", ...base }}>{row(line, li, true)}{row(line, li, false)}</div>)}
    </div>
  );
}

const Check = ({ size, color = INK }: { size: number; color?: string }) => <svg width={size} height={size} viewBox="0 0 24 24"><path d="M4 13l5.5 5.5L20.5 6" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** text that types itself between a and b; words can carry their own times */
function typedAt(words: [string, number][], t: number) {
  let out = "";
  for (const [w, a] of words) {
    const n = Math.round(Math.max(0, Math.min(1, (t - a) / Math.min(0.32, 0.035 * w.length + 0.05))) * w.length);
    out += w.slice(0, n);
    if (n < w.length) break;
  }
  return out;
}
const Caret = ({ t, h, color = CLAY }: { t: number; h: number; color?: string }) => <span style={{ display: "inline-block", width: 8, height: h, marginLeft: 6, verticalAlign: "-0.14em", borderRadius: 3, background: color, opacity: Math.sin(t * 9) > -0.4 ? 1 : 0 }} />;

/* ------------------------------------------------------------ 1 save this (the title itself is part of the 3D scene) */

function Save({ t }: { t: number }) {
  const a = at("Save") - 0.08;
  const off = ez(t, SOON - 0.1, SOON + 0.28, EXPO);
  if (t < a || off >= 1) return null;
  const p = sp(t, a, { damping: 14, stiffness: 220 });
  const fill = ez(t, at("this") - 0.08, at("this") + 0.15, EXPO);
  const flag = "M16 7h68a8 8 0 0 1 8 8v106L50 94 8 121V15a8 8 0 0 1 8-8z";
  return (
    <div style={{ position: "absolute", left: -1100 * off, width: 1080, top: 1232, display: "flex", justifyContent: "center", alignItems: "center", gap: 26 }}>
      <svg width={104} height={146} viewBox="-10 -4 120 160" style={{ transform: `scale(${(p * (1 + 0.16 * pulse(t, at("this"), 0.09))).toFixed(4)}) rotate(-6deg)`, overflow: "visible" }}>
        <defs>
          <clipPath id="sv"><rect x={-10} y={130 - 134 * fill} width={120} height={150} /></clipPath>
          <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0.1" stopColor={FILL.lime[0]} /><stop offset="0.9" stopColor={FILL.lime[1]} /></linearGradient>
        </defs>
        <path d={flag} transform="translate(0 13)" fill={NAVY} stroke={NAVY} strokeWidth={19} strokeLinejoin="round" />
        <path d={flag} fill="#fff" stroke={NAVY} strokeWidth={19} strokeLinejoin="round" />
        <path d={flag} fill="#fff" />
        <path d={flag} fill="url(#sg)" clipPath="url(#sv)" />
      </svg>
      <Toy size={118} c="lime" pop={{ t, at: a }}>Save this</Toy>
    </div>
  );
}

/* ------------------------------------------------------------ 2 Risebrick: go to the site, type one idea */

const IDEA: [string, number][] = [["a pirate ", at("pirate") - 0.1], ["island ", at("island") - 0.04], ["where ", at("where") - 0.04], ["the ", at("the", 1) - 0.02], ["treasure ", at("treasure") - 0.04], ["runs ", at("runs") - 0.04], ["away", at("away") - 0.04]];

function Risebrick({ t }: { t: number }) {
  if (t < SOON || t > UNTIL + 0.5) return null;
  const up = ez(t, TYPE - 0.12, TYPE + 0.38, EXPO);
  const u = at("risebrickcom") - 0.05;
  const url = t > u;
  const field = sp(t, TYPE + 0.12, { damping: 19, stiffness: 190 });
  const press = pulse(t, SEND, 0.07);
  const shut = ez(t, SEND + 0.1, SEND + 0.42, EXPO);
  const gone = ez(t, UNTIL - 0.12, UNTIL + 0.25, EXPO);
  const text = typedAt(IDEA, t);
  const ticks: [string, number][] = [["map", at("map") - 0.05], ["scripts", at("scripts") - 0.05], ["shop", at("shop") - 0.05]];
  const tOut = ez(t, PROBLEM - 0.02, PROBLEM + 0.28, EXPO);
  const nOut = ez(t, LIST - 0.1, LIST + 0.2, EXPO);
  const no = sp(t, NOT, { damping: 20, stiffness: 300 });
  return (
    <AbsoluteFill style={{ transform: `translateY(${px(-700 * gone)})` }}>
      <RBrick t={t} start={SOON - 0.5} x={lerp(540, 172, up)} y={lerp(560, 196, up)} size={lerp(660, 190, up)} />
      {url && <div style={{ position: "absolute", left: 0, top: lerp(880, 128, up), width: 1080, textAlign: "center", transform: `translateX(${px(78 * up)}) scale(${(lerp(1, 0.72, up) * (1 + 0.08 * ez(t, URL2 - 0.08, URL2 + 0.18) * (1 - 0.35 * ez(t, URL2 + 0.3, URL2 + 0.7)))).toFixed(4)})`, transformOrigin: "50% 0" }}><Toy size={132} c="lime" pop={{ t, at: u, step: 0.045 }}>risebrick.com</Toy></div>}
      {t > TYPE && shut < 1 && (
        <div style={{ position: "absolute", left: 60, top: 296, width: 960, height: 268, borderRadius: 52, background: "#fff", boxShadow: `0 0 0 5px ${INK}, 0 20px 0 ${INK}, 0 60px 70px rgba(30,40,60,0.18)`, transform: `translateY(${px(-160 * shut)}) scale(${(field * (1 - 0.03 * press)).toFixed(4)}, ${(field * (1 - shut)).toFixed(4)})`, opacity: 1 - ez(shut, 0.7, 1) }}>
          <div style={{ position: "absolute", left: 46, top: 48, width: 790, ...wide(67, 100, 860, INK), lineHeight: 1.12, whiteSpace: "normal" }}>
            {text || <span style={{ color: "#aab1bc" }}>Your idea</span>}{t < SEND - 0.2 && <Caret t={t} h={62} />}
          </div>
          <div style={{ position: "absolute", right: 30, bottom: 36, width: 124, height: 116, borderRadius: 34, background: LIME, boxShadow: `inset 0 4px 0 rgba(255,255,255,0.6), 0 ${px(13 - 11 * press)} 0 ${LIME_D}`, transform: `translateY(${px(11 * press)})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width={66} height={66} viewBox="0 0 24 24"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke={INK} strokeWidth={3.8} strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        </div>
      )}
      {t > SEND && tOut < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 322, display: "flex", justifyContent: "center", gap: 26, transform: `translateY(${px(-560 * tOut)})` }}>
          {ticks.map(([w, a], i) => {
            return <div key={w} style={{ opacity: t > a ? 1 : 0 }}><Toy size={92} c={(["yellow", "lime", "red"] as const)[i]} pop={{ t, at: a }}>{w}</Toy></div>;
          })}
        </div>
      )}
      {t > NOT && nOut < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 316, display: "flex", justifyContent: "center", transform: `translateX(${px(-1150 * nOut)}) rotate(-3deg) scale(${lerp(1.2, 1, no).toFixed(4)})` }}>
          <Toy size={158} c="red" pop={{ t, at: NOT, step: 0.012 }}>Not out yet</Toy>
        </div>
      )}
      {t > LIST && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 326, textAlign: "center" }}>
          <Toy size={112} pop={{ t, at: LIST + 0.04, step: 0.018 }}>Join the waitlist</Toy>
        </div>
      )}
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ 3 until then: Claude + Studio */

const STEPS: { n: number; text: string; note: string; a: number }[] = [
  { n: 1, text: "Open Assistant", note: "in Roblox Studio", a: at("open") - 0.08 },
  { n: 2, text: "Turn on MCP", note: "… menu, then Manage MCP Servers", a: at("turn") - 0.08 },
  { n: 3, text: "Connect Claude", note: "under Quick connect", a: at("connect") - 0.08 },
];

function Steps({ t }: { t: number }) {
  if (t < at("if") - 0.2 || t > ASK + 0.4) return null;
  const off = ez(t, ASK - 0.12, ASK + 0.28, EXPO);
  const first = STEPS[0].a;
  const hOut = ez(t, first - 0.1, first + 0.2, EXPO);
  /** the tile labels leave with their tiles, to the left, not up with the headline */
  const slide = ez(t, ASK - 0.1, ASK + 0.4, EXPO);
  const tags = ez(t, at("Studio") - 0.1, at("Studio") + 0.25);
  return (
    <AbsoluteFill style={{ transform: `translateY(${px(-700 * off)})` }}>
      {hOut < 1 && <div style={{ position: "absolute", left: 0, right: 0, top: 176, textAlign: "center", transform: `translateY(${px(-560 * hOut)})` }}><Toy size={138} pop={{ t, at: at("if") - 0.1 }}>{"Got Claude?\nDo this now"}</Toy></div>}
      {STEPS.map((s, i) => {
        const next = STEPS[i + 1]?.a ?? 99;
        const p = sp(t, s.a, { damping: 18, stiffness: 200 });
        const o = ez(t, next - 0.08, next + 0.18, EXPO);
        if (t < s.a || o >= 1) return null;
        return (
          <div key={s.n} style={{ position: "absolute", left: 0, right: 0, top: 210, transform: `translateX(${px((1 - p) * 900 - 1100 * o)})`, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <div style={{ position: "relative", flex: "none", width: 146, height: 146, borderRadius: 38, background: `linear-gradient(#bdff78, ${LIME})`, boxShadow: `inset 0 6px 0 rgba(255,255,255,0.6), 0 16px 0 ${LIME_D}`, display: "flex", alignItems: "center", justifyContent: "center", ...wide(116, 108, 900, INK), lineHeight: 1 }}>
                {[0, 1].map((k) => <span key={k} style={{ position: "absolute", zIndex: -1, left: 24 + k * 58, top: -15, width: 40, height: 34, borderRadius: 11, background: "#8fe03a" }} />)}
                {s.n}
              </div>
              <Toy size={s.text.length > 13 ? 92 : 104}>{s.text}</Toy>
            </div>
            <div style={{ marginTop: 42, fontFamily: UI, fontWeight: 700, fontSize: 46, letterSpacing: "-0.03em", color: "#4c5460" }}>{s.note}</div>
          </div>
        );
      })}
      {[["Claude", 172], ["Studio", 908]].map(([w, x]) => <div key={w} style={{ position: "absolute", left: (x as number) - 200, width: 400, top: 948, textAlign: "center", opacity: tags, transform: `translate(${px(-1150 * slide)}, ${px(700 * off)})` }}><Toy size={62} c="white">{w as string}</Toy></div>)}
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ 4 one door */

function Ask({ t }: { t: number }) {
  if (t < ASK || t > RB2 + 0.4) return null;
  const a = at("ask") - 0.1;
  const p = sp(t, a, { damping: 19, stiffness: 200 });
  const off = ez(t, RB2 - 0.12, RB2 + 0.28, EXPO);
  const fix = at("tell") - 0.12;
  const two = t > fix;
  const swap = 1 - 0.06 * pulse(t, fix, 0.09);
  const text = two
    ? typedAt([["The door ", at("tell")], ["fell off. ", at("what") - 0.02], ["Fix it.", at("broke") + 0.05]], t)
    : typedAt([["A door ", at("door") - 0.05], ["that ", at("that") - 0.03], ["opens ", at("opens") - 0.03], ["when ", at("when") - 0.03], ["I ", at("I") - 0.02], ["walk up", at("walk") - 0.02]], t);
  const ok = sp(t, at("go", 2) - 0.1, { damping: 13, stiffness: 230 });
  const bad = sp(t, NOPE + 0.28, { damping: 13, stiffness: 260 }) * (1 - ez(t, fix - 0.05, fix + 0.1));
  return (
    <AbsoluteFill style={{ transform: `translateY(${px(-700 * off)})` }}>
      <div style={{ position: "absolute", left: 60, top: 168, width: 960, height: 236, borderRadius: 52, background: "#fff", boxShadow: `0 0 0 5px ${INK}, 0 20px 0 ${INK}, 0 60px 70px rgba(30,40,60,0.18)`, transform: `scale(${(p * swap).toFixed(4)})` }}>
        <Img src={staticFile(`props/claude/p_${pad(1 + (Math.floor(t * 60) % 240))}.png`)} style={{ position: "absolute", left: 14, top: 18, width: 200, height: 200 }} />
        <div style={{ position: "absolute", left: 226, top: 32, width: 700, ...wide(76, 100, 860, INK), lineHeight: 1.12, whiteSpace: "normal" }}>{text}{ok < 0.1 && <Caret t={t} h={68} />}</div>
      </div>
      {[[bad, RED, RED_D], [ok, LIME, LIME_D]].map(([v, c, d], i) => (v as number) > 0.01 && (
        <div key={i} style={{ position: "absolute", left: 896, top: 330, width: 140, height: 140, borderRadius: 40, background: c as string, boxShadow: `0 14px 0 ${d}`, transform: `scale(${(v as number).toFixed(4)}) rotate(${i ? -6 : 6}deg)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {i ? <Check size={92} /> : <svg width={86} height={86} viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" /></svg>}
        </div>
      ))}
    </AbsoluteFill>
  );
}

function Bubble({ t }: { t: number }) {
  const a = at("Wait") - 0.08;
  const b = NOPE + 0.02;
  if (t < a || t > b + 0.2) return null;
  const p = sp(t, a, { damping: 17, stiffness: 240 }) * (1 - ez(t, b, b + 0.16));
  const words: [string, number][] = [["Wait,", at("Wait")], ["does", at("does")], ["that", at("that", 2)], ["actually", at("actually")], ["work?", at("work")]];
  return (
    <div style={{ position: "absolute", left: 40, top: 470, width: 470, transform: `scale(${p.toFixed(4)}) rotate(-1.5deg)`, transformOrigin: "84% 112%", background: INK, borderRadius: 42, padding: "24px 34px 30px", boxSizing: "border-box", boxShadow: "0 18px 40px rgba(20,20,40,0.25)", ...wide(72, 98, 860, "#fff"), lineHeight: 1.06, whiteSpace: "normal" }}>
      <svg width={90} height={70} viewBox="0 0 90 70" style={{ position: "absolute", right: 52, bottom: -56, transform: "scaleX(-1)" }}><path d="M0 0h80C62 14 34 40 6 66 14 42 12 20 0 0z" fill={INK} /></svg>
      {words.map(([q, s], i) => <span key={i} style={{ color: t > s - 0.04 ? "#fff" : "#5b616b" }}>{q} </span>)}
    </div>
  );
}

/* ------------------------------------------------------------ 5 the whole game, waitlist, comment */

function End({ t }: { t: number }) {
  if (t < RB2) return null;
  const off = ez(t, LOOP - 0.05, LOOP + 0.25, EXPO);
  const o1 = ez(t, JOIN - 0.05, JOIN + 0.25, EXPO);
  const o2 = ez(t, COMMENT + 0.25, COMMENT + 0.55, EXPO);
  return (
    <AbsoluteFill style={{ transform: `translateY(${px(-1500 * off)})` }}>
      {o1 < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, transform: `translateY(${px(-560 * o1)})`, textAlign: "center" }}>
          <Toy size={176} c="lime" pop={{ t, at: RB2 + 0.1 }}>Risebrick</Toy>
          <br />{t > at("whole") - 0.1 && <Toy size={102} pop={{ t, at: at("whole") - 0.08 }}>The whole game</Toy>}
        </div>
      )}
      {t > JOIN && o2 < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, transform: `translateY(${px(-560 * o2)})`, textAlign: "center" }}>
          <Toy size={104} pop={{ t, at: JOIN + 0.02 }}>Join the waitlist</Toy>
          <br />{t > at("waitlist", 2) - 0.14 && <Toy size={126} c="lime" pop={{ t, at: at("waitlist", 2) - 0.12, step: 0.03 }}>risebrick.com</Toy>}
        </div>
      )}
      {t > COMMENT + 0.3 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center" }}>
          <Toy size={108} pop={{ t, at: COMMENT + 0.3, step: 0.018 }}>{"What would you\nbuild first?"}</Toy>
        </div>
      )}
      {t > at("first") - 0.05 && <div style={{ position: "absolute", left: 0, right: 0, top: 1180, textAlign: "center" }}><Toy size={112} c="lime" pop={{ t, at: at("first") - 0.05 }}>Comment it</Toy></div>}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1128, textAlign: "center", fontFamily: UI, fontWeight: 600, fontSize: 28, color: "#5c636d", opacity: ez(t, JOIN, JOIN + 0.3) }}>Risebrick is 18+. Not affiliated with Roblox or Anthropic.</div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ sound */

function Sound() {
  const rep = (n: number, a: number, d: number, file: string, volume: number) => Array.from({ length: n }, (_, i) => ({ at: a + i * d, file: file === "key" ? `key-${1 + (i % 4)}` : file, volume }));
  const fx = [
    ...rep(9, 0.02, 0.09, "key", 0.4),
    ...[at("Stop"), NOT, NOPE + 0.34, at("shop") + 0.02, at("hand")].map((a) => ({ at: a - 0.02, file: "impact", volume: 0.42 })),
    ...[SOON, TYPE, SEND + 0.1, UNTIL, ASK, RB2, LIST, JOIN, COMMENT + 0.3, LOOP, at("Save") - 0.1].map((a) => ({ at: a - 0.06, file: "whoosh", volume: 0.36 })),
    { at: at("Roblox") - 0.1, file: "whoosh-long", volume: 0.5 },
    ...rep(12, at("Roblox") + 0.35, 0.06, "tick", 0.32),
    ...rep(10, at("risebrickcom"), 0.065, "key", 0.4),
    ...rep(20, at("pirate"), 0.1, "key", 0.4),
    { at: URL2, file: "coin", volume: 0.45 },
    { at: SEND, file: "click", volume: 0.8 },
    ...[at("map"), at("scripts"), at("shop")].map((a) => ({ at: a - 0.03, file: "coin", volume: 0.4 })),
    ...STEPS.map((s) => ({ at: s.a, file: "tick", volume: 0.6 })),
    { at: at("on", 2) + 0.2, file: "click", volume: 0.9 },
    { at: at("Claude", 2) + 0.12, file: "coin", volume: 0.5 },
    ...rep(12, at("door"), 0.1, "key", 0.38),
    ...rep(9, at("tell"), 0.08, "key", 0.38),
    { at: at("go", 2) - 0.08, file: "coin", volume: 0.5 },
    { at: at("whole") - 0.05, file: "impact", volume: 0.36 },
    { at: at("first"), file: "tick", volume: 0.6 },
  ];
  return (
    <>
      <Audio src={staticFile("sfx/stop-beat.wav")} volume={0.24} />
      <Sequence from={Math.round(VO * 60)} layout="none"><Audio src={staticFile("voiceover/stop-scripting.mp3")} volume={1} /></Sequence>
      {fx.map((s, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(s.at * 60))} durationInFrames={90} layout="none"><Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} /></Sequence>
      ))}
    </>
  );
}

/* ------------------------------------------------------------ main */

export function StopScripting({ sound = true }: { sound?: boolean }) {
  const t = useCurrentFrame() / 60;
  const cam = 1 + 0.014 * (pulse(t, at("Stop") - 0.02, 0.09) + pulse(t, NOT, 0.09) + pulse(t, NOPE + 0.32, 0.09));
  const back = ez(t, LOOP, LOOP + 0.42, Easing.bezier(0.22, 1, 0.36, 1));
  const away = 1500 * ez(t, LOOP - 0.05, LOOP + 0.3, EXPO);
  const cap = (540 - stand(t).cx) * 0.06;
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: `scale(${cam.toFixed(4)})` }}>
        <AbsoluteFill style={{ transform: `translateY(${px(-away)})` }}>
          <Scenes t={t} />
        </AbsoluteFill>
        <Save t={t} />
        <Risebrick t={t} />
        <Steps t={t} />
        <Ask t={t} />
        <Bubble t={t} />
        {t > NOPE - 0.06 && t < at("So") - 0.06 && <div style={{ position: "absolute", left: 0, right: 0, top: 1164, textAlign: "center" }}><Toy size={150} c="red" pop={{ t, at: NOPE - 0.06, step: 0.03 }}>Nope!</Toy></div>}
        <End t={t} />
        {t > LOOP && (
          <AbsoluteFill style={{ transform: `translateY(${px((1 - back) * 1500)})` }}>
            <Scene t={0} site="hook" />
          </AbsoluteFill>
        )}
        <Mascot t={t} />
        <div style={{ position: "absolute", left: cap, top: 0, width: 1080 }}>
          <Captions t={t} y={1190} size={84} hide={[[0, SOON + 0.08], [at("risebrickcom") - 0.1, TYPE], [NOT - 0.05, at("until") - 0.12], [JOIN - 0.05, COMMENT + 0.3], [at("Wait") - 0.1, at("So") - 0.08], [COMMENT + 0.2, 99]]} />
        </div>
      </AbsoluteFill>
      {sound && <Sound />}
    </AbsoluteFill>
  );
}
