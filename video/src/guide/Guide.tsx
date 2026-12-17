/**
 * "How to build a Roblox game with AI" — standalone 9:16 how-to (format of a
 * viral tutorial: title hook, skeptic voice, six numbered steps, bug + fix,
 * "comment tool" mid-video, comment prompt). Own wording; Studio steps follow the
 * official Roblox Studio MCP docs (create.roblox.com/docs/studio/mcp, Dec 2026).
 * Voices: ElevenLabs James (narrator) + Liam (skeptic), eleven_v4, cut and
 * sped up 7 % (public/voiceover/guide.mp3, timings in words.json).
 * Every UI here is a stylised illustration, marked as such; no Roblox logo.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { LogoMark } from "../components/Logo";
import { BG, BLUE, Burst, Check, FPS, GREY, IN, INK, INOUT, LIME, LIME_INK, Pointer, Pop, Ring, SANS, WavyGrid, caret, ez, f, lerp, sp, type, typed } from "../short/kit";
import WORDS from "./words.json";
import PRESETS from "../money/mascot-presets.json";

type Word = { w: string; s: number; e: number; sp?: string };
const W = WORDS as Word[];
export const GUIDE_FPS = FPS;
export const GUIDE_END = 61.4;
export const GUIDE_DURATION = Math.round(GUIDE_END * FPS);
const MONO = "'Geist Mono', ui-monospace, monospace";
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const idx = (w: string, n = 1) => {
  let k = 0;
  for (let i = 0; i < W.length; i++) if (norm(W[i].w) === norm(w) && ++k === n) return i;
  throw new Error(`cue ${w} #${n}`);
};
const at = (w: string, n = 1) => W[idx(w, n)].s - 0.06;
const endOf = (w: string, n = 1) => W[idx(w, n)].e;
const RED = "#ff3b4e";
const LAVA = "#ff6a2b";
const DARK = "#24262b";
const PANEL = "#2e3138";

/* step starts */
const STEPS = [at("Step", 1), at("Step", 2), at("Step", 3), at("Step", 4), at("Step", 5), at("Step", 6)];
const T_TOOL = at("By");
const T_CTA = at("Comment", 2);
const CUTS = [0, STEPS[0], STEPS[1], STEPS[2], STEPS[3], T_TOOL, STEPS[4], STEPS[5], T_CTA, GUIDE_END + 1];

/* ---------------------------------------------------------- helpers */

function Stage({ t, a, b, children }: { t: number; a: number; b: number; children: React.ReactNode }) {
  if (t < a - 0.05 || t > b + 0.3) return null;
  const pin = a <= 0 ? 1 : sp(t, a - 0.05, { damping: 17, stiffness: 210 });
  const out = ez(t, b - 0.08, b + 0.2, IN);
  return (
    <AbsoluteFill style={{ opacity: Math.min(1, pin * 2) * (1 - out), transform: `translate3d(${(1 - pin) * 260 - out * 300}px, 0, 0) scale(${lerp(0.92, 1, Math.min(1, pin))}) rotate(${(1 - pin) * 3 - out * 3}deg)` }}>
      {children}
    </AbsoluteFill>
  );
}

const pop = (t: number, a: number, s = 260) => sp(t, a - 0.03, { damping: 13, stiffness: s });

function Win({ title, x, y, w, h, children, style }: { title: string; x: number; y: number; w: number; h: number; children?: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 30, background: DARK, overflow: "hidden", boxShadow: "0 50px 110px rgba(15,20,40,0.32), 0 12px 30px rgba(15,20,40,0.2), inset 0 0 0 2px rgba(255,255,255,0.06)", ...style }}>
      <div style={{ height: 70, background: "#1b1d21", display: "flex", alignItems: "center", gap: 14, padding: "0 28px" }}>
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => <div key={c} style={{ width: 20, height: 20, borderRadius: 10, background: c }} />)}
        <div style={{ marginLeft: 16, fontFamily: SANS, fontSize: 28, fontWeight: 600, color: "#c9ccd2" }}>{title}</div>
      </div>
      <div style={{ position: "relative", height: h - 70 }}>{children}</div>
    </div>
  );
}

function Toggle({ on, scale = 1 }: { on: number; scale?: number }) {
  return (
    <div style={{ width: 86 * scale, height: 48 * scale, borderRadius: 24 * scale, background: on > 0.5 ? "#2fd16b" : "#555a63", position: "relative", flexShrink: 0 }}>
      <div style={{ position: "absolute", top: 5 * scale, left: lerp(5, 43, on) * scale, width: 38 * scale, height: 38 * scale, borderRadius: 19 * scale, background: "#fff", boxShadow: "0 3px 8px rgba(0,0,0,0.3)" }} />
    </div>
  );
}

function Illustration({ x = 806, y = 1112 }: { x?: number; y?: number }) {
  return <div style={{ position: "absolute", left: x, top: y, padding: "6px 14px", borderRadius: 9, background: "rgba(11,12,14,0.55)", color: "#e8eaee", fontFamily: SANS, fontSize: 24, fontWeight: 600, zIndex: 40 }}>Illustration</div>;
}

/** glide a pointer along stops [time, x, y, click?] on soft arcs */
function Cursor({ t, path }: { t: number; path: [number, number, number, boolean?][] }) {
  if (t < path[0][0] - 0.3) return null;
  let x = path[0][1];
  let y = path[0][2];
  for (let i = 1; i < path.length; i++) {
    const [ta, xa, ya] = path[i - 1];
    const [tb, xb, yb] = path[i];
    if (t <= ta) break;
    const k = ez(t, ta, Math.max(ta + 0.05, tb - 0.04), INOUT);
    const arc = Math.sin(Math.PI * k) * Math.min(60, Math.hypot(xb - xa, yb - ya) * 0.12);
    x = lerp(xa, xb, k);
    y = lerp(ya, yb, k) - arc;
  }
  let press = 0;
  for (const [tb, , , click] of path) if (click) press = Math.max(press, Math.exp(-(((t - tb) / 0.07) ** 2)));
  const o = ez(t, path[0][0] - 0.3, path[0][0]) * (1 - ez(t, path[path.length - 1][0] + 0.3, path[path.length - 1][0] + 0.6));
  return <Pointer x={x} y={y} press={press} opacity={o} />;
}

/* ---------------------------------------------------------- top bar */

function Progress({ t }: { t: number }) {
  if (t < STEPS[0] - 0.3 || t > T_CTA + 0.3) return null;
  const cur = STEPS.reduce((k, s, i) => (t >= s - 0.05 ? i : k), 0);
  const o = ez(t, STEPS[0] - 0.3, STEPS[0]) * (1 - ez(t, T_CTA - 0.1, T_CTA + 0.2));
  return (
    <div style={{ position: "absolute", top: 172, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 14, opacity: o, zIndex: 80 }}>
      {STEPS.map((s, i) => {
        const done = i < cur;
        const active = i === cur;
        const k = active ? pop(t, s, 300) : 1;
        return (
          <div key={i} style={{ width: active ? 190 : 104, height: 74, borderRadius: 14, background: done ? LIME : active ? INK : "#e6e8ec", boxShadow: `inset 0 -7px 0 ${done ? "#5fae1f" : active ? "#000" : "#cfd3da"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${lerp(0.7, 1, k)})`, fontFamily: SANS, fontWeight: 850, fontSize: 34, color: done ? LIME_INK : active ? "#fff" : "#9aa0a8", letterSpacing: "-0.03em", paddingBottom: 6 }}>
            {active ? `Step ${i + 1}` : i + 1}
          </div>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------- captions */

const KEY = new Set(["ai", "free", "baseplate", "claude", "assistant", "mcp", "green", "connected", "obby", "lava", "test", "bug", "fixes", "leaderboard", "tool", "waitlist", "risebrick", "next", "save", "play", "errors", "scripts"]);

function Captions({ t, mascotCorner }: { t: number; mascotCorner: boolean }) {
  // groups of up to 3 words that break on punctuation; skeptic words are shown in the bubble instead
  const groups: number[][] = [];
  let g: number[] = [];
  W.forEach((w, i) => {
    if (w.sp) return;
    g.push(i);
    if (/[.,:?!]$/.test(w.w) || g.length >= 3) {
      groups.push(g);
      g = [];
    }
  });
  if (g.length) groups.push(g);
  const k = groups.findIndex((gr, j) => t >= W[gr[0]].s - 0.05 && (j + 1 >= groups.length || t < W[groups[j + 1][0]].s - 0.05) && t < W[gr[gr.length - 1]].e + 0.45);
  if (k < 0 || t < at("Bro") - 0.1) return null;
  const gr = groups[k];
  const left = mascotCorner ? 400 : 70;
  const top = mascotCorner ? 1230 : 1160;
  return (
    <div style={{ position: "absolute", left, right: 110, top, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 34px", zIndex: 75 }}>
      {gr.map((i) => {
        const key = KEY.has(norm(W[i].w));
        const p = pop(t, W[i].s, 320);
        return (
          <span key={i} style={{ ...type(key ? 104 : 92), display: "inline-block", textTransform: "uppercase", letterSpacing: "-0.04em", color: key ? LIME_INK : INK, background: key ? LIME : undefined, padding: key ? "4px 16px 10px" : undefined, borderRadius: 14, boxShadow: key ? "inset 0 -8px 0 #5fae1f" : undefined, WebkitTextStroke: key ? undefined : "0px", textShadow: key ? undefined : "0 4px 0 rgba(255,255,255,0.9)", transform: `translate3d(0, ${(1 - Math.min(1, p)) * 50}px, 0) scale(${lerp(0.4, 1, p)}) rotate(${key ? -2 : 0}deg)`, opacity: Math.min(1, p * 3) }}>
            {W[i].w.replace(/[.,:?!]$/, "")}
          </span>
        );
      })}
    </div>
  );
}

/** the skeptic's line, as a chat bubble from the right */
function Skeptic({ t, from, y }: { t: number; from: string; y: number }) {
  const a = W.findIndex((w) => w.sp && norm(w.w) === norm(from));
  const words: number[] = [];
  for (let i = a; i < W.length && W[i].sp; i++) words.push(i);
  const s = W[a].s - 0.12;
  const e = W[words[words.length - 1]].e + 0.5;
  if (t < s || t > e + 0.3) return null;
  const p = sp(t, s, { damping: 13, stiffness: 220 });
  const out = ez(t, e, e + 0.25, IN);
  return (
    <div style={{ position: "absolute", right: 60, top: y, width: 760, display: "flex", gap: 22, alignItems: "flex-end", flexDirection: "row-reverse", transform: `translate3d(${(1 - p) * 500 + out * 200}px, 0, 0) scale(${lerp(0.7, 1, p)})`, transformOrigin: "100% 100%", opacity: Math.min(1, p * 2) * (1 - out), zIndex: 90 }}>
      <svg width={120} height={120} viewBox="0 0 40 40" style={{ flexShrink: 0 }}>
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#ffcf3f" />
        <rect x="10" y="13" width="6" height="7" rx="1.5" fill={INK} />
        <rect x="24" y="13" width="6" height="7" rx="1.5" fill={INK} />
        <path d="M12 29 Q20 25 28 29" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <rect x="8" y="9" width="10" height="2.4" rx="1.2" fill={INK} transform="rotate(12 13 10)" />
        <rect x="22" y="9" width="10" height="2.4" rx="1.2" fill={INK} transform="rotate(-12 27 10)" />
      </svg>
      <div style={{ background: "#fff", borderRadius: "36px 36px 8px 36px", padding: "30px 38px", boxShadow: "0 30px 70px rgba(15,20,40,0.2), inset 0 0 0 3px #eceef2", ...type(64), lineHeight: 1.12, letterSpacing: "-0.04em" }}>
        {words.map((i) => (
          <span key={i} style={{ opacity: t >= W[i].s - 0.05 ? 1 : 0.18 }}>{W[i].w} </span>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- scenes */

/** like + save buttons that get tapped while he says "Save this" */
function LikeSave({ t }: { t: number }) {
  const tLike = at("Save") - 0.05;
  const tSave = at("this") + 0.05;
  const show = pop(t, at("AI") + 0.15, 240);
  if (show <= 0.01) return null;
  const btn = (x: number, y: number, tap: number, on: boolean, icon: React.ReactNode, label: string) => {
    const k = t > tap ? sp(t, tap, { damping: 8, stiffness: 320 }) : 0;
    const squash = t > tap - 0.06 && t < tap + 0.05 ? 0.82 : lerp(1.35, 1, Math.min(1, k));
    return (
      <div style={{ position: "absolute", left: x - 85, top: y - 85, width: 170, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, transform: `scale(${lerp(0, 1, show) * (t > tap - 0.06 ? squash : 1)})` }}>
        <div style={{ width: 150, height: 150, borderRadius: 75, background: "#fff", boxShadow: "0 24px 50px rgba(15,20,40,0.22), inset 0 -8px 0 #e3e6eb", display: "flex", alignItems: "center", justifyContent: "center" }}>{icon}</div>
        <div style={{ ...type(36, on ? INK : GREY), letterSpacing: "-0.02em" }}>{label}</div>
      </div>
    );
  };
  const liked = t > tLike;
  const saved = t > tSave;
  const heart = <svg width={86} height={80} viewBox="0 0 24 22"><path d="M12 21 C5 15.5 1.5 12 1.5 7.5 A5 5 0 0 1 12 5 A5 5 0 0 1 22.5 7.5 C22.5 12 19 15.5 12 21 Z" fill={liked ? "#ff2d55" : "#fff"} stroke={liked ? "#ff2d55" : INK} strokeWidth="1.8" strokeLinejoin="round" /></svg>;
  const mark = <svg width={70} height={84} viewBox="0 0 20 24"><path d="M2 2 H18 V22 L10 16.5 L2 22 Z" fill={saved ? "#ffcf3f" : "#fff"} stroke={saved ? "#e0a800" : INK} strokeWidth="1.8" strokeLinejoin="round" /></svg>;
  return (
    <>
      {btn(920, 470, tLike, liked, heart, liked ? "Liked" : "Like")}
      {btn(920, 700, tSave, saved, mark, saved ? "Saved" : "Save")}
      <Cursor t={t} path={[[at("AI") - 0.25, 1010, 900], [tLike, 930, 480, true], [tSave, 930, 710, true], [tSave + 0.5, 1000, 820]]} />
      <Ring t={t} at={tLike} x={920} y={470} color="#ff2d55" size={260} />
      <Ring t={t} at={tSave} x={920} y={700} color="#ffcf3f" size={260} />
      <Burst t={t} at={tLike} x={920} y={470} n={16} />
      <Burst t={t} at={tSave} x={920} y={700} n={16} />
    </>
  );
}

function Hook({ t }: { t: number }) {
  const rise = (a: number) => ez(t, a, a + 0.38, Easing.bezier(0.2, 0.9, 0.2, 1));
  const word = (w: string, a: number, size: number, color = INK) => {
    const k = rise(a);
    return (
      <span key={w + a} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "bottom", padding: `0 ${size * 0.05}px`, margin: `${-size * 0.05}px ${size * 0.2}px ${-size * 0.05}px 0` }}>
        <span style={{ display: "inline-block", ...type(size, color), letterSpacing: "-0.06em", transform: `translate3d(0, ${(1 - k) * 105}%, 0) rotate(${(1 - k) * 6}deg)` }}>{w}</span>
      </span>
    );
  };
  const mark = ez(t, at("AI") - 0.05, at("AI") + 0.3, Easing.bezier(0.7, 0, 0.2, 1));
  const win = sp(t, 0.15, { damping: 15, stiffness: 120 });
  const nocode = pop(t, at("Dont"), 260);
  return (
    <>
      {/* studio window with the obby building itself, flying up in perspective */}
      <div style={{ position: "absolute", left: 110, top: 820, width: 860, height: 640, perspective: 1400, opacity: Math.min(1, win * 1.6) }}>
        <div style={{ width: "100%", height: "100%", transform: `rotateX(${lerp(40, 14, win)}deg) rotateZ(${lerp(-8, -3, win)}deg) translateY(${(1 - win) * 400}px)`, transformOrigin: "50% 100%" }}>
          <Win title="Roblox Studio" x={0} y={0} w={860} h={640}>
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(#7cc4ff, #cfeaff)" }} />
            <div style={{ position: "absolute", left: -110, top: -820 - 70 }}>
              <Tower t={t} from={0.35} colors={["#59b7ff", "#ffcf3f", "#a66bff", "#2fd16b"]} x0={540} y0={1300} scale={0.62} />
            </div>
          </Win>
        </div>
      </div>
      <div style={{ position: "absolute", left: 70, right: 220, top: 250 }}>
        <div style={{ whiteSpace: "nowrap" }}>{word("HOW", -0.2, 88)}{word("TO", -0.12, 88)}{word("BUILD", at("build"), 88)}{word("A", at("a"), 88)}</div>
        <div style={{ marginTop: 4 }}>{word("ROBLOX", at("Roblox"), 150)}</div>
        <div>{word("GAMES", at("game"), 150)}</div>
        <div style={{ position: "relative", display: "inline-block", marginTop: 18, padding: "0 26px 14px" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 18, bottom: 0, background: LIME, borderRadius: 18, transformOrigin: "0 50%", transform: `scaleX(${mark}) skewX(-8deg)`, boxShadow: "inset 0 -10px 0 #5fae1f" }} />
          <div style={{ position: "relative" }}>{word("WITH", at("with"), 132, LIME_INK)}{word("AI", at("AI"), 132, LIME_INK)}</div>
        </div>
      </div>
      <LikeSave t={t} />
      {t > at("Dont") - 0.1 && (
        <div style={{ position: "absolute", left: 640, top: 760, transform: `scale(${lerp(2.4, 1, nocode)}) rotate(-8deg)`, opacity: Math.min(1, nocode * 2.5), border: `8px solid ${RED}`, borderRadius: 18, padding: "6px 22px", ...type(64, RED), letterSpacing: "-0.02em", background: "rgba(255,255,255,0.92)", zIndex: 20 }}>
          NO CODE
        </div>
      )}
    </>
  );
}

/** a big number badge that slams in at the start of a step */
function StepSlam({ t, n, a }: { t: number; n: number; a: number }) {
  if (t < a - 0.05 || t > a + 0.9) return null;
  const p = sp(t, a - 0.05, { damping: 11, stiffness: 260 });
  const out = ez(t, a + 0.55, a + 0.85, IN);
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 95, pointerEvents: "none", opacity: 1 - out }}>
      <div style={{ ...type(330, LIME_INK), background: LIME, width: 400, height: 400, borderRadius: 60, display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 40, boxShadow: "inset 0 -26px 0 #5fae1f, 0 50px 100px rgba(60,120,20,0.35)", transform: `scale(${lerp(0.2, 1, p) * lerp(1, 0.4, out)}) rotate(${lerp(-30, -6, p)}deg) translateY(${out * -600}px)` }}>{n}</div>
    </div>
  );
}

function Step1({ t }: { t: number }) {
  const a = STEPS[0];
  const free = pop(t, at("free"));
  const pick = t > at("Baseplate") + 0.05;
  const tiles = ["Baseplate", "Classic Obby", "Racing", "Village"];
  return (
    <>
      <Win title="Roblox Studio" x={70} y={330} w={940} h={790}>
        <div style={{ padding: "30px 36px", fontFamily: SANS, color: "#e7e9ec", fontSize: 40, fontWeight: 750 }}>New Experience</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28, padding: "0 36px" }}>
          {tiles.map((name, i) => {
            const k = pop(t, a + 0.25 + i * 0.12);
            const sel = i === 0 && pick;
            const glow = sel ? sp(t, at("Baseplate") + 0.05, { damping: 12, stiffness: 240 }) : 0;
            return (
              <div key={name} style={{ height: 260, borderRadius: 22, background: PANEL, overflow: "hidden", transform: `scale(${lerp(0.6, 1, k) * (1 + glow * 0.04)})`, opacity: Math.min(1, k * 2), boxShadow: sel ? `0 0 0 8px ${LIME}` : "inset 0 0 0 2px rgba(255,255,255,0.06)" }}>
                <div style={{ height: 180, background: i === 0 ? "linear-gradient(#7cc4ff, #bfe3ff 60%, #6c7380 60%)" : ["", "#8a5cf6", "#ff9f43", "#2fbf71"][i], opacity: i === 0 ? 1 : 0.55 }}>
                  {i === 0 && <div style={{ position: "relative", top: 92, margin: "0 auto", width: 0, height: 0 }} />}
                </div>
                <div style={{ padding: "16px 20px", fontFamily: SANS, fontSize: 32, fontWeight: 700, color: i === 0 ? "#fff" : "#9ea3ab" }}>{name}</div>
              </div>
            );
          })}
        </div>
        <Illustration x={700} y={640} />
      </Win>
      <div style={{ position: "absolute", right: 70, top: 280, transform: `scale(${lerp(0, 1, free)}) rotate(${lerp(30, 8, free)}deg)`, opacity: Math.min(1, free * 3), ...type(78, LIME_INK), background: LIME, padding: "6px 30px 16px", borderRadius: 18, boxShadow: "inset 0 -9px 0 #5fae1f", zIndex: 30 }}>FREE</div>
      <Cursor t={t} path={[[a + 0.6, 900, 1000], [at("Baseplate") - 0.05, 300, 560, true], [at("Baseplate") + 0.6, 330, 600]]} />
      <Ring t={t} at={at("Baseplate")} x={300} y={560} color={LIME} />
    </>
  );
}

function Step2({ t }: { t: number }) {
  const a = STEPS[1];
  const icon = pop(t, a + 0.15, 200);
  const dl = ez(t, at("install") + 0.1, at("computer") + 0.2, INOUT);
  const done = t > at("computer") + 0.25;
  const ok = pop(t, at("computer") + 0.25);
  return (
    <>
      <div style={{ position: "absolute", left: 340, top: 360, width: 400, height: 400, borderRadius: 96, background: "#f2efe8", boxShadow: "0 50px 110px rgba(15,20,40,0.25), inset 0 -18px 0 #e1dccf", transform: `scale(${lerp(0.3, 1, icon)}) rotate(${lerp(-25, 0, icon)}deg)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={230} height={230} viewBox="0 0 100 100">
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x="46" y="8" width="8" height="40" rx="4" fill="#d9774e" transform={`rotate(${i * 36} 50 50)`} />
          ))}
        </svg>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 800, textAlign: "center", ...type(90) }}>Claude app</div>
      <div style={{ position: "absolute", left: 190, width: 700, top: 940, height: 52, borderRadius: 26, background: "#e6e8ec", overflow: "hidden" }}>
        <div style={{ width: `${dl * 100}%`, height: "100%", background: done ? LIME : BLUE, borderRadius: 26 }} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1010, display: "flex", justifyContent: "center", gap: 16, alignItems: "center", ...type(44, GREY), letterSpacing: "-0.02em" }}>
        {done ? (
          <span style={{ display: "flex", gap: 14, alignItems: "center", transform: `scale(${lerp(0.5, 1, ok)})`, color: INK }}><Check size={52} /> Installed</span>
        ) : (
          `Installing… ${Math.round(dl * 100)}%`
        )}
      </div>
      <Burst t={t} at={at("computer") + 0.25} x={540} y={560} n={20} />
    </>
  );
}

function Step3({ t }: { t: number }) {
  const a = STEPS[2];
  const tDots = at("dots") - 0.05;
  const tManage = at("Manage");
  const tTurn = at("turn") + 0.35;
  const tQuick = at("Under");
  const tSwitch = at("switch") + 0.3;
  const tRestart = at("restart");
  const tGreen = at("Green");
  const menu = pop(t, tDots + 0.12, 300) * (1 - ez(t, tManage + 0.3, tManage + 0.45));
  const page = pop(t, tManage + 0.35, 220);
  const quick = pop(t, tQuick, 220);
  const on1 = ez(t, tTurn, tTurn + 0.18);
  const on2 = ez(t, tSwitch, tSwitch + 0.18);
  const spin = t > tRestart && t < tGreen ? (t - tRestart) * 540 : 0;
  const green = pop(t, tGreen, 240);
  const zoom = 1 + 0.06 * ez(t, tManage + 0.35, tManage + 0.8) - 0.06 * ez(t, tQuick - 0.2, tQuick + 0.3);
  const clients = ["Claude Desktop", "Claude Code", "Cursor", "VS Code"];
  return (
    <div style={{ position: "absolute", inset: 0, transform: `scale(${zoom})`, transformOrigin: "50% 40%" }}>
      <Win title="Roblox Studio" x={50} y={320} w={980} h={820}>
        {/* viewport + assistant panel */}
        <div style={{ position: "absolute", left: 0, top: 0, width: 360, bottom: 0, background: "linear-gradient(#7cc4ff, #bfe3ff 55%, #6c7380 55%)", opacity: 0.85 }} />
        <div style={{ position: "absolute", left: 360, top: 0, right: 0, bottom: 0, background: "#202226", borderLeft: "2px solid #34373e" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "26px 30px", fontFamily: SANS, fontSize: 38, fontWeight: 750, color: "#fff", background: t > at("Assistant") ? "#2a2d33" : undefined }}>
            Assistant
            <div style={{ display: "flex", gap: 8, padding: "16px 14px", borderRadius: 12, background: t > tDots ? "#3a3e46" : undefined }}>
              {[0, 1, 2].map((i) => <div key={i} style={{ width: 12, height: 12, borderRadius: 6, background: "#d6d9de" }} />)}
            </div>
          </div>
          {/* dropdown */}
          {menu > 0.01 && (
            <div style={{ position: "absolute", right: 24, top: 110, width: 440, borderRadius: 18, background: "#33363d", boxShadow: "0 30px 60px rgba(0,0,0,0.5)", transform: `scale(${lerp(0.6, 1, menu)})`, transformOrigin: "100% 0", opacity: Math.min(1, menu * 2), padding: 10, zIndex: 5 }}>
              {["New chat", "History", "Manage MCP Servers", "Settings"].map((m) => (
                <div key={m} style={{ padding: "20px 22px", borderRadius: 12, fontFamily: SANS, fontSize: 32, fontWeight: 600, color: "#fff", background: m.startsWith("Manage") && t > tManage - 0.1 ? BLUE : undefined }}>{m}</div>
              ))}
            </div>
          )}
          {/* MCP page */}
          {page > 0.01 && (
            <div style={{ position: "absolute", left: 0, right: 0, top: 110, padding: "0 28px", opacity: Math.min(1, page * 2), transform: `translateY(${(1 - page) * 60}px)` }}>
              <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 700, color: "#9aa0a8", margin: "10px 0 16px" }}>MCP Servers</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, padding: "24px 24px", borderRadius: 18, background: "#2c2f35", boxShadow: on1 > 0.5 && t < tTurn + 1 ? `0 0 0 5px ${LIME}` : undefined }}>
                <div style={{ fontFamily: SANS, fontSize: 31, fontWeight: 650, color: "#fff", lineHeight: 1.2 }}>Enable Studio as MCP server</div>
                <Toggle on={on1} />
              </div>
              {quick > 0.01 && (
                <div style={{ marginTop: 26, opacity: Math.min(1, quick * 2), transform: `translateY(${(1 - quick) * 40}px)` }}>
                  <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 700, color: "#9aa0a8", marginBottom: 12 }}>Quick connect</div>
                  {clients.map((c, i) => (
                    <div key={c} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 24px", borderRadius: 14, background: i === 0 && on2 > 0.5 ? "#2f3a2a" : undefined }}>
                      <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 600, color: i === 0 ? "#fff" : "#a3a8b0" }}>{c}</div>
                      <Toggle on={i === 0 ? on2 : 0} scale={0.8} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* connected */}
          {green > 0.01 && (
            <div style={{ position: "absolute", left: 28, right: 28, bottom: 30, display: "flex", alignItems: "center", gap: 20, padding: "22px 26px", borderRadius: 18, background: "#1f3a26", transform: `scale(${lerp(0.5, 1, green)})`, opacity: Math.min(1, green * 2) }}>
              <div style={{ width: 34, height: 34, borderRadius: 17, background: "#2fd16b", boxShadow: `0 0 0 ${8 + Math.sin(t * 8) * 4}px rgba(47,209,107,0.3)` }} />
              <div style={{ fontFamily: SANS, fontSize: 34, fontWeight: 750, color: "#c9f5d6" }}>1 client connected</div>
            </div>
          )}
        </div>
        {spin > 0 && (
          <div style={{ position: "absolute", left: 120, top: 280, width: 130, height: 130, borderRadius: 65, border: "14px solid rgba(255,255,255,0.35)", borderTopColor: "#fff", transform: `rotate(${spin}deg)` }} />
        )}
        <Illustration x={60} y={680} />
      </Win>
      <Cursor
        t={t}
        path={[
          [a + 0.3, 700, 1000],
          [at("Assistant"), 560, 380],
          [tDots, 905, 380, true],
          [tManage, 760, 610, true],
          [tTurn, 935, 560, true],
          [tSwitch, 925, 785, true],
          [tGreen, 760, 1060],
        ]}
      />
      <Ring t={t} at={tTurn} x={935} y={560} color={LIME} />
      <Ring t={t} at={tSwitch} x={925} y={785} color={LIME} />
      <Burst t={t} at={tGreen + 0.05} x={700} y={1060} n={24} />
    </div>
  );
}

const PROMPT = "Make a tower obby with 12 stages, spinning lava, checkpoints and a timer";
const CODE = [
  "local Stages = workspace:WaitForChild(\"Stages\")",
  "for i = 1, 12 do buildStage(i) end",
  "lava.Touched:Connect(onLava)",
  "Spinner:SetAttribute(\"Speed\", 2)",
  "checkpoint.Touched:Connect(save)",
  "timerLabel.Text = format(t)",
];

/** one isometric box: top, left and right faces, optional studs */
function IsoBox({ x, y, w, d, h, c, studs = 0, glow = 0 }: { x: number; y: number; w: number; d: number; h: number; c: string; studs?: number; glow?: number }) {
  // (x, y) = screen position of the top face's front corner
  const hw = w / 2;
  const hd = d / 2;
  const top = `${x},${y} ${x + hw},${y - hw * 0.5} ${x + hw - hd},${y - hw * 0.5 - hd * 0.5} ${x - hd},${y - hd * 0.5}`;
  const left = `${x - hd},${y - hd * 0.5} ${x},${y} ${x},${y + h} ${x - hd},${y + h - hd * 0.5}`;
  const right = `${x},${y} ${x + hw},${y - hw * 0.5} ${x + hw},${y - hw * 0.5 + h} ${x},${y + h}`;
  const cx = x + (hw - hd) / 2;
  const cy = y - (hw * 0.5 + hd * 0.5) / 2;
  return (
    <g>
      <polygon points={left} fill={c} style={{ filter: "brightness(0.72)" }} />
      <polygon points={right} fill={c} style={{ filter: "brightness(0.86)" }} />
      <polygon points={top} fill={c} />
      {glow > 0 && <polygon points={top} fill="#ffe14d" opacity={glow} />}
      {Array.from({ length: studs }, (_, i) => {
        const ox = (i % 2 ? 1 : -1) * w * 0.14;
        const oy = (i < 2 ? -1 : 1) * d * 0.07;
        return (
          <g key={i}>
            <ellipse cx={cx + ox} cy={cy + oy + 3} rx={w * 0.09} ry={w * 0.045} fill={c} style={{ filter: "brightness(0.75)" }} />
            <ellipse cx={cx + ox} cy={cy + oy} rx={w * 0.09} ry={w * 0.045} fill={c} style={{ filter: "brightness(1.12)" }} />
          </g>
        );
      })}
    </g>
  );
}

/** isometric tower obby: baseplate, white core, twelve platforms spiral up, lava ones glow and carry a spinning bar */
function Tower({ t, from, colors, lavaFix = 0, x0 = 540, y0 = 1030, scale = 1 }: { t: number; from: number; colors: string[]; lavaFix?: number; x0?: number; y0?: number; scale?: number }) {
  const N = 12;
  const R = 120;
  const STEP = 46;
  const base = sp(t, from, { damping: 16, stiffness: 180 });
  const core = ez(t, from + 0.1, from + 0.1 + N * 0.11, INOUT);
  const plats = Array.from({ length: N }, (_, i) => {
    const ang = i * 0.95 - 0.6;
    const px = Math.cos(ang) * R;
    const py = Math.sin(ang) * R * 0.5 - i * STEP;
    return { i, ang, px, py, behind: Math.sin(ang) < 0, lava: i % 3 === 2, k: sp(t, from + 0.2 + i * 0.11, { damping: 13, stiffness: 230 }) };
  });
  const plat = (p: (typeof plats)[number]) => {
    if (p.k <= 0.001) return null;
    const drop = (1 - Math.min(1, p.k)) * -260;
    const col = p.lava ? "#ff6a2b" : colors[p.i % colors.length];
    const glow = p.lava ? (0.25 + 0.2 * Math.sin(t * 7 + p.i)) * (1 - lavaFix) : 0;
    const a = t * 2.4 + p.i;
    return (
      <g key={p.i} opacity={Math.min(1, p.k * 3)} transform={`translate(${p.px} ${p.py + drop})`}>
        <IsoBox x={0} y={0} w={110} d={110} h={26} c={col} studs={p.lava ? 0 : 4} glow={glow} />
        {p.lava && (
          <line x1={Math.cos(a) * 48} y1={-34 + Math.sin(a) * 24} x2={-Math.cos(a) * 48} y2={-34 - Math.sin(a) * 24} stroke="#d1252f" strokeWidth={9} strokeLinecap="round" />
        )}
      </g>
    );
  };
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
      <g transform={`translate(${x0} ${y0}) scale(${scale})`}>
        <g opacity={Math.min(1, base * 2)} transform={`scale(${lerp(0.6, 1, base)})`}>
          <IsoBox x={0} y={90} w={420} d={420} h={34} c="#56b84a" />
          {Array.from({ length: 7 }, (_, i) => (
            <line key={i} x1={-105 + i * 30} y1={90 - 52.5 - i * 15 + 105} x2={105 + i * 30 - 210 + 210} y2={90 - 105 - i * 15 + 52.5} stroke="#ffffff" strokeOpacity={0.12} strokeWidth={2} />
          ))}
        </g>
        {plats.filter((p) => p.behind).map(plat)}
        <g transform={`translate(0 ${70})`}>
          <rect x={-34} y={-N * STEP * core - 10} width={68} height={N * STEP * core + 10} rx={10} fill="#e9ecf1" />
          <rect x={0} y={-N * STEP * core - 10} width={34} height={N * STEP * core + 10} fill="#cfd4dc" />
        </g>
        {plats.filter((p) => !p.behind).map(plat)}
      </g>
    </svg>
  );
}

function Step4({ t }: { t: number }) {
  const a = STEPS[3];
  const tType = at("Make");
  const tEnd = endOf("timer");
  const typedText = typed(PROMPT, t, tType, tEnd);
  const send = t > tEnd + 0.08;
  const box = pop(t, a + 0.1, 220);
  const tWrite = at("writes");
  const tBuild = at("builds");
  const code = pop(t, tWrite - 0.1, 220) * (1 - ez(t, tBuild - 0.05, tBuild + 0.15));
  return (
    <>
      <div style={{ position: "absolute", left: 60, right: 60, top: 330, borderRadius: 30, background: "#fff", boxShadow: "0 40px 90px rgba(15,20,40,0.2), inset 0 0 0 3px #e7e9ee", padding: "30px 34px", transform: `scale(${lerp(0.7, 1, box)}) translateY(${send ? -ez(t, tEnd + 0.08, tEnd + 0.4) * 10 : 0}px)`, opacity: Math.min(1, box * 2), zIndex: 20 }}>
        <div style={{ fontFamily: SANS, fontSize: 28, fontWeight: 700, color: GREY, marginBottom: 12 }}>Ask Claude</div>
        <div style={{ ...type(50), fontWeight: 650, letterSpacing: "-0.03em", lineHeight: 1.22, minHeight: 124 }}>
          {typedText}
          {!send && caret(t) && <span style={{ color: BLUE }}>|</span>}
        </div>
        <div style={{ position: "absolute", right: 26, bottom: 24, width: 84, height: 84, borderRadius: 22, background: send ? LIME : INK, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${t > tEnd && t < tEnd + 0.2 ? 0.85 : 1})` }}>
          <svg width={44} height={44} viewBox="0 0 24 24"><path d="M12 19 V5 M5 12 L12 5 L19 12" stroke={send ? LIME_INK : "#fff"} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      </div>
      {code > 0.01 && (
        <div style={{ position: "absolute", left: 90, right: 90, top: 640, borderRadius: 26, background: "#17181c", padding: "26px 30px", opacity: Math.min(1, code * 2), transform: `translateY(${(1 - code) * 80}px)` }}>
          {CODE.map((ln, i) => {
            const k = ez(t, tWrite + i * 0.1, tWrite + i * 0.1 + 0.2);
            return <div key={i} style={{ fontFamily: MONO, fontSize: 30, lineHeight: 1.55, color: i % 2 ? "#9fd3ff" : "#c6f59a", opacity: k, transform: `translateX(${(1 - k) * 30}px)`, whiteSpace: "nowrap", overflow: "hidden" }}>{ln}</div>;
          })}
        </div>
      )}
      {t > tBuild - 0.1 && <Tower t={t} from={tBuild} colors={["#8a95a8", "#a3adbf", "#7d889b"]} />}
      {t > tBuild && <Illustration x={800} y={1080} />}
    </>
  );
}

function Step5({ t }: { t: number }) {
  const tPlay = at("Play", 1);
  const tErr = at("errors");
  const tTell = at("Just", 2);
  const tFix = at("fixes");
  const fixed = ez(t, tFix, tFix + 0.3);
  const play = pop(t, STEPS[4] + 0.1, 240);
  const pressed = t > tPlay - 0.05 && t < tPlay + 0.15;
  const runner = t > tPlay ? ez(t, tPlay, tPlay + 2.2, INOUT) : 0;
  const lines: [string, string, number][] = [
    ["Player joined", "#9ea3ab", tPlay + 0.2],
    ["Walking to stage 3…", "#9ea3ab", at("walks")],
    ["Lava touched — no damage", RED, tErr],
  ];
  const msg = typed("The lava doesn't kill you. Fix it.", t, tTell, tTell + 0.9);
  return (
    <>
      <Tower t={t} from={STEPS[4] - 0.7} colors={["#8a95a8", "#a3adbf", "#7d889b"]} lavaFix={0} />
      {/* runner */}
      {runner > 0 && (
        <div style={{ position: "absolute", left: lerp(380, 640, runner), top: lerp(980, 640, runner) - Math.abs(Math.sin(t * 14)) * 18, width: 44, height: 80, zIndex: 25 }}>
          <div style={{ width: 44, height: 40, borderRadius: 8, background: "#ffcf3f" }} />
          <div style={{ width: 44, height: 40, borderRadius: 6, background: BLUE, marginTop: 2 }} />
        </div>
      )}
      <div style={{ position: "absolute", left: 70, top: 330, display: "flex", alignItems: "center", gap: 18, padding: "18px 34px 24px", borderRadius: 20, background: pressed ? "#1fa856" : "#2fd16b", boxShadow: `inset 0 -${pressed ? 3 : 10}px 0 #1a8a46`, transform: `scale(${lerp(0.5, 1, play)}) translateY(${pressed ? 6 : 0}px)`, ...type(56, "#fff"), letterSpacing: "-0.02em", zIndex: 30 }}>
        <svg width={44} height={44} viewBox="0 0 24 24"><path d="M6 4 L20 12 L6 20 Z" fill="#fff" /></svg> Play
      </div>
      <div style={{ position: "absolute", right: 60, top: 330, width: 560, borderRadius: 24, background: "#17181c", padding: "22px 26px", zIndex: 30, boxShadow: "0 30px 70px rgba(15,20,40,0.3)" }}>
        <div style={{ fontFamily: SANS, fontSize: 26, fontWeight: 700, color: "#7d838c", marginBottom: 8 }}>Output</div>
        {lines.map(([s, c, a2], i) => {
          if (t < a2) return null;
          const isErr = c === RED;
          return (
            <div key={i} style={{ fontFamily: MONO, fontSize: 26, lineHeight: 1.5, color: isErr ? (fixed > 0.5 ? "#7cf0a2" : RED) : c, opacity: ez(t, a2, a2 + 0.15), display: "flex", gap: 10, alignItems: "center" }}>
              {isErr && fixed > 0.5 ? <><Check size={30} /> Lava kills on touch</> : s}
            </div>
          );
        })}
      </div>
      {t > tTell - 0.1 && (
        <div style={{ position: "absolute", left: 90, right: 90, top: 1040, borderRadius: 26, background: "#fff", boxShadow: "0 30px 70px rgba(15,20,40,0.18), inset 0 0 0 3px #e7e9ee", padding: "22px 28px", ...type(42), fontWeight: 650, letterSpacing: "-0.02em", opacity: ez(t, tTell - 0.1, tTell + 0.1) * (1 - ez(t, tFix + 0.8, tFix + 1.1)), zIndex: 31 }}>
          {msg}
        </div>
      )}
      <Ring t={t} at={tPlay} x={220} y={380} color={LIME} />
      <Burst t={t} at={tFix + 0.1} x={800} y={470} n={18} />
      <Illustration x={70} y={1120} />
    </>
  );
}

function Step6({ t }: { t: number }) {
  const chips: [string, number, string[]][] = [
    ["Music", at("Music"), ["#8a95a8", "#a3adbf", "#7d889b"]],
    ["Colors", at("colors"), ["#59b7ff", "#ffcf3f", "#a66bff", "#2fd16b"]],
    ["Leaderboard", at("leaderboard"), ["#59b7ff", "#ffcf3f", "#a66bff", "#2fd16b"]],
  ];
  const cur = chips.reduce((k, c, i) => (t >= c[1] ? i : k), 0);
  const tPlay = at("Play", 2);
  const tGame = at("game", 3);
  const lb = pop(t, at("leaderboard"));
  const pressed = t > tPlay - 0.05 && t < tPlay + 0.15;
  const music = t > at("Music") ? 1 : 0;
  return (
    <>
      <Tower t={t} from={STEPS[5] - 0.6} colors={chips[cur][2]} />
      <div style={{ position: "absolute", left: 70, top: 330, display: "flex", flexDirection: "column", gap: 18, zIndex: 30 }}>
        {chips.map(([c, a2], i) => {
          const k = pop(t, a2, 300);
          return (
            <div key={c} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 26px 20px", borderRadius: 18, background: "#fff", boxShadow: "inset 0 -7px 0 #e1e4ea, 0 20px 44px rgba(15,20,40,0.14)", transform: `scale(${lerp(0, 1, k)}) rotate(${lerp(-12, i % 2 ? 2 : -2, k)}deg)`, ...type(48), letterSpacing: "-0.02em" }}>
              <Check size={42} /> {c}
            </div>
          );
        })}
      </div>
      {/* music notes */}
      {music > 0 &&
        [0, 1, 2].map((i) => {
          const k = ((t - at("Music")) * 0.6 + i / 3) % 1;
          return <div key={i} style={{ position: "absolute", left: 640 + i * 90, top: 900 - k * 400, ...type(70, BLUE), opacity: (1 - k) * 0.9, transform: `rotate(${Math.sin(t * 3 + i) * 15}deg)` }}>♪</div>;
        })}
      {lb > 0.01 && (
        <div style={{ position: "absolute", right: 60, top: 330, width: 380, borderRadius: 22, background: "#17181c", padding: "18px 22px", transform: `scale(${lerp(0.4, 1, lb)})`, transformOrigin: "100% 0", zIndex: 30 }}>
          <div style={{ fontFamily: SANS, fontSize: 26, fontWeight: 750, color: "#ffcf3f", marginBottom: 6 }}>Best time</div>
          {["1  Player1  1:42", "2  Player2  1:58", "3  Player3  2:10"].map((r) => (
            <div key={r} style={{ fontFamily: MONO, fontSize: 26, color: "#dfe2e7", lineHeight: 1.5, whiteSpace: "pre" }}>{r}</div>
          ))}
        </div>
      )}
      {t > tPlay - 0.4 && (
        <div style={{ position: "absolute", left: 340, top: 560, padding: "20px 44px 28px", borderRadius: 24, background: pressed ? "#1fa856" : "#2fd16b", boxShadow: `inset 0 -${pressed ? 3 : 12}px 0 #1a8a46, 0 30px 60px rgba(30,160,80,0.35)`, transform: `scale(${lerp(0.4, 1, pop(t, tPlay - 0.4))}) translateY(${pressed ? 8 : 0}px)`, ...type(80, "#fff"), letterSpacing: "-0.02em", display: "flex", gap: 20, alignItems: "center", zIndex: 32 }}>
          <svg width={64} height={64} viewBox="0 0 24 24"><path d="M6 4 L20 12 L6 20 Z" fill="#fff" /></svg> Play
        </div>
      )}
      <Burst t={t} at={tGame} x={540} y={640} n={34} />
      <Illustration x={800} y={1080} />
    </>
  );
}

/** The Risebrick mark (owner's logo, 1080 grid): rising arrow of green blocks beside an R of studded bricks, built block by block from `from`. */
function RLogo({ t, from, size }: { t: number; from: number; size: number }) {
  const bg = sp(t, from, { damping: 13, stiffness: 220 });
  if (bg <= 0.001) return null;
  const shaft = [790, 707, 624, 541, 458];
  const head = sp(t, from + 0.42, { damping: 9, stiffness: 300 });
  const bricks: [number, number, number, number[]][] = [[502, 458, 206, [513, 585, 657]], [646, 541, 134, [729]], [502, 624, 206, [513, 585]], [574, 707, 134, []], [646, 790, 134, [729]]];
  return (
    <svg width={size} height={size} viewBox="0 0 1080 1080" style={{ overflow: "visible", transform: `scale(${lerp(0.3, 1, bg)}) rotate(${lerp(-20, 0, Math.min(1, bg))}deg)`, filter: "drop-shadow(0 30px 40px rgba(15,20,40,0.3))" }}>
      <defs>
        <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c4ff78" /><stop offset="1" stopColor="#8fe03c" /></linearGradient>
        <linearGradient id="rw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#dcdfe5" /></linearGradient>
      </defs>
      <rect x="0" y="0" width="1080" height="1080" rx="230" fill="#0b0c10" />
      {shaft.map((y, i) => {
        const k = sp(t, from + 0.1 + i * 0.05, { damping: 12, stiffness: 260 });
        return (
          <g key={y} opacity={Math.min(1, k * 3)} transform={`translate(0 ${(1 - Math.min(1, k)) * 160})`}>
            <rect x="358" y={y} width="134" height="80" rx="16" fill="#478f16" />
            <rect x="358" y={y} width="134" height="68" rx="16" fill="url(#rg)" />
            <rect x="368" y={y + 6} width="114" height="6" rx="3" fill="#e4ffc2" opacity="0.6" />
          </g>
        );
      })}
      <g opacity={Math.min(1, head * 3)} transform={`translate(0 ${(1 - Math.min(1, head)) * 260})`}>
        <rect x="358" y="380" width="134" height="76" rx="16" fill="#478f16" />
        <rect x="358" y="380" width="134" height="64" rx="16" fill="url(#rg)" />
        <path d="M425 222 Q425 200 440 216 L555 356 Q568 378 540 388 L310 388 Q282 378 295 356 L410 216 Q425 200 425 222 Z" fill="#478f16" />
        <path d="M425 210 Q425 196 438 208 L553 350 Q566 370 540 372 L310 372 Q284 370 297 350 L412 208 Q425 196 425 210 Z" fill="url(#rg)" />
      </g>
      {bricks.map(([x, y, w, studs], i) => {
        const k = sp(t, from + 0.55 + i * 0.08, { damping: 11, stiffness: 260 });
        return (
          <g key={i} opacity={Math.min(1, k * 3)} transform={`translate(0 ${(1 - Math.min(1, k)) * -220})`}>
            {studs.map((sx) => (
              <g key={sx}>
                <rect x={sx} y={y - 22} width="40" height="24" rx="6" fill="#8a909a" />
                <rect x={sx} y={y - 22} width="40" height="16" rx="6" fill="#ffffff" />
              </g>
            ))}
            <rect x={x} y={y} width={w} height="82" rx="16" fill="#8a909a" />
            <rect x={x} y={y} width={w} height="70" rx="16" fill="url(#rw)" />
          </g>
        );
      })}
    </svg>
  );
}

function ToolCta({ t }: { t: number }) {
  const a = T_TOOL;
  const plus = pop(t, at("Claude", 4) + 0.25, 260);
  const plug = ez(t, at("Claude", 4) - 0.1, at("Claude", 4) + 0.35, INOUT);
  const soon = pop(t, at("Not"), 300);
  const box = pop(t, at("Comment", 1) - 0.1, 240);
  const typedText = typed("tool", t, at("tool") - 0.05, at("tool") + 0.3);
  const sent = t > endOf("tool") + 0.05;
  const posted = pop(t, endOf("tool") + 0.1, 260);
  const dm = pop(t, at("waitlist"), 220);
  void a;
  return (
    <>
      {/* Claude + Risebrick */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 300, height: 380 }}>
        <div style={{ position: "absolute", left: lerp(540 - 170, 650, plug), top: 20, transform: `scale(${lerp(1.15, 1, plug)})` }}>
          <RLogo t={t} from={at("Risebrick") - 0.1} size={340} />
        </div>
        {plug > 0.01 && (
          <div style={{ position: "absolute", left: lerp(-360, 90, plug), top: 20, width: 340, height: 340, borderRadius: 80, background: "#f2efe8", boxShadow: "0 40px 90px rgba(15,20,40,0.22), inset 0 -16px 0 #e1dccf", display: "flex", alignItems: "center", justifyContent: "center", transform: `rotate(${lerp(-25, 0, plug)}deg)` }}>
            <svg width={210} height={210} viewBox="0 0 100 100" style={{ transform: `rotate(${t * 40}deg)` }}>{Array.from({ length: 10 }, (_, i) => <rect key={i} x="46" y="8" width="8" height="40" rx="4" fill="#d9774e" transform={`rotate(${i * 36} 50 50)`} />)}</svg>
          </div>
        )}
        {plus > 0.01 && (
          <div style={{ position: "absolute", left: 540 - 70, top: 120, width: 140, height: 140, borderRadius: 34, background: LIME, boxShadow: "inset 0 -10px 0 #5fae1f, 0 20px 40px rgba(60,120,20,0.3)", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${lerp(0, 1, plus)}) rotate(${lerp(-180, 0, Math.min(1, plus))}deg)`, zIndex: 3 }}>
            <svg width={80} height={80} viewBox="0 0 24 24"><path d="M12 4 V20 M4 12 H20" stroke={LIME_INK} strokeWidth="4" strokeLinecap="round" /></svg>
          </div>
        )}
        {soon > 0.01 && (
          <div style={{ position: "absolute", left: 0, right: 0, top: 380, display: "flex", justifyContent: "center", zIndex: 5 }}>
            <div style={{ transform: `scale(${lerp(2.2, 1, soon)}) rotate(-4deg)`, opacity: Math.min(1, soon * 2.5), border: `7px solid ${RED}`, borderRadius: 16, padding: "4px 22px", ...type(54, RED), letterSpacing: "-0.02em", background: "rgba(255,255,255,0.92)" }}>NOT OUT YET</div>
          </div>
        )}
      </div>
      <Burst t={t} at={at("Claude", 4) + 0.3} x={540} y={490} n={26} />
      <Ring t={t} at={at("Claude", 4) + 0.3} x={540} y={490} color={LIME} size={320} />
      {/* comment box */}
      {box > 0.01 && (
        <div style={{ position: "absolute", left: 70, right: 70, top: 810, borderRadius: 30, background: "#fff", boxShadow: "0 40px 90px rgba(15,20,40,0.18), inset 0 0 0 3px #e7e9ee", padding: "24px 30px", transform: `translateY(${(1 - box) * 120}px)`, opacity: Math.min(1, box * 2) }}>
          {posted > 0.01 && (
            <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 18, transform: `scale(${lerp(0.6, 1, posted)})`, transformOrigin: "0 50%" }}>
              <div style={{ width: 64, height: 64, borderRadius: 32, background: "#dfe2e7" }} />
              <div style={{ ...type(56), letterSpacing: "-0.03em" }}>tool</div>
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "18px 24px", borderRadius: 22, background: "#f1f2f5" }}>
            <div style={{ ...type(46, sent || !typedText ? "#a7acb4" : INK), fontWeight: 650, letterSpacing: "-0.02em", flex: 1 }}>
              {sent ? "Add comment…" : typedText || "Add comment…"}
              {!sent && typedText && caret(t) && <span style={{ color: BLUE }}>|</span>}
            </div>
            <div style={{ width: 68, height: 68, borderRadius: 20, background: typedText && !sent ? "#ff2d55" : "#d5d8de", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width={36} height={36} viewBox="0 0 24 24"><path d="M12 19 V5 M5 12 L12 5 L19 12" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
          </div>
        </div>
      )}
      {dm > 0.01 && (
        <div style={{ position: "absolute", left: 70, right: 70, top: 1075, display: "flex", alignItems: "center", gap: 22, padding: "22px 28px", borderRadius: 30, background: INK, boxShadow: "0 40px 90px rgba(15,20,40,0.35)", transform: `translateY(${(1 - dm) * -120}px) scale(${lerp(0.8, 1, dm)})`, opacity: Math.min(1, dm * 2), zIndex: 60 }}>
          <div style={{ width: 84, height: 84, borderRadius: 22, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}><LogoMark size={58} /></div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: SANS, fontSize: 28, fontWeight: 700, color: "#9aa0a8" }}>New message</div>
            <div style={{ ...type(44, "#fff"), letterSpacing: "-0.02em", marginTop: 4 }}>Your <span style={{ color: LIME }}>waitlist</span> link</div>
          </div>
        </div>
      )}
      <Ring t={t} at={endOf("tool") + 0.1} x={190} y={870} color={LIME} />
    </>
  );
}

function Cta({ t }: { t: number }) {
  const a = T_CTA;
  const k = pop(t, a, 220);
  const dots = Math.floor((t - a) * 4) % 4;
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: 380, transform: `scale(${lerp(0.5, 1, k)})`, opacity: Math.min(1, k * 2) }}>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 30 }}>
        <svg width={200} height={190} viewBox="0 0 24 23">
          <path d="M3 3 H21 V16 H11 L6 20.5 V16 H3 Z" fill="#fff" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          {[0, 1, 2].map((i) => <circle key={i} cx={8 + i * 4} cy={9.5} r={1.3} fill={i < dots ? INK : "#c4c8cf"} />)}
        </svg>
      </div>
      <div style={{ ...type(96), textAlign: "center", lineHeight: 1.02 }}>
        What should I <span style={{ background: LIME, color: LIME_INK, padding: "0 18px 10px", borderRadius: 16 }}>build next?</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- mascot */

const PRESET = PRESETS.presets as Record<string, { cx: number; foot: number; h: number }>;
const LAYOUT: [number, string][] = [[0, "hero"], [STEPS[0] - 0.15, "corner"], [T_CTA - 0.15, "hero"]];

function Mascot({ t }: { t: number }) {
  const k = LAYOUT.reduce((last, l, j) => (t >= l[0] ? j : last), 0);
  const cur = PRESET[LAYOUT[k][1]];
  const prev = PRESET[LAYOUT[Math.max(0, k - 1)][1]];
  const u = k === 0 ? 1 : sp(t, LAYOUT[k][0], { damping: 16, stiffness: 120 });
  const h = lerp(prev.h, cur.h, u);
  const cx = lerp(prev.cx, cur.cx, u);
  const foot = lerp(prev.foot, cur.foot, u);
  const w = h * PRESETS.aspect;
  const fr = Math.min(3684, Math.max(1, Math.round(t * 60) + 1));
  // in the hook and the product part he stands lower so the title stays clear
  const drop = LAYOUT[k][1] === "hero" ? 140 : 0;
  return <Img src={staticFile(`mascot/guide60/m_${String(fr).padStart(4, "0")}.png`)} style={{ position: "absolute", left: cx - PRESETS.bodyX * w, top: foot - PRESETS.hemY * h + drop, width: w, height: h, zIndex: 55 }} />;
}

/* ---------------------------------------------------------- camera + sound */

function camera(t: number) {
  const punches = [...STEPS, at("AI"), at("Dont"), at("Green"), at("builds"), at("fixes"), at("game", 3), at("Risebrick"), T_CTA];
  let s = 1;
  for (const p of punches) {
    if (t < p - 0.1) continue;
    const k = t - p + 0.1;
    s += 0.028 * (k / 0.12) * Math.exp(1 - k / 0.12) * (k < 1.2 ? 1 : 0);
  }
  s += 0.012 * Math.sin(t * 0.5);
  return { s, x: 0, y: 0 };
}

function Sound() {
  const key = (a: number, b: number) => Array.from({ length: Math.floor((b - a) / 0.085) }, (_, i) => ({ at: a + i * 0.085, file: `key-${(i % 4) + 1}`, volume: 0.22 }));
  const fx = [
    { at: 0, file: "whoosh", volume: 0.4 },
    { at: at("AI") - 0.03, file: "impact", volume: 0.5 },
    { at: at("Save") - 0.05, file: "click", volume: 0.7 },
    { at: at("Save") - 0.03, file: "impact", volume: 0.3 },
    { at: at("this") + 0.05, file: "click", volume: 0.7 },
    { at: at("this") + 0.07, file: "impact", volume: 0.3 },
    { at: at("Bro") - 0.1, file: "whoosh", volume: 0.3 },
    { at: at("Dont"), file: "impact", volume: 0.42 },
    ...STEPS.flatMap((s) => [{ at: s - 0.08, file: "whoosh", volume: 0.45 }, { at: s, file: "impact", volume: 0.3 }]),
    { at: at("free"), file: "click", volume: 0.4 },
    { at: at("Baseplate"), file: "click", volume: 0.6 },
    { at: at("computer") + 0.25, file: "impact", volume: 0.35 },
    { at: at("dots") - 0.05, file: "click", volume: 0.6 },
    { at: at("Manage"), file: "click", volume: 0.6 },
    { at: at("turn") + 0.35, file: "click", volume: 0.6 },
    { at: at("switch") + 0.3, file: "click", volume: 0.6 },
    { at: at("restart"), file: "riser", volume: 0.25 },
    { at: at("Green"), file: "impact", volume: 0.45 },
    ...key(at("Make"), endOf("timer")),
    { at: endOf("timer") + 0.08, file: "click", volume: 0.6 },
    ...Array.from({ length: 6 }, (_, i) => ({ at: at("writes") + i * 0.1, file: "tick", volume: 0.18 })),
    ...Array.from({ length: 12 }, (_, i) => ({ at: at("builds") + 0.15 + i * 0.12, file: "tick", volume: 0.22 })),
    { at: at("Play", 1), file: "click", volume: 0.7 },
    { at: at("errors"), file: "impact", volume: 0.4 },
    ...key(at("Just", 2), at("Just", 2) + 0.9),
    { at: at("fixes"), file: "impact", volume: 0.45 },
    { at: at("Music"), file: "click", volume: 0.4 },
    { at: at("colors"), file: "click", volume: 0.4 },
    { at: at("leaderboard"), file: "click", volume: 0.4 },
    { at: at("Play", 2), file: "click", volume: 0.7 },
    { at: at("game", 3), file: "impact", volume: 0.5 },
    { at: T_TOOL - 0.08, file: "whoosh", volume: 0.4 },
    ...key(at("tool") - 0.05, at("tool") + 0.3),
    { at: endOf("tool") + 0.05, file: "click", volume: 0.6 },
    { at: at("Risebrick"), file: "whoosh", volume: 0.35 },
    ...Array.from({ length: 6 }, (_, i) => ({ at: at("Risebrick") + 0.45 + i * 0.07, file: "tick", volume: 0.3 })),
    { at: at("Claude", 4) + 0.25, file: "impact", volume: 0.4 },
    { at: at("Not"), file: "impact", volume: 0.4 },
    { at: at("waitlist") - 0.05, file: "click", volume: 0.5 },
    { at: T_CTA - 0.08, file: "whoosh", volume: 0.4 },
    { at: GUIDE_END - 0.4, file: "whoosh-long", volume: 0.3 },
  ];
  return (
    <>
      <Audio src={staticFile("voiceover/guide.mp3")} />
      {fx.map((s, k) => (
        <Sequence key={k} from={Math.max(0, f(s.at))} durationInFrames={f(2.4)} layout="none">
          <Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} />
        </Sequence>
      ))}
    </>
  );
}

/* ---------------------------------------------------------- main */

export function Guide({ hideMascot = false }: { hideMascot?: boolean }) {
  const t = useCurrentFrame() / FPS;
  const cam = camera(t);
  const corner = t >= STEPS[0] - 0.15 && t < T_CTA - 0.15;
  const scenes = [Hook, Step1, Step2, Step3, Step4, ToolCta, Step5, Step6, Cta];
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.s})` }}>
        {scenes.map((S, i) => (
          <Stage key={i} t={t} a={CUTS[i]} b={CUTS[i + 1]}>
            <S t={t} />
          </Stage>
        ))}
        {STEPS.map((s, i) => <StepSlam key={i} t={t} n={i + 1} a={s} />)}
        {!hideMascot && <Mascot t={t} />}
        <Captions t={t} mascotCorner={corner} />
        <Skeptic t={t} from="Bro" y={940} />
        <Skeptic t={t} from="Wait" y={760} />
      </AbsoluteFill>
      <Progress t={t} />
      <Sound />
    </AbsoluteFill>
  );
}
