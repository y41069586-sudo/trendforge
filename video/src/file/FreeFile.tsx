/**
 * "This free file teaches Claude how to make Roblox games" (9:16, 60 fps, 44.4 s). Look of the owner's
 * best performing short (src/guide): white wavy grid, black Geist words that rise with the voice, lime slabs,
 * the mascot. Story: before / after with the file, its three rules, get it, upload it, one sentence.
 * The two fish pictures are real results from our own stand-in for Roblox Studio (one try each); the cake
 * town is drawn in Blender and labelled as a preview.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Captions, Cursor, RLogo, Stage, StepSlam, Toggle, Win, pop } from "../guide/Guide";
import { ClaudeIcon, Slab, Stamp, Up, card, typedAt } from "../ai/CreateWithAi";
import { Word } from "../horror/HorrorGame";
import { BG, BLUE, Burst, Check, IN, INK, INOUT, LIME, LIME_INK, SANS, WavyGrid, caret, ez, lerp, sp, type } from "../short/kit";
import { episode } from "../two/kit";
import LAYOUT from "./layout.json";
import RAW from "./words.json";

export const FILE_DURATION = 2664;
const END = FILE_DURATION / 60;
type T = { t: number };
const { VO, WORDS, at: raw, Mascot } = episode({ raw: RAW, layout: LAYOUT, tips: {}, dir: "file", frames: FILE_DURATION, keywords: "" });
const at = (w: string, n = 1) => raw(w, n) - 0.05;
const EDGE = "#5fae1f";
const RED = "#ff3b4e";
const ORANGE = "#d9774e";
const OUTEASE = Easing.bezier(0.2, 0.9, 0.2, 1);
const art = (n: string) => staticFile(`props/skill/${n}.webp`);

const STEPS = [at("Step", 1), at("Step", 2), at("Step", 3)];
const GAMES = at("Roblox", 1);
const SAME = at("Same") - 0.02;
const WITHOUT = at("This", 3);
const WITH = at("this", 4);
const RULES = at("Three") - 0.02;
const LIKE = at("Like") - 0.04;
const THEN = at("Then", 2) - 0.04;
const ASK = at("So") - 0.04;
const LOOP = END - 0.3;

/* ------------------------------------------------------------ objects */

/** one of our own 3D toys: lands on (x, y) = middle of its foot, squashes, then breathes */
function Toy({ t, n, x, y, w, a = -9, rot = 0, h = 460, flip, kick = [] }: T & { n: string; x: number; y: number; w: number; a?: number; rot?: number; h?: number; flip?: boolean; kick?: number[] }) {
  if (t < a) return null;
  const k = ez(t, a, a + 0.26, IN);
  let q = t > a + 0.26 ? Math.exp(-(t - a - 0.26) * 9) * Math.cos((t - a - 0.26) * 24) : 0;
  let hop = 0;
  for (const c of kick) {
    const u = (t - c) / 0.42;
    if (u > 0 && u < 1) hop += 4 * u * (1 - u) * 70;
    if (t > c + 0.42) q += 0.8 * Math.exp(-(t - c - 0.42) * 9) * Math.cos((t - c - 0.42) * 24);
  }
  return (
    <div style={{ position: "absolute", left: x - w / 2, bottom: 1920 - y, width: w }}>
      <div style={{ position: "absolute", left: "8%", right: "8%", bottom: -w * 0.045, height: w * 0.13, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(20,25,45,0.34), rgba(20,25,45,0))", opacity: k * (1 - hop / 140) }} />
      <Img src={art(n)} style={{ display: "block", width: "100%", transformOrigin: "50% 100%", transform: `translateY(${(-h * (1 - k) - hop).toFixed(1)}px) rotate(${(rot + 0.8 * Math.sin(t * 1.9 + x)).toFixed(2)}deg) scale(${((flip ? -1 : 1) * (1 + 0.07 * q)).toFixed(4)}, ${(1 - 0.11 * q).toFixed(4)})`, opacity: ez(t, a, a + 0.08) }} />
    </div>
  );
}

/** the file itself, 340 x 430 at scale 1 */
function FileCard({ s = 1, name = "roblox-game" }: { s?: number; name?: string }) {
  return (
    <div style={{ position: "relative", width: 340 * s, height: 430 * s, filter: `drop-shadow(0 ${26 * s}px ${30 * s}px rgba(15,20,40,0.24))` }}>
      <div style={{ position: "absolute", inset: 0, background: LIME, borderRadius: 40 * s, clipPath: `polygon(0 0, ${242 * s}px 0, 100% ${98 * s}px, 100% 100%, 0 100%)` }} />
      <div style={{ position: "absolute", left: 9 * s, top: 9 * s, right: 9 * s, bottom: 20 * s, background: "#fff", borderRadius: 32 * s, clipPath: `polygon(0 0, ${230 * s}px 0, 100% ${92 * s}px, 100% 100%, 0 100%)` }} />
      <div style={{ position: "absolute", right: 0, top: 0, width: 100 * s, height: 100 * s, background: "#d5f7b1", clipPath: "polygon(0 0, 100% 100%, 0 100%)", borderBottomLeftRadius: 24 * s }} />
      <Img src={art("cake")} style={{ position: "absolute", left: 60 * s, top: 74 * s, width: 206 * s }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 42 * s, textAlign: "center", ...type(50 * s), letterSpacing: "-0.05em", whiteSpace: "nowrap" }}>{name}</div>
    </div>
  );
}
/** puts something at a centre point */
const Put = ({ x, y, children, s = 1, r = 0, o = 1, z }: { x: number; y: number; children: React.ReactNode; s?: number; r?: number; o?: number; z?: number }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${s.toFixed(4)}) rotate(${r.toFixed(2)}deg)`, opacity: o, zIndex: z }}>{children}</div>
);
const Cross = ({ size }: { size: number }) => <svg width={size} height={size} viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="6" fill={RED} /><path d="M7.500 7.500l9 9M16.500 7.500l-9 9" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></svg>;

/* ------------------------------------------------------------ hook */

function Hook({ t }: T) {
  const fly = at("teaches") + 0.02;
  const k = ez(t, fly, fly + 0.36, INOUT);
  const hit = t > fly + 0.34 ? Math.exp(-(t - fly - 0.34) * 7) : 0;
  const boom = t > GAMES ? Math.exp(-(t - GAMES) * 8) : 0;
  const s0 = at("Save");
  const p = pop(t, s0, 240);
  const fill = ez(t, s0 + 0.18, s0 + 0.4);
  return (
    <>
      <Toy t={t} n="castle" x={186} y={1500} w={352} kick={[GAMES]} />
      <Toy t={t} n="tower" x={908} y={1506} w={196} kick={[GAMES + 0.1]} />
      <Toy t={t} n="house" x={842} y={1690} w={330} a={GAMES + 0.12} />
      <Toy t={t} n="bakery" x={216} y={1690} w={390} a={GAMES + 0.26} />
      <Put x={752} y={936} s={1 + 0.16 * hit} r={-10 * hit}><ClaudeIcon size={210} spin={t * 26 + 90 * ez(t, fly + 0.3, fly + 1.1)} /></Put>
      {k < 1 && <Put x={lerp(330, 752, k)} y={936 - 190 * 4 * k * (1 - k) * 0.6} s={lerp(1, 0.16, ez(k, 0.55, 1, IN)) * lerp(0.94, 1, ez(t, 0, 0.3))} r={lerp(-7, 20, k) + 2 * Math.sin(t * 5)} o={1 - ez(k, 0.92, 1)}><FileCard s={0.74} /></Put>}
      <Burst t={t} at={fly + 0.34} x={752} y={936} n={20} z={20} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, textAlign: "center", zIndex: 26 }}>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="This" a={-0.3} size={130} /><Slab><Word t={t} w="free" a={-0.24} size={130} color={LIME_INK} ghost="#6fae35" /><Word t={t} w="file" a={at("file")} size={130} color={LIME_INK} ghost="#6fae35" /></Slab></div>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="teaches" a={at("teaches")} size={130} /><Word t={t} w="Claude" a={at("Claude")} size={130} /></div>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="how" a={at("how")} size={130} /><Word t={t} w="to" a={at("to")} size={130} /><Word t={t} w="make" a={at("make")} size={130} /></div>
        <div style={{ whiteSpace: "nowrap", transform: `scale(${(1 + 0.07 * boom).toFixed(4)}) rotate(${(-1.5 * boom).toFixed(2)}deg)` }}><Word t={t} w="Roblox" a={GAMES} size={142} /><Word t={t} w="games" a={at("games")} size={142} /></div>
      </div>
      {t > s0 - 0.05 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 846, display: "flex", justifyContent: "center", zIndex: 32 }}>
          <div style={{ ...card, borderRadius: 42, padding: "26px 56px 34px 44px", display: "flex", alignItems: "center", gap: 28, transform: `scale(${lerp(0.3, 1, p).toFixed(4)}) rotate(${lerp(-14, 3, Math.min(1, p)).toFixed(2)}deg)`, opacity: Math.min(1, p * 3) }}>
            <svg width={90} height={110} viewBox="0 0 92 112"><defs><clipPath id="fbm"><rect x={0} y={112 - 112 * fill} width={92} height={112} /></clipPath></defs><path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill="#dfe2e7" /><path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill="#ffc91f" clipPath="url(#fbm)" /></svg>
            <div style={type(122)}>Save this</div>
          </div>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------ same prompt, without and with the file */

function Compare({ t }: T) {
  const txt = typedAt([["A game where ", SAME + 0.02], ["you feed ", at("prompt")], ["a fish", at("prompt") + 0.28]], t);
  const pa = pop(t, WITHOUT, 210);
  const away = ez(t, at("And", 1) - 0.06, at("And", 1) + 0.3, INOUT);
  const pb = sp(t, WITH - 0.1, { damping: 13, stiffness: 210 });
  const wipe = ez(t, WITH + 0.0, WITH + 0.42, INOUT);
  const w = lerp(960, 500, away);
  const tag = pop(t, at("file", 2) - 0.1, 260);
  const good = pop(t, at("with"), 260);
  const label: React.CSSProperties = { position: "absolute", whiteSpace: "nowrap", borderRadius: 22, padding: "10px 30px 18px", ...type(76, "#fff") };
  return (
    <>
      <div style={{ position: "absolute", left: 60, right: 60, top: 178, height: 142, borderRadius: 71, ...card, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 22px 0 44px", boxSizing: "border-box" }}>
        <div style={{ ...type(57), letterSpacing: "-0.055em", whiteSpace: "nowrap" }}>{txt}{t < WITHOUT - 0.1 && caret(t) && <span style={{ color: BLUE, fontWeight: 500 }}>|</span>}</div>
        <div style={{ flexShrink: 0, width: 98, height: 98, borderRadius: 49, background: ORANGE, display: "grid", placeItems: "center", transform: `scale(${1 - 0.18 * Math.exp(-(((t - WITHOUT + 0.1) / 0.08) ** 2))})` }}><Up size={56} /></div>
      </div>
      {pa > 0.01 && (
        <Put x={lerp(540, 316, away)} y={lerp(690, 500, away)} s={lerp(0.4, 1, pa)} r={lerp(lerp(9, 0, Math.min(1, pa)), -4, away)} o={Math.min(1, pa * 3)}>
          <div style={{ width: w, height: w * 0.5625, borderRadius: 38, overflow: "hidden", boxShadow: "0 36px 80px rgba(15,20,40,0.3), 0 0 0 10px #fff" }}><Img src={art("game-without")} style={{ width: "100%", height: "100%", filter: `saturate(${lerp(1, 0.45, away)})` }} /></div>
          <div style={{ ...label, left: "50%", bottom: lerp(-52, -34, away), background: INK, boxShadow: "inset 0 -10px 0 #000", transform: `translateX(-50%) scale(${(lerp(0.3, 1, tag) * lerp(1, 0.6, away)).toFixed(4)}) rotate(-2deg)`, opacity: Math.min(1, tag * 3), display: "flex", alignItems: "center", gap: 20 }}><Cross size={66} />Without the file</div>
        </Put>
      )}
      {t > WITH - 0.12 && (
        <Put x={540} y={990} s={lerp(0.4, 1, pb)} r={lerp(-10, 1.5, Math.min(1, pb))} o={Math.min(1, pb * 3)} z={5}>
          <div style={{ position: "relative", width: 980, height: 551, borderRadius: 40, overflow: "hidden", boxShadow: `0 50px 100px rgba(15,20,40,0.36), 0 0 0 12px ${LIME}` }}>
            <Img src={art("game-without")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
            <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 ${(100 - 100 * wipe).toFixed(2)}% 0 0)` }}><Img src={art("game-with")} style={{ width: "100%", height: "100%", transform: `scale(${(1.1 - 0.06 * ez(t, WITH, RULES, Easing.linear)).toFixed(4)})` }} /></div>
            {wipe > 0 && wipe < 1 && <div style={{ position: "absolute", top: 0, bottom: 0, left: `${wipe * 100}%`, width: 16, marginLeft: -8, background: LIME, boxShadow: `0 0 40px ${LIME}` }} />}
            <div style={{ position: "absolute", left: 24, bottom: 22, padding: "7px 18px 9px", borderRadius: 12, background: "rgba(11,12,14,0.62)", color: "#eef0f3", fontFamily: SANS, fontSize: 30, fontWeight: 600, letterSpacing: "-0.02em" }}>One try each, in our own test setup</div>
          </div>
          <div style={{ ...label, right: 26, top: -76, background: LIME, color: LIME_INK, boxShadow: `inset 0 -10px 0 ${EDGE}`, transform: `scale(${lerp(0.3, 1, good).toFixed(4)}) rotate(2deg)`, opacity: Math.min(1, good * 3), display: "flex", alignItems: "center", gap: 18 }}><svg width={64} height={64} viewBox="0 0 24 24"><path d="M4 12.500 L10 18.500 L20.500 6" fill="none" stroke={LIME_INK} strokeWidth="4.200" strokeLinecap="round" strokeLinejoin="round" /></svg>With the file</div>
        </Put>
      )}
      <Burst t={t} at={WITH + 0.34} x={960} y={940} n={26} z={8} />
    </>
  );
}

/* ------------------------------------------------------------ what the file says */

function Rules({ t }: T) {
  const inn = sp(t, RULES, { damping: 15, stiffness: 130 });
  const rows: [[string, number][], number][] = [
    [[["Idea", at("Idea")], ["first", at("first")]], at("Idea")],
    [[["One", at("One", 1)], ["small", at("small")], ["piece", at("piece", 1)]], at("One", 1)],
    [[["Play", at("play")], ["it", at("it", 2)]], at("play")],
  ];
  const cur = rows.reduce((k, r, i) => (t > r[1] ? i : k), -1);
  const bulb = pop(t, at("first"), 260);
  const play = pop(t, at("play") + 0.1, 260);
  const click = Math.exp(-(((t - at("it", 2) - 0.16) / 0.08) ** 2));
  return (
    <div style={{ position: "absolute", left: 70, top: 176, width: 940, height: 850, transform: `translateY(${(900 * (1 - inn)).toFixed(1)}px) rotate(${(-8 * (1 - Math.min(1, inn))).toFixed(2)}deg)` }}>
      <div style={{ position: "absolute", inset: 0, filter: "drop-shadow(0 40px 50px rgba(15,20,40,0.2))" }}>
        <div style={{ position: "absolute", inset: 0, background: LIME, borderRadius: 60, clipPath: "polygon(0 0, 772px 0, 100% 168px, 100% 100%, 0 100%)" }} />
        <div style={{ position: "absolute", left: 14, right: 14, top: 14, bottom: 32, background: "#fff", borderRadius: 48, clipPath: "polygon(0 0, 752px 0, 100% 160px, 100% 100%, 0 100%)" }} />
        <div style={{ position: "absolute", right: 0, top: 0, width: 170, height: 170, background: "#d5f7b1", clipPath: "polygon(0 0, 100% 100%, 0 100%)", borderBottomLeftRadius: 40 }} />
      </div>
      <div style={{ position: "absolute", left: 56, top: 44, whiteSpace: "nowrap" }}><Word t={t} w="Three" a={RULES + 0.02} size={122} /><Word t={t} w="rules" a={at("rules")} size={122} /></div>
      {rows.map(([words, a], i) => {
        const k = pop(t, a, 260);
        const on = t > a - 0.03;
        return (
          <div key={i} style={{ position: "absolute", left: 50, right: 50, top: 226 + i * 192, height: 172, display: "flex", alignItems: "center", gap: 26, transform: `scale(${(1 + (cur === i ? 0.02 : 0)).toFixed(3)})` }}>
            <div style={{ position: "absolute", left: -14, right: -14, top: 0, bottom: 0, borderRadius: 34, background: "#eef9e2", transformOrigin: "0 50%", transform: `scaleX(${ez(t, a - 0.02, a + 0.3).toFixed(4)})`, opacity: cur === i ? 1 : 0.55 }} />
            <div style={{ position: "relative", width: 122, height: 122, borderRadius: 30, background: on ? LIME : "#e6e8ec", boxShadow: `inset 0 -13px 0 ${on ? EDGE : "#cfd3da"}`, display: "grid", placeItems: "center", paddingBottom: 12, boxSizing: "border-box", ...type(86, on ? LIME_INK : "#9aa0a8"), transform: `scale(${on ? lerp(0.6, 1, k).toFixed(4) : 1})`, flexShrink: 0 }}>{i + 1}</div>
            <div style={{ position: "relative", whiteSpace: "nowrap", marginLeft: -8 }}>{words.map(([w, b]) => <Word key={w} t={t} w={w} a={b} size={80} ghost="#cdd2da" />)}</div>
          </div>
        );
      })}
      <Put x={836} y={312} s={lerp(0.2, 1, bulb)} r={lerp(-40, 8, Math.min(1, bulb))} o={Math.min(1, bulb * 3)}>
        <svg width={132} height={150} viewBox="0 0 88 100"><path d="M44 6a31 31 0 0 0-18 56c4 3 6 7 6 12h24c0-5 2-9 6-12A31 31 0 0 0 44 6z" fill="#ffd23f" stroke={INK} strokeWidth={6} strokeLinejoin="round" /><path d="M33 82h22M37 92h14" stroke={INK} strokeWidth={6} strokeLinecap="round" /></svg>
      </Put>
      {t > at("small") - 0.05 && (() => { const k = ez(t, at("small") - 0.05, at("small") + 0.2, IN); return <div style={{ position: "absolute", left: 806, top: 462 - 260 * (1 - k), width: 124, height: 84, opacity: ez(k, 0, 0.3), overflow: "hidden" }}><Img src={art("house-0")} style={{ position: "absolute", left: 0, bottom: 0, width: 124 }} /></div>; })()}
      <Put x={836} y={696} s={lerp(0.2, 1, play) * (1 - 0.14 * click)} o={Math.min(1, play * 3)}>
        <div style={{ width: 136, height: 136, borderRadius: 40, background: INK, boxShadow: "inset 0 -12px 0 #000", display: "grid", placeItems: "center" }}><svg width={76} height={76} viewBox="0 0 24 24"><path d="M6 3.500 L20.500 12 L6 20.500 Z" fill={LIME} stroke={LIME} strokeWidth="2.500" strokeLinejoin="round" /></svg></div>
      </Put>
    </div>
  );
}

/* ------------------------------------------------------------ progress bar */

function Progress({ t }: T) {
  if (t < STEPS[0] + 0.12 || t > LIKE + 0.2) return null;
  const cur = STEPS.reduce((k, s, i) => (t >= s - 0.05 ? i : k), 0);
  const o = ez(t, STEPS[0] + 0.12, STEPS[0] + 0.3) * (1 - ez(t, LIKE - 0.05, LIKE + 0.15));
  return (
    <div style={{ position: "absolute", top: 168, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 14, opacity: o, zIndex: 80 }}>
      {STEPS.map((s, i) => {
        const done = i < cur;
        const active = i === cur;
        const k = active ? pop(t, s, 300) : 1;
        return <div key={i} style={{ width: active ? 220 : 130, height: 78, borderRadius: 14, background: done ? LIME : active ? INK : "#e6e8ec", boxShadow: `inset 0 -7px 0 ${done ? EDGE : active ? "#000" : "#cfd3da"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${lerp(0.7, 1, k)})`, fontFamily: SANS, fontWeight: 850, fontSize: 38, color: done ? LIME_INK : active ? "#fff" : "#9aa0a8", letterSpacing: "-0.03em", paddingBottom: 6, boxSizing: "border-box" }}>{active ? `Step ${i + 1}` : i + 1}</div>;
      })}
    </div>
  );
}

/* ------------------------------------------------------------ 1 get the file: the real page risebrick.com/skill */

const OPEN = at("on") - 0.1;
const MAIL = at("You", 2) + 0.02;
const TICK = at("join") - 0.02;
const GET = at("the", 3) + 0.02;
const LIST = at("waitlist") - 0.02;
const PK = 960 / 860; // page.webp is a 430 px wide phone shot at 2x

function GetFile({ t }: T) {
  const file = pop(t, at("Get"), 210);
  const free = pop(t, at("free", 2), 280);
  const up = sp(t, OPEN, { damping: 17, stiffness: 150 });
  const u0 = at("risebrickcom");
  const url = typedAt([["risebrick.com", u0 + 0.02], ["/", at("slash")], ["skill", at("skill")]], t).length;
  const urlN = Math.round(13 * ez(t, u0, u0 + 0.8, Easing.linear)) + Math.max(0, url - 13);
  const page = ez(t, u0 + 0.5, u0 + 0.8);
  const scroll = lerp(196, 640, ez(t, MAIL - 0.42, MAIL - 0.04, INOUT));
  const mail = typedAt([["you@email.com", MAIL]], t);
  const sent = t > GET;
  const wl = sp(t, LIST, { damping: 14, stiffness: 190 });
  const soon = pop(t, at("Risebrick") + 0.36, 280);
  const y = (v: number) => (v - scroll) * PK;
  return (
    <>
      {up < 0.98 && (
        <Put x={600} y={650 - 60 * up} s={lerp(0.3, 1, file) * lerp(1, 0.5, Math.min(1, up))} r={lerp(-30, -4, Math.min(1, file)) + 2 * Math.sin(t * 3)} o={Math.min(1, file * 3) * (1 - ez(up, 0.3, 0.9))}>
          <FileCard s={1.5} />
          <div style={{ position: "absolute", right: -86, top: 60, transform: `scale(${lerp(0.2, 1, free).toFixed(4)}) rotate(9deg)`, opacity: Math.min(1, free * 3), background: INK, borderRadius: 34, padding: "14px 44px 30px", boxShadow: "inset 0 -14px 0 #000, 0 30px 60px rgba(15,20,40,0.35)", ...type(136, LIME) }}>free</div>
        </Put>
      )}
      <div style={{ position: "absolute", left: 60, top: 270, width: 960, height: 768, borderRadius: 48, overflow: "hidden", background: "#fff", boxShadow: "0 50px 110px rgba(15,20,40,0.28), 0 0 0 3px #e3e6ec", transform: `translateY(${(1700 * (1 - up)).toFixed(1)}px)` }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 146, background: "#eef0f4", zIndex: 3 }}>
          <div style={{ position: "absolute", left: 24, right: 24, top: 20, height: 106, borderRadius: 53, background: "#fff", boxShadow: page > 0 ? `inset 0 0 0 3px #dfe3ea` : `inset 0 0 0 7px ${LIME}`, display: "flex", alignItems: "center", gap: 20, paddingLeft: 38 }}>
            <svg width={44} height={52} viewBox="0 0 22 26"><rect x="2" y="11" width="18" height="13" rx="3.500" fill={INK} /><path d="M6 11V7.500a5 5 0 0 1 10 0V11" fill="none" stroke={INK} strokeWidth="2.800" /></svg>
            <div style={{ ...type(80), letterSpacing: "-0.055em", whiteSpace: "nowrap" }}>{"risebrick.com/skill".slice(0, urlN)}{page <= 0 && caret(t) && <span style={{ color: BLUE, fontWeight: 500 }}>|</span>}</div>
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 146, bottom: 0, overflow: "hidden", background: "#fff" }}>
          <div style={{ position: "absolute", inset: 0, opacity: page, transform: `translateY(${((1 - page) * 60).toFixed(1)}px)` }}>
            <Img src={art("page")} style={{ position: "absolute", left: 0, top: -scroll * PK, width: 960 }} />
            {mail && <div style={{ position: "absolute", left: 60 * PK, top: y(740), width: 700 * PK, height: 100 * PK, background: "#fff", display: "flex", alignItems: "center", fontFamily: "'Instrument Sans', sans-serif", fontSize: 50, fontWeight: 500, color: "#1c1420", paddingLeft: 24 }}>{mail}</div>}
            {t > TICK && <div style={{ position: "absolute", left: 40 * PK, top: y(1022), transform: `scale(${lerp(0.4, 1.12, pop(t, TICK, 320)).toFixed(3)})` }}><Check size={48 * PK} /></div>}
            {t > GET - 0.06 && <div style={{ position: "absolute", left: 40 * PK, top: y(870), width: 780 * PK, height: 120 * PK, borderRadius: 34, background: sent ? LIME : "#1c1420", boxShadow: sent ? `inset 0 -12px 0 ${EDGE}` : undefined, display: "grid", placeItems: "center", ...type(58, sent ? LIME_INK : "#fff"), transform: `scale(${(1 - 0.05 * Math.exp(-(((t - GET) / 0.07) ** 2))).toFixed(4)})` }}>{sent ? "Sent. Here is your file." : "Get the file"}</div>}
          </div>
        </div>
      </div>
      {t > LIST - 0.05 && (
        <div style={{ position: "absolute", left: 40, right: 40, top: 636, height: 408, borderRadius: 56, ...card, boxShadow: "0 50px 110px rgba(15,20,40,0.34), inset 0 0 0 3px #e7e9ee", transform: `translateY(${(520 * (1 - wl)).toFixed(1)}px) rotate(${(4 * (1 - Math.min(1, wl)) - 1).toFixed(2)}deg)`, opacity: Math.min(1, wl * 3), zIndex: 12 }}>
          <div style={{ position: "absolute", left: 40, top: 50 }}><RLogo t={t} from={LIST + 0.04} size={250} /></div>
          <div style={{ position: "absolute", left: 326, top: 44, whiteSpace: "nowrap" }}><Word t={t} w="Risebrick" a={at("Risebrick")} size={138} ghost="#cdd2da" /></div>
          <div style={{ position: "absolute", left: 330, top: 196, whiteSpace: "nowrap" }}><Slab k={ez(t, LIST + 0.08, LIST + 0.3)}><span style={type(108, LIME_INK)}>waitlist</span></Slab></div>
          <div style={{ position: "absolute", right: 30, top: 318, zIndex: 9 }}>{soon > 0.01 && <Stamp k={soon} size={50}>NOT OUT YET</Stamp>}</div>
        </div>
      )}
      <Cursor t={t} path={[[MAIL - 0.3, 760, 1100], [MAIL - 0.02, 620, 270 + 146 + (790 - 640) * PK, true], [TICK, 60 + 62 * PK, 270 + 146 + (1048 - 640) * PK, true], [GET, 560, 270 + 146 + (935 - 640) * PK, true], [LIST - 0.1, 700, 900]]} />
      <Burst t={t} at={at("Risebrick") + 0.36} x={820} y={900} n={26} z={11} />
    </>
  );
}

/* ------------------------------------------------------------ 2 upload it in Claude */

const C1 = at("Customize") + 0.2;
const C2 = at("Skills") + 0.12;
const C3 = at("and", 3) + 0.04;
const FALL = at("upload") - 0.04;
const ON = FALL + 0.5;

function Upload({ t }: T) {
  const dn = ez(t, FALL, FALL + 0.26, IN);
  const land = t > FALL + 0.26;
  const q = land ? Math.exp(-(t - FALL - 0.26) * 9) * Math.cos((t - FALL - 0.26) * 26) : 0;
  const view = t < C1 ? 0 : t < C2 ? 1 : t < C3 ? 2 : 3;
  const since = [STEPS[1], C1, C2, C3][view];
  const vin = view === 0 ? 1 : ez(t, since, since + 0.22);
  const nav = ["New chat", "Chats", "Projects", "Customize"];
  const row = (name: string, i: number, hot: number, icon: React.ReactNode) => (
    <div key={name} style={{ height: 132, borderRadius: 30, marginBottom: 20, background: hot > 0.5 ? "#f6e3d9" : "#fff", boxShadow: "inset 0 0 0 3px #e9e4d8", display: "flex", alignItems: "center", gap: 28, padding: "0 34px", ...type(64), transform: `translateX(${((1 - ez(t, C1 + i * 0.06, C1 + 0.24 + i * 0.06)) * 120).toFixed(1)}px)` }}>{icon}{name}</div>
  );
  const dot = (c: string) => <div style={{ width: 62, height: 62, borderRadius: 18, background: c }} />;
  const on = ez(t, ON, ON + 0.14);
  return (
    <>
      <div style={{ position: "absolute", left: 50, top: 270, width: 980, height: 768, borderRadius: 48, overflow: "hidden", background: "#fbfaf6", boxShadow: "0 50px 110px rgba(15,20,40,0.28), 0 0 0 3px #e6e1d6" }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 370, background: "#f2efe6", borderRight: "3px solid #e6e1d6", padding: "36px 22px", boxSizing: "border-box" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 44, paddingLeft: 12 }}><div style={{ width: 84, height: 84, position: "relative" }}><div style={{ position: "absolute", inset: 0 }}><ClaudeIcon size={84} spin={t * 20} /></div></div><div style={type(68)}>Claude</div></div>
          {nav.map((n, i) => {
            const hot = i === 3 && t > at("Customize") - 0.05;
            const sel = i === 3 && t > C1;
            return <div key={n} style={{ height: 96, borderRadius: 26, display: "flex", alignItems: "center", paddingLeft: 24, marginBottom: 12, ...type(54, sel ? "#fff" : hot ? INK : "#77716a"), background: sel ? ORANGE : hot ? "#f6e3d9" : "transparent", transform: `scale(${(1 + (i === 3 ? 0.06 * Math.exp(-Math.max(0, t - C1) * 8) * (t > C1 ? 1 : 0) : 0)).toFixed(4)})` }}>{n}</div>;
          })}
        </div>
        <div style={{ position: "absolute", left: 373, right: 0, top: 0, bottom: 0, padding: "44px 34px", boxSizing: "border-box", opacity: vin, transform: `translateX(${((1 - vin) * 70).toFixed(1)}px)` }}>
          {view === 0 && <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center" }}><div style={type(66, "#3c3731")}>How can I<br />help you?</div></div>}
          {view === 1 && <><div style={{ ...type(84), marginBottom: 40 }}>Customize</div>{row("Skills", 0, t > at("Skills") - 0.12 ? 1 : 0, dot(LIME))}{row("Connectors", 1, 0, dot("#bfe0ff"))}{row("Plugins", 2, 0, dot("#ffd9a6"))}</>}
          {view >= 2 && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 34 }}><div style={type(84)}>Skills</div><div style={{ width: 96, height: 96, borderRadius: 28, background: INK, boxShadow: "inset 0 -9px 0 #000", display: "grid", placeItems: "center", paddingBottom: 6, boxSizing: "border-box" }}><svg width={54} height={54} viewBox="0 0 24 24"><path d="M12 4v16M4 12h16" stroke="#fff" strokeWidth="3.600" strokeLinecap="round" /></svg></div></div>
              {view === 3 && (t < ON - 0.06 ? (
                <div style={{ height: 520, borderRadius: 40, border: `7px dashed ${land ? EDGE : "#cfc8b8"}`, background: land ? "#eef9e2" : "#fff", boxSizing: "border-box", display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 26, ...type(56, "#77716a") }}>Upload a skill</div>
              ) : (
                <div style={{ height: 178, borderRadius: 36, background: "#fff", boxShadow: `inset 0 0 0 ${lerp(3, 8, on)}px ${on > 0.4 ? LIME : "#e9e4d8"}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 30px 0 20px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}><Img src={art("cake")} style={{ width: 96 }} /><div style={{ ...type(47), whiteSpace: "nowrap" }}>roblox-game</div></div><Toggle on={on} scale={1.1} />
                </div>
              ))}
            </>
          )}
        </div>
      </div>
      {t > FALL && t < ON - 0.02 && <Put x={714} y={lerp(120, 700, dn)} s={(1 + 0.05 * q) * (1 - 0.7 * ez(t, ON - 0.12, ON))} r={lerp(-16, 3, dn)} o={1 - ez(t, ON - 0.08, ON - 0.02)} z={8}><FileCard s={0.86} /></Put>}
      <Burst t={t} at={ON + 0.04} x={930} y={520} n={14} z={9} />
      <Cursor t={t} path={[[at("Claude", 2), 700, 860], [C1, 290, 830, true], [C2, 690, 540, true], [C3, 930, 380, true], [FALL + 0.1, 930, 980], [ON, 950, 530, true], [ON + 0.2, 900, 700]]} />
    </>
  );
}

/* ------------------------------------------------------------ 3 one sentence, ten ideas */

const ASKIT: [string, number][] = [["make ", at("make", 2)], ["me ", at("me")], ["a ", at("a", 2)], ["Roblox ", at("Roblox", 2)], ["game", at("game")]];
const SENT = at("game") + 0.4;
const TEN = at("You", 3) + 0.02;

function Prompt({ t }: T) {
  const box = pop(t, at("Write") - 0.02, 210);
  const txt = typedAt(ASKIT, t);
  const down = Math.exp(-(((t - SENT) / 0.08) ** 2));
  const head = pop(t, at("ten"), 260);
  return (
    <>
      <div style={{ position: "absolute", left: 50, right: 50, top: 282, height: 176, borderRadius: 54, background: "#fff", boxShadow: `0 40px 90px rgba(15,20,40,0.2), inset 0 0 0 7px ${t < SENT ? ORANGE : "#e7e9ee"}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 28px 0 46px", boxSizing: "border-box", transform: `scale(${lerp(0.5, 1, box).toFixed(4)})`, opacity: Math.min(1, box * 2) }}>
        <div style={{ ...type(66), letterSpacing: "-0.055em", whiteSpace: "nowrap" }}>{txt || <span style={{ color: "#b4b9c1" }}>Write to Claude</span>}{t < SENT && caret(t) && <span style={{ color: ORANGE, fontWeight: 500 }}>|</span>}</div>
        <div style={{ flexShrink: 0, width: 118, height: 118, borderRadius: 36, background: ORANGE, boxShadow: "inset 0 -10px 0 #a9532f", display: "grid", placeItems: "center", paddingBottom: 8, boxSizing: "border-box", transform: `scale(${(1 - 0.16 * down).toFixed(4)})` }}><Up size={66} /></div>
      </div>
      {t > TEN - 0.05 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 488, textAlign: "center", whiteSpace: "nowrap" }}><Slab k={ez(t, at("ten") - 0.05, at("ten") + 0.16)}><Word t={t} w="10" a={at("ten")} size={138} color={LIME_INK} ghost="rgba(0,0,0,0)" /></Slab><span style={{ display: "inline-block", transform: `scale(${lerp(0.96, 1, head).toFixed(4)})` }}><Word t={t} w="ideas" a={at("ideas")} size={138} ghost="rgba(0,0,0,0)" /></span></div>
      )}
      {Array.from({ length: 10 }, (_, i) => {
        const a = TEN + 0.12 + i * 0.075;
        const k = sp(t, a, { damping: 11, stiffness: 240 });
        if (k < 0.01) return null;
        const c = ["#ff7ab8", LIME, "#59b7ff", "#ffcf3f", "#a66bff", "#ff8a3d", "#4fd18b", "#ff6b79", "#7be0e6", "#ffd9a6"][i];
        const x = 156 + (i % 5) * 192;
        const y = 764 + Math.floor(i / 5) * 196;
        const first = i === 0 ? ez(t, at("ideas") + 0.24, at("ideas") + 0.46) : 0;
        return (
          <Put key={i} x={x} y={y + (1 - k) * 260} s={lerp(0.4, 1, k) * (1 + 0.22 * first)} r={(1 - k) * 40 + 2 * Math.sin(t * 3 + i)} o={Math.min(1, k * 3)} z={i === 0 ? 5 : 1}>
            <div style={{ position: "relative", width: 160, height: 150 }}>
              {[34, 92].map((l) => <div key={l} style={{ position: "absolute", left: l, top: 0, width: 36, height: 24, borderRadius: 7, background: c, boxShadow: "inset 0 5px 0 rgba(255,255,255,0.4)" }} />)}
              <div style={{ position: "absolute", left: 0, right: 0, top: 15, bottom: 0, borderRadius: 26, background: c, boxShadow: "inset 0 -15px 0 rgba(0,0,0,0.2), inset 0 6px 0 rgba(255,255,255,0.4), 0 18px 30px rgba(15,20,40,0.18)", display: "grid", placeItems: "center", paddingBottom: 12, boxSizing: "border-box", ...type(84, INK) }}>{first < 0.5 ? i + 1 : <Img src={art("cake")} style={{ width: 92 }} />}</div>
            </div>
          </Put>
        );
      })}
    </>
  );
}

/* ------------------------------------------------------------ the idea: a cake that grows into a house */

const LAYERS = [LIKE + 0.02, at("you", 4) - 0.14, at("you", 4), at("bake"), at("bake") + 0.14, at("cake") - 0.08, at("cake") + 0.06, at("cake") + 0.18, at("grows") + 0.02, at("house") - 0.06];

function Cake({ t }: T) {
  const g0 = at("grows");
  const grow = lerp(0.66, 1, sp(t, g0, { damping: 11, stiffness: 120 }));
  const W = 630;
  const H = (W * 628) / 560;
  const foot = 1276;
  return (
    <>
      <div style={{ position: "absolute", left: 650 - W / 2, top: foot - H, width: W, height: H, transformOrigin: "50% 96%", transform: `scale(${grow.toFixed(4)})` }}>
        <div style={{ position: "absolute", left: "4%", right: "4%", bottom: -14, height: 90, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(20,25,45,0.34), rgba(20,25,45,0))" }} />
        {LAYERS.map((a, i) => {
          if (t < a) return null;
          const wall = i > 7;
          const k = wall ? sp(t, a, { damping: 11, stiffness: 260 }) : ez(t, a, a + 0.18, IN);
          return <Img key={i} src={art(`house-${i}`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", transformOrigin: "50% 70%", transform: wall ? `scale(${lerp(0.7, 1, k).toFixed(4)})` : `translateY(${(-420 * (1 - k)).toFixed(1)}px)`, opacity: wall ? Math.min(1, k * 2) : ez(t, a, a + 0.06) }} />;
        })}
      </div>
      <Toy t={t} n="kid1" x={958} y={1330} w={210} a={at("house") + 0.02} h={-300} kick={[at("house") + 0.4]} />
      <Burst t={t} at={at("house") + 0.02} x={650} y={760} n={34} z={20} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 166, textAlign: "center", zIndex: 22 }}>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="You" a={at("you", 4)} size={124} ghost="rgba(0,0,0,0)" /><Word t={t} w="bake" a={at("bake")} size={124} ghost="rgba(0,0,0,0)" /><Word t={t} w="a" a={at("a", 3)} size={124} ghost="rgba(0,0,0,0)" /><Word t={t} w="cake" a={at("cake")} size={124} ghost="rgba(0,0,0,0)" /></div>
        {t > at("and", 4) - 0.05 && <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="and" a={at("and", 4)} size={116} ghost="rgba(0,0,0,0)" /><Word t={t} w="it" a={at("it", 4)} size={116} ghost="rgba(0,0,0,0)" /><Word t={t} w="grows" a={g0} size={116} ghost="rgba(0,0,0,0)" /><Word t={t} w="into" a={at("into", 1)} size={116} ghost="rgba(0,0,0,0)" /></div>}
        {t > at("a", 4) - 0.02 && <Slab k={ez(t, at("a", 4), at("a", 4) + 0.2)}><Word t={t} w="a" a={at("a", 4)} size={132} color={LIME_INK} ghost="rgba(0,0,0,0)" /><Word t={t} w="house!" a={at("house")} size={132} color={LIME_INK} ghost="rgba(0,0,0,0)" /></Slab>}
      </div>
    </>
  );
}

/* ------------------------------------------------------------ Claude builds it in Studio, piece by piece */

const PIECES: [string, number, number, number, number][] = [["castle", 726, 690, 320, at("Roblox", 3)], ["bakery", 306, 700, 330, at("right")], ["tower", 920, 850, 142, at("Studio")], ["house", 560, 900, 300, at("builds")]];
const TESTS: [number, number, number][] = [[560, 610, at("tests")], [306, 440, at("every")], [726, 356, at("every") + 0.24], [920, 520, at("piece", 2)]];

function Studio({ t }: T) {
  const inn = sp(t, THEN - 0.02, { damping: 16, stiffness: 170 });
  const all = t > at("piece", 2) + 0.1 ? Math.exp(-(t - at("piece", 2) - 0.1) * 6) : 0;
  const run = lerp(300, 780, 0.5 - 0.5 * Math.cos(Math.max(0, t - at("tests")) * 2.4));
  return (
    <>
      <Win title="Roblox Studio" x={50} y={186} w={980} h={850} style={{ transform: `scale(${(lerp(0.8, 1, inn) * (1 + 0.012 * all)).toFixed(4)})` }}>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(#9ad8ff, #dff3ff 62%)" }} />
        <svg width={980} height={780} style={{ position: "absolute", left: 0, top: 0 }}>
          <path d="M-60 780 L150 380 H830 L1040 780Z" fill="#7ed957" /><path d="M-60 780 L150 380 H830 L1040 780Z" fill="none" stroke="#5cbd4f" strokeWidth={10} />
          {[1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${150 + (680 * i) / 6} 380 L${-60 + (1100 * i) / 6} 780`} stroke="#6bcb48" strokeWidth={4} />)}
          {[430, 500, 600].map((v) => <path key={v} d={`M${150 - ((v - 380) / 400) * 210} ${v} H${830 + ((v - 380) / 400) * 210}`} stroke="#6bcb48" strokeWidth={4} />)}
        </svg>
        <div style={{ position: "absolute", right: 22, bottom: 20, padding: "7px 18px 9px", borderRadius: 12, background: "rgba(11,12,14,0.62)", color: "#eef0f3", fontFamily: SANS, fontSize: 30, fontWeight: 600, letterSpacing: "-0.02em", zIndex: 9 }}>Preview, not a real game yet</div>
      </Win>
      {PIECES.map(([n, x, y, w, a], i) => <Toy key={n} t={t} n={n} x={x} y={y} w={w} a={a} h={250} kick={[TESTS[[2, 1, 3, 0][i]][2]]} />)}
      {t > at("tests") - 0.05 && <Toy t={t} n="chef" x={run} y={962} w={118} a={at("tests") - 0.05} h={200} kick={[at("tests") + 0.4, at("every") + 0.1, at("piece", 2)]} />}
      {TESTS.map(([x, y, a], i) => { const k = pop(t, a, 300); return k > 0.01 && <Put key={i} x={x} y={y} s={lerp(0.2, 1, k)} r={lerp(-40, 0, Math.min(1, k))} o={Math.min(1, k * 3)} z={6}><div style={{ filter: "drop-shadow(0 12px 16px rgba(15,20,40,0.35))" }}><Check size={104} /></div></Put>; })}
      <Put x={926} y={236} s={lerp(0.3, 1, pop(t, at("Claude", 3), 240))} r={8} z={12}><ClaudeIcon size={170} spin={t * 150} /></Put>
    </>
  );
}

/* ------------------------------------------------------------ question, back to the start */

function Question({ t }: T) {
  const box = pop(t, at("turn") - 0.04, 230);
  const url = pop(t, at("should"), 240);
  return (
    <>
      <Toy t={t} n="cake" x={196} y={1590} w={330} a={ASK + 0.02} kick={[at("cake", 2), at("into", 2)]} />
      <Toy t={t} n="castle" x={892} y={1590} w={330} a={at("turn")} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 176, textAlign: "center" }}>
        <div style={{ whiteSpace: "nowrap" }}><Word t={t} w="What" a={at("what") - 0.08} size={156} /><Word t={t} w="should" a={at("should")} size={156} /></div>
        <div style={{ marginTop: 6 }}><Slab k={ez(t, at("your") - 0.1, at("your") + 0.14)}><Word t={t} w="your" a={at("your")} size={160} color={LIME_INK} /><Word t={t} w="cake" a={at("cake", 2)} size={160} color={LIME_INK} /></Slab></div>
        <div style={{ marginTop: 6, whiteSpace: "nowrap" }}><Word t={t} w="turn" a={at("turn")} size={160} /><Word t={t} w="into?" a={at("into", 2)} size={160} /></div>
      </div>
      <div style={{ position: "absolute", left: 90, right: 90, top: 744, height: 150, borderRadius: 75, ...card, display: "flex", alignItems: "center", gap: 26, padding: "0 40px", boxSizing: "border-box", transform: `scale(${lerp(0.6, 1, box).toFixed(4)})`, opacity: Math.min(1, box * 2) }}>
        <svg width={82} height={82} viewBox="0 0 48 48"><path d="M24 6C13 6 4 13 4 22c0 5 3 9 7 12l-2 9 10-6c2 .5 3 .5 5 .5 11 0 20-7 20-15.500S35 6 24 6z" fill={INK} />{[15, 24, 33].map((x) => <circle key={x} cx={x} cy={22} r={2.8} fill="#fff" />)}</svg>
        <div style={{ ...type(74, "#8d94a0"), fontWeight: 700, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>Comment your idea{caret(t) && <span style={{ color: BLUE }}>|</span>}</div>
      </div>
      <div style={{ position: "absolute", left: 130, right: 130, top: 922, height: 132, borderRadius: 38, background: INK, boxShadow: "inset 0 -11px 0 #000, 0 30px 60px rgba(15,20,40,0.3)", display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 10, boxSizing: "border-box", transform: `scale(${lerp(0.6, 1, url).toFixed(4)})`, opacity: Math.min(1, url * 2), ...type(80, "#fff"), letterSpacing: "-0.055em" }}>risebrick.com<span style={{ color: LIME }}>/skill</span></div>
    </>
  );
}

/* ------------------------------------------------------------ camera, sound, film */

function camera(t: number) {
  let s = 1 + 0.01 * Math.sin(t * 0.5) + 0.06 * (1 - ez(t, 0, 0.5, OUTEASE));
  for (const p of [...STEPS, GAMES, SAME, WITHOUT, WITH + 0.1, at("Idea"), at("One", 1), at("play"), at("free", 2), LIST, C1, ON, at("ten"), at("grows"), at("house"), at("builds"), at("piece", 2), ASK]) {
    const k = t - p + 0.08;
    if (k > 0 && k < 1.2) s += 0.02 * (k / 0.12) * Math.exp(1 - k / 0.12);
  }
  return s;
}

function Sound() {
  const keys = (a: number, b: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / 0.085)) }, (_, i) => ({ at: a + i * 0.085, file: `key-${(i % 4) + 1}`, volume: 0.24 }));
  const hit = (a: number, volume: number) => ({ at: a, file: "impact", volume });
  const who = (a: number, volume: number) => ({ at: a, file: "whoosh", volume });
  const coin = (a: number, volume: number) => ({ at: a, file: "coin", volume });
  const click = (a: number, volume = 0.6) => ({ at: a, file: "click", volume });
  const fx: { at: number; file: string; volume: number }[] = [
    hit(0, 0.4), who(at("teaches"), 0.4), hit(at("teaches") + 0.36, 0.4), coin(at("teaches") + 0.4, 0.4), hit(GAMES + 0.38, 0.4), hit(GAMES + 0.52, 0.34), who(at("Save") - 0.04, 0.32), coin(at("Save") + 0.2, 0.38),
    who(SAME - 0.06, 0.4), ...keys(SAME + 0.04, WITHOUT - 0.2), click(WITHOUT - 0.1), who(WITHOUT - 0.02, 0.36), hit(at("file", 2) - 0.08, 0.42), who(at("And", 1) - 0.06, 0.3), who(WITH - 0.08, 0.5), hit(WITH + 0.02, 0.5), coin(WITH + 0.36, 0.5), hit(at("with"), 0.42),
    who(RULES - 0.04, 0.42), hit(at("rules"), 0.26), ...[at("Idea"), at("One", 1), at("play")].flatMap((a) => [hit(a, 0.4), click(a + 0.02, 0.4)]), coin(at("first") + 0.02, 0.32), hit(at("small") + 0.18, 0.34), click(at("it", 2) + 0.16, 0.8),
    ...STEPS.flatMap((s) => [who(s - 0.08, 0.42), hit(s, 0.32)]),
    who(at("Get") - 0.04, 0.32), hit(at("free", 2), 0.42), coin(at("free", 2) + 0.04, 0.42), who(OPEN, 0.42), ...keys(at("risebrickcom"), at("skill") + 0.2), who(at("risebrickcom") + 0.5, 0.3), click(MAIL - 0.02, 0.7), ...keys(MAIL, MAIL + 0.3), click(TICK, 0.75), click(GET, 0.85), who(LIST, 0.4), hit(at("Risebrick") + 0.36, 0.5),
    click(C1, 0.85), who(C1 + 0.02, 0.24), click(C2, 0.85), who(C2 + 0.02, 0.24), click(C3, 0.85), who(FALL, 0.36), hit(FALL + 0.26, 0.55), click(ON, 0.8), coin(ON + 0.06, 0.5),
    who(at("Write") - 0.04, 0.3), ...keys(at("make", 2), SENT - 0.12), click(SENT, 0.85), ...Array.from({ length: 10 }, (_, i) => ({ at: TEN + 0.14 + i * 0.075, file: "tick", volume: 0.5 })), hit(at("ten"), 0.3), coin(at("ideas") + 0.26, 0.4),
    who(LIKE - 0.04, 0.38), ...LAYERS.slice(0, 8).map((a, i) => hit(a + 0.17, i % 2 ? 0.2 : 0.32)), who(at("grows"), 0.44), hit(LAYERS[8], 0.3), hit(at("house"), 0.55), coin(at("house") + 0.06, 0.5),
    who(THEN, 0.4), ...PIECES.map((p) => hit(p[4] + 0.25, 0.4)), ...TESTS.flatMap((p) => [click(p[2], 0.5), coin(p[2] + 0.02, 0.3)]),
    who(ASK, 0.4), hit(at("your"), 0.4), hit(at("turn") + 0.26, 0.3), coin(at("into", 2), 0.32), who(LOOP - 0.08, 0.3),
  ];
  return (
    <>
      <Sequence from={Math.round(VO * 60)} layout="none"><Audio src={staticFile("voiceover/free-file.mp3")} /></Sequence>
      {fx.map((s, i) => <Sequence key={i} from={Math.max(0, Math.round(s.at * 60))} durationInFrames={120} layout="none"><Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} /></Sequence>)}
    </>
  );
}

export function FreeFile({ sound = true, mascot = true }: { sound?: boolean; mascot?: boolean }) {
  const t = useCurrentFrame() / 60;
  const scenes: [React.FC<T>, number][] = [[Hook, 0], [Compare, SAME], [Rules, RULES], [GetFile, STEPS[0]], [Upload, STEPS[1]], [Prompt, STEPS[2]], [Cake, LIKE], [Studio, THEN], [Question, ASK]];
  const loud = t < RULES - 0.05 || (t > LIKE - 0.05 && t < THEN) || t > ASK - 0.05;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: `scale(${camera(t).toFixed(4)})`, transformOrigin: "50% 40%" }}>
        {scenes.map(([S, a], i) => <Stage key={i} t={t} a={a} b={scenes[i + 1]?.[1] ?? LOOP}><S t={t} /></Stage>)}
        {STEPS.map((s, i) => <StepSlam key={i} t={t} n={i + 1} a={s} />)}
        {t > LOOP - 0.05 && <Stage t={t} a={LOOP} b={99}><Hook t={0} /></Stage>}
        {mascot && <AbsoluteFill style={{ zIndex: 60 }}><Mascot t={t} /></AbsoluteFill>}
        {!loud && <Captions t={t} mascotCorner words={WORDS as never} start={RULES} />}
      </AbsoluteFill>
      <Progress t={t} />
      {sound && <Sound />}
    </AbsoluteFill>
  );
}
