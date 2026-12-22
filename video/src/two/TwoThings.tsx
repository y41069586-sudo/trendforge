/**
 * "You only need two things" (9:16, 60 fps, 40 s): Claude is the brain, Risebrick the
 * builder. Same format as the how-to shorts (white wavy grid, step bar, number bricks, slab
 * captions, mascot), new motion graphics: the 3D Claude tile and the brick-built Risebrick R
 * travel through every scene instead of being cut.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, random, staticFile, useCurrentFrame } from "remotion";
import { BG, Pointer, Scene, WavyGrid, caret, typed } from "../short/kit";
import {
  AMBER, CLAY, CLAY_D, CREAM, Captions, ClaudeTile, EXPO, INK, LIME, LIME_D, Label, Mascot, NumberBrick, Pieces, RBrick, Shock,
  StepBar, Stretch, UI, VO, WORDS, at, ez, lerp, pulse, sp, tip, wide,
} from "./kit";
import MOON from "./moon.json";

export const TWO_DURATION = 2400;
const pad = (n: number) => String(n).padStart(4, "0");

/* chapter starts */
const T1 = at("Number") - 0.12; // number one
const TC = at("Claude"); // clay world opens
const T2 = at("Number", 2) - 0.12; // number two
const T3 = at("Its") - 0.18; // plug
const T4 = at("Open") - 0.2; // settings
const T5 = at("Done") - 0.12;
const T6 = at("Then") - 0.12; // one sentence
const T7 = 23.62; // build
const T8 = at("One", 3) - 0.14; // catch
const T9 = at("So", 2) - 0.14; // waitlist
const T10 = at("Oh") - 0.12; // comment

const px = (n: number) => `${n.toFixed(1)}px`;
const T3D = (x: number, y: number, s = 1, r = 0) => `translate3d(${px(x)}, ${px(y)}, 0) scale(${s.toFixed(4)}) rotate(${r.toFixed(2)}deg)`;

/* ------------------------------------------------------------ travelling 3D tiles */

type Stop = [number, number, number, number]; // time, x, y, size
/** follows its stops with springs, on a slight arc */
function travel(t: number, stops: Stop[], cfg = { damping: 17, stiffness: 120 }) {
  let [, x, y, s] = stops[0];
  let bend = 0;
  for (let i = 1; i < stops.length; i++) {
    const [a, bx, by, bs] = stops[i];
    if (t < a) break;
    const p = sp(t, a, cfg);
    const m = Math.min(1, p);
    bend = Math.sin(m * Math.PI) * Math.min(120, Math.hypot(bx - x, by - y) * 0.25);
    x = lerp(x, bx, p);
    y = lerp(y, by, p);
    s = lerp(s, bs, p);
  }
  return { x, y: y - bend, s };
}
function claudeAt(t: number) {
  const head = settingsPoint(T4 + 0.5, 72, 50);
  return travel(t, [
    [TC, 540, 770, 620],
    [at("Download") - 0.1, 540, 650, 500],
    [T2 - 0.02, -260, 560, 300],
    [T3 + 0.02, 265, 720, 500],
    [T4 + 0.02, head.x, head.y, 120],
    [T5 + 0.02, 540, -300, 300],
    [at("Now") - 0.1, 540, 790, 600],
    [T6 + 0.02, 160, 985, 150],
    [T7 + 0.02, 140, 385, 170],
  ]);
}
const brickAt = (t: number) =>
  travel(t, [
    [T2, 540, 760, 860],
    [T3 + 0.02, 850, 700, 540],
    [T4 + 0.02, 1300, 420, 380],
    [at("Risebrick", 2) - 0.2, 418, 626, 190],
    [T5 + 0.02, -300, 600, 200],
    [T6 + 0.1, 290, 985, 165],
    [T7 + 0.02, 1300, 300, 200],
    [at("Risebrick", 3) - 0.16, 140, 380, 190],
    [T8 + 0.05, 140, -300, 190],
    [at("Risebrick", 4) - 0.2, 540, 740, 820],
    [at("isnt") - 0.08, 540, -520, 500],
  ]);

function Tiles({ t }: { t: number }) {
  const c = claudeAt(t);
  const b = brickAt(t);
  const inn = sp(t, TC - 0.02, { damping: 12, stiffness: 120 });
  const kc = 1 + 0.06 * pulse(t, at("brain"), 0.14) + 0.07 * pulse(t, at("log"), 0.1) + 0.12 * pulse(t, TPLUG, 0.09);
  const kb = 1 + 0.08 * pulse(t, LAND, 0.1) + 0.06 * pulse(t, at("builder"), 0.1) + 0.06 * pulse(t, TPLUG, 0.09) + 0.2 * pulse(t, at("Risebrick", 2) + 0.05, 0.1);
  const goC = ez(t, at("Risebrick", 3) - 0.12, at("Risebrick", 3) + 0.22, EXPO);
  const bob = 9 * Math.sin(t * 2.2);
  const shadow = "drop-shadow(0 34px 26px rgba(30,40,60,0.22))";
  const handsOn = t > at("Now") - 0.1 && t < T6 + 0.05;
  return (
    <>
      {t > TC - 0.02 && !handsOn && goC < 1 && <ClaudeTile t={t} x={c.x} y={c.y + bob * Math.min(1, c.s / 400)} size={c.s * inn * kc * (1 - goC)} style={{ transform: `rotate(${((1 - inn) * 80 - goC * 60).toFixed(1)}deg)`, filter: shadow }} />}
      {t < T9 + 0.2 && <RBrick t={t} start={at("Risebrick") - 0.62} x={b.x} y={b.y + bob * Math.min(1, b.s / 400)} size={b.s * kb} style={{ filter: t > T8 ? `grayscale(${ez(t, at("isnt") - 0.35, at("isnt") - 0.1).toFixed(2)}) ${shadow}` : shadow }} />}
    </>
  );
}

/* ------------------------------------------------------------ 1 hook */

function Bookmark({ size, fill, style }: { size: number; fill: number; style?: React.CSSProperties }) {
  const d = "M16 6h68a8 8 0 0 1 8 8v110L50 96 8 124V14a8 8 0 0 1 8-8z";
  return (
    <svg width={size} height={size * 1.3} viewBox="0 0 100 130" style={{ position: "absolute", overflow: "visible", ...style }}>
      <defs>
        <clipPath id="bk"><path d={d} /></clipPath>
      </defs>
      <path d={d} transform="translate(0 7)" fill={LIME_D} opacity={fill} />
      <path d={d} fill="#ffffff" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <g clipPath="url(#bk)">
        <rect x={0} y={130 - 130 * fill} width={100} height={130} fill={LIME} />
      </g>
    </svg>
  );
}

function MysteryTile({ x, y, s, c, edge, r }: { x: number; y: number; s: number; c: string; edge: string; r: number }) {
  return (
    <div style={{ position: "absolute", left: x - 105, top: y - 105, width: 210, height: 210, transform: `scale(${s}) rotate(${r}deg)`, borderRadius: 46, background: c, boxShadow: `inset 0 6px 0 rgba(255,255,255,0.35), 0 18px 0 ${edge}, 0 46px 50px rgba(30,40,60,0.22)`, display: "flex", alignItems: "center", justifyContent: "center", ...wide(150, 110, 900, INK) }}>?</div>
  );
}

/** popular Roblox games on a big wheel behind the mascot; on "two" they are sucked into the two tiles on his palms */
const GAMES = 8;
const T_PULL = at("two") - 0.12;
function GameWheel({ t }: { t: number }) {
  if (t > at("things") + 0.35) return null;
  // speed ramp: bursts out spinning, settles, almost freezes before "two", then a vortex
  const pull = Math.max(0, t - T_PULL);
  const calm = Math.max(0, t - (T_PULL - 0.32));
  const turn = 2.4 * (1 - Math.exp(-(t + 0.12) * 3.2)) + t * 0.8 - calm * 0.65 + pull * pull * 14;
  const out = sp(t, -0.2, { damping: 11, stiffness: 120 }) * (1 + 0.07 * pulse(t, at("Save"), 0.1) + 0.07 * pulse(t, at("this"), 0.1) + 0.12 * pulse(t, at("only"), 0.16));
  return (
    <>
      {Array.from({ length: GAMES }, (_, i) => {
        const g = (i / GAMES) * Math.PI * 2 + turn;
        const a = T_PULL + 0.1 + ((i * 5) % GAMES) * 0.026;
        const q = ez(t, a, a + 0.34, Easing.bezier(0.6, 0, 0.9, 0.45));
        const to = tip(t, i % 2 ? "palmR" : "palmL");
        const x = lerp(540 + Math.sin(g) * 420 * out, to.x, q);
        const y = lerp(1490 - Math.cos(g) * 440 * out, to.y - 150, q);
        const s = lerp((1.02 + 0.1 * Math.cos(g)) * Math.max(0.2, Math.min(1.15, out)), 0.04, q);
        const w = 344;
        const h = 194;
        return (
          <div key={i} style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, zIndex: i, transform: `perspective(1200px) scale(${s.toFixed(4)}) rotateY(${(Math.sin(g) * 24).toFixed(2)}deg) rotate(${(9 * Math.sin(g) + q * 160).toFixed(2)}deg)`, borderRadius: 24, overflow: "hidden", background: "#fff", boxShadow: "0 0 0 7px #fff, 0 12px 0 6px #ccd3dc, 0 34px 38px rgba(30,40,60,0.28)", opacity: q > 0.97 ? 0 : 1 }}>
            <Img src={staticFile(`props/games/${i}.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        );
      })}
    </>
  );
}

function HookBack({ t }: { t: number }) {
  // the whole headline stands on frame 0 (cover); each word kicks when it is spoken
  const roblox = pulse(t, at("Roblox"), 0.11);
  const ai = pulse(t, at("AI"), 0.12);
  const inn = lerp(0.95, 1, ez(t, -0.1, 0.5));
  const two = sp(t, at("two") - 0.04, { damping: 12, stiffness: 260 });
  const build = pulse(t, at("build"), 0.1);
  const things = pulse(t, at("things"), 0.1);
  const slam = pulse(t, at("two") + 0.05, 0.09); // the headline jumps when "only 2 things" lands
  const kick = (d: number) => 60 * pulse(t, -0.12 + d, 0.1);
  return (
    <div style={{ position: "absolute", inset: 0, transform: `scale(${inn.toFixed(4)})`, transformOrigin: "540px 560px" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 172 - 34 * slam - kick(0), textAlign: "center", ...wide(122, 104 + 10 * build, 900, INK) }}>Build a</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 296 - 26 * slam - kick(0.05), textAlign: "center", ...wide(168, 91 + 6 * roblox, 900, INK), transform: `scale(${(1 + 0.03 * roblox).toFixed(4)})` }}>Roblox game</div>
      <div style={{ position: "absolute", left: 135, right: 135, top: 486 - 18 * slam - kick(0.1), height: 204, transform: `rotate(-2deg) scale(${(1 + 0.1 * ai).toFixed(4)})` }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 38, background: LIME, boxShadow: `0 20px 0 ${LIME_D}` }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 12, textAlign: "center", ...wide(200, 106 + 8 * ai, 900, INK) }}>with AI</div>
      </div>
      <Pieces t={t} at={at("two") + 0.02} x={540} y={850} n={26} colors={[INK, LIME, CLAY]} power={0.9} />
      {t > at("two") - 0.05 && (
        <div style={{ position: "absolute", left: 150, right: 150, top: 768, height: 168, transform: `rotate(${(3 + (1 - two) * 12).toFixed(2)}deg) scale(${(lerp(2.2, 1, two) + 0.06 * things).toFixed(4)})`, opacity: Math.min(1, two * 2.5) }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 34, background: INK, boxShadow: "0 18px 0 #000, 0 44px 44px rgba(30,40,60,0.25)" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 26, textAlign: "center", ...wide(116, 98 + 6 * things, 900, "#fff") }}>
            only <span style={{ color: LIME }}>2 things</span>
          </div>
        </div>
      )}
    </div>
  );
}

function HookFront({ t }: { t: number }) {
  const tThings = at("things");
  const out = ez(t, at("You") - 0.1, at("You") + 0.15, EXPO);
  const save = sp(t, at("Save") - 0.05, { damping: 13, stiffness: 240 });
  const kill = ez(t, at("AI") - 0.02, at("AI") + 0.25, EXPO);
  const L = tip(t, "palmL");
  const R = tip(t, "palmR");
  const s1 = sp(t, tThings - 0.04, { damping: 11, stiffness: 170 }) * (1 - kill);
  const s2 = sp(t, tThings + 0.05, { damping: 11, stiffness: 170 }) * (1 - kill);
  const fly = (p: { x: number; y: number }, s: number, ph: number) => ({ x: p.x, y: p.y - 175 + 16 * Math.sin(t * 5 + ph) - (1 - s) * 60 });
  const a = fly(L, s1, 0);
  const b = fly(R, s2, 1.4);
  return (
    <>
      {t > at("Save") - 0.05 && out < 1 && (
        <div style={{ position: "absolute", left: 540 - 285, top: 800, width: 570, height: 132, borderRadius: 32, background: "#fff", boxShadow: "0 0 0 3px #e2e6ec, 0 14px 0 #cdd4dd, 0 40px 44px rgba(30,40,60,0.18)", display: "flex", justifyContent: "center", alignItems: "center", gap: 24, transform: `translateY(${px(out * -60)}) scale(${save.toFixed(4)})`, opacity: 1 - out }}>
          <div style={{ position: "relative", width: 62, height: 82, transform: `scale(${(1 + 0.35 * pulse(t, at("this"), 0.1)).toFixed(4)})` }}>
            <Bookmark size={62} fill={ez(t, at("Save") + 0.05, at("this") + 0.1, EXPO)} style={{ left: 0, top: 0 }} />
          </div>
          <div style={wide(72, 100 + 10 * pulse(t, at("this"), 0.1), 880, INK)}>Save this</div>
        </div>
      )}
      {s1 > 0.01 && t > tThings - 0.05 && <MysteryTile x={a.x} y={a.y} s={s1} c={CLAY} edge={CLAY_D} r={-8 + 5 * Math.sin(t * 3)} />}
      {s2 > 0.01 && t > tThings - 0.05 && <MysteryTile x={b.x} y={b.y} s={s2} c={LIME} edge={LIME_D} r={8 + 5 * Math.sin(t * 3 + 1)} />}
      <Shock t={t} at={tThings - 0.03} x={L.x} y={L.y - 150} color={CLAY} size={620} />
      <Shock t={t} at={tThings + 0.04} x={R.x} y={R.y - 150} color={LIME} size={620} />
      <Pieces t={t} at={at("AI") + 0.02} x={L.x} y={L.y - 170} n={18} colors={[CLAY, CLAY_D]} power={0.8} />
      <Pieces t={t} at={at("AI") + 0.02} x={R.x} y={R.y - 170} n={18} colors={[LIME, INK]} power={0.8} />
    </>
  );
}

/* ------------------------------------------------------------ 2 Claude */

function ClaudeScene({ t }: { t: number }) {
  const tDl = at("Download");
  const tLog = at("log");
  const { x, y } = claudeAt(t);
  const prog = ez(t, tDl + 0.28, tLog - 0.05, Easing.inOut(Easing.cubic));
  const btn = sp(t, tDl - 0.02, { damping: 14, stiffness: 190 });
  const done = sp(t, tLog, { damping: 12, stiffness: 220 });
  const think = ez(t, at("brain") - 0.35, at("brain") + 0.1) * (1 - ez(t, tDl - 0.12, tDl + 0.1));
  const R = 292;
  const C = 2 * Math.PI * R;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 290 }}>
        <Stretch t={t} at={at("Thats") - 0.02} text="The brain" size={170} from={62} to={104} color={INK} out={tDl - 0.12} />
      </div>
      {/* thoughts firing around the brain */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 10 }, (_, i) => {
          const g = (i / 10) * Math.PI * 2 + t * 0.35;
          const r = 350 + 35 * Math.sin(i * 2.4 + t * 1.6);
          const p = sp(t, at("brain") - 0.35 + i * 0.03, { damping: 13, stiffness: 170 }) * think;
          const nx = x + Math.cos(g) * r * p * 1.12;
          const ny = y + Math.sin(g) * r * p * 0.86;
          const u = (t * 1.5 + i * 0.37) % 1;
          return (
            <g key={i} opacity={Math.min(1, p * 1.5)}>
              <line x1={x} y1={y} x2={nx} y2={ny} stroke="#e9b7a4" strokeWidth={6} strokeLinecap="round" />
              <circle cx={lerp(x, nx, u)} cy={lerp(y, ny, u)} r={10} fill={CLAY} />
              <rect x={nx - 27} y={ny - 21} width={54} height={48} rx={14} fill={CLAY_D} />
              <rect x={nx - 27} y={ny - 27} width={54} height={46} rx={14} fill={CLAY} />
            </g>
          );
        })}
      </svg>
      <svg width={760} height={760} viewBox="-380 -380 760 760" style={{ position: "absolute", left: x - 380, top: y - 380, transform: "rotate(-90deg)", opacity: btn }}>
        <circle r={R} fill="none" stroke="#e4e7ec" strokeWidth={24} />
        <circle r={R} fill="none" stroke={CLAY} strokeWidth={24} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - prog)} />
      </svg>
      <div style={{ position: "absolute", left: 540 - 250, top: 1000, width: 500, height: 120, transform: `translateY(${px((1 - btn) * 120)}) scale(${(btn * (1 - 0.06 * pulse(t, tDl + 0.22, 0.06))).toFixed(4)})`, opacity: btn }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 32, background: INK, boxShadow: `0 13px 0 ${done > 0.5 ? LIME_D : "#000"}, 0 36px 40px rgba(30,40,60,0.2)`, overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0, width: `${prog * 100}%`, background: CLAY }} />
          <div style={{ position: "absolute", inset: 0, background: LIME, clipPath: `circle(${(done * 75).toFixed(1)}% at 50% 50%)` }} />
        </div>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", ...wide(54, 104, 800, done > 0.5 ? INK : "#fff"), letterSpacing: "-0.02em" }}>
          {t < tDl + 0.28 ? "Download" : done > 0.5 ? "Logged in" : `${Math.round(prog * 100)}%`}
        </div>
      </div>
      {t > tDl - 0.15 && t < tDl + 0.75 && <Pointer x={lerp(1000, 690, ez(t, tDl - 0.12, tDl + 0.2, EXPO))} y={lerp(1280, 1060, ez(t, tDl - 0.12, tDl + 0.2, EXPO))} press={pulse(t, tDl + 0.2, 0.06)} opacity={1 - ez(t, tDl + 0.5, tDl + 0.7)} />}
      <Shock t={t} at={tLog} x={x} y={y} color={LIME} size={1100} />
      <Pieces t={t} at={tLog} x={540} y={1050} n={22} power={0.8} />
    </>
  );
}

/* ------------------------------------------------------------ 3 Risebrick */

const LAND = at("Risebrick") + 0.52;
function BrickScene({ t }: { t: number }) {
  const { x, y } = brickAt(t);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 290 }}>
        <Stretch t={t} at={at("Thats", 2) - 0.02} text="The builder" size={156} from={62} to={104} color={INK} out={T3 - 0.02} />
      </div>
      <div style={{ position: "absolute", left: 540 - 300, top: 1085, width: 600, height: 60, borderRadius: 300, background: "radial-gradient(ellipse, rgba(30,45,20,0.28), rgba(30,45,20,0) 70%)", opacity: ez(t, LAND - 0.7, LAND) }} />
      <Shock t={t} at={LAND} x={x} y={y} color={LIME} size={1200} />
      <Pieces t={t} at={LAND} x={x} y={y - 100} n={28} colors={[LIME, INK, "#7fd62c", "#cfd6de"]} power={0.9} />
      <Pieces t={t} at={at("builder")} x={x} y={y} n={16} colors={[LIME, "#7fd62c"]} power={0.7} />
    </>
  );
}

/* ------------------------------------------------------------ 4 plug */

const TPLUG = at("plugs") + 0.16;
function PlugScene({ t }: { t: number }) {
  const inR = ez(t, T3 + 0.05, T3 + 0.55, EXPO);
  const go = ez(t, at("so"), TPLUG, Easing.bezier(0.7, 0, 0.9, 0.5));
  const on = t >= TPLUG;
  const hit = pulse(t, TPLUG, 0.09);
  const cy = 720;
  const headX = lerp(588, 436, go);
  const sag = lerp(230, 130, go) + 26 * Math.sin(t * 3.2) * (1 - go) + 50 * hit;
  const sx = 850;
  const d = `M${sx},${cy + 160} C${sx - 20},${cy + 220 + sag} ${headX + 210},${cy + sag * 0.6} ${headX + 92},${cy}`;
  const flow = on ? (t - TPLUG) * 620 : 0;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 285 }}>
        <Stretch t={t} at={at("MCP") - 0.04} text="MCP" size={230} from={62} to={125} color={INK} />
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: inR }}>
        <path d={d} fill="none" stroke="#1c2a10" strokeWidth={58} strokeLinecap="round" opacity={0.12} transform="translate(0 34)" />
        <path d={d} fill="none" stroke={LIME_D} strokeWidth={50} strokeLinecap="round" />
        <path d={d} fill="none" stroke={LIME} strokeWidth={38} strokeLinecap="round" />
        <path d={d} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth={8} strokeLinecap="round" transform="translate(-4 -9)" />
        {on && <path d={d} fill="none" stroke="#fff" strokeWidth={22} strokeLinecap="round" strokeDasharray="26 120" strokeDashoffset={-flow} opacity={0.95} />}
        <g transform={`translate(${headX} ${cy})`}>
          <rect x={-58} y={-34} width={64} height={18} rx={6} fill="#8d97a5" />
          <rect x={-58} y={16} width={64} height={18} rx={6} fill="#8d97a5" />
          <rect x={0} y={-64} width={104} height={142} rx={28} fill={LIME_D} />
          <rect x={0} y={-72} width={104} height={136} rx={28} fill={LIME} />
          <rect x={16} y={-58} width={72} height={11} rx={5.5} fill="rgba(255,255,255,0.7)" />
        </g>
      </svg>
      <Shock t={t} at={TPLUG} x={470} y={cy} color={LIME} size={1100} w={34} />
      <Shock t={t} at={TPLUG + 0.09} x={470} y={cy} color={CLAY} size={1000} />
      <Pieces t={t} at={TPLUG} x={470} y={cy} n={34} />
      <Label right={48} y={1095}>Illustration</Label>
    </>
  );
}

/* ------------------------------------------------------------ 5 settings */

const WIN = { x: 50, y: 290, w: 980, h: 830, ox: 588, oy: 374 };
function settingsZoom(t: number) {
  return 1 + 0.03 * ez(t, at("settings"), at("settings") + 0.6, EXPO) + 0.04 * ez(t, at("add") - 0.1, at("add") + 0.6, EXPO);
}
/** screen position of a point inside the settings window */
function settingsPoint(t: number, x: number, y: number) {
  const z = settingsZoom(t);
  return { x: WIN.x + WIN.ox + (x - WIN.ox) * z, y: WIN.y + WIN.oy + (y - WIN.oy) * z };
}

function Row({ y, children, bg, o = 1, dx = 0 }: { y: number; children: React.ReactNode; bg: string; o?: number; dx?: number }) {
  return <div style={{ position: "absolute", left: 300, right: 30, top: y, height: 104, borderRadius: 22, background: bg, display: "flex", alignItems: "center", padding: "0 24px", gap: 20, fontFamily: UI, fontWeight: 700, fontSize: 36, letterSpacing: "-0.02em", color: "#26221e", opacity: o, transform: `translateX(${px(dx)})` }}>{children}</div>;
}

function Toggle({ on }: { on: number }) {
  return (
    <div style={{ marginLeft: "auto", width: 100, height: 58, borderRadius: 30, background: on > 0.5 ? "#4fae1c" : "#cfc8bb", position: "relative" }}>
      <div style={{ position: "absolute", top: 6, left: 6 + 42 * on, width: 46, height: 46, borderRadius: 23, background: "#fff", boxShadow: "0 3px 6px rgba(0,0,0,0.25)" }} />
    </div>
  );
}

function SettingsScene({ t }: { t: number }) {
  const inn = sp(t, T4 + 0.1, { damping: 17, stiffness: 120 });
  const tSet = at("settings");
  const tCon = at("connectors");
  const tAdd = at("add");
  const tRb = at("Risebrick", 2);
  const page = ez(t, tCon + 0.18, tCon + 0.5, EXPO);
  const zoom = settingsZoom(t);
  const tOn = tRb + 0.36;
  const on = sp(t, tOn, { damping: 16, stiffness: 260 });
  const rb = sp(t, tRb - 0.06, { damping: 14, stiffness: 200 });
  const side = ["General", "Account", "Privacy", "Connectors", "Usage"];
  // pointer: settings -> connectors -> add -> toggle
  const P = (x0: number, y0: number, when: number) => {
    const q = settingsPoint(when, x0, y0);
    return [q.x, q.y] as const;
  };
  const stops: [number, number, number][] = [[T4, 900, 1300], [tSet + 0.1, ...P(150, 300, tSet + 0.1)], [tCon + 0.06, ...P(150, 400, tCon)], [tAdd + 0.02, ...P(620, 185, tAdd)], [tOn - 0.06, ...P(880, 345, tOn)], [tOn + 1, 1000, 860]];
  let x = stops[0][1];
  let y = stops[0][2];
  for (let i = 1; i < stops.length; i++) {
    const [b, bx, by] = stops[i];
    const p = ez(t, Math.max(stops[i - 1][0] + 0.12, b - 0.42), b, Easing.bezier(0.5, 0, 0.1, 1));
    x = lerp(x, bx, p);
    y = lerp(y, by, p) - Math.sin(p * Math.PI) * 26;
  }
  const press = pulse(t, tCon + 0.06, 0.06) + pulse(t, tAdd + 0.04, 0.06) + pulse(t, tOn - 0.03, 0.06);
  return (
    <>
      <AbsoluteFill style={{ perspective: 1900 }}>
        <div style={{ position: "absolute", left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, transformOrigin: `${WIN.ox}px ${WIN.oy}px`, transform: `translateY(${px((1 - inn) * 900)}) scale(${zoom.toFixed(4)}) rotateX(${((1 - inn) * -38).toFixed(2)}deg)`, borderRadius: 40, background: "#fffdf8", boxShadow: "0 0 0 3px #e6dfd2, 0 18px 0 #d5c8b2, 0 60px 80px rgba(60,50,40,0.22)", overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 96, borderBottom: "2px solid #ece4d6", display: "flex", alignItems: "center", gap: 20, padding: "0 30px" }}>
            <div style={{ width: 96 }} />
            <span style={{ fontFamily: UI, fontWeight: 750, fontSize: 38, letterSpacing: "-0.03em", color: "#26221e" }}>Settings</span>
            <span style={{ marginLeft: "auto", fontFamily: UI, fontWeight: 600, fontSize: 24, color: "#6f665b" }}>Illustration</span>
          </div>
          <div style={{ position: "absolute", left: 0, top: 96, bottom: 0, width: 276, background: "#f7f1e6" }} />
          {/* the highlight glides down the sidebar */}
          <div style={{ position: "absolute", left: 16, width: 246, height: 66, borderRadius: 18, background: lerpHex(t, tCon), top: lerp(122, 122 + 78 * 3, ez(t, tCon - 0.12, tCon + 0.16, EXPO)) }} />
          {side.map((s, i) => (
            <div key={s} style={{ position: "absolute", left: 36, top: 134 + i * 78, fontFamily: UI, fontWeight: 700, fontSize: 31, letterSpacing: "-0.02em", color: i === 3 && t > tCon + 0.02 ? "#fff" : "#4c443b" }}>{s}</div>
          ))}
          {/* page before */}
          <div style={{ position: "absolute", inset: 0, opacity: 1 - page, transform: `translateY(${px(-90 * page)})` }}>
            {[0, 1, 2, 3].map((i) => (
              <Row key={i} y={128 + i * 124} bg="#f7f1e6">
                <div style={{ width: [270, 210, 300, 240][i], height: 26, borderRadius: 13, background: "#ddd2c0" }} />
                <div style={{ marginLeft: "auto", width: 90, height: 26, borderRadius: 13, background: "#e6dccb" }} />
              </Row>
            ))}
          </div>
          {/* connectors */}
          <div style={{ position: "absolute", inset: 0, opacity: page, transform: `translateY(${px(110 * (1 - page))})` }}>
            <Row y={128} bg={INK}>
              <span style={{ color: "#fff", transform: `scale(${1 - 0.05 * pulse(t, tAdd + 0.04, 0.06)})`, display: "inline-flex", alignItems: "center", gap: 18 }}>
                <svg width={38} height={38} viewBox="0 0 24 24"><path d="M12 4v16M4 12h16" stroke={LIME} strokeWidth={3.6} strokeLinecap="round" /></svg>
                Add connector
              </span>
            </Row>
            {rb > 0.01 && (
              <div style={{ position: "absolute", left: 300, right: 30, top: 256, height: 168, borderRadius: 30, background: "#101318", transform: `scale(${rb.toFixed(4)}) rotate(${((1 - rb) * -6).toFixed(2)}deg)`, boxShadow: `0 0 0 ${(6 * Math.min(1, on)).toFixed(1)}px ${LIME}, 0 14px 0 ${on > 0.5 ? LIME_D : "#050607"}`, display: "flex", alignItems: "center", padding: "0 28px 0 8px", gap: 6 }}>
                <div style={{ width: 160 }} />
                <div>
                  <div style={wide(48, 104, 850, "#fff")}>Risebrick</div>
                  <div style={{ fontFamily: UI, fontWeight: 600, fontSize: 26, color: "#aeb5bf", marginTop: 14 }}>MCP server</div>
                </div>
                <Toggle on={on} />
              </div>
            )}
            {[0, 1].map((i) => (
              <Row key={i} y={456 + i * 124} bg="#f7f1e6">
                <div style={{ width: 56, height: 56, borderRadius: 16, background: "#e3d8c5" }} />
                <div style={{ width: [230, 180][i], height: 26, borderRadius: 13, background: "#ddd2c0" }} />
                <Toggle on={0} />
              </Row>
            ))}
          </div>
        </div>
      </AbsoluteFill>
      <Pointer x={x} y={y} press={Math.min(1, press)} opacity={inn} />
      <Shock t={t} at={tOn} x={settingsPoint(tOn, 880, 340).x} y={settingsPoint(tOn, 880, 340).y} color="#4fae1c" size={520} w={18} />
    </>
  );
}
const lerpHex = (t: number, tCon: number) => (t > tCon - 0.05 ? CLAY : "#ece2d2");

/* ------------------------------------------------------------ 6 Claude has hands */

function HandsScene({ t }: { t: number }) {
  const tNow = at("Now");
  const tHas = at("has");
  const swap = ez(t, tNow - 0.12, tNow + 0.35, EXPO);
  const h = sp(t, tHas - 0.06, { damping: 10, stiffness: 150 });
  const n = 1 + (Math.floor((t - tHas) * 60 + 600) % 60);
  const hw = 1280;
  const check = ez(t, at("Done"), at("Done") + 0.3, EXPO);
  const bounce = Math.abs(Math.sin((t - tHas) * 7.5)) * 26 * Math.min(1, h);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, transform: `translateY(${px(-1100 * swap)})` }}>
        <Stretch t={t} at={at("Done") - 0.06} text="Done" size={300} from={62} to={114} color={INK} />
        <svg width={230} height={230} viewBox="0 0 100 100" style={{ position: "absolute", left: 425, top: 360, transform: `scale(${sp(t, at("Done"), { damping: 11, stiffness: 200 }).toFixed(3)})` }}>
          <rect x={4} y={10} width={92} height={88} rx={24} fill={LIME_D} />
          <rect x={4} y={3} width={92} height={88} rx={24} fill={LIME} />
          <path d="M27 48 L43 64 L74 31" fill="none" stroke={INK} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - check} />
        </svg>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 285 }}>
        <Stretch t={t} at={at("hands") - 0.05} text="HANDS" size={205} from={62} to={116 + 5 * Math.sin(t * 15)} color={INK} />
      </div>
      {t > tNow - 0.1 && t < T6 + 0.05 && (
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${px(-bounce)}) rotate(${(4 * Math.sin((t - tHas) * 7.5) * Math.min(1, h)).toFixed(2)}deg)`, transformOrigin: "540px 790px" }}>
          <ClaudeTile t={t} x={claudeAt(t).x} y={claudeAt(t).y} size={claudeAt(t).s} style={{ filter: "drop-shadow(0 34px 26px rgba(30,40,60,0.22))" }} />
          {h > 0.01 && t > tHas - 0.06 && (
            <Img src={staticFile(`props/hands/p_${pad(n)}.png`)} style={{ position: "absolute", width: hw, height: hw * 1.25, left: 540 - hw * 0.475, top: 790 - hw * 0.52, transformOrigin: "47.5% 42%", transform: `scale(${(0.35 + 0.65 * h).toFixed(4)})` }} />
          )}
        </div>
      )}
      <Pieces t={t} at={at("Done") + 0.02} x={540} y={780} n={30} />
    </>
  );
}

/* ------------------------------------------------------------ 7 one sentence */

const PROMPT = "Make me a pizza tycoon on the moon";
function PromptScene({ t }: { t: number }) {
  const one = at("one", 2);
  const card = sp(t, one - 0.05, { damping: 16, stiffness: 120 });
  const send = T7 - 0.12;
  const out = ez(t, send + 0.06, send + 0.42, Easing.bezier(0.7, 0, 1, 0.4));
  const i0 = WORDS.findIndex((w) => w.w === "Make");
  const words = WORDS.slice(i0, i0 + 8);
  const hot = new Set(["pizza", "tycoon", "moon."]);
  const last = words.filter((w) => t >= w.s - 0.06).length;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 290, opacity: 1 - out }}>
        <Stretch t={t} at={at("type") - 0.06} text="One sentence" size={112} from={70} to={104} color={INK} />
      </div>
      <AbsoluteFill style={{ perspective: 1600 }}>
        <div style={{ position: "absolute", left: 60, top: 425, width: 960, height: 640, transform: `translateY(${px((1 - card) * 700 + out * 160)}) rotateX(${((1 - card) * 45).toFixed(2)}deg)  scale(${lerp(1, 0.02, out).toFixed(4)})`, opacity: Math.min(1, card * 2), borderRadius: 52, background: "#fff", boxShadow: "0 0 0 3px #e2e6ec, 0 20px 0 #d3d9e1, 0 70px 80px rgba(30,40,60,0.2)" }}>
          <div style={{ position: "absolute", left: 46, top: 40, right: 40, display: "flex", flexWrap: "wrap", columnGap: 26, rowGap: 16 }}>
            {words.map((w, i) => {
              if (t < w.s - 0.06) return null;
              const text = w.w.replace(/[.,]/g, "");
              const n = Math.ceil(text.length * ez(t, w.s - 0.06, Math.max(w.s + 0.1, w.e - 0.05), (x) => x));
              const h = hot.has(w.w);
              const p = pulse(t, w.s, 0.12);
              return (
                <span key={i} style={{ ...wide(132, 92 + 14 * p, 880, INK), lineHeight: 1.02, display: "inline-block", borderRadius: 22, padding: "0 12px", margin: "0 -12px", background: h ? LIME : undefined }}>
                  {text.slice(0, n)}
                  {i === last - 1 && <span style={{ display: "inline-block", width: 10, height: 112, marginLeft: 10, marginBottom: -14, background: CLAY, opacity: caret(t) || p > 0.1 ? 1 : 0.15 }} />}
                </span>
              );
            })}
            {last === 0 && <span style={{ display: "inline-block", width: 10, height: 112, marginTop: 14, background: CLAY, opacity: caret(t) ? 1 : 0.2 }} />}
          </div>
          <div style={{ position: "absolute", right: 34, bottom: 34, width: 112, height: 100, borderRadius: 28, background: LIME, boxShadow: `0 ${10 - 8 * pulse(t, send, 0.06)}px 0 ${LIME_D}`, transform: `translateY(${px(8 * pulse(t, send, 0.06))})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width={56} height={56} viewBox="0 0 24 24"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        </div>
      </AbsoluteFill>
      <Shock t={t} at={send + 0.3} x={540} y={745} color={LIME} size={1500} w={40} />
    </>
  );
}

/** chunky keyboard in front of the mascot; keys go down with the typing hands */
function Keyboard({ t }: { t: number }) {
  const a = at("one", 2) - 0.1;
  const b = T7 - 0.05;
  if (t < a || t > b + 0.5) return null;
  const p = sp(t, a, { damping: 17, stiffness: 120 });
  const o = ez(t, b, b + 0.4, EXPO);
  const typing = t > at("Make") - 0.15 && t < T7 - 0.25;
  const enter = pulse(t, T7 - 0.14, 0.07);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1690, height: 420, perspective: 900, transform: `translateY(${px((1 - p) * 460 + o * 520)})` }}>
      <div style={{ position: "absolute", left: 30, right: 30, top: 0, height: 360, transform: "rotateX(32deg)", transformOrigin: "50% 100%", borderRadius: 40, background: "linear-gradient(#ffffff, #eceff3)", boxShadow: "0 0 0 3px #dfe4ea, 0 26px 0 #c5ccd6, 0 -20px 50px rgba(30,40,60,0.14)" }}>
        {Array.from({ length: 3 }, (_, r) =>
          Array.from({ length: r === 2 ? 3 : 9 }, (_, c) => {
            const id = r * 10 + c;
            const step = Math.floor((t + random(`k${id}`) * 0.05) / 0.115);
            const down = typing && random(`hit${step}-${r}`) * 9 > c && random(`hit${step}-${r}`) * 9 <= c + 1 ? 1 : 0;
            const big = r === 2 && c === 2;
            const k = big ? enter : down;
            const w = r === 2 ? [190, 440, 268][c] : 98;
            const x = r === 2 ? [28, 236, 694][c] : 28 + c * 107;
            return <div key={id} style={{ position: "absolute", left: x, top: 24 + r * 106 + k * 9, width: w, height: 88, borderRadius: 20, background: big ? LIME : k ? CLAY : "#ffffff", boxShadow: `0 ${11 - k * 9}px 0 ${big ? LIME_D : k ? CLAY_D : "#cdd4dd"}, 0 0 0 2px ${big ? LIME_D : "#dbe1e8"}` }} />;
          }),
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ 8 build */

type Box = { t: number; p: [number, number][][] };
const M = MOON as unknown as { t0: number; w: number; h: number; boxes: Box[]; anchors: Record<string, [number, number][]> };
const MS = 0.9; // diorama scale
const MX = 540 - (1080 * MS) / 2;
const MY = 235;
const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
const MOON_FIRST = 82;
const MOON_LAST = 336;
const mf = (t: number) => Math.floor((t - M.t0) * 60 + 1e-6) + 1;
const anchor = (t: number, k: string) => {
  const a = M.anchors[k][Math.min(M.anchors[k].length - 1, Math.max(0, mf(t) - 1))];
  return { x: MX + a[0] * M.w * MS, y: MY + a[1] * M.h * MS };
};

function Moon({ t, style }: { t: number; style?: React.CSSProperties }) {
  const n = Math.min(MOON_LAST, mf(t));
  if (n < MOON_FIRST) return null;
  return <Img src={staticFile(`props/moon/p_${pad(n)}.png`)} style={{ position: "absolute", left: MX, top: MY, width: M.w * MS, height: M.h * MS, ...style }} />;
}

function Blueprint({ t }: { t: number }) {
  const n = Math.max(0, mf(t) - 1);
  const fade = 1 - ez(t, 25.75, 26.6);
  if (fade <= 0) return null;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: fade }}>
      {M.boxes.map((b, i) => {
        const P = b.p[Math.min(b.p.length - 1, n)].map(([x, y]) => [MX + x * M.w * MS, MY + y * M.h * MS]);
        return EDGES.map(([u, v], j) => {
          const p = ez(t, b.t + j * 0.022, b.t + 0.3 + j * 0.022);
          if (p <= 0) return null;
          return <line key={`${i}-${j}`} x1={P[u][0]} y1={P[u][1]} x2={lerp(P[u][0], P[v][0], p)} y2={lerp(P[u][1], P[v][1], p)} stroke={i === 0 ? "#f0a489" : "#ffd3c2"} strokeWidth={i === 0 ? 5 : 4} strokeLinecap="round" />;
        });
      })}
      {M.boxes.map((b, i) => {
        const P = b.p[Math.min(b.p.length - 1, n)];
        return P.map(([x, y], j) => <circle key={`${i}-${j}`} cx={MX + x * M.w * MS} cy={MY + y * M.h * MS} r={8 * sp(t, b.t + 0.05 + j * 0.02, { damping: 12, stiffness: 260 })} fill="#fff" />);
      })}
    </svg>
  );
}

function Callout({ t, a, k, text, dx, dy, side }: { t: number; a: number; k: string; text: string; dx: number; dy: number; side: "l" | "r" }) {
  if (t < a - 0.03) return null;
  const p = sp(t, a - 0.03, { damping: 13, stiffness: 200 });
  const A = anchor(t, k);
  const bx = A.x + dx;
  const by = A.y + dy;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <line x1={A.x} y1={A.y} x2={lerp(A.x, bx, Math.min(1, p))} y2={lerp(A.y, by, Math.min(1, p))} stroke={LIME} strokeWidth={7} strokeLinecap="round" />
        <circle cx={A.x} cy={A.y} r={15 * p} fill={LIME} />
        <circle cx={A.x} cy={A.y} r={15 + 46 * ez(t, a, a + 0.6)} fill="none" stroke={LIME} strokeWidth={6} opacity={1 - ez(t, a, a + 0.6)} />
      </svg>
      <div style={{ position: "absolute", [side === "l" ? "left" : "right"]: side === "l" ? bx - 14 : 1080 - bx - 14, top: by - 50, transform: `scale(${p.toFixed(4)})`, transformOrigin: side === "l" ? "0 50%" : "100% 50%", background: LIME, borderRadius: 22, padding: "20px 28px 22px", boxShadow: `0 10px 0 ${LIME_D}`, ...wide(58, 106, 880, INK) }}>{text}</div>
    </>
  );
}

/** the game window: night sky behind the diorama, which sticks out of the frame */
function Sky({ t }: { t: number }) {
  return (
    <div style={{ position: "absolute", left: 40, top: 300, width: 1000, height: 830, borderRadius: 56, overflow: "hidden", background: "radial-gradient(ellipse 90% 70% at 50% 50%, #353b86 0%, #1b1f4d 55%, #10122e 100%)", boxShadow: "0 0 0 8px #fff, 0 0 0 11px #dfe4ea, 0 30px 0 #ccd3dc, 0 80px 80px rgba(30,40,60,0.25)" }}>
      {Array.from({ length: 60 }, (_, i) => {
        const d = 0.4 + random(`d${i}`);
        return <div key={i} style={{ position: "absolute", left: random(`x${i}`) * 1000, top: ((random(`y${i}`) * 860 + t * 14 * d) % 860) - 10, width: 3 + d * 3, height: 3 + d * 3, background: "#fff", opacity: 0.25 + 0.55 * Math.abs(Math.sin(t * 1.3 * d + i)) }} />;
      })}
      <div style={{ position: "absolute", right: -80, top: -70 + (t - T7) * 9, width: 330, height: 330, borderRadius: 165, background: "radial-gradient(circle at 34% 30%, #8fd8ff, #2f7bea 45%, #0c2560 88%)", overflow: "hidden" }}>
        {[[60, 70, 120, 76, 18], [160, 160, 115, 58, -20], [38, 210, 96, 45, 12]].map(([x, y, w, h, r], i) => (
          <div key={i} style={{ position: "absolute", left: x - (t - T7) * 6, top: y, width: w, height: h, borderRadius: 22, background: "#5fc64b", transform: `rotate(${r}deg)` }} />
        ))}
      </div>
    </div>
  );
}

function BuildScene({ t }: { t: number }) {
  const tRb = at("Risebrick", 3);
  const all = at("all") - 0.02;
  const s = 1 + 0.035 * pulse(t, all, 0.12);
  const inn = sp(t, T7 + 0.02, { damping: 15, stiffness: 150 });
  const shake = t > 25 && t < 27.6 ? 2.5 : 0;
  return (
    <>
      <AbsoluteFill style={{ transform: `translate(${px(shake * Math.sin(t * 61))}, ${px(shake * Math.cos(t * 53))}) scale(${(s * lerp(0.2, 1, inn)).toFixed(4)})`, opacity: Math.min(1, inn * 3), transformOrigin: "540px 720px" }}>
        <Sky t={t} />
        <Blueprint t={t} />
        <Moon t={t} />
        <Callout t={t} a={at("map")} k="map" text="Map" dx={-10} dy={120} side="l" />
        <Callout t={t} a={at("scripts")} k="scripts" text="Scripts" dx={190} dy={170} side="l" />
        <Callout t={t} a={at("shop")} k="shop" text="Shop" dx={130} dy={-110} side="l" />
        <Label x={66} y={468}>Illustration</Label>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 236, top: 345, height: 90, width: 700 }}>
        <Stretch t={t} at={at("Claude", 4)} text="Claude plans" size={66} from={70} to={104} color="#fff" out={tRb - 0.15} align="left" style={{ position: "absolute", left: 0, top: 10 }} />
        <Stretch t={t} at={tRb} text="Risebrick builds" size={66} from={66} to={102} color={LIME} align="left" style={{ position: "absolute", left: 0, top: 10 }} />
      </div>
      <Pieces t={t} at={all + 0.05} x={540} y={700} n={36} />
    </>
  );
}

/* ------------------------------------------------------------ 9 the catch */

function Tape({ y, r, t, dir, text, a, h = 118 }: { y: number; r: number; t: number; dir: 1 | -1; text: string; a: number; h?: number }) {
  const p = ez(t, a, a + 0.45, EXPO);
  if (p <= 0) return null;
  return (
    <div style={{ position: "absolute", left: -260, width: 1600, top: y, height: h, transform: `rotate(${r}deg) translateX(${px(dir * (1 - p) * 1700)})`, background: INK, overflow: "hidden", boxShadow: "0 18px 30px rgba(30,40,60,0.25)" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 16, background: `repeating-linear-gradient(115deg, ${AMBER} 0 34px, ${INK} 34px 68px)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 16, background: `repeating-linear-gradient(115deg, ${AMBER} 0 34px, ${INK} 34px 68px)` }} />
      <div style={{ ...wide(h * 0.46, 110, 850, AMBER), lineHeight: `${h}px`, transform: `translateX(${px(dir * t * 130 - 600)})`, letterSpacing: "0" }}>{`${text}    `.repeat(14)}</div>
    </div>
  );
}

function CatchBack({ t }: { t: number }) {
  const w: [string, number, number][] = [["NOT", at("isnt") - 0.05, 330], ["OUT", at("out") - 0.03, 330], ["YET", at("yet") - 0.03, 330]];
  const one = at("catch") - 0.08;
  const o = ez(t, at("Risebrick", 4) - 0.1, at("Risebrick", 4) + 0.25, EXPO);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 360, transform: `translateY(${px(-900 * o)})` }}>
        <Stretch t={t} at={T8 + 0.12} text="One" size={300} from={62} to={120} color={INK} />
        <Stretch t={t} at={one} text="catch" size={300} from={62} to={108} color={INK} />
      </div>
      {w.map(([s, a, size], i) => {
        if (t < a) return null;
        const p = sp(t, a, { damping: 14, stiffness: 260 });
        return <div key={s} style={{ position: "absolute", left: 0, right: 0, top: 285 + i * 285, textAlign: "center", ...wide(size, lerp(125, 122, p), 900, INK), transform: `scale(${lerp(1.9, 1, p).toFixed(4)})`, opacity: Math.min(1, p * 2) }}>{s}</div>;
      })}
    </>
  );
}

/* ------------------------------------------------------------ 10 waitlist */

function WaitlistScene({ t }: { t: number }) {
  const inn = sp(t, T9 + 0.12, { damping: 17, stiffness: 110 });
  const tUrl = at("risebrickcom");
  const tJoin = at("join");
  const tList = at("waitlist");
  const tDisc = at("discount");
  const tLaunch = at("launches");
  const load = ez(t, tUrl + 0.78, tUrl + 1.12, EXPO);
  const url = typed("risebrick.com", t, tUrl - 0.02, tUrl + 0.72);
  const zoomUrl = 1 + 0.12 * ez(t, tUrl - 0.3, tUrl + 0.1, EXPO) - 0.12 * ez(t, tUrl + 0.75, tUrl + 1.15, EXPO);
  const press = pulse(t, tList + 0.12, 0.07);
  const ok = sp(t, tList + 0.16, { damping: 13, stiffness: 200 });
  const tick = sp(t, at("in", 1) * 0 + tDisc - 0.12, { damping: 12, stiffness: 120 });
  const rise = ez(t, tLaunch - 0.05, tLaunch + 0.75, Easing.bezier(0.7, 0, 0.6, 1));
  const back = ez(t, tDisc - 0.2, tDisc + 0.25, EXPO);
  const mail = typed("you@email.com", t, tJoin - 0.12, tJoin + 0.24);
  return (
    <>
      <AbsoluteFill style={{ perspective: 1700 }}>
        <div style={{ position: "absolute", left: 60, top: 290, width: 960, height: 850, transformOrigin: "50% 12%", transform: `translateY(${px((1 - inn) * 420 - back * 20)}) scale(${(zoomUrl * lerp(1, 0.86, back)).toFixed(4)}) rotateX(${((1 - inn) * 40).toFixed(2)}deg) rotateY(${(-4 + 3 * Math.sin(t * 1.2)).toFixed(2)}deg)`, borderRadius: 44, background: "#0f1216", overflow: "hidden", boxShadow: "inset 0 3px 0 rgba(255,255,255,0.18), 0 22px 0 #040506, 0 80px 80px rgba(30,40,60,0.3)",  }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 130, background: "#1a1f26", display: "flex", alignItems: "center", padding: "0 30px" }}>
            <div style={{ flex: 1, height: 82, borderRadius: 26, background: "#0b0d10", display: "flex", alignItems: "center", padding: "0 30px", ...wide(50, 102, 780, "#fff"), letterSpacing: "-0.01em" }}>
              {url}
              {t < tUrl + 0.9 && <span style={{ width: 6, height: 52, marginLeft: 6, background: LIME, opacity: caret(t) || t > tUrl ? 1 : 0.2 }} />}
            </div>
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 130, bottom: 0, opacity: load }}>
            <Img src={staticFile("props/hero-world.jpg")} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", transform: `scale(${lerp(1.35, 1.08, load) + 0.02 * Math.sin(t)})` }} />
            <AbsoluteFill style={{ background: "linear-gradient(rgba(10,11,13,0.45), rgba(10,11,13,0.9) 70%)" }} />
            <div style={{ position: "absolute", left: 50, right: 50, top: 60, transform: `translateY(${px((1 - load) * 120)})` }}>
              <div style={{ ...wide(112, 100, 900, "#fff"), lineHeight: 0.95 }}>Join the<br /><span style={{ color: LIME }}>waitlist</span></div>
              <div style={{ marginTop: 44, height: 104, borderRadius: 26, background: "rgba(8,9,11,0.88)", boxShadow: "inset 0 5px 0 rgba(0,0,0,0.6), 0 0 0 3px rgba(255,255,255,0.14)", display: "flex", alignItems: "center", padding: "0 32px", fontFamily: UI, fontWeight: 600, fontSize: 42, color: "#fff" }}>{mail || <span style={{ color: "#8b9098" }}>Email</span>}</div>
              <div style={{ marginTop: 28, height: 118, position: "relative" }}>
                <div style={{ position: "absolute", inset: 0, top: 12, borderRadius: 28, background: LIME_D }} />
                <div style={{ position: "absolute", inset: 0, bottom: 12, transform: `translateY(${px(press * 11)})`, borderRadius: 28, background: "linear-gradient(#c9ff90, #a6ff4d)", boxShadow: "inset 0 4px 0 rgba(255,255,255,0.65)", display: "flex", alignItems: "center", justifyContent: "center", ...wide(50, 104, 860, LIME_INK) }}>{ok > 0.5 ? "You're in" : "Join the waitlist"}</div>
              </div>
              <div style={{ marginTop: 24, fontFamily: UI, fontWeight: 600, fontSize: 28, color: "#c9ced6", display: "flex", alignItems: "center", gap: 14 }}>
                <span style={{ width: 34, height: 34, borderRadius: 9, background: LIME, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width={24} height={24} viewBox="0 0 24 24"><path d="M5 12.5 10 17 19 7" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                I am 18 or older
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
      {t > tJoin && t < tDisc - 0.05 && <Pointer x={lerp(1040, 690, ez(t, tJoin + 0.05, tList + 0.08, EXPO))} y={lerp(1330, 1010, ez(t, tJoin + 0.05, tList + 0.08, EXPO))} press={press} opacity={1 - ez(t, tDisc - 0.25, tDisc - 0.08)} />}
      <Pieces t={t} at={tList + 0.16} x={540} y={970} n={24} />
      {/* coupon */}
      {t > tDisc - 0.12 && (
        <AbsoluteFill style={{ perspective: 1500 }}>
          {rise > 0 && Array.from({ length: 11 }, (_, i) => (
            <div key={i} style={{ position: "absolute", left: 150 + i * 78, top: 700 + random(`l${i}`) * 300, width: 14, height: 500 * Math.sin(Math.PI * Math.min(1, rise * 1.05)), borderRadius: 7, background: i % 2 ? LIME : CLAY, opacity: 0.75 * Math.sin(Math.PI * rise) }} />
          ))}
          <div style={{ position: "absolute", left: 110, top: 540, width: 860, height: 400, transform: `translateY(${px((1 - tick) * 500 - rise * 1700 + 60 * pulse(t, tLaunch - 0.16, 0.1))}) rotateY(${((1 - tick) * 200).toFixed(1)}deg) rotate(${(-5 + 2 * Math.sin(t * 3)).toFixed(2)}deg) scale(${(0.6 + 0.4 * tick).toFixed(4)})` }}>
            <div style={{ position: "absolute", inset: 0, top: 22, background: LIME_D, borderRadius: 48, ...notch }} />
            <div style={{ position: "absolute", inset: 0, background: `linear-gradient(105deg, #b9ff70 0%, ${LIME} 40%, #effff0 ${30 + ((t * 60) % 90)}%, ${LIME} ${44 + ((t * 60) % 90)}%, #97ee3c 100%)`, borderRadius: 48, ...notch }} />
            <div style={{ position: "absolute", left: 250, top: 26, bottom: 26, borderLeft: `8px dashed ${LIME_D}` }} />
            <svg width={150} height={150} viewBox="0 0 24 24" style={{ position: "absolute", left: 58, top: 125 }}><path d="M6 18 18 6M7.5 9.2a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8ZM16.5 18.6a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8Z" fill="none" stroke={INK} strokeWidth={2.9} strokeLinecap="round" /></svg>
            <div style={{ position: "absolute", left: 302, top: 88, ...wide(114, 96, 900, INK), lineHeight: 0.92 }}>Launch<br />discount</div>
          </div>
        </AbsoluteFill>
      )}
      <Shock t={t} at={tDisc} x={540} y={740} color={LIME} size={1300} />
    </>
  );
}
const LIME_INK = "#0b1404";
const notch: React.CSSProperties = { maskImage: "radial-gradient(circle 34px at 254px 0, transparent 98%, #000), radial-gradient(circle 34px at 254px 100%, transparent 98%, #000)", maskComposite: "intersect", WebkitMaskComposite: "source-in" };

/* ------------------------------------------------------------ 11 end */

const IDEAS = ["a zombie bakery", "sky racing", "a haunted hotel"];
function EndScene({ t }: { t: number }) {
  const a = at("comment");
  const bar = sp(t, T10 + 0.08, { damping: 15, stiffness: 140 });
  const cyc = 0.74;
  const t0 = a + 0.35;
  const i = Math.min(IDEAS.length - 1, Math.max(0, Math.floor((t - t0) / cyc)));
  const u = (t - t0) / cyc - i;
  const idea = i === IDEAS.length - 1 ? typed(IDEAS[i], t, t0 + i * cyc, t0 + i * cyc + 0.5) : u < 0.62 ? typed(IDEAS[i], t, t0 + i * cyc, t0 + (i + 0.5) * cyc) : IDEAS[i].slice(0, Math.ceil(IDEAS[i].length * (1 - (u - 0.75) / 0.22)));
  const url = sp(t, at("first") + 0.12, { damping: 13, stiffness: 160 });
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 185 }}>
        <Stretch t={t} at={at("comment") + 0.02} text="What would" size={136} from={64} to={102} color={INK} />
        <div style={{ height: 28 }} />
        <div style={{ position: "relative", height: 172 }}>
          <div style={{ position: "absolute", left: 80, right: 80, top: -4, height: 168, borderRadius: 32, background: LIME, boxShadow: `0 16px 0 ${LIME_D}`, transform: `rotate(-2deg) scaleX(${ez(t, at("youd") - 0.05, at("youd") + 0.3, EXPO).toFixed(4)})`, transformOrigin: "0 50%" }} />
          <Stretch t={t} at={at("youd") - 0.03} text="you build" size={168} from={64} to={104} color={INK} style={{ position: "relative", transform: "rotate(-2deg)" }} />
        </div>
        <div style={{ height: 34 }} />
        <Stretch t={t} at={at("first") - 0.03} text="first?" size={168} from={64} to={112} color={INK} />
      </div>
      <div style={{ position: "absolute", left: 80, top: 745, width: 920, height: 132, borderRadius: 40, background: "#fff", boxShadow: "0 0 0 3px #e2e6ec, 0 14px 0 #cdd4dd, 0 50px 60px rgba(30,40,60,0.18)", transform: `translateY(${px((1 - bar) * 160)}) scale(${bar.toFixed(4)})`, display: "flex", alignItems: "center", padding: "0 26px 0 40px", fontFamily: UI, fontWeight: 700, fontSize: 50, letterSpacing: "-0.03em", color: INK }}>
        <span>{t < t0 ? <span style={{ color: "#8b9098" }}>Add comment</span> : Math.max(0, u) >= 0 ? idea : ""}</span>
        <span style={{ width: 6, height: 58, marginLeft: 6, background: CLAY, opacity: caret(t) ? 1 : 0.1 }} />
        <div style={{ marginLeft: "auto", width: 86, height: 80, borderRadius: 24, background: CLAY, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width={46} height={46} viewBox="0 0 24 24"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      </div>
      <div style={{ position: "absolute", left: 190, top: 930, width: 700, height: 128, transform: `scale(${(url * (1 + 0.02 * Math.sin(t * 6))).toFixed(4)})` }}>
        <div style={{ position: "absolute", inset: 0, top: 14, borderRadius: 38, background: LIME_D }} />
        <div style={{ position: "absolute", inset: 0, bottom: 14, borderRadius: 38, background: "linear-gradient(#c9ff90, #a6ff4d)", boxShadow: "inset 0 4px 0 rgba(255,255,255,0.65)", display: "flex", alignItems: "center", justifyContent: "center", ...wide(66, 108, 900, LIME_INK) }}>risebrick.com</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1092, textAlign: "center", fontFamily: UI, fontWeight: 600, fontSize: 27, color: "#6b727c", opacity: url }}>18+ only. Not affiliated with Roblox or Anthropic.</div>
    </>
  );
}

/* ------------------------------------------------------------ sound */

function Sound() {
  const keys = Array.from({ length: Math.floor((T7 - 0.3 - at("Make")) / 0.115) }, (_, i) => ({ at: at("Make") + i * 0.115, file: `key-${(i % 4) + 1}`, volume: 0.26 }));
  const cuts = [T1, T2, T3, T4, T5, T6, T7, T8, T9, T10];
  const fx = [
    { at: 0, file: "impact", volume: 0.45 },
    { at: 0, file: "whoosh-long", volume: 0.4 },
    { at: at("only"), file: "whoosh", volume: 0.4 },
    { at: Math.max(0, T_PULL - 0.35), file: "whoosh-long", volume: 0.5 },
    ...cuts.map((a) => ({ at: a - 0.06, file: "whoosh", volume: 0.4 })),
    ...[at("this"), at("two"), LAND, TPLUG, at("Done"), at("isnt"), at("out"), at("yet"), at("discount")].map((a) => ({ at: a - 0.02, file: "impact", volume: 0.42 })),
    ...[at("map"), at("scripts"), at("shop"), at("things"), at("things") + 0.1].map((a) => ({ at: a, file: "tick", volume: 0.5 })),
    { at: at("launches"), file: "whoosh-long", volume: 0.4 },
    ...keys,
    ...Array.from({ length: 7 }, (_, i) => ({ at: at("risebrickcom") + i * 0.1, file: `key-${(i % 4) + 1}`, volume: 0.24 })),
    ...[at("Download") + 0.2, at("connectors") + 0.06, at("add") + 0.04, at("Risebrick", 2) + 0.33, T7 - 0.14, at("waitlist") + 0.12].map((a) => ({ at: a, file: "click", volume: 0.6 })),
  ];
  return (
    <>
      <Audio src={staticFile("sfx/two-beat.wav")} volume={0.26} />
      <Sequence from={Math.round(VO * 60)} layout="none">
        <Audio src={staticFile("voiceover/two-things.mp3")} volume={1} />
      </Sequence>
      {fx.map((s, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(s.at * 60))} durationInFrames={90} layout="none">
          <Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} />
        </Sequence>
      ))}
    </>
  );
}

/* ------------------------------------------------------------ main */

/** small camera punches on the beats of the sentence */
function camera(t: number) {
  let s = 1 + 0.05 * ez(t, T_PULL - 0.25, T_PULL + 0.1, Easing.inOut(Easing.quad)) * (1 - ez(t, at("two") + 0.02, at("two") + 0.3)); // lean in before the slam
  for (const c of [at("two"), at("AI"), LAND, TPLUG, at("Done"), at("isnt"), at("out"), at("yet"), at("discount")]) s += 0.03 * pulse(t, c, 0.09);
  return { s };
}

/** the last moments already show the opening, so the short loops without a seam */
const LOOP = 39.5;
const STEPS = [T1, T2, T4, T6, T9];

export function TwoThings({ sound = true, half = false }: { sound?: boolean; half?: boolean }) {
  const t = useCurrentFrame() / 60;
  const cam = camera(t);
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: `scale(${cam.s.toFixed(4)})` }}>
        <Scene t={t} a={-1} b={T1 - 0.02}><HookBack t={t} /><GameWheel t={t} /></Scene>
        <Scene t={t} a={TC - 0.1} b={T2 - 0.02}><ClaudeScene t={t} /></Scene>
        <Scene t={t} a={T2} b={T3}><BrickScene t={t} /></Scene>
        <Scene t={t} a={T3} b={T4}><PlugScene t={t} /></Scene>
        <Scene t={t} a={T4} b={T5}><SettingsScene t={t} /></Scene>
        <Scene t={t} a={T5} b={T6}><HandsScene t={t} /></Scene>
        <Scene t={t} a={T6} b={T7 + 0.25}><PromptScene t={t} /></Scene>
        <Scene t={t} a={T7} b={T8}><BuildScene t={t} /></Scene>
        <Scene t={t} a={T8} b={T9}><CatchBack t={t} /></Scene>
        {t > T8 && t < T9 + 0.6 && <Tape t={t} a={at("isnt") + 0.02} y={1110 - 1500 * ez(t, T9 - 0.05, T9 + 0.35, EXPO)} r={-6} dir={1} text="COMING SOON" />}
        <Scene t={t} a={T9} b={T10}><WaitlistScene t={t} /></Scene>
        <Scene t={t} a={T10} b={LOOP}><EndScene t={t} /></Scene>
        <Scene t={t} a={LOOP} b={99} last><HookBack t={t - 40} /><GameWheel t={t - 40} /></Scene>
        <Tiles t={t} />

        <Mascot t={t} half={half} />

        <Scene t={t} a={-1} b={T1 - 0.02}><HookFront t={t} /></Scene>
        <Keyboard t={t} />
        {t > T8 && t < T9 + 0.4 && <Tape t={t} a={at("yet") - 0.05} y={1690 + 400 * ez(t, T9 - 0.05, T9 + 0.35, EXPO)} r={5} dir={-1} text="COMING SOON" h={140} />}
        <NumberBrick t={t} a={T1} b={TC - 0.22} n={1} total={5} />
        <NumberBrick t={t} a={T2} b={at("Risebrick") - 0.42} n={2} total={5} />
        <NumberBrick t={t} a={T4 - 0.16} b={T4 + 0.3} n={3} total={5} />
        <NumberBrick t={t} a={T6 - 0.12} b={T6 + 0.36} n={4} total={5} />
        <NumberBrick t={t} a={T9 - 0.1} b={T9 + 0.36} n={5} total={5} />
        <StepBar t={t} starts={STEPS} end={T10} />
        <Captions t={t} y={1212} hide={[[0, at("Number") - 0.05], [at("Make") - 0.08, T7 + 0.1], [T8, T9 + 0.05], [T10 - 0.05, 99]]} />
      </AbsoluteFill>
      {sound && <Sound />}
    </AbsoluteFill>
  );
}
