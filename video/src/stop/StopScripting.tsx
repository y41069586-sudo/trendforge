/**
 * "Stop scripting Roblox games by hand" (9:16, 60 fps, 35 s). A wall of code turns into a pirate
 * island (Blender, mascot/stop_scene.py): what Risebrick is planned to do, clearly marked as not
 * out yet. Until then: Claude plus the MCP server that is built into Roblox Studio (Assistant >
 * Manage MCP Servers > Enable Studio as MCP server > Quick connect, see create.roblox.com docs).
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { BG, WavyGrid } from "../short/kit";
import { CLAY, EXPO, INK, LIME, LIME_D, Label, RBrick, UI, episode, ez, lerp, pulse, sp, wide } from "../two/kit";
import CLIPS from "./clips.json";
import LAYOUT from "./layout.json";
import RAW from "./words.json";

export const STOP_DURATION = 2100;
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
const PROBLEM = at("problem") - 0.3;
const NOT = at("not") - 0.05;
const UNTIL = at("until") - 0.12;
const ASK = at("Then", 2) - 0.02;
const NOPE = at("Nope");
const RB2 = at("Risebrick") - 0.12;
const JOIN = at("join") - 0.12;
const COMMENT = at("comment") - 0.12;
const LOOP = END - 0.5;

/* ------------------------------------------------------------ 3D scenes */

type Site = "hook" | "isle" | "link" | "door" | "end";
const RANGE = Object.fromEntries((CLIPS as [string, number, number][]).map(([n, a, b]) => [n.replace("stop_", ""), [a, b]])) as Record<Site, [number, number]>;

function Scene({ t, site, x = 0, y = 0, s = 1, grey = 0, shadow = true }: { t: number; site: Site; x?: number; y?: number; s?: number; grey?: number; shadow?: boolean }) {
  const [a, b] = RANGE[site];
  const n = Math.min(b, Math.max(a, Math.floor(t * 30 + 0.01) + 1));
  return (
    <div style={{ position: "absolute", left: 0, top: 40, width: 1080, height: 1200, transform: `translate(${px(x)}, ${px(y)}) scale(${s.toFixed(4)})`, transformOrigin: "50% 65%" }}>
      {shadow && <div style={{ position: "absolute", left: 160, top: 1040, width: 760, height: 80, background: "radial-gradient(closest-side, rgba(30,40,60,0.18), rgba(30,40,60,0))" }} />}
      <Img src={staticFile(`props/stop/stop_${site}_${pad(n)}.webp`)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1200, filter: grey > 0.001 ? `grayscale(${grey.toFixed(3)}) brightness(${(1 + 0.12 * grey).toFixed(3)}) contrast(${(1 - 0.25 * grey).toFixed(3)})` : shadow ? undefined : "drop-shadow(0 16px 16px rgba(30,40,60,0.26))" }} />
    </div>
  );
}

/** the title needs the room above the first scene */
const HOOK_Y = 192;
const bob = (t: number) => 5 * Math.sin(t * 2.1);

function Scenes({ t }: { t: number }) {
  const go = (a: number) => ez(t, a - 0.1, a + 0.4, EXPO);
  const o1 = go(SOON);
  const o2 = go(UNTIL);
  const o3 = go(ASK);
  const o4 = go(RB2);
  const grey = ez(t, PROBLEM + 0.1, NOT + 0.1);
  const zoom = ez(t, at("Wait") - 0.2, at("Wait") + 0.9, Easing.inOut(Easing.cubic)) * (1 - ez(t, at("tell") - 0.1, at("tell") + 0.6, Easing.inOut(Easing.cubic)));
  return (
    <>
      {o1 < 1 && <Scene t={t} site="hook" x={-1150 * o1} y={HOOK_Y} />}
      {t > at("island") - 0.14 && o2 < 1 && <Scene t={t} site="isle" x={-1150 * o2} y={bob(t)} s={1 - 0.05 * grey} grey={grey} />}
      {t > UNTIL && o3 < 1 && <Scene t={t} site="link" x={-1150 * o3} shadow={false} />}
      {o3 > 0 && o4 < 1 && <Scene t={t} site="door" x={1150 * (1 - o3) - 1150 * o4} y={bob(t) + 10 * zoom} s={1 + 0.07 * zoom + 0.03 * pulse(t, NOPE + 0.3, 0.09)} />}
      {o4 > 0 && <Scene t={t} site="end" x={1150 * (1 - o4)} y={bob(t)} s={1 + 0.05 * sp(t, at("whole") - 0.05, { damping: 14, stiffness: 160 })} />}
    </>
  );
}

/* ------------------------------------------------------------ small parts */

function Slab({ children, size, red, style }: { children: React.ReactNode; size: number; red?: boolean; style?: React.CSSProperties }) {
  return <div style={{ display: "inline-flex", alignItems: "center", gap: size * 0.2, background: red ? RED : LIME, borderRadius: size * 0.2, boxShadow: `0 ${px(size * 0.1)} 0 ${red ? RED_D : LIME_D}`, padding: `${px(size * 0.06)} ${px(size * 0.26)} ${px(size * 0.13)}`, ...wide(size, 100, 900, red ? "#fff" : INK), lineHeight: 1, ...style }}>{children}</div>;
}

const Check = ({ size, color = INK }: { size: number; color?: string }) => <svg width={size} height={size} viewBox="0 0 24 24"><path d="M4 13l5.5 5.5L20.5 6" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" /></svg>;

const oct = (r: number) => Array.from({ length: 8 }, (_, i) => `${(150 + r * Math.cos(((i + 0.5) * Math.PI) / 4)).toFixed(1)},${(150 + r * Math.sin(((i + 0.5) * Math.PI) / 4)).toFixed(1)}`).join(" ");
function StopSign({ size, style }: { size: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size * 1.08} viewBox="0 0 300 324" style={style}>
      <polygon points={oct(142)} transform="translate(0 20)" fill={RED_D} stroke={RED_D} strokeWidth={14} strokeLinejoin="round" />
      <polygon points={oct(142)} fill={RED} stroke={RED} strokeWidth={14} strokeLinejoin="round" />
      <polygon points={oct(128)} fill="none" stroke="#fff" strokeWidth={9} strokeLinejoin="round" />
      <text x={150} y={181} textAnchor="middle" fill="#fff" style={{ fontFamily: "Archivo", fontWeight: 900, fontSize: 88, fontVariationSettings: '"wdth" 78, "wght" 900', letterSpacing: "-0.02em" }}>STOP</text>
    </svg>
  );
}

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

/* ------------------------------------------------------------ 1 title */

function Title({ t }: { t: number }) {
  const off = ez(t, SOON - 0.1, SOON + 0.28, EXPO);
  if (off >= 1) return null;
  const hit = (w: string, n = 1) => 1 + 0.045 * pulse(t, at(w, n) - 0.03, 0.1);
  const strike = ez(t, at("hand") - 0.06, at("hand") + 0.22, EXPO);
  const save = sp(t, at("Save") - 0.06, { damping: 18, stiffness: 230 });
  const fill = ez(t, at("this") - 0.08, at("this") + 0.15, EXPO);
  return (
    <AbsoluteFill style={{ transform: `translateY(${px(-900 * off)})` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 104 }}>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 26 }}>
          <StopSign size={236} style={{ transform: `scale(${(1 + 0.13 * pulse(t, at("Stop") - 0.02, 0.09)).toFixed(4)}) rotate(${(-5 + 3 * Math.sin(t * 2)).toFixed(2)}deg)` }} />
          <span style={{ ...wide(150, 100, 900, INK), lineHeight: 1, transform: `scale(${hit("scripting")})` }}>scripting</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: -14 }}>
          <div style={{ ...wide(138, 100, 900, INK), lineHeight: 1, transform: `scale(${hit("Roblox")})` }}>Roblox games</div>
          <div style={{ position: "relative", ...wide(112, 100, 900, "#4c5460"), lineHeight: 1, marginTop: 6 }}>
            by hand
            <div style={{ position: "absolute", left: -18, right: -18, top: 55, height: 18, borderRadius: 10, background: RED, transform: `rotate(-2.5deg) scaleX(${strike.toFixed(4)})`, transformOrigin: "0 50%" }} />
          </div>
        </div>
      </div>
      {save > 0.01 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1236, display: "flex", justifyContent: "center", transform: `rotate(-2deg) scale(${save.toFixed(4)})` }}>
          <Slab size={104}>
            <svg width={62} height={82} viewBox="0 0 100 130"><defs><clipPath id="sv"><rect x={0} y={130 - 130 * fill} width={100} height={130} /></clipPath></defs><path d="M16 7h68a8 8 0 0 1 8 8v106L50 94 8 121V15a8 8 0 0 1 8-8z" fill="none" stroke={INK} strokeWidth={14} strokeLinejoin="round" /><path clipPath="url(#sv)" d="M16 7h68a8 8 0 0 1 8 8v106L50 94 8 121V15a8 8 0 0 1 8-8z" fill={INK} /></svg>
            Save this
          </Slab>
        </div>
      )}
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ 2 Risebrick: go to the site, type one idea */

const IDEA: [string, number][] = [["a pirate ", at("pirate") - 0.1], ["island ", at("island") - 0.04], ["where ", at("where") - 0.04], ["the ", at("the", 1) - 0.02], ["treasure ", at("treasure") - 0.04], ["runs ", at("runs") - 0.04], ["away", at("away") - 0.04]];

function Risebrick({ t }: { t: number }) {
  if (t < SOON || t > UNTIL + 0.5) return null;
  const up = ez(t, TYPE - 0.12, TYPE + 0.38, EXPO);
  const u = at("risebrickcom") - 0.05;
  const url = typedAt([["risebrick.com", u]], t).length ? "risebrick.com".slice(0, Math.round(13 * Math.min(1, (t - u) / 0.62))) : "";
  const field = sp(t, TYPE + 0.12, { damping: 19, stiffness: 190 });
  const press = pulse(t, SEND, 0.07);
  const shut = ez(t, SEND + 0.1, SEND + 0.42, EXPO);
  const gone = ez(t, UNTIL - 0.12, UNTIL + 0.25, EXPO);
  const text = typedAt(IDEA, t);
  const ticks: [string, number][] = [["map", at("map") - 0.05], ["scripts", at("scripts") - 0.05], ["shop", at("shop") - 0.05]];
  const tOut = ez(t, PROBLEM - 0.02, PROBLEM + 0.28, EXPO);
  const no = sp(t, NOT, { damping: 20, stiffness: 300 });
  return (
    <AbsoluteFill style={{ transform: `translateY(${px(-700 * gone)})` }}>
      <RBrick t={t} start={SOON + 0.02} x={lerp(540, 216, up)} y={lerp(560, 196, up)} size={lerp(660, 190, up)} />
      <div style={{ position: "absolute", left: 0, top: lerp(890, 142, up), width: 1080, display: "flex", justifyContent: "center", ...wide(lerp(148, 92, up), 100, 900, INK), lineHeight: 1, transform: `translateX(${px(62 * up)})` }}>{url}</div>
      {t > TYPE && shut < 1 && (
        <div style={{ position: "absolute", left: 60, top: 296, width: 960, height: 268, borderRadius: 52, background: "#fff", boxShadow: `0 0 0 5px ${INK}, 0 20px 0 ${INK}, 0 60px 70px rgba(30,40,60,0.18)`, transform: `translateY(${px(-160 * shut)}) scale(${(field * (1 - 0.03 * press)).toFixed(4)}, ${(field * (1 - shut)).toFixed(4)})`, opacity: 1 - ez(shut, 0.7, 1) }}>
          <div style={{ position: "absolute", left: 46, top: 40, width: 740, ...wide(82, 100, 860, INK), lineHeight: 1.12, whiteSpace: "normal" }}>
            {text || <span style={{ color: "#aab1bc" }}>Your idea</span>}<Caret t={t} h={74} />
          </div>
          <div style={{ position: "absolute", right: 30, bottom: 36, width: 124, height: 116, borderRadius: 34, background: LIME, boxShadow: `inset 0 4px 0 rgba(255,255,255,0.6), 0 ${px(13 - 11 * press)} 0 ${LIME_D}`, transform: `translateY(${px(11 * press)})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width={66} height={66} viewBox="0 0 24 24"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke={INK} strokeWidth={3.8} strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        </div>
      )}
      {t > SEND && tOut < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 322, display: "flex", justifyContent: "center", gap: 28, transform: `translateY(${px(-560 * tOut)})` }}>
          {ticks.map(([w, a], i) => {
            const p = sp(t, a, { damping: 14, stiffness: 240 });
            return <Slab key={w} size={78} style={{ transform: `scale(${p.toFixed(4)}) rotate(${[-2, 1.5, -1.5][i]}deg)` }}><Check size={56} />{w}</Slab>;
          })}
        </div>
      )}
      {t > NOT && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 316, display: "flex", justifyContent: "center", transform: `rotate(-3deg) scale(${lerp(1.35, 1, no).toFixed(4)})`, opacity: Math.min(1, no * 4) }}>
          <Slab size={150} red>Not out yet</Slab>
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
  const h = sp(t, at("if") - 0.1, { damping: 17, stiffness: 190 });
  const hOut = ez(t, first - 0.1, first + 0.2, EXPO);
  const tags = ez(t, at("Studio") - 0.1, at("Studio") + 0.25);
  return (
    <AbsoluteFill style={{ transform: `translateY(${px(-700 * off)})` }}>
      {hOut < 1 && <div style={{ position: "absolute", left: 0, right: 0, top: 210, textAlign: "center", transform: `translateY(${px(-520 * hOut)}) scale(${h.toFixed(4)})`, ...wide(136, 100, 900, INK), lineHeight: 1.02, whiteSpace: "pre-line" }}>{"Got Claude?\nDo this now"}</div>}
      {STEPS.map((s, i) => {
        const next = STEPS[i + 1]?.a ?? 99;
        const p = sp(t, s.a, { damping: 18, stiffness: 200 });
        const o = ez(t, next - 0.08, next + 0.18, EXPO);
        if (t < s.a || o >= 1) return null;
        return (
          <div key={s.n} style={{ position: "absolute", left: 0, right: 0, top: 210, transform: `translateX(${px((1 - p) * 900 - 1100 * o)})`, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
              <div style={{ position: "relative", width: 146, height: 146, borderRadius: 38, background: `linear-gradient(#bdff78, ${LIME})`, boxShadow: `inset 0 6px 0 rgba(255,255,255,0.6), 0 16px 0 ${LIME_D}`, display: "flex", alignItems: "center", justifyContent: "center", ...wide(116, 108, 900, INK), lineHeight: 1 }}>
                {[0, 1].map((k) => <span key={k} style={{ position: "absolute", zIndex: -1, left: 24 + k * 58, top: -15, width: 40, height: 34, borderRadius: 11, background: "#8fe03a" }} />)}
                {s.n}
              </div>
              <span style={{ ...wide(112, 100, 900, INK), lineHeight: 1 }}>{s.text}</span>
            </div>
            <div style={{ marginTop: 42, fontFamily: UI, fontWeight: 700, fontSize: 46, letterSpacing: "-0.03em", color: "#4c5460" }}>{s.note}</div>
          </div>
        );
      })}
      {[["Claude", 172], ["Studio", 908]].map(([w, x]) => <div key={w} style={{ position: "absolute", left: (x as number) - 200, width: 400, top: 948, textAlign: "center", opacity: tags, ...wide(58, 100, 860, INK), lineHeight: 1 }}>{w}</div>)}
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
  const a = sp(t, RB2 + 0.1, { damping: 18, stiffness: 190 });
  const w = sp(t, at("whole") - 0.08, { damping: 16, stiffness: 230 });
  const o1 = ez(t, JOIN - 0.05, JOIN + 0.25, EXPO);
  const j = sp(t, JOIN + 0.02, { damping: 18, stiffness: 200 });
  const url = sp(t, at("waitlist") - 0.12, { damping: 15, stiffness: 230 });
  const o2 = ez(t, COMMENT + 0.25, COMMENT + 0.55, EXPO);
  const c = sp(t, COMMENT + 0.3, { damping: 18, stiffness: 200 });
  const tag = sp(t, at("first") - 0.05, { damping: 15, stiffness: 230 });
  return (
    <AbsoluteFill style={{ transform: `translateY(${px(-1500 * off)})` }}>
      {o1 < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, transform: `translateY(${px(-560 * o1)})`, textAlign: "center" }}>
          <div style={{ ...wide(150, 100, 900, INK), lineHeight: 1, transform: `scale(${a.toFixed(4)})` }}>Risebrick</div>
          <Slab size={116} style={{ marginTop: 30, transform: `scale(${w.toFixed(4)}) rotate(-2deg)` }}>the whole game</Slab>
        </div>
      )}
      {t > JOIN && o2 < 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, transform: `translateY(${px(-560 * o2)})`, textAlign: "center" }}>
          <div style={{ ...wide(126, 100, 900, INK), lineHeight: 1, transform: `scale(${j.toFixed(4)})` }}>Join the waitlist</div>
          <Slab size={118} style={{ marginTop: 32, transform: `scale(${url.toFixed(4)}) rotate(-2deg)` }}>risebrick.com</Slab>
        </div>
      )}
      {t > COMMENT + 0.3 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", transform: `scale(${c.toFixed(4)})` }}>
          <div style={{ ...wide(132, 100, 900, INK), lineHeight: 1.03 }}>What would you<br />build first?</div>
        </div>
      )}
      {t > at("first") - 0.05 && <div style={{ position: "absolute", left: 0, right: 0, top: 1180, textAlign: "center" }}><Slab size={92} style={{ transform: `scale(${tag.toFixed(4)}) rotate(-2deg)` }}>Comment it</Slab></div>}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1112, textAlign: "center", fontFamily: UI, fontWeight: 600, fontSize: 28, color: "#5c636d", opacity: ez(t, JOIN, JOIN + 0.3) }}>Risebrick is 18+. Not affiliated with Roblox or Anthropic.</div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ sound */

function Sound() {
  const rep = (n: number, a: number, d: number, file: string, volume: number) => Array.from({ length: n }, (_, i) => ({ at: a + i * d, file: file === "key" ? `key-${1 + (i % 4)}` : file, volume }));
  const fx = [
    ...rep(9, 0.02, 0.09, "key", 0.4),
    ...[at("Stop"), NOT, NOPE + 0.34, at("shop") + 0.02, at("hand")].map((a) => ({ at: a - 0.02, file: "impact", volume: 0.42 })),
    ...[SOON, TYPE, SEND + 0.1, UNTIL, ASK, RB2, JOIN, COMMENT + 0.3, LOOP, at("Save") - 0.1].map((a) => ({ at: a - 0.06, file: "whoosh", volume: 0.36 })),
    { at: at("Roblox") - 0.1, file: "whoosh-long", volume: 0.5 },
    ...rep(12, at("Roblox") + 0.35, 0.06, "tick", 0.32),
    ...rep(10, at("risebrickcom"), 0.065, "key", 0.4),
    ...rep(20, at("pirate"), 0.1, "key", 0.4),
    { at: SEND, file: "click", volume: 0.8 },
    ...[at("map"), at("scripts"), at("shop")].map((a) => ({ at: a - 0.03, file: "coin", volume: 0.4 })),
    ...STEPS.map((s) => ({ at: s.a, file: "tick", volume: 0.6 })),
    { at: at("on") + 0.2, file: "click", volume: 0.9 },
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
  const pics = (t < SOON + 0.2 || t > at("island")) && !(t > UNTIL + 0.2 && t < ASK);
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: `scale(${cam.toFixed(4)})` }}>
        <AbsoluteFill style={{ transform: `translateY(${px(-away)})` }}>
          <Scenes t={t} />
          {pics && <Label x={36} y={t < SOON + 0.2 ? 1000 : t > JOIN - 0.3 ? 1050 : 1118}>Illustration</Label>}
        </AbsoluteFill>
        <Title t={t} />
        <Risebrick t={t} />
        <Steps t={t} />
        <Ask t={t} />
        <Bubble t={t} />
        <End t={t} />
        {t > LOOP && (
          <AbsoluteFill style={{ transform: `translateY(${px((1 - back) * 1500)})` }}>
            <Scene t={0} site="hook" y={HOOK_Y} />
            <Label x={36} y={1000}>Illustration</Label>
            <Title t={0} />
          </AbsoluteFill>
        )}
        <Mascot t={t} />
        <div style={{ position: "absolute", left: cap, top: 0, width: 1080 }}>
          <Captions t={t} y={1190} size={84} hide={[[0, SOON], [at("Wait") - 0.1, NOPE - 0.06], [COMMENT + 0.2, 99]]} />
        </div>
      </AbsoluteFill>
      {sound && <Sound />}
    </AbsoluteFill>
  );
}
