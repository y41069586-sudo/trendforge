/**
 * "One sentence" (9:16, 60 fps, 33.5 s): a sentence falls apart into bricks and becomes a
 * haunted hotel, then the three steps behind it. Same format as the other how-to shorts
 * (white wavy grid, step bar, number bricks, slab captions, mascot). The hotel is a Blender
 * illustration (mascot/props.py, scene "hotel"), tagged as such: no generated game exists yet.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, random, staticFile, useCurrentFrame } from "remotion";
import { BG, Pointer, Scene, WavyGrid, caret, typed } from "../short/kit";
import {
  AMBER, CLAY, ClaudeTile, EXPO, INK, LIME, LIME_D, Label, NumberBrick, Pieces, RBrick, StepBar, Stretch, UI,
  episode, ez, lerp, pulse, sp, wide,
} from "../two/kit";
import HOTEL from "./hotel.json";
import LAYOUT from "./layout.json";
import TIPS from "./tips.json";
import RAW from "./words.json";

export const ONE_DURATION = 2010;
const END = ONE_DURATION / 60;
const { VO, at, Mascot, Captions } = episode({
  raw: RAW, layout: LAYOUT, tips: TIPS, dir: "one", frames: ONE_DURATION,
  keywords: "sentence game ai claude plan rooms story scares risebrick brick map scripts shop problem waitlist risebrickcom discount launch",
});

const pad = (n: number) => String(n).padStart(4, "0");
const px = (n: number) => `${n.toFixed(1)}px`;
const PURPLE = "#7a4fd0";
const RED = "#ff4438";

/* chapters */
const SEND = 0.92; // the sentence is sent
const T1 = at("Step") - 0.1;
const T2 = at("Step", 2) - 0.1;
const T3 = at("Step", 3) - 0.1;
const H0 = 16.28; // the hotel starts to build in step 3 (ghost at H0 + 6.65)
const GHOST = H0 + 6.65;
const T4 = at("problem") - 0.26;
const T5 = at("So") - 0.1;
const T6 = at("Now") - 0.1;
const LOOP = 32.5;

/* ------------------------------------------------------------ hotel */

const HOTEL_LAST = 460;
function Hotel({ n, x, y, s, style }: { n: number; x: number; y: number; s: number; style?: React.CSSProperties }) {
  if (n < 1) return null;
  return <Img src={staticFile(`props/hotel/p_${pad(Math.min(HOTEL_LAST, Math.floor(n)))}.png`)} style={{ position: "absolute", left: x - 540 * s, top: y, width: 1080 * s, height: 1160 * s, ...style }} />;
}

/* ------------------------------------------------------------ the message field (hook and end share it) */

const LINES = ["A haunted hotel", "where the", "elevator lies"];
const TOTAL = LINES.join("").length;
const BRICKS = [PURPLE, "#6a41bd", "#fff0d6", "#1f7f78", LIME, "#e5402f"];

function Send({ press, label }: { press: number; label?: string }) {
  return (
    <div style={{ position: "absolute", right: 30, bottom: 34, width: label ? 300 : 124, height: 108, borderRadius: 30, background: LIME, boxShadow: `inset 0 4px 0 rgba(255,255,255,0.6), 0 ${px(12 - 10 * press)} 0 ${LIME_D}`, transform: `translateY(${px(10 * press)})`, display: "flex", alignItems: "center", justifyContent: "center", ...wide(50, 100, 880, INK) }}>
      {label ?? <svg width={62} height={62} viewBox="0 0 24 24"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke={INK} strokeWidth={3.8} strokeLinecap="round" strokeLinejoin="round" /></svg>}
    </div>
  );
}

/** `n` typed letters; from `fall` on every letter turns into a brick and drops to the building site */
function Field({ t, n, fall = 99, press = 0, children, label, style }: { t: number; n: number; fall?: number; press?: number; children?: React.ReactNode; label?: string; style?: React.CSSProperties }) {
  const gone = ez(t, fall + 0.1, fall + 0.5, EXPO);
  let k = -1;
  return (
    <div style={{ position: "absolute", left: 50, top: 400, width: 980, height: 520, ...style }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 54, background: "#fff", boxShadow: "0 0 0 5px #0a0b0d, 0 24px 0 #0a0b0d, 0 80px 80px rgba(30,40,60,0.22)", opacity: 1 - ez(t, fall + 0.36, fall + 0.5), transform: `translateY(${px(gone * 420)}) scale(${lerp(1, 0.7, gone).toFixed(3)}, ${lerp(1, 0.05, gone).toFixed(3)})` }}>
        <Send press={press} label={label} />
      </div>
      <div style={{ position: "absolute", left: 50, top: 38 }}>
        {children ?? LINES.map((line, li) => (
          <div key={line} style={{ ...wide(108, 100, 880, INK), lineHeight: 1.13, height: 128, whiteSpace: "pre" }}>
            {[...line].map((c, i) => {
              k++;
              const id = k;
              if (id >= n) return null;
              const a = fall + random(`a${id}`) * 0.34 + (2 - li) * 0.05;
              const u = Math.max(0, Math.min(1, (t - a) / 0.52));
              if (u >= 1) return <span key={i} style={{ display: "inline-block", opacity: 0 }}>{c}</span>;
              const morph = ez(u, 0, 0.35);
              const dx = (430 - i * 62) * 0.75 * u;
              const dy = -190 * Math.sin(Math.min(1, u * 1.6) * Math.PI) * (1 - u) + (560 - li * 128) * u * u;
              return (
                <span key={i} style={{ position: "relative", display: "inline-block", whiteSpace: "pre", transform: u ? `translate(${px(dx)}, ${px(dy)}) rotate(${((random(`r${id}`) - 0.5) * 500 * u).toFixed(1)}deg) scale(${lerp(1, 0.62, u).toFixed(3)})` : undefined }}>
                  <span style={{ opacity: 1 - morph }}>{c}</span>
                  {morph > 0 && c !== " " && <span style={{ position: "absolute", left: "50%", top: 26, width: 92, height: 62, marginLeft: -46, borderRadius: 12, opacity: morph, background: BRICKS[id % BRICKS.length], boxShadow: "inset 0 -14px 0 rgba(0,0,0,0.22), inset 0 6px 0 rgba(255,255,255,0.35)" }} />}
                </span>
              );
            })}
            {n < TOTAL && k + 1 >= n && LINES.slice(0, li).join("").length <= n && n < LINES.slice(0, li + 1).join("").length && <span style={{ display: "inline-block", width: 10, height: 98, marginLeft: 8, marginBottom: -14, background: CLAY, opacity: caret(t) || n > 0 ? 1 : 0.2 }} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function Slab({ t, a, out, text, size, y, color = LIME, edge = LIME_D, ink = INK }: { t: number; a: number; out?: number; text: string; size: number; y: number; color?: string; edge?: string; ink?: string }) {
  const p = sp(t, a, { damping: 22, stiffness: 230 });
  if (t < a) return null;
  const o = out === undefined ? 0 : ez(t, out, out + 0.28, Easing.bezier(0.6, 0, 0.9, 0.3));
  if (o >= 1) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", transform: `translateY(${px(-560 * o)}) rotate(${(-2 - (1 - p) * 8).toFixed(2)}deg) scale(${p.toFixed(4)})` }}>
      <div style={{ background: color, borderRadius: size * 0.22, boxShadow: `0 ${size * 0.11}px 0 ${edge}`, padding: `${size * 0.14}px ${size * 0.24}px ${size * 0.18}px`, ...wide(size, lerp(70, 104, p), 900, ink) }}>{text}</div>
    </div>
  );
}

/* ------------------------------------------------------------ 1 hook */

const HOW = at("Heres") - 0.06;
function Hook({ t }: { t: number }) {
  const press = pulse(t, SEND - 0.05, 0.07);
  const shake = t > 1.25 && t < 3.5 ? 3 : 0;
  const build = Math.min(212 + Math.max(0, t - 3.62) * 60, 1 + (t - 1.2) * 87);
  const back = ez(t, HOW, HOW + 0.85, Easing.inOut(Easing.quad)); // "here's how": the hotel takes itself apart again
  const land = 1 + 0.05 * pulse(t, at("AI") - 0.02, 0.1);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 190 }}>
        <Stretch t={t} at={-1} out={at("build") - 0.3} text="One sentence" size={134} color={INK} from={92} to={104} style={{ transform: `scale(${(1 + 0.05 * pulse(t, at("One"), 0.1) + 0.05 * pulse(t, at("sentence"), 0.1)).toFixed(4)})` }} />
      </div>
      <Hotel n={lerp(build, 0, back)} x={540 + shake * Math.sin(t * 61)} y={188 + shake * Math.cos(t * 53)} s={0.93} style={{ transform: `scale(${land.toFixed(4)})`, transformOrigin: "50% 80%" }} />
      <Field t={t} n={TOTAL} fall={SEND + 0.04} press={press} style={{ transform: `scale(${(1 - 0.03 * press).toFixed(4)})` }} />
      {t < SEND + 0.3 && <Pointer x={lerp(1010, 905, ez(t, 0.1, SEND - 0.1, EXPO))} y={lerp(1130, 835, ez(t, 0.1, SEND - 0.1, EXPO))} press={press} opacity={1 - ez(t, SEND + 0.12, SEND + 0.28)} />}
      <Slab t={t} a={at("Roblox") - 0.06} out={HOW - 0.1} text="Roblox game" size={132} y={196} />
      <Slab t={t} a={HOW} text="Here's how" size={150} y={420} color={INK} edge="#3a3f47" ink="#fff" />
      <Pieces t={t} at={at("AI")} x={540} y={620} n={34} colors={[PURPLE, LIME, "#fff0d6", RED, "#1f7f78"]} />
      {t > 1.6 && t < HOW + 0.6 && <Label x={70} y={1130} dark={false}>Illustration</Label>}
    </>
  );
}

/* ------------------------------------------------------------ 2 step one: type the idea */

function Lift({ t }: { t: number }) {
  const a = at("elevator") - 0.05;
  const lie = at("lies") - 0.04;
  const p = sp(t, a, { damping: 14, stiffness: 170 });
  if (t < a) return null;
  const floors = ["3", "4", "5", "13", "-2", "-13"];
  const f = t < lie ? floors[Math.min(2, Math.floor((t - a) / 0.17))] : floors[Math.min(5, 3 + Math.floor((t - lie) / 0.14))];
  const bad = t >= lie;
  return (
    <div style={{ position: "absolute", left: 424, bottom: 34, height: 180, width: 370, borderRadius: 34, background: "#1c2027", boxShadow: "inset 0 0 0 4px #333a45", display: "flex", alignItems: "center", gap: 26, padding: "0 32px", transform: `scale(${p.toFixed(4)}) translateX(${px(bad ? 9 * Math.sin(t * 90) * (1 - ez(t, lie, lie + 0.5)) : 0)})`, transformOrigin: "0 100%" }}>
      <svg width={96} height={96} viewBox="0 0 24 24" style={{ transform: `rotate(${(180 * ez(t, lie, lie + 0.22, EXPO)).toFixed(1)}deg)` }}><path d="M12 4 22 20H2Z" fill={bad ? RED : LIME} /></svg>
      <div style={{ ...wide(140, 100, 900, bad ? RED : LIME), lineHeight: 1, letterSpacing: "-0.02em" }}>{f}</div>
    </div>
  );
}

function IdeaScene({ t }: { t: number }) {
  const card = sp(t, T1 + 0.5, { damping: 16, stiffness: 120 });
  const words: [string, number, number][] = [["A", at("a", 2), 0], ["haunted", at("haunted"), 1], ["hotel", at("hotel"), 1], ["where", at("where"), 0], ["the", at("the"), 0], ["elevator", at("elevator"), 0], ["lies", at("lies"), 2]];
  const draft = "A pirate island".slice(0, Math.round(15 * (ez(t, at("your") - 0.05, at("idea") + 0.2, (x) => x) - ez(t, at("like") - 0.02, at("like") + 0.38, (x) => x))));
  const started = t > words[0][1] - 0.08;
  const lie = at("lies") - 0.04;
  const flick = t > at("haunted") && Math.sin(t * 41) * Math.sin(t * 17) > 0.5 ? 0.35 : 1;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 282 }}>
        <Stretch t={t} at={at("type") - 0.06} text="Type your idea" size={112} from={70} to={100} color={INK} />
      </div>
      <AbsoluteFill style={{ perspective: 1600 }}>
        <div style={{ position: "absolute", left: 50, top: 425, width: 980, height: 730, borderRadius: 54, background: "#101318", boxShadow: "inset 0 4px 0 rgba(255,255,255,0.14), 0 24px 0 #040506, 0 80px 80px rgba(30,40,60,0.28)", transform: `translateY(${px((1 - card) * 700)}) rotateX(${((1 - card) * 45).toFixed(1)}deg)`, opacity: Math.min(1, card * 2) }}>
          <div style={{ position: "absolute", left: 50, top: 40, right: 30, display: "flex", flexWrap: "wrap", columnGap: 32, rowGap: 14 }}>
            {!started && <span style={{ ...wide(134, 96, 800, draft ? "#fff" : "#555d69"), lineHeight: 1.05 }}>{draft || (t < at("like") ? "Your idea" : "")}<span style={{ display: "inline-block", width: 10, height: 112, marginLeft: 10, marginBottom: -14, background: LIME, opacity: caret(t) ? 1 : 0.15 }} /></span>}
            {words.map(([w, a, kind], i) => {
              if (t < a - 0.08) return null;
              const next = words[i + 1]?.[1] ?? 99;
              const n = Math.ceil(w.length * ez(t, a - 0.08, a + Math.min(0.32, w.length * 0.05), (x) => x));
              const last = t < next - 0.08;
              const bob = w === "elevator" ? (t < lie ? -16 * Math.sin(ez(t, a, lie, Easing.inOut(Easing.quad)) * Math.PI * 0.5) : 22 * ez(t, lie, lie + 0.25, EXPO) - 16 * (1 - ez(t, lie, lie + 0.25, EXPO))) : 0;
              const lies = kind === 2;
              return (
                <span key={w} style={{ ...wide(134, 96 + 12 * pulse(t, a, 0.12), 890, lies ? "#fff" : kind === 1 ? "#d9c6ff" : "#fff"), lineHeight: 1.05, display: "inline-block", opacity: w === "haunted" ? flick : 1, transform: `translateY(${px(bob)}) rotate(${lies ? -5 : 0}deg)`, background: lies ? RED : undefined, borderRadius: 22, padding: lies ? "0 22px 8px" : 0 }}>
                  {w.slice(0, n)}
                  {last && <span style={{ display: "inline-block", width: 10, height: 112, marginLeft: 10, marginBottom: -14, background: LIME, opacity: caret(t) || pulse(t, a) > 0.1 ? 1 : 0.15 }} />}
                </span>
              );
            })}
          </div>
          <Lift t={t} />
          <Send press={pulse(t, T2 - 0.16, 0.06)} />
        </div>
      </AbsoluteFill>
    </>
  );
}

/** chunky keyboard in front of the mascot; keys go down with the typing hands */
function Keyboard({ t, a, b, from, to }: { t: number; a: number; b: number; from: number; to: number }) {
  if (t < a || t > b + 0.5) return null;
  const p = sp(t, a, { damping: 17, stiffness: 120 });
  const o = ez(t, b, b + 0.4, EXPO);
  const typing = t > from && t < to;
  const enter = pulse(t, b - 0.12, 0.07);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1690, height: 420, perspective: 900, transform: `translateY(${px((1 - p) * 460 + o * 520)})` }}>
      <div style={{ position: "absolute", left: 30, right: 30, top: 0, height: 360, transform: "rotateX(32deg)", transformOrigin: "50% 100%", borderRadius: 40, background: "linear-gradient(#ffffff, #eceff3)", boxShadow: "0 0 0 3px #dfe4ea, 0 26px 0 #c5ccd6, 0 -20px 50px rgba(30,40,60,0.14)" }}>
        {Array.from({ length: 3 }, (_, r) =>
          Array.from({ length: r === 2 ? 3 : 9 }, (_, c) => {
            const id = r * 10 + c;
            const hit = random(`hit${Math.floor((t + random(`k${id}`) * 0.05) / 0.115)}-${r}`) * 9;
            const big = r === 2 && c === 2;
            const k = big ? enter : typing && hit > c && hit <= c + 1 ? 1 : 0;
            return <div key={id} style={{ position: "absolute", left: r === 2 ? [28, 236, 694][c] : 28 + c * 107, top: 24 + r * 106 + k * 9, width: r === 2 ? [190, 440, 268][c] : 98, height: 88, borderRadius: 20, background: big ? LIME : k ? PURPLE : "#ffffff", boxShadow: `0 ${11 - k * 9}px 0 ${big ? LIME_D : k ? "#4c2b93" : "#cdd4dd"}, 0 0 0 2px ${big ? LIME_D : "#dbe1e8"}` }} />;
          }),
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ 3 step two: Claude's plan, an open clay model */

const P0 = at("rooms") - 1.52; // model time 0 (rooms 1.5, story 2.2, scares 3.0, ghost 3.4: mascot/props.py, scene "plan")
const PLAN_LAST = 246;

function PlanScene({ t }: { t: number }) {
  const c = at("Claude") - 0.08;
  const move = ez(t, at("turns") - 0.02, at("turns") + 0.42, EXPO);
  const pop = sp(t, c, { damping: 13, stiffness: 170 });
  const n = Math.min(PLAN_LAST, Math.floor((t - P0) * 60) + 1);
  const push = ez(t, P0 + 3.26, P0 + 3.62, EXPO); // the camera jumps at the ghost
  const kick = pulse(t, P0 + 3.42, 0.07);
  const up = -560 * push;
  return (
    <>
      {n > 0 && <Img src={staticFile(`props/plan/p_${pad(n)}.png`)} style={{ position: "absolute", left: 30, top: 322, width: 1020, height: 1020, transform: `translate(${px(-150 * push + 7 * kick * Math.sin(t * 90))}, ${px(40 * push)}) scale(${(lerp(1, 1.62, push) + 0.05 * kick).toFixed(4)})`, transformOrigin: "71% 42%", maskImage: "linear-gradient(transparent, #000 7%)" }} />}
      <ClaudeTile t={t} x={lerp(540, 196, move)} y={lerp(690, 338, move) - Math.sin(move * Math.PI) * 90 + up} size={lerp(620, 190, move) * pop} />
      <div style={{ position: "absolute", left: 290, top: 282 + up }}><Stretch t={t} at={at("turns") + 0.16} text="Claude's plan" size={112} from={66} to={98} color={INK} align="left" /></div>
      {t > P0 + 0.6 && <Label x={70} y={1130}>Illustration</Label>}
    </>
  );
}

/* ------------------------------------------------------------ 4 step three: Risebrick builds */

const HS = 0.96;
const HX = 540;
const HY = 122;
const track = HOTEL as unknown as { w: number; h: number; anchors: Record<string, [number, number][]> };
const hotelFrame = (t: number) => (t - H0) * 60 + 1;

function Callout({ t, a, k, text, dx, dy, side }: { t: number; a: number; k: string; text: string; dx: number; dy: number; side: "l" | "r" }) {
  if (t < a - 0.03 || t > at("Dont") + 0.2) return null;
  const p = sp(t, a - 0.03, { damping: 13, stiffness: 200 }) * (1 - ez(t, at("Dont") - 0.1, at("Dont") + 0.12));
  const A = track.anchors[k][Math.max(0, Math.min(track.anchors[k].length - 1, Math.floor(hotelFrame(t)) - 1))];
  const x = HX + (A[0] - 0.5) * 1080 * HS;
  const y = HY + A[1] * 1160 * HS;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <line x1={x} y1={y} x2={x + dx * Math.min(1, p)} y2={y + dy * Math.min(1, p)} stroke={LIME} strokeWidth={8} strokeLinecap="round" />
        <circle cx={x} cy={y} r={16 * p} fill={LIME} />
      </svg>
      <div style={{ position: "absolute", [side === "l" ? "left" : "right"]: side === "l" ? x + dx - 14 : 1080 - x - dx - 14, top: y + dy - 50, transform: `scale(${p.toFixed(4)})`, transformOrigin: side === "l" ? "0 50%" : "100% 50%", background: LIME, borderRadius: 22, padding: "18px 26px 20px", boxShadow: `0 10px 0 ${LIME_D}`, ...wide(60, 104, 880, INK) }}>{text}</div>
    </>
  );
}

/** the game window: night over the hotel, which sticks out of the frame */
function Night({ t }: { t: number }) {
  return (
    <div style={{ position: "absolute", left: 40, top: 300, width: 1000, height: 860, borderRadius: 56, overflow: "hidden", background: "linear-gradient(#1b1440 0%, #4a2a7d 52%, #b0527c 84%, #f0916a 100%)", boxShadow: "0 0 0 8px #fff, 0 0 0 12px #0a0b0d, 0 32px 0 #0a0b0d, 0 90px 80px rgba(30,40,60,0.25)" }}>
      {Array.from({ length: 46 }, (_, i) => <div key={i} style={{ position: "absolute", left: random(`x${i}`) * 1000, top: random(`y${i}`) * 430, width: 4 + random(`d${i}`) * 4, height: 4 + random(`d${i}`) * 4, background: "#fff", opacity: 0.2 + 0.6 * Math.abs(Math.sin(t * 1.6 + i)) }} />)}
      <div style={{ position: "absolute", left: 700, top: 124, width: 236, height: 236, borderRadius: 125, background: "radial-gradient(circle at 38% 34%, #fffbe6, #ffe59a 60%, #f4c766)" }} />
      {[[40, 470, 620, 0.9], [520, 540, 720, -0.7], [-160, 610, 760, 0.5]].map(([x, y, w, v], i) => <div key={i} style={{ position: "absolute", left: x + (t - H0) * 26 * v, top: y, width: w, height: 90, borderRadius: 45, background: "rgba(255,226,240,0.13)" }} />)}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 170, background: "linear-gradient(rgba(30,16,60,0), rgba(30,16,60,0.65))" }} />
    </div>
  );
}

function BuildScene({ t }: { t: number }) {
  const dont = at("Dont") - 0.08;
  const more = at("one", 3);
  const inn = sp(t, T3 + 0.5, { damping: 24, stiffness: 170 });
  const shake = t > H0 + 0.6 && t < H0 + 3.2 ? 2.5 : 0;
  const bar = sp(t, dont + 0.05, { damping: 15, stiffness: 160 });
  const text = typed("Add a giant ghost", t, at("type", 2) - 0.05, GHOST - 0.22);
  const press = pulse(t, GHOST - 0.1, 0.06);
  const boo = 1 + 0.045 * pulse(t, GHOST + 0.05, 0.12);
  return (
    <>
      <AbsoluteFill style={{ transform: `translate(${px(shake * Math.sin(t * 61))}, ${px(shake * Math.cos(t * 53) + (1 - inn) * 1700)}) scale(${boo.toFixed(4)})`, transformOrigin: "540px 720px" }}>
        <Night t={t} />
        <Hotel n={hotelFrame(t)} x={HX} y={HY} s={HS} />
        <Callout t={t} a={at("map")} k="map" text="Map" dx={-20} dy={-250} side="l" />
        <Callout t={t} a={at("scripts")} k="scripts" text="Scripts" dx={165} dy={-60} side="l" />
        <Callout t={t} a={at("shop")} k="shop" text="Shop" dx={190} dy={90} side="l" />
        <Label x={66} y={bar > 0.3 ? 940 : 1094}>Illustration</Label>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 226, top: 338, height: 90, width: 760 }}>
        <Stretch t={t} at={at("Risebrick") - 0.04} text="Risebrick builds" size={78} from={66} to={98} color="#fff" out={at("map") - 0.25} align="left" style={{ position: "absolute", left: 0, top: 0 }} />
      </div>
      {t < at("map") + 0.2 && <RBrick t={t} start={at("Risebrick") - 0.42} x={148} y={380 - 420 * ez(t, at("map") - 0.25, at("map") + 0.15, Easing.bezier(0.6, 0, 0.9, 0.3))} size={190} />}
      {t > dont && (
        <div style={{ position: "absolute", left: 70, top: 1010, width: 940, height: 144, borderRadius: 44, background: "#fff", boxShadow: "0 0 0 5px #0a0b0d, 0 18px 0 #0a0b0d, 0 60px 60px rgba(20,10,40,0.35)", transform: `translateY(${px((1 - bar) * 240)}) scale(${(bar * (1 + 0.02 * pulse(t, more, 0.1))).toFixed(4)})`, display: "flex", alignItems: "center", padding: "0 26px 0 38px", ...wide(66, 96, 820, INK), lineHeight: 1, boxSizing: "border-box" }}>
          <span>{text || <span style={{ color: "#8b9098" }}>One more sentence</span>}</span>
          {text && <span style={{ width: 8, height: 74, marginLeft: 8, background: CLAY }} />}
          <span style={{ marginLeft: "auto", width: 100, height: 92, borderRadius: 26, background: LIME, boxShadow: `0 ${px(8 - 7 * press)} 0 ${LIME_D}`, transform: `translateY(${px(-4 + 7 * press)})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width={52} height={52} viewBox="0 0 24 24"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke={INK} strokeWidth={3.8} strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        </div>
      )}
      <Pieces t={t} at={GHOST + 0.04} x={690} y={480} n={26} colors={["#ffffff", PURPLE, LIME]} />
    </>
  );
}

/* ------------------------------------------------------------ 5 one problem */

function ProblemScene({ t }: { t: number }) {
  const no = at("not") - 0.05;
  const click = at("its") + 0.02;
  const pop = sp(t, T4 + 0.1, { damping: 13, stiffness: 170 });
  const flip = ez(t, no, no + 0.26, EXPO);
  const press = pulse(t, click, 0.07);
  const shake = 16 * Math.sin(t * 70) * (t > no + 0.1 ? 1 - ez(t, no + 0.1, no + 0.75) : 0);
  const words: [string, number][] = [["Not", no], ["out", at("out") - 0.03], ["yet", at("yet") - 0.03]];
  const locked = flip > 0.5;
  return (
    <>
      <Hotel n={420 + (t - T4) * 12} x={540} y={205} s={0.7} style={{ filter: flip > 0 ? `grayscale(${flip}) brightness(${lerp(1, 0.62, flip)})` : undefined }} />
      {!locked && <Label x={150} y={330} dark={false}>Illustration</Label>}
      <AbsoluteFill style={{ perspective: 1400 }}>
        <div style={{ position: "absolute", left: 90, top: 905, width: 900, height: 250, transform: `translateX(${px(shake)}) translateY(${px(press * 18)}) scale(${(pop * (1 + 0.05 * pulse(t, no + 0.2, 0.1))).toFixed(4)}) rotateX(${(locked ? -90 + 90 * (flip * 2 - 1) : 180 * flip).toFixed(1)}deg)` }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 66, background: locked ? INK : `linear-gradient(#c9ff90, ${LIME})`, boxShadow: locked ? "inset 0 5px 0 rgba(255,255,255,0.2), 0 26px 0 #000, 0 80px 60px rgba(20,20,40,0.3)" : `inset 0 7px 0 rgba(255,255,255,0.65), 0 ${px(28 - press * 18)} 0 ${LIME_D}, 0 80px 60px rgba(60,140,20,0.25)`, display: "flex", alignItems: "center", justifyContent: "center", gap: 34 }}>
            {locked ? (
              <>
                <svg width={118} height={118} viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="3" fill={AMBER} /><path d="M7.6 10V7.4a4.4 4.4 0 0 1 8.8 0V10" fill="none" stroke={AMBER} strokeWidth={2.8} strokeLinecap="round" /></svg>
                <div style={{ display: "flex", gap: 22, ...wide(116, 96, 900, "#fff"), lineHeight: 1 }}>
                  {words.map(([w, a]) => <span key={w} style={{ display: "inline-block", transform: `scale(${sp(t, a, { damping: 26, stiffness: 320 }).toFixed(3)})` }}>{w}</span>)}
                </div>
              </>
            ) : (
              <>
                <svg width={120} height={120} viewBox="0 0 24 24"><path d="M6 3.5v17a1 1 0 0 0 1.5.86l14-8.5a1 1 0 0 0 0-1.72l-14-8.5A1 1 0 0 0 6 3.5Z" fill={INK} /></svg>
                <span style={{ ...wide(170, 108, 900, INK), lineHeight: 1 }}>Play</span>
              </>
            )}
          </div>
        </div>
      </AbsoluteFill>
      {t < no + 0.2 && <Pointer x={lerp(1010, 760, ez(t, T4 + 0.3, click - 0.05, EXPO))} y={lerp(1400, 1060, ez(t, T4 + 0.3, click - 0.05, EXPO))} press={press} opacity={1 - ez(t, no, no + 0.15)} />}
    </>
  );
}

/* ------------------------------------------------------------ 6 check in: the waitlist */

const notch: React.CSSProperties = { maskImage: "radial-gradient(circle 30px at 80px 50%, transparent 97%, #000 100%)", WebkitMaskImage: "radial-gradient(circle 30px at 80px 50%, transparent 97%, #000 100%)" };

function WaitlistScene({ t }: { t: number }) {
  const inn = sp(t, T5 + 0.05, { damping: 16, stiffness: 130 });
  const tw = at("waitlist");
  const tu = at("risebrickcom");
  const td = at("discount") - 0.1;
  const tl = at("launch") - 0.04;
  const stamp = sp(t, tw + 0.24, { damping: 14, stiffness: 300 });
  const mail = typed("you@email.com", t, at("join") - 0.05, tw + 0.1);
  const pill = sp(t, tu - 0.14, { damping: 21, stiffness: 210 });
  const url = typed("risebrick.com", t, tu - 0.06, tu + 0.75);
  const tag = sp(t, td, { damping: 12, stiffness: 95 });
  const swing = 9 * Math.exp(-Math.max(0, t - td) * 1.6) * Math.cos((t - td) * 8);
  const lift = ez(t, td - 0.1, td + 0.3, EXPO);
  return (
    <>
      <AbsoluteFill style={{ perspective: 1700 }}>
        <div style={{ position: "absolute", left: 70, top: 300, width: 940, height: 560, borderRadius: 48, overflow: "hidden", background: "#fff", boxShadow: "0 0 0 5px #0a0b0d, 0 24px 0 #0a0b0d, 0 80px 80px rgba(30,40,60,0.25)", transformOrigin: "50% 0", transform: `translateY(${px((1 - inn) * 520)}) rotateX(${((1 - inn) * 40).toFixed(1)}deg) rotate(${(-1.5 + Math.sin(t * 1.4) * 0.5).toFixed(2)}deg)`, opacity: 1 - 0.0 * lift }}>
          <div style={{ height: 190, background: INK, display: "flex", alignItems: "center", padding: "0 44px", ...wide(112, 100, 900, "#fff"), lineHeight: 1 }}>Waitlist</div>
          <div style={{ position: "absolute", left: 44, right: 44, top: 232, height: 116, borderRadius: 28, background: "#f1f3f6", boxShadow: "inset 0 5px 0 rgba(0,0,0,0.08)", display: "flex", alignItems: "center", padding: "0 34px", fontFamily: UI, fontWeight: 700, fontSize: 56, letterSpacing: "-0.03em", color: INK }}>{mail || <span style={{ color: "#8b9098" }}>Email</span>}{t < tw + 0.2 && <span style={{ width: 7, height: 64, marginLeft: 6, background: CLAY }} />}</div>
          <div style={{ position: "absolute", left: 44, right: 44, top: 384, height: 122, borderRadius: 30, background: `linear-gradient(#c9ff90, ${LIME})`, boxShadow: `inset 0 4px 0 rgba(255,255,255,0.65), 0 ${px(12 - 10 * pulse(t, tw + 0.14, 0.07))} 0 ${LIME_D}`, transform: `translateY(${px(10 * pulse(t, tw + 0.14, 0.07))})`, display: "flex", alignItems: "center", justifyContent: "center", ...wide(62, 102, 880, INK), lineHeight: 1 }}>Join</div>
          {t > tw + 0.24 && t < td + 0.2 && <div style={{ position: "absolute", right: 46, top: 40, transform: `rotate(-9deg) scale(${lerp(2.6, 1, stamp).toFixed(3)})`, opacity: Math.min(1, stamp * 2), border: `9px solid ${LIME}`, borderRadius: 24, padding: "10px 20px 14px", ...wide(60, 98, 900, LIME), lineHeight: 1 }}>You&apos;re in</div>}
        </div>
      </AbsoluteFill>
      <Pieces t={t} at={tl + 0.05} x={540} y={560} n={34} colors={[LIME, PURPLE, AMBER, "#fff", INK]} />
      {t > tu - 0.14 && (
        <div style={{ position: "absolute", left: 60, top: 930, width: 960, height: 200, transform: `scale(${(pill * (1 + 0.012 * Math.sin(t * 7))).toFixed(4)})` }}>
          <div style={{ position: "absolute", inset: 0, top: 20, borderRadius: 56, background: LIME_D }} />
          <div style={{ position: "absolute", inset: 0, bottom: 20, borderRadius: 56, background: `linear-gradient(#c9ff90, ${LIME})`, boxShadow: "inset 0 5px 0 rgba(255,255,255,0.65)", display: "flex", alignItems: "center", justifyContent: "center", ...wide(118, 104, 900, INK), lineHeight: 1 }}>{url}{t < tu + 0.85 && <span style={{ width: 9, height: 110, marginLeft: 8, background: INK }} />}</div>
        </div>
      )}
      {t > td && (
        <div style={{ position: "absolute", left: 110, top: 250, width: 0, height: 0, transform: `translateY(${px((1 - tag) * -900)}) rotate(${(-4 + swing).toFixed(2)}deg)` }}>
          <div style={{ position: "absolute", left: -4, top: 110, filter: "drop-shadow(0 30px 30px rgba(30,40,60,0.35))" }}>
            <div style={{ width: 880, height: 400, borderRadius: 70, background: "#4c2b93", position: "absolute", top: 22, ...notch }} />
            <div style={{ width: 880, height: 400, borderRadius: 70, background: `linear-gradient(105deg, #8f63ea, ${PURPLE} 60%, #6a41bd)`, position: "relative", ...notch }}>
              <div style={{ position: "absolute", left: 160, top: 66, ...wide(146, 98, 900, "#fff"), lineHeight: 0.95 }}>Launch<br /><span style={{ color: LIME }}>discount</span></div>
            </div>
          </div>
          <svg width={300} height={300} style={{ position: "absolute", left: -120, top: 80, overflow: "visible" }}>
            <circle cx={190} cy={150} r={70} fill="none" stroke="#c9ced6" strokeWidth={16} />
          </svg>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------ 7 now you (ends on the first frame of the hook) */

const IDEAS = ["A zombie bakery", "Pirates in space"];
function EndScene({ t }: { t: number }) {
  const ask = at("whats") - 0.05;
  const bar = sp(t, T6 + 0.1, { damping: 16, stiffness: 130 });
  const url = sp(t, at("sentence", 3) + 0.3, { damping: 13, stiffness: 170 }) * (1 - ez(t, LOOP + 0.55, LOOP + 0.8, EXPO));
  const t0 = at("one", 5);
  const cyc = 0.95;
  const i = Math.max(0, Math.min(1, Math.floor((t - t0) / cyc)));
  const idea = t < t0 || t > LOOP - 0.06 ? "" : typed(IDEAS[i], t, t0 + i * cyc, t0 + i * cyc + 0.42);
  const n = t > LOOP - 0.06 ? Math.ceil(TOTAL * ez(t, LOOP, END - 0.16, (x) => x)) : 0;
  return (
    <>
      <Slab t={t} a={at("you", 3) - 0.24} out={ask - 0.02} text="Now you" size={148} y={196} color={INK} edge="#3a3f47" ink="#fff" />
      <Slab t={t} a={ask + 0.08} out={LOOP - 0.1} text="Your sentence?" size={114} y={200} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 190 }}>{t > LOOP && <Stretch t={t} at={LOOP + 0.1} text="One sentence" size={134} from={70} to={104} color={INK} />}</div>
      <Field t={t} n={n} press={pulse(t, at("Comment"), 0.09)} label={t > at("Comment") - 0.12 && t < LOOP ? "Comment" : undefined} style={{ transform: `translateY(${px((1 - bar) * 900)})` }}>
        {n > 0 ? undefined : <div style={{ ...wide(112, 100, 880, INK), lineHeight: 1.13, width: 860, whiteSpace: "normal" }}>{idea || <span style={{ color: "#a7adb6" }}>{t < t0 ? "Your idea" : ""}</span>}<span style={{ display: "inline-block", width: 10, height: 108, marginLeft: 8, marginBottom: -16, background: CLAY, opacity: caret(t) ? 1 : 0.2 }} /></div>}
      </Field>
      <div style={{ position: "absolute", left: 210, top: 985, width: 660, height: 128, transform: `scale(${url.toFixed(4)})` }}>
        <div style={{ position: "absolute", inset: 0, top: 14, borderRadius: 38, background: LIME_D }} />
        <div style={{ position: "absolute", inset: 0, bottom: 14, borderRadius: 38, background: `linear-gradient(#c9ff90, ${LIME})`, boxShadow: "inset 0 4px 0 rgba(255,255,255,0.65)", display: "flex", alignItems: "center", justifyContent: "center", ...wide(70, 106, 900, INK), lineHeight: 1 }}>risebrick.com</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1142, textAlign: "center", fontFamily: UI, fontWeight: 600, fontSize: 28, color: "#5c636d", opacity: url }}>18+ only. Not affiliated with Roblox or Anthropic.</div>
    </>
  );
}

/* ------------------------------------------------------------ sound */

function Sound() {
  const keys = (a: number, b: number) => Array.from({ length: Math.floor((b - a) / 0.115) }, (_, i) => ({ at: a + i * 0.115, file: `key-${(i % 4) + 1}`, volume: 0.25 }));
  const fx = [
    { at: SEND - 0.05, file: "click", volume: 0.7 },
    { at: SEND + 0.05, file: "whoosh-long", volume: 0.5 },
    ...Array.from({ length: 13 }, (_, i) => ({ at: 1.35 + i * 0.15, file: "tick", volume: 0.3 })), // bricks landing
    ...[at("AI"), at("Heres"), T1, T2, T3, at("Risebrick"), GHOST, at("not"), at("waitlist") + 0.26, at("discount"), at("you", 3)].map((a) => ({ at: a - 0.02, file: "impact", volume: 0.42 })),
    ...[HOW, T1, T2, at("turns"), T3, T4, T5, T6, LOOP].map((a) => ({ at: a - 0.06, file: "whoosh", volume: 0.42 })),
    ...Array.from({ length: 18 }, (_, i) => ({ at: H0 + 0.7 + i * 0.13, file: "tick", volume: 0.24 })),
    { at: P0 + 3.4, file: "impact", volume: 0.5 },
    ...Array.from({ length: 6 }, (_, i) => ({ at: P0 + 1.52 + i * 0.1, file: "tick", volume: 0.4 })),
    ...[P0 + 3.08, P0 + 3.24, at("map"), at("scripts"), at("shop")].map((a) => ({ at: a, file: "tick", volume: 0.5 })),
    ...[T2 - 0.16, GHOST - 0.1, at("its") + 0.02, at("waitlist") + 0.14, at("Comment")].map((a) => ({ at: a, file: "click", volume: 0.6 })),
    ...keys(at("your") - 0.05, at("lies") + 0.2),
    ...keys(at("type", 2), GHOST - 0.25),
    ...keys(at("risebrickcom"), at("risebrickcom") + 0.75),
    ...keys(LOOP, END - 0.15),
  ];
  return (
    <>
      <Audio src={staticFile("sfx/one-beat.wav")} volume={0.26} />
      <Sequence from={Math.round(VO * 60)} layout="none"><Audio src={staticFile("voiceover/one-sentence.mp3")} volume={1} /></Sequence>
      {fx.map((s, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(s.at * 60))} durationInFrames={90} layout="none"><Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} /></Sequence>
      ))}
    </>
  );
}

/* ------------------------------------------------------------ main */

const HITS = [at("AI"), GHOST, at("not"), at("waitlist") + 0.26, at("discount")];
const STEPS = [T1, T2, T3, T5];

export function OneSentence({ sound = true }: { sound?: boolean }) {
  const t = useCurrentFrame() / 60;
  let cam = 1;
  for (const c of HITS) cam += 0.03 * pulse(t, c, 0.09);
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: `scale(${cam.toFixed(4)})` }}>
        <Scene t={t} a={-1} b={T1 + 0.04}><Hook t={t} /></Scene>
        <Scene t={t} a={T1 + 0.05} b={T2}><IdeaScene t={t} /></Scene>
        <Scene t={t} a={T2 + 0.05} b={T3}><PlanScene t={t} /></Scene>
        <Scene t={t} a={T3 + 0.05} b={T4}><BuildScene t={t} /></Scene>
        <Scene t={t} a={T4} b={T5}><ProblemScene t={t} /></Scene>
        <Scene t={t} a={T5} b={T6}><WaitlistScene t={t} /></Scene>
        <Scene t={t} a={T6} b={99} last><EndScene t={t} /></Scene>
        <Mascot t={t} />
        <Keyboard t={t} a={at("type") - 0.1} b={T2 - 0.04} from={at("your") - 0.1} to={at("lies") + 0.2} />
        <Keyboard t={t} a={at("Just") - 0.1} b={GHOST + 0.02} from={at("type", 2)} to={GHOST - 0.2} />
        <NumberBrick t={t} a={T1} b={T1 + 0.62} n={1} total={4} />
        <NumberBrick t={t} a={T2} b={at("Claude") - 0.24} n={2} total={4} />
        <NumberBrick t={t} a={T3} b={at("Risebrick") - 0.36} n={3} total={4} />
        <StepBar t={t} starts={STEPS} end={T6} />
        <Captions t={t} y={1218} hide={[[0, at("Thats") - 0.06], [HOW, at("Step") - 0.049], [at("a", 2) - 0.08, T2], [T3 + 0.56, at("Risebrick") - 0.06], [at("not") - 0.08, T5], [T6 - 0.05, 99]]} />
      </AbsoluteFill>
      {sound && <Sound />}
    </AbsoluteFill>
  );
}
