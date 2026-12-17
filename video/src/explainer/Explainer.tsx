/**
 * Risebrick explainer, 16:9, 60 fps, ~58 s (render at --scale=2 for 4K).
 * Keynote look: white and deep-blue slides, big tight sans headlines with an
 * italic serif accent, real Roblox chart thumbnails (public/roblox, snapshot
 * 17 Dec 2026, they belong to their creators and are only shown as the
 * trending originals), then a walkthrough on risebrick.com in a browser.
 * Everything after "Step one" is a product demo and is labelled as such; the
 * built world is a concept render ("Illustration"), never a real game.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { LogoMark } from "../components/Logo";
import {
  DURATION,
  FPS,
  T_CHARTS,
  T_EGG,
  T_END,
  T_FLOW,
  T_IDEA,
  T_MONDAY,
  T_SHOW,
  T_STEP1,
  T_TRICK,
  T_TWIST,
  T_WHOLE,
  VO,
  wordAt,
  wordEnd,
} from "./timing";

export const EXPLAINER_FPS = FPS;
export const EXPLAINER_DURATION = DURATION;

/* ------------------------------------------------------------------ look */

const SANS = "Geist, ui-sans-serif, system-ui, sans-serif";
const SERIF = "'Instrument Serif', Georgia, serif";
const INK = "#0b0c0e";
const PAPER = "#f4f5f7";
const BLUE = "#1d63ff";
const BLUE_SOFT = "#9cc0ff";
const LIME = "#a6ff4d";
const LIME_EDGE = "#3f8a12";
const LIME_INK = "#0b1404";
const RED = "#ff4d5e";
const GREY = "#8b9098";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const INOUT = Easing.bezier(0.65, 0, 0.35, 1);
const f = (s: number) => Math.round(s * FPS);
const ez = (t: number, a: number, b: number, fn: (x: number) => number = OUT) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: fn });
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const sp = (t: number, at: number, cfg: { damping?: number; stiffness?: number; mass?: number } = {}) =>
  t < at ? 0 : spring({ frame: (t - at) * FPS, fps: FPS, config: { damping: 16, stiffness: 150, mass: 1, ...cfg } });

const thumb = (id: number, k = 0) => staticFile(`roblox/img/${id}_t${k}.png`);
const hd = (id: number, k = 0) => staticFile(`roblox/hd/${id}_t${k}.jpg`);
const icon = (id: number) => staticFile(`roblox/img/${id}_icon.png`);

/* Real chart games (snapshot 2026-12-17, public Roblox API) */
const EGG = 10775691788; // Throw An Egg Into Space · Top Trending #5 · 81,709,252 visits · created 2026-11-10
const AI = 10776505075; // Build an AI · Top Trending #3 · 23.0M visits · created 2026-11-14
const AREA = 10776816185; // Road to Area 51 · Top Trending #2 · 84.2M visits · created 2026-11-15
const SNIPE = 10776692342; // Snipe For Animals · Up-and-coming #4 · 190.4M visits · created 2026-11-14
const ANIME = 10774764208; // Anime Pixel Legends · Top Trending #1
const PATROL = 10768372261; // Patrol Sim
const PLANE = 10778312932; // Real Plane Damage
const SLIP = 10776720353; // DONT SLIP

/** Scene window: fades/blurs in over `inDur` from `a`, out over `outDur` after `b`. */
function useScene(t: number, a: number, b: number, inDur = 0.45, outDur = 0.35) {
  const visible = t >= a - 0.001 && t < b + outDur;
  const pin = ez(t, a, a + inDur);
  const pout = b === Infinity ? 0 : ez(t, b, b + outDur, INOUT);
  return { visible, pin, pout, local: t - a };
}

function SceneBox({ t, a, b, bg, children, inDur = 0.45, outDur = 0.35, z = 0 }: { t: number; a: number; b: number; bg: string; children: React.ReactNode; inDur?: number; outDur?: number; z?: number }) {
  const { visible, pin, pout } = useScene(t, a, b, inDur, outDur);
  if (!visible) return null;
  const blur = (1 - pin) * 16 + pout * 14;
  return (
    <AbsoluteFill
      style={{
        zIndex: z,
        background: bg,
        opacity: pin * (1 - pout),
        transform: `scale(${lerp(1.045, 1, pin) * lerp(1, 0.975, pout)})`,
        filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
        overflow: "hidden",
      }}
    >
      {children}
    </AbsoluteFill>
  );
}

/** One word (or phrase) that blurs and slides in at `at`. */
function W({ t, at, children, accent, color, size, dur = 0.45 }: { t: number; at: number; children: React.ReactNode; accent?: boolean; color?: string; size?: number; dur?: number }) {
  const p = ez(t, at, at + dur);
  return (
    <span
      style={{
        display: "inline-block",
        opacity: p,
        transform: `translate3d(0, ${(1 - p) * 0.22}em, 0)`,
        filter: p < 0.99 ? `blur(${(1 - p) * 10}px)` : undefined,
        fontFamily: accent ? SERIF : undefined,
        fontStyle: accent ? "italic" : undefined,
        fontWeight: accent ? 400 : undefined,
        letterSpacing: accent ? "-0.02em" : undefined,
        fontSize: accent && size ? size * 1.12 : undefined,
        color,
        paddingRight: accent ? "0.04em" : undefined,
      }}
    >
      {children}
    </span>
  );
}

const headline = (size: number, color: string): React.CSSProperties => ({
  fontFamily: SANS,
  fontWeight: 700,
  fontSize: size,
  letterSpacing: "-0.05em",
  lineHeight: 1.02,
  color,
});

function Label({ children, color = GREY, size = 20 }: { children: React.ReactNode; color?: string; size?: number }) {
  return <div style={{ fontFamily: SANS, fontSize: size, fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color }}>{children}</div>;
}

/** Cheap big blur: a small image blurred, then scaled up. */
function BlurBackdrop({ src, opacity = 0.5, scale = 1 }: { src: string; opacity?: number; scale?: number }) {
  return (
    <div style={{ position: "absolute", left: 960 - 192, top: 540 - 108, width: 384, height: 216, transform: `scale(${5.6 * scale})`, opacity }}>
      <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "blur(9px) saturate(1.25)" }} />
    </div>
  );
}

function Vignette({ strength = 0.55 }: { strength?: number }) {
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 70% at 50% 48%, rgba(0,0,0,0) 40%, rgba(0,0,0,${strength}) 100%)` }} />;
}

const BLUE_BG = "radial-gradient(ellipse 90% 80% at 50% 35%, #3d8bff 0%, #1a56e0 45%, #0b2f96 100%)";

/* ----------------------------------------------------------- 1. the hook */

function fmtM(v: number) {
  return `${v.toFixed(1)}M`;
}

function Hook({ t }: { t: number }) {
  const a = 0;
  const b = T_EGG;
  const tNum = wordAt("81");
  const tVisits = wordAt("visits");
  const tWeeks = wordAt("five");
  const enter = ez(t, 0.0, 0.9);
  const side = ez(t, tNum - 0.2, tNum + 0.5, INOUT);
  const count = ez(t, tNum, wordEnd("million") + 0.15, Easing.bezier(0.2, 0.8, 0.3, 1));
  const cw = lerp(1180, 860, side);
  const ch = cw * 0.5625;
  const cx = lerp(960, 610, side);
  const cy = lerp(560, 560, side);
  const push = 1 + (t - a) * 0.006;
  return (
    <SceneBox t={t} a={a} b={b} bg="#060708" inDur={0.01}>
      <BlurBackdrop src={thumb(EGG, 0)} opacity={0.55 * enter} />
      <AbsoluteFill style={{ background: "rgba(6,7,8,0.45)" }} />
      <Vignette strength={0.7} />
      <div style={{ position: "absolute", inset: 0, perspective: 1600 }}>
        <div
          style={{
            position: "absolute",
            left: cx - cw / 2,
            top: cy - ch / 2,
            width: cw,
            height: ch,
            transform: `translate3d(0, ${(1 - enter) * 60}px, 0) rotateX(${(1 - enter) * 16}deg) scale(${lerp(0.88, 1, enter) * push})`,
            opacity: enter,
          }}
        >
          <div style={{ position: "absolute", left: 0, top: -92, display: "flex", alignItems: "center", gap: 18, opacity: ez(t, 0.35, 0.9) }}>
            <Img src={icon(EGG)} style={{ width: 62, height: 62, borderRadius: 15, boxShadow: "0 8px 24px rgba(0,0,0,0.5)" }} />
            <div>
              <div style={{ fontFamily: SANS, fontWeight: 650, fontSize: 30, color: "#fff", letterSpacing: "-0.02em" }}>Throw An Egg Into Space</div>
              <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 20, color: "#a3a9b3", marginTop: 2 }}>#5 on Roblox Top Trending</div>
            </div>
          </div>
          <div style={{ position: "absolute", inset: 0, borderRadius: 30, overflow: "hidden", boxShadow: "0 40px 120px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.08)" }}>
            <Img src={hd(EGG, 0)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.02 + (t - a) * 0.01})` }} />
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 1110, top: 300, width: 760, opacity: side }}>
        <div style={{ ...headline(210, "#fff"), fontVariantNumeric: "tabular-nums", transform: `translate3d(${(1 - side) * 60}px,0,0)` }}>{fmtM(81.7 * count)}</div>
        <div style={{ ...headline(60, "#c9ced6"), marginTop: 6 }}>
          <W t={t} at={tVisits - 0.05}>visits</W>{" "}
          <W t={t} at={tWeeks - 0.15} accent color={BLUE_SOFT} size={60}>
            in about 5 weeks
          </W>
        </div>
        <div style={{ fontFamily: SANS, fontSize: 21, color: "#7b818a", marginTop: 40, opacity: ez(t, tWeeks, tWeeks + 0.5) }}>Public Roblox data · created Nov 10, 2026 · as of Dec 17</div>
      </div>
    </SceneBox>
  );
}

/* ------------------------------------------------- 2. "you throw an egg" */

function EggThrow({ t }: { t: number }) {
  const a = T_EGG;
  const b = T_WHOLE;
  const tInto = wordAt("into") - 0.1;
  const tSpace = wordAt("space");
  const swap = ez(t, tInto, tInto + 0.35, INOUT);
  const punch = sp(t, tSpace, { damping: 11, stiffness: 220 });
  const w = 1440;
  const h = 810;
  const s = 1 + (t - a) * 0.012 + punch * 0.03 - ez(t, tSpace, tSpace + 0.6) * 0.03;
  const words: [string, number][] = [
    ["You", wordAt("You")],
    ["throw", wordAt("throw")],
    ["an", wordAt("an")],
    ["egg", wordAt("egg")],
    ["into", wordAt("into")],
    ["space.", tSpace],
  ];
  return (
    <SceneBox t={t} a={a} b={b} bg="#060708" z={1}>
      <BlurBackdrop src={thumb(EGG, swap > 0.5 ? 0 : 3)} opacity={0.5} />
      <AbsoluteFill style={{ background: "rgba(6,7,8,0.5)" }} />
      <Vignette strength={0.7} />
      <div style={{ position: "absolute", left: 960 - w / 2, top: 520 - h / 2, width: w, height: h, borderRadius: 34, overflow: "hidden", transform: `scale(${s})`, boxShadow: "0 50px 140px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.08)" }}>
        <Img src={hd(EGG, 3)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.04 + (t - a) * 0.02})` }} />
        <Img
          src={hd(EGG, 0)}
          style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", opacity: swap, transform: `scale(${lerp(1.18, 1.04, swap) + Math.max(0, t - tInto) * 0.03})`, filter: swap < 0.99 ? `blur(${(1 - swap) * 12}px)` : undefined }}
        />
        <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 32%)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 64, textAlign: "center", ...headline(64, "#fff"), letterSpacing: "-0.03em", textShadow: "0 4px 24px rgba(0,0,0,0.6)" }}>
          {words.map(([w, at], i) => (
            <span key={i}>
              <W t={t} at={at - 0.04} dur={0.3}>
                {w}
              </W>{" "}
            </span>
          ))}
        </div>
      </div>
    </SceneBox>
  );
}

/* -------------------------------------------- 3. "that's the whole game" */

function WholeGame({ t }: { t: number }) {
  const a = T_WHOLE;
  const b = T_CHARTS;
  const pop = sp(t, a + 0.05, { damping: 13 });
  const float = Math.sin((t - a) * 2.2) * 8;
  return (
    <SceneBox t={t} a={a} b={b} bg={PAPER} z={2}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 60% 55% at 50% 40%, #ffffff 0%, rgba(255,255,255,0) 70%)" }} />
      <div style={{ position: "absolute", left: 960 - 120, top: 200 + float, width: 240, height: 240, perspective: 900 }}>
        <Img
          src={icon(EGG)}
          style={{
            width: 240,
            height: 240,
            borderRadius: 56,
            transform: `scale(${pop}) rotateX(${(1 - pop) * 30 + 8}deg) rotateY(${Math.sin((t - a) * 1.6) * 10}deg)`,
            boxShadow: "0 40px 80px rgba(20,40,90,0.28), 0 8px 20px rgba(20,40,90,0.18)",
          }}
        />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, textAlign: "center", ...headline(150, INK) }}>
        <W t={t} at={wordAt("That's") - 0.05}>That's</W> <W t={t} at={wordAt("the")}>the</W>{" "}
        <W t={t} at={wordAt("whole") - 0.05} accent color={BLUE} size={150}>
          whole game.
        </W>
      </div>
    </SceneBox>
  );
}

/* ------------------------------------------- 4. charts full of ideas */

const THUMB_COUNTS: [number, number][] = [
  [10774764208, 2], [10776816185, 4], [10776505075, 4], [5569032992, 4], [10775691788, 4], [10768372261, 4], [10776720353, 4], [10778312932, 4],
  [4227209361, 3], [10780711325, 4], [10780320827, 3], [10774617307, 4], [10774649708, 4], [10779609311, 4], [10776973448, 4], [10775003394, 4],
  [10323282681, 4], [10778887318, 4], [10777508357, 4], [10780095983, 4], [10779613180, 4], [10779440287, 2], [10776692342, 4], [10780237328, 3],
  [10778768941, 3], [10779812821, 4], [10773435967, 4], [10781071412, 2], [10778151187, 4], [10778296594, 4], [10779881666, 4], [10780718533, 4],
  [9297902951, 4], [7398552394, 4], [7008097940, 4], [10778957500, 4], [10774538332, 4], [10773025436, 4], [10779029179, 3], [10778193214, 4],
];
const COLS = 10;
const ROWS = 7;
const GRID: [number, number][] = Array.from({ length: COLS * ROWS }, (_, i) => {
  const [id, n] = THUMB_COUNTS[(i * 7) % THUMB_COUNTS.length];
  return [id, Math.floor(i / THUMB_COUNTS.length + i) % n];
});

function Charts({ t }: { t: number }) {
  const a = T_CHARTS;
  const b = T_FLOW;
  const tw = 250;
  const th = 141;
  const gap = 18;
  const gw = COLS * (tw + gap);
  const scroll = (t - a) * 34;
  return (
    <SceneBox t={t} a={a} b={b} bg={PAPER} z={3}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 80, display: "flex", flexDirection: "column", alignItems: "center", gap: 22, zIndex: 2 }}>
        <div style={{ opacity: ez(t, a + 0.1, a + 0.6) }}>
          <Label>Roblox charts · Dec 17, 2026</Label>
        </div>
        <div style={{ ...headline(112, INK) }}>
          <W t={t} at={wordAt("charts") - 0.25}>The charts are</W>{" "}
          <W t={t} at={wordAt("full") - 0.05} accent color={BLUE} size={112}>
            full of ideas.
          </W>
        </div>
      </div>
      <div style={{ position: "absolute", left: 960 - gw / 2, top: 400, width: gw, height: 1400, perspective: 1500, perspectiveOrigin: "50% 0%" }}>
        <div style={{ position: "absolute", inset: 0, transform: `rotateX(52deg) rotateZ(-8deg) translate3d(0, ${-scroll}px, 0)`, transformOrigin: "50% 0%" }}>
          {GRID.map(([id, k], i) => {
            const col = i % COLS;
            const row = Math.floor(i / COLS);
            const dist = Math.hypot(col - COLS / 2, row);
            const p = sp(t, a + 0.15 + dist * 0.06, { damping: 14, stiffness: 120 });
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: col * (tw + gap),
                  top: row * (th + gap),
                  width: tw,
                  height: th,
                  borderRadius: 14,
                  overflow: "hidden",
                  opacity: Math.min(1, p * 1.4),
                  transform: `translate3d(0, ${(1 - p) * 120}px, ${(1 - p) * 160}px)`,
                  boxShadow: "0 18px 30px rgba(15,30,70,0.22)",
                }}
              >
                <Img src={thumb(id, k)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            );
          })}
        </div>
      </div>
      <AbsoluteFill style={{ background: `linear-gradient(to bottom, ${PAPER} 0%, ${PAPER} 33%, rgba(244,245,247,0) 46%, rgba(244,245,247,0) 88%, rgba(244,245,247,0.8) 100%)`, pointerEvents: "none" }} />
    </SceneBox>
  );
}

/* --------------------------------------------------- 5. coverflow */

const FLOW: { id: number; name: string; stat: string }[] = [
  { id: ANIME, name: "Anime Pixel Legends", stat: "198M visits" },
  { id: PATROL, name: "Patrol Sim", stat: "30M visits" },
  { id: AI, name: "Build an AI", stat: "23M visits" },
  { id: AREA, name: "Road to Area 51", stat: "84M visits" },
  { id: SNIPE, name: "Snipe For Animals", stat: "190M visits" },
  { id: PLANE, name: "Real Plane Damage", stat: "15M visits" },
  { id: SLIP, name: "DONT SLIP", stat: "23M visits" },
];
const FLOW_RANK: Record<number, string> = { [AI]: "#3 Top Trending", [AREA]: "#2 Top Trending", [SNIPE]: "#4 Up-and-coming" };

function Coverflow({ t }: { t: number }) {
  const a = T_FLOW;
  const b = T_IDEA;
  const t2 = wordAt("road") - 0.12;
  const t3 = wordAt("snipe") - 0.12;
  const cpos = 2 + sp(t, t2, { damping: 18, stiffness: 120 }) + sp(t, t3, { damping: 18, stiffness: 120 }) - (1 - ez(t, a, a + 0.9)) * 0.6;
  const cw = 820;
  const chh = cw * 0.5625;
  return (
    <SceneBox t={t} a={a} b={b} bg="#07080a" z={4}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 60% 50% at 50% 45%, #1a2233 0%, #07080a 75%)" }} />
      <div style={{ position: "absolute", left: 80, top: 64, opacity: ez(t, a + 0.2, a + 0.7) }}>
        <Label color="#6f7681">Climbing Roblox right now · Dec 17, 2026</Label>
      </div>
      <div style={{ position: "absolute", inset: 0, perspective: 1800 }}>
        {FLOW.map((g, i) => {
          const d = i - cpos;
          const ad = Math.abs(d);
          if (ad > 3.2) return null;
          const x = Math.sign(d) * (ad < 1 ? ad * 560 : 560 + (ad - 1) * 260);
          const rot = -Math.max(-1, Math.min(1, d)) * 46;
          const sc = 1 - Math.min(1, ad) * 0.24 - Math.max(0, ad - 1) * 0.06;
          const dim = Math.min(0.62, ad * 0.42);
          const center = Math.max(0, 1 - ad * 1.6);
          return (
            <div
              key={g.id}
              style={{
                position: "absolute",
                left: 960 - cw / 2,
                top: 470 - chh / 2,
                width: cw,
                height: chh,
                zIndex: 100 - Math.round(ad * 10),
                transform: `translate3d(${x}px, 0, ${-ad * 180}px) rotateY(${rot}deg) scale(${sc})`,
              }}
            >
              <div style={{ position: "absolute", inset: 0, borderRadius: 26, overflow: "hidden", boxShadow: "0 40px 90px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.08)" }}>
                <Img src={hd(g.id, 0)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                <AbsoluteFill style={{ background: `rgba(7,8,10,${dim})` }} />
              </div>
              <div style={{ position: "absolute", left: 0, right: 0, top: chh + 30, textAlign: "center", opacity: 1 - Math.min(1, ad) * 0.55 }}>
                <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: lerp(30, 46, center), color: "#fff", letterSpacing: "-0.03em" }}>{g.name}</div>
                <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: lerp(24, 28, center), color: center > 0.5 ? BLUE_SOFT : "#7d838c", marginTop: 6 }}>
                  {g.stat}
                  {FLOW_RANK[g.id] && center > 0.3 ? <span style={{ color: "#7d838c" }}> · {FLOW_RANK[g.id]}</span> : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </SceneBox>
  );
}

/* -------------------------------------------- 6. one simple idea each */

const IDEAS = [
  { id: AI, name: "Build an AI", idea: "Build a PC, grow it into a data center", visits: 23.0, rank: "#3 Top Trending", age: "33 days old" },
  { id: AREA, name: "Road to Area 51", idea: "Drive a truck 51 miles into alien land", visits: 84.2, rank: "#2 Top Trending", age: "32 days old" },
  { id: SNIPE, name: "Snipe For Animals", idea: "Snipe animals from far away, keep them", visits: 190.4, rank: "#4 Up-and-coming", age: "33 days old" },
];

function Ideas({ t }: { t: number }) {
  const a = T_IDEA;
  const b = T_TRICK;
  const tClimb = wordAt("climbing");
  return (
    <SceneBox t={t} a={a} b={b} bg={PAPER} z={5}>
      <div style={{ position: "absolute", left: 150, top: 110, ...headline(104, INK) }}>
        <div>
          <W t={t} at={wordAt("One") - 0.05}>One simple idea each.</W>
        </div>
        <div>
          <W t={t} at={tClimb - 0.08}>Climbing</W>{" "}
          <W t={t} at={tClimb + 0.25} accent color={BLUE} size={104}>
            fast.
          </W>
        </div>
      </div>
      {IDEAS.map((g, i) => {
        const at = a + 0.25 + i * 0.22;
        const p = ez(t, at, at + 0.6);
        const bar = ez(t, at + 0.25, at + 1.3, Easing.bezier(0.3, 0.9, 0.3, 1));
        const y = 470 + i * 175;
        const bw = (g.visits / 190.4) * 760;
        return (
          <div key={g.id} style={{ position: "absolute", left: 150, top: y, width: 1700, height: 140, opacity: p, transform: `translate3d(${(1 - p) * 80}px,0,0)`, filter: p < 0.99 ? `blur(${(1 - p) * 8}px)` : undefined }}>
            <Img src={icon(g.id)} style={{ position: "absolute", left: 0, top: 10, width: 112, height: 112, borderRadius: 26, boxShadow: "0 14px 30px rgba(15,30,70,0.2)" }} />
            <div style={{ position: "absolute", left: 144, top: 18, width: 560 }}>
              <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 38, color: INK, letterSpacing: "-0.03em" }}>{g.name}</div>
              <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 25, color: "#5d636c", marginTop: 6 }}>{g.idea}</div>
              <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 19, color: BLUE, marginTop: 8 }}>{g.rank}</div>
            </div>
            <div style={{ position: "absolute", left: 740, top: 52, width: 760, height: 26, borderRadius: 13, background: "#e3e6eb" }} />
            <div style={{ position: "absolute", left: 740, top: 52, width: Math.max(26, bw * bar), height: 26, borderRadius: 13, background: `linear-gradient(90deg, #6aa2ff, ${BLUE})`, boxShadow: "0 6px 18px rgba(29,99,255,0.3)" }} />
            <div style={{ position: "absolute", left: 740 + Math.max(26, bw * bar) + 22, top: 34, whiteSpace: "nowrap" }}>
              <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 40, color: INK, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>{(g.visits * bar).toFixed(g.visits < 100 ? 1 : 0)}M</div>
              <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 20, color: GREY, marginTop: -2 }}>visits · {g.age}</div>
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 150, bottom: 54, fontFamily: SANS, fontSize: 19, color: "#9aa0a8", opacity: ez(t, a + 0.8, a + 1.3) }}>Public Roblox data, Dec 17, 2026. Visits since each game was created.</div>
    </SceneBox>
  );
}

/* ---------------------------------------------- 7. the trick: twist */

function Trick({ t }: { t: number }) {
  const a = T_TRICK;
  const b = T_SHOW;
  const swap = ez(t, T_TWIST - 0.1, T_TWIST + 0.4, INOUT);
  const draw = ez(t, a + 0.1, T_TWIST + 0.2, Easing.bezier(0.4, 0, 0.2, 1));
  // rising line across the slide
  const pts = Array.from({ length: 60 }, (_, i) => {
    const x = (i / 59) * 2000 - 40;
    const k = i / 59;
    const y = 900 - k * k * 640 - Math.sin(k * 14) * 26 * (1 - k * 0.5);
    return [x, y] as const;
  });
  const n = Math.max(2, Math.round(draw * pts.length));
  const path = pts.slice(0, n).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const head = pts[n - 1];
  return (
    <SceneBox t={t} a={a} b={b} bg={BLUE_BG} z={6}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path d={path} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={head[0]} cy={head[1]} r={12} fill="#fff" opacity={0.85} />
        <circle cx={head[0]} cy={head[1]} r={30} fill="#fff" opacity={0.12} />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 380, textAlign: "center", ...headline(124, "#fff"), opacity: 1 - swap, transform: `translate3d(0, ${-swap * 80}px, 0)`, filter: swap > 0.01 ? `blur(${swap * 14}px)` : undefined }}>
        <div>
          <W t={t} at={wordAt("catch") - 0.1}>Catch the idea</W>
        </div>
        <div>
          <W t={t} at={wordAt("while") - 0.05} accent color={BLUE_SOFT} size={124}>
            while it's rising.
          </W>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 380, textAlign: "center", ...headline(124, "#fff"), opacity: swap, transform: `translate3d(0, ${(1 - swap) * 80}px, 0)` }}>
        <div>
          <W t={t} at={T_TWIST}>Then give it</W>
        </div>
        <div>
          <W t={t} at={wordAt("your") - 0.05} accent color={BLUE_SOFT} size={124}>
            your own twist.
          </W>
        </div>
      </div>
    </SceneBox>
  );
}

/* -------------------------------------------- 8. "I'll show you how" */

function ShowHow({ t }: { t: number }) {
  const a = T_SHOW;
  const b = T_STEP1;
  const pop = sp(t, a + 0.05, { damping: 14 });
  const sweep = ez(t, a + 0.2, b + 0.1, Easing.linear);
  const r = 220;
  const cx = 1390;
  const cy = 540;
  const ang = -Math.PI / 2 + sweep * Math.PI * 2;
  const arc = (p: number) => {
    const e = -Math.PI / 2 + Math.min(0.9999, p) * Math.PI * 2;
    const large = p > 0.5 ? 1 : 0;
    return `M ${cx} ${cy - (r - 34)} A ${r - 34} ${r - 34} 0 ${large} 1 ${cx + Math.cos(e) * (r - 34)} ${cy + Math.sin(e) * (r - 34)}`;
  };
  return (
    <SceneBox t={t} a={a} b={b} bg={PAPER} z={7}>
      <div style={{ position: "absolute", left: 160, top: 360, ...headline(136, INK) }}>
        <div>
          <W t={t} at={wordAt("I'll") - 0.05}>I'll show you</W>
        </div>
        <div>
          <W t={t} at={wordAt("how") - 0.05} accent color={BLUE} size={136}>
            how.
          </W>
          <span style={{ fontSize: 44, letterSpacing: "-0.02em", color: GREY, marginLeft: 26, fontWeight: 600 }}>
            <W t={t} at={wordAt("few") - 0.1}>In a few seconds.</W>
          </span>
        </div>
      </div>
      <div style={{ position: "absolute", left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: r, background: "linear-gradient(145deg, #ffffff, #e7e9ee)", boxShadow: "30px 30px 70px rgba(20,30,60,0.16), -20px -20px 60px rgba(255,255,255,0.9)", transform: `scale(${pop})` }} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, transform: `scale(${pop})`, transformOrigin: `${cx}px ${cy}px` }}>
        {Array.from({ length: 60 }, (_, i) => {
          const an = (i / 60) * Math.PI * 2;
          const big = i % 5 === 0;
          const r1 = r - 12;
          const r2 = r - (big ? 26 : 19);
          return <line key={i} x1={cx + Math.cos(an) * r1} y1={cy + Math.sin(an) * r1} x2={cx + Math.cos(an) * r2} y2={cy + Math.sin(an) * r2} stroke={big ? "#9aa0a8" : "#d0d4da"} strokeWidth={big ? 3 : 2} strokeLinecap="round" />;
        })}
        <path d={arc(sweep)} fill="none" stroke={BLUE} strokeWidth={10} strokeLinecap="round" opacity={sweep > 0.01 ? 1 : 0} />
        <line x1={cx} y1={cy} x2={cx + Math.cos(ang) * (r - 60)} y2={cy + Math.sin(ang) * (r - 60)} stroke={INK} strokeWidth={6} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={12} fill={INK} />
      </svg>
    </SceneBox>
  );
}

/* ------------------------------------------------- 9. the walkthrough */

const BX = 180;
const BY = 112;
const BW = 1560;
const BH = 880;
const CHROME = 60;
const SIDEBAR = 248;
const MX = SIDEBAR + 48; // main content left (browser-local)
const MW = BW - SIDEBAR - 96;

const URL_TEXT = "risebrick.com";
const TWIST = "Throw a snowball into space. Planets freeze into pets.";
const T_URL_CLICK = wordAt("go") - 0.12;
const T_URL_TYPE = T_URL_CLICK + 0.12;
const T_URL_DONE = wordEnd(".com") - 0.1;
const T_LOAD = T_URL_DONE + 0.1;
const T_PICK_CLICK = wordAt("charts", 1) - 0.12;
const T_BUILDER = T_PICK_CLICK + 0.25;
const T_NAME = wordAt("name");
const T_MAP = wordAt("map");
const T_CODE = wordAt("code");
const T_FIELD_CLICK = wordAt("type") - 0.22;
const T_TYPE_A = T_FIELD_CLICK + 0.12;
const T_TYPE_B = wordAt("Step", 2) + 0.55;
const T_BUILD = wordAt("build", 1) + 0.02;
const T_STAGE = T_BUILD + 0.3;
const T_S1 = wordAt("scripts") + 0.2;
const T_S2 = wordAt("map", 1) + 0.15;
const T_S3 = wordAt("tests") + 0.45;
const T_S4 = wordAt("see") + 0.3;
const T_PUBLISH_CLICK = wordAt("publish") + 0.05;
const T_LIVE = wordAt("Roblox", 1) + 0.05;

/** Rows of the trend list: real Top Trending order, 17 Dec 2026. */
const ROWS_T = [
  { id: ANIME, rank: 1, name: "Anime Pixel Legends", players: "1,203,251", visits: "198.0M", age: "42 d" },
  { id: AREA, rank: 2, name: "Road to Area 51", players: "66,773", visits: "84.2M", age: "32 d" },
  { id: AI, rank: 3, name: "Build an AI", players: "35,349", visits: "23.0M", age: "33 d" },
  { id: 5569032992, rank: 4, name: "Dandy's World", players: "98,433", visits: "8.28B", age: "2 y" },
  { id: EGG, rank: 5, name: "Throw An Egg Into Space", players: "71,032", visits: "81.7M", age: "37 d" },
  { id: PATROL, rank: 6, name: "Patrol Sim", players: "20,045", visits: "30.0M", age: "81 d" },
];
const ROW_Y0 = CHROME + 210;
const ROW_H = 92;
const EGG_ROW = 4;
const PICK_BTN = { x: BW - 48 - 176, y: ROW_Y0 + EGG_ROW * ROW_H + (ROW_H - 46) / 2, w: 176, h: 46 };

// builder layout (browser-local)
const TB_Y = CHROME + 112; // trend bar
const KEEP_Y = CHROME + 222; // mechanic panel
const NEW_Y = CHROME + 364; // always-new tiles
const FIELD_Y = CHROME + 604; // twist field
const FIELD_H = 150;
const BUILD_BTN = { x: MX + MW - 24 - 150, y: FIELD_Y + FIELD_H - 18 - 52, w: 150, h: 52 };
// build stage
const STAGE = { x: MX, y: CHROME + 40, w: 800, h: 640 };
const PUB_BTN = { x: MX + 850, y: CHROME + 560, w: MW - 850, h: 72 };

type Key = [number, number, number, number]; // time, scale, focus x, focus y (screen coords of the browser layout)
const CAM: Key[] = [
  [T_STEP1, 0.94, 960, 560],
  [T_URL_CLICK - 0.1, 1.45, 960, 270],
  [T_LOAD + 0.35, 1.0, 960, 556],
  [T_PICK_CLICK - 0.6, 1.14, 1160, 600],
  [T_BUILDER + 0.4, 1.0, 960, 556],
  [wordAt("only") - 0.2, 1.3, BX + MX + MW / 2, BY + KEEP_Y + 150],
  [wordAt("Step", 1) - 0.1, 1.32, BX + MX + MW / 2, BY + FIELD_Y + 40],
  [T_STAGE + 0.25, 1.0, 960, 556],
  [T_S3 + 0.5, 1.0, 960, 556],
  [T_PUBLISH_CLICK - 0.5, 1.3, BX + PUB_BTN.x + PUB_BTN.w / 2 - 120, BY + PUB_BTN.y - 60],
  [T_MONDAY, 1.33, BX + PUB_BTN.x + PUB_BTN.w / 2 - 120, BY + PUB_BTN.y - 70],
];

function camAt(t: number) {
  if (t <= CAM[0][0]) return CAM[0];
  for (let i = 1; i < CAM.length; i++) {
    const k = CAM[i];
    if (t <= k[0]) {
      const p = CAM[i - 1];
      const dur = Math.min(0.85, k[0] - p[0]);
      const e = INOUT(Math.max(0, Math.min(1, (t - (k[0] - dur)) / dur)));
      return [t, lerp(p[1], k[1], e), lerp(p[2], k[2], e), lerp(p[3], k[3], e)] as Key;
    }
  }
  return CAM[CAM.length - 1];
}

type Pt = [number, number];
// cursor in browser-local coords
const MOVES: [number, Pt][] = [
  [T_STEP1 + 0.1, [900, 520]],
  [T_URL_CLICK, [700, 32]],
  [T_LOAD + 0.3, [760, 300]],
  [T_PICK_CLICK - 0.45, [PICK_BTN.x + 90, PICK_BTN.y + 26]],
  [T_PICK_CLICK, [PICK_BTN.x + 88, PICK_BTN.y + 25]],
  [T_BUILDER + 0.6, [1180, 330]],
  [T_FIELD_CLICK, [MX + 300, FIELD_Y + 58]],
  [T_TYPE_B + 0.2, [MX + 760, FIELD_Y + 120]],
  [T_BUILD, [BUILD_BTN.x + 80, BUILD_BTN.y + 28]],
  [T_STAGE + 0.7, [1180, 790]],
  [T_PUBLISH_CLICK - 0.35, [PUB_BTN.x + PUB_BTN.w / 2 - 20, PUB_BTN.y + 38]],
  [T_PUBLISH_CLICK, [PUB_BTN.x + PUB_BTN.w / 2 - 22, PUB_BTN.y + 37]],
  [T_MONDAY, [PUB_BTN.x + PUB_BTN.w / 2 + 30, PUB_BTN.y + 60]],
];
const CLICKS = [T_URL_CLICK, T_PICK_CLICK, T_FIELD_CLICK, T_BUILD, T_PUBLISH_CLICK];

function cursorPos(t: number): Pt {
  if (t <= MOVES[0][0]) return MOVES[0][1];
  for (let i = 1; i < MOVES.length; i++) {
    const [at, p] = MOVES[i];
    if (t <= at) {
      const prev = MOVES[i - 1];
      const dur = Math.min(0.6, at - prev[0]);
      const k = INOUT(Math.max(0, Math.min(1, (t - (at - dur)) / dur)));
      const s = prev[1];
      const mx = (s[0] + p[0]) / 2 + (p[1] - s[1]) * 0.12;
      const my = (s[1] + p[1]) / 2 - (p[0] - s[0]) * 0.12;
      return [(1 - k) * (1 - k) * s[0] + 2 * (1 - k) * k * mx + k * k * p[0], (1 - k) * (1 - k) * s[1] + 2 * (1 - k) * k * my + k * k * p[1]];
    }
  }
  return MOVES[MOVES.length - 1][1];
}

function Pointer({ t, scale }: { t: number; scale: number }) {
  const [x, y] = cursorPos(t);
  const press = Math.max(0, ...CLICKS.map((c) => (t >= c - 0.05 && t < c + 0.15 ? Math.sin(((t - c + 0.05) / 0.2) * Math.PI) : 0)));
  return (
    <>
      {CLICKS.map((c) => {
        if (t < c || t > c + 0.55) return null;
        const k = ez(t, c, c + 0.55);
        const at = cursorPos(c);
        return <div key={c} style={{ position: "absolute", left: at[0] - 50, top: at[1] - 50, width: 100, height: 100, borderRadius: 50, border: `${4 / scale}px solid ${BLUE}`, background: "rgba(29,99,255,0.12)", opacity: 1 - k, transform: `scale(${lerp(0.2, 1.25, k) / scale})` }} />;
      })}
      <svg width={52} height={52} viewBox="0 0 32 32" style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `scale(${(1 - press * 0.16) / scale})`, filter: "drop-shadow(0 5px 8px rgba(0,0,0,0.4))", zIndex: 80 }}>
        <path d="M3 2 L3 25 L9.2 19.4 L13.2 28.6 L17.4 26.8 L13.5 17.8 L22 17.8 Z" fill="#ffffff" stroke="#0a0a0c" strokeWidth="1.7" strokeLinejoin="round" />
      </svg>
    </>
  );
}

function typed(text: string, t: number, a: number, b: number) {
  if (t <= a) return "";
  if (t >= b) return text;
  const u = (t - a) / (b - a);
  const n = Math.floor(text.length * Math.min(1, u + Math.sin(u * 23) * 0.02));
  return text.slice(0, Math.max(0, n));
}
const caretOn = (t: number) => Math.floor(t * 2.4) % 2 === 0;

function GameButton({ w, h, label, size = 17, pressed = 0, style }: { w: number; h: number; label: React.ReactNode; size?: number; pressed?: number; style?: React.CSSProperties }) {
  const sink = pressed * 3;
  return (
    <div style={{ position: "absolute", width: w, height: h, ...style }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 4, bottom: 0, borderRadius: 11, background: LIME_EDGE }} />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: sink,
          height: h - 4,
          borderRadius: 11,
          background: `linear-gradient(#c3ff86, ${LIME})`,
          color: LIME_INK,
          fontFamily: SANS,
          fontWeight: 750,
          fontSize: size,
          letterSpacing: "-0.01em",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        {label}
      </div>
    </div>
  );
}

function Check({ size = 22, color = LIME, ink = LIME_INK }: { size?: number; color?: string; ink?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <rect x="1" y="1" width="22" height="22" rx="6" fill={color} />
      <path d="M6.5 12.5 L10.4 16.2 L17.6 8.4" fill="none" stroke={ink} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Cross({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <rect x="1" y="1" width="22" height="22" rx="6" fill="rgba(255,77,94,0.16)" stroke={RED} strokeWidth="1.5" />
      <path d="M8 8 L16 16 M16 8 L8 16" stroke={RED} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function Spinner({ t, size = 22 }: { t: number; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${t * 520}deg)` }}>
      <circle cx="12" cy="12" r="9" fill="none" stroke="#2a2e35" strokeWidth="3" />
      <path d="M12 3 A9 9 0 0 1 21 12" fill="none" stroke={LIME} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function Sidebar({ active }: { active: number }) {
  const items = ["Home", "Build from a trend", "Your own idea", "My games", "Plan"];
  return (
    <div style={{ position: "absolute", left: 0, top: CHROME, width: SIDEBAR, bottom: 0, background: "#0e0f12", borderRight: "1px solid #1d1f24" }}>
      <div style={{ position: "absolute", left: 26, top: 26, display: "flex", alignItems: "center", gap: 10 }}>
        <LogoMark size={32} />
        <span style={{ fontFamily: SANS, fontSize: 23, fontWeight: 650, letterSpacing: "-0.03em", color: "#f3f4f6" }}>risebrick</span>
      </div>
      {items.map((it, i) => (
        <div
          key={it}
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            top: 100 + i * 50,
            height: 42,
            borderRadius: 10,
            background: i === active ? "rgba(166,255,77,0.1)" : "transparent",
            color: i === active ? LIME : "#9aa0a8",
            fontFamily: SANS,
            fontSize: 17,
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            paddingLeft: 14,
          }}
        >
          {it}
        </div>
      ))}
      <div style={{ position: "absolute", left: 26, bottom: 26, fontFamily: SANS, fontSize: 14, color: "#5e646d" }}>Demo · early preview</div>
    </div>
  );
}

function TrendsPage({ t, out }: { t: number; out: number }) {
  const hover = ez(t, T_PICK_CLICK - 0.5, T_PICK_CLICK - 0.3);
  const press = t >= T_PICK_CLICK - 0.04 && t < T_PICK_CLICK + 0.14 ? 1 : 0;
  return (
    <div style={{ position: "absolute", left: SIDEBAR, top: CHROME, right: 0, bottom: 0, opacity: 1 - out, transform: `translate3d(${-out * 60}px,0,0)` }}>
      <div style={{ position: "absolute", left: 48, top: 44 }}>
        <div style={{ fontFamily: SANS, fontSize: 40, fontWeight: 750, letterSpacing: "-0.04em", color: "#f6f7f8" }}>Climbing the charts</div>
        <div style={{ fontFamily: SANS, fontSize: 17, color: GREY, marginTop: 8, display: "flex", alignItems: "center", gap: 9 }}>
          <span style={{ width: 9, height: 9, background: LIME, borderRadius: 2 }} />
          Real Roblox data · Top Trending · Dec 17, 2026
        </div>
      </div>
      <div style={{ position: "absolute", left: 48, right: 48, top: 170, height: 30, fontFamily: SANS, fontSize: 14, fontWeight: 600, color: "#666c75", letterSpacing: "0.04em" }}>
        <span style={{ position: "absolute", left: 0 }}>#</span>
        <span style={{ position: "absolute", left: 50 }}>Game</span>
        <span style={{ position: "absolute", left: 600 }}>Playing now</span>
        <span style={{ position: "absolute", left: 770 }}>Visits</span>
        <span style={{ position: "absolute", left: 900 }}>Age</span>
      </div>
      {ROWS_T.map((r, i) => {
        const y = ROW_Y0 - CHROME + i * ROW_H;
        const isEgg = i === EGG_ROW;
        const appear = ez(t, T_LOAD + 0.05 + i * 0.05, T_LOAD + 0.45 + i * 0.05);
        return (
          <div key={r.id} style={{ position: "absolute", left: 48, right: 48, top: y, height: ROW_H, borderTop: "1px solid #1b1d22", opacity: appear, transform: `translate3d(0, ${(1 - appear) * 18}px, 0)` }}>
            {isEgg && <div style={{ position: "absolute", left: -16, right: -16, top: 4, bottom: 4, borderRadius: 14, background: "rgba(166,255,77,0.07)", border: "1px solid rgba(166,255,77,0.35)", opacity: hover }} />}
            <span style={{ position: "absolute", left: 0, top: 32, fontFamily: SANS, fontSize: 20, fontWeight: 700, color: "#6f7580" }}>{r.rank}</span>
            <Img src={icon(r.id)} style={{ position: "absolute", left: 50, top: 18, width: 56, height: 56, borderRadius: 13 }} />
            <span style={{ position: "absolute", left: 124, top: 30, fontFamily: SANS, fontSize: 22, fontWeight: 650, color: "#f2f3f5", letterSpacing: "-0.02em" }}>{r.name}</span>
            <span style={{ position: "absolute", left: 600, top: 32, fontFamily: SANS, fontSize: 19, fontWeight: 600, color: "#d6d9de", fontVariantNumeric: "tabular-nums" }}>{r.players}</span>
            <span style={{ position: "absolute", left: 770, top: 32, fontFamily: SANS, fontSize: 19, fontWeight: 600, color: "#d6d9de", fontVariantNumeric: "tabular-nums" }}>{r.visits}</span>
            <span style={{ position: "absolute", left: 900, top: 32, fontFamily: SANS, fontSize: 19, color: "#8b9098" }}>{r.age}</span>
          </div>
        );
      })}
      {ROWS_T.map((r, i) => (
        <GameButton key={r.id} w={PICK_BTN.w} h={PICK_BTN.h} label="Build from this" pressed={i === EGG_ROW ? press : 0} style={{ left: PICK_BTN.x - SIDEBAR, top: ROW_Y0 - CHROME + i * ROW_H + (ROW_H - 46) / 2, opacity: ez(t, T_LOAD + 0.1 + i * 0.05, T_LOAD + 0.5 + i * 0.05) * (i === EGG_ROW ? 1 : 0.42 + 0.58 * (1 - hover)) }} />
      ))}
    </div>
  );
}

const LOOP = ["Throw the egg", "Hatch a pet", "Earn cash", "Get stronger", "Throw higher"];

function BuilderPage({ t, inP, out }: { t: number; inP: number; out: number }) {
  const keepIn = ez(t, wordAt("mechanic") - 0.3, wordAt("mechanic") + 0.3);
  const typedTwist = typed(TWIST, t, T_TYPE_A, T_TYPE_B);
  const typing = t >= T_FIELD_CLICK && t < T_BUILD;
  const press = t >= T_BUILD - 0.04 && t < T_BUILD + 0.14 ? 1 : 0;
  const tiles = [
    { label: "Name", at: T_NAME, from: "Throw An Egg Into Space", to: "Your own name" },
    { label: "Map", at: T_MAP, from: "Their world", to: "A new world" },
    { label: "Code", at: T_CODE, from: "Their scripts", to: "Written fresh" },
  ];
  return (
    <div style={{ position: "absolute", left: SIDEBAR, top: CHROME, right: 0, bottom: 0, opacity: inP * (1 - out), transform: `translate3d(${(1 - inP) * 70}px,0,0)` }}>
      <div style={{ position: "absolute", left: 48, top: 30, fontFamily: SANS, fontSize: 15, color: GREY }}>Build from a trend</div>
      {/* chosen trend */}
      <div style={{ position: "absolute", left: 48, width: MW, top: TB_Y - CHROME - 52, height: 84, borderRadius: 16, background: "#121418", border: "1px solid #23262c" }}>
        <Img src={icon(EGG)} style={{ position: "absolute", left: 16, top: 14, width: 56, height: 56, borderRadius: 13 }} />
        <div style={{ position: "absolute", left: 90, top: 16, fontFamily: SANS, fontSize: 22, fontWeight: 650, color: "#f2f3f5", letterSpacing: "-0.02em" }}>Throw An Egg Into Space</div>
        <div style={{ position: "absolute", left: 90, top: 48, fontFamily: SANS, fontSize: 16, color: GREY }}>Your starting point · #5 Top Trending · 81.7M visits</div>
        <div style={{ position: "absolute", right: 18, top: 22, height: 40, padding: "0 18px", borderRadius: 10, border: "1px solid #2c3038", fontFamily: SANS, fontSize: 16, fontWeight: 600, color: "#c6cad0", display: "flex", alignItems: "center" }}>Change</div>
      </div>
      {/* keeps: mechanic */}
      <div style={{ position: "absolute", left: 48, width: MW, top: KEEP_Y - CHROME, height: 120, borderRadius: 18, background: "#101215", border: "1px solid #23262c", opacity: lerp(0.55, 1, keepIn) }}>
        <div style={{ position: "absolute", left: 24, top: 18, display: "flex", alignItems: "center", gap: 10, fontFamily: SANS, fontSize: 19, fontWeight: 700, color: "#f2f3f5" }}>
          <Check size={22} /> Keeps: the mechanic
        </div>
        <div style={{ position: "absolute", left: 24, top: 60, display: "flex", alignItems: "center", gap: 10 }}>
          {LOOP.map((s, i) => {
            const p = ez(t, wordAt("mechanic") - 0.2 + i * 0.09, wordAt("mechanic") + 0.2 + i * 0.09);
            return (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 10, opacity: lerp(0.4, 1, p), transform: `translate3d(0, ${(1 - p) * 8}px, 0)` }}>
                <div style={{ padding: "8px 16px", borderRadius: 9, background: "rgba(166,255,77,0.1)", border: "1px solid rgba(166,255,77,0.3)", fontFamily: SANS, fontSize: 18, fontWeight: 600, color: "#dfffc0" }}>{s}</div>
                {i < LOOP.length - 1 && (
                  <svg width="22" height="14" viewBox="0 0 22 14">
                    <path d="M1 7 H18 M13 2 L19 7 L13 12" fill="none" stroke="#5c6168" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {/* never copied */}
      <div style={{ position: "absolute", left: 48, top: NEW_Y - CHROME - 4, fontFamily: SANS, fontSize: 19, fontWeight: 700, color: "#f2f3f5", opacity: ez(t, wordAt("Never") - 0.2, wordAt("Never") + 0.2) }}>Never copied</div>
      {tiles.map((tl, i) => {
        const p = sp(t, tl.at - 0.08, { damping: 14, stiffness: 190 });
        const strike = ez(t, tl.at + 0.05, tl.at + 0.4);
        const w = (MW - 2 * 20) / 3;
        return (
          <div key={tl.label} style={{ position: "absolute", left: 48 + i * (w + 20), top: NEW_Y - CHROME + 34, width: w, height: 132, borderRadius: 18, background: "#101215", border: "1px solid #23262c", opacity: Math.min(1, p * 1.3), transform: `scale(${lerp(0.86, 1, p)})` }}>
            <div style={{ position: "absolute", left: 22, top: 18, display: "flex", alignItems: "center", gap: 10, fontFamily: SANS, fontSize: 18, fontWeight: 700, color: "#cfd3d8" }}>
              <Cross size={22} /> {tl.label}
            </div>
            <div style={{ position: "absolute", left: 22, top: 56, fontFamily: SANS, fontSize: 21, fontWeight: 600, color: "#7d838c" }}>
              <span style={{ position: "relative" }}>
                {tl.from}
                <span style={{ position: "absolute", left: -2, top: "54%", height: 3, width: `calc(${strike * 100}% + 4px)`, background: RED, borderRadius: 2 }} />
              </span>
            </div>
            <div style={{ position: "absolute", left: 22, top: 92, fontFamily: SANS, fontSize: 21, fontWeight: 700, color: LIME, opacity: strike }}>→ {tl.to}</div>
          </div>
        );
      })}
      {/* twist field */}
      <div style={{ position: "absolute", left: 48, top: FIELD_Y - CHROME - 40, fontFamily: SANS, fontSize: 19, fontWeight: 700, color: "#f2f3f5" }}>What's your twist?</div>
      <div style={{ position: "absolute", left: 48, width: MW, top: FIELD_Y - CHROME, height: FIELD_H, borderRadius: 18, background: "#08090b", border: `1.5px solid ${typing ? "rgba(166,255,77,0.55)" : "#262a31"}`, boxShadow: typing ? "0 0 0 5px rgba(166,255,77,0.08), inset 0 3px 0 rgba(0,0,0,0.5)" : "inset 0 3px 0 rgba(0,0,0,0.5)" }}>
        <div style={{ position: "absolute", left: 24, top: 22, right: 24, fontFamily: SANS, fontSize: 27, fontWeight: 500, color: typedTwist ? "#f4f5f6" : "#555b63", letterSpacing: "-0.01em" }}>
          {typedTwist || "Describe what's different in your game"}
          {typing && <span style={{ display: "inline-block", width: 3, height: 30, marginLeft: 2, background: LIME, verticalAlign: -5, opacity: caretOn(t) ? 1 : 0 }} />}
        </div>
        <div style={{ position: "absolute", left: 24, bottom: 26, fontFamily: SANS, fontSize: 15, color: "#5e646d", fontVariantNumeric: "tabular-nums" }}>{typedTwist.length}/200</div>
        <div style={{ position: "absolute", right: 24 + 150 + 14, bottom: 22, height: 48, padding: "0 18px", borderRadius: 10, border: "1px solid #2c3038", fontFamily: SANS, fontSize: 16, fontWeight: 600, color: "#9aa0a8", display: "flex", alignItems: "center" }}>Suggest</div>
      </div>
      <GameButton w={BUILD_BTN.w} h={BUILD_BTN.h} label="Build" size={20} pressed={press} style={{ left: BUILD_BTN.x - SIDEBAR, top: BUILD_BTN.y - CHROME }} />
      <div style={{ position: "absolute", left: 48, top: FIELD_Y - CHROME + FIELD_H + 18, fontFamily: SANS, fontSize: 15, color: "#666c75" }}>Before you publish, a similarity check compares title, images and layout with the original.</div>
    </div>
  );
}

const TILE_C = 10;
const TILE_R = 8;

function BuildStage({ t, inP }: { t: number; inP: number }) {
  const t0 = T_STAGE;
  const tw = STAGE.w / TILE_C;
  const th = STAGE.h / TILE_R;
  const clock = ez(t, t0 + 0.1, T_S4, Easing.bezier(0.3, 0.1, 0.4, 1)) * (8 * 60 + 42);
  const mm = Math.floor(clock / 60);
  const ss = Math.floor(clock % 60).toString().padStart(2, "0");
  const steps = [
    { label: "Writing the scripts", done: T_S1 },
    { label: "Building the map", done: T_S2 },
    { label: "Testing the game", done: T_S3 },
    { label: "Ready to publish", done: T_S4 },
  ];
  const pubIn = ez(t, T_S4 + 0.05, T_S4 + 0.45);
  const press = t >= T_PUBLISH_CLICK - 0.04 && t < T_PUBLISH_CLICK + 0.14 ? 1 : 0;
  const prog = ez(t, T_PUBLISH_CLICK + 0.1, T_LIVE - 0.05, Easing.bezier(0.4, 0, 0.3, 1));
  const live = ez(t, T_LIVE, T_LIVE + 0.35);
  return (
    <div style={{ position: "absolute", left: SIDEBAR, top: CHROME, right: 0, bottom: 0, opacity: inP }}>
      {/* stage: world falls in block by block */}
      <div style={{ position: "absolute", left: STAGE.x - SIDEBAR, top: STAGE.y - CHROME, width: STAGE.w, height: STAGE.h, borderRadius: 20, overflow: "hidden", background: "#050608", border: "1px solid #23262c" }}>
        {Array.from({ length: TILE_C * TILE_R }, (_, i) => {
          const c = i % TILE_C;
          const r = Math.floor(i / TILE_C);
          const order = (TILE_R - 1 - r) * 0.34 + ((c * 7 + r * 3) % 10) * 0.045;
          const at = t0 + 0.25 + order * 0.95;
          const p = ez(t, at, at + 0.5, Easing.bezier(0.3, 1.25, 0.5, 1));
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: c * tw,
                top: r * th,
                width: tw + 0.6,
                height: th + 0.6,
                backgroundImage: `url(${staticFile("explainer/space.jpg")})`,
                backgroundSize: `${STAGE.w}px ${STAGE.h}px`,
                backgroundPosition: `${-c * tw}px ${-r * th}px`,
                opacity: Math.min(1, p * 3),
                transform: `translate3d(0, ${(1 - p) * -(STAGE.h + 60)}px, 0)`,
              }}
            />
          );
        })}
        <div style={{ position: "absolute", left: 16, bottom: 16, padding: "6px 12px", borderRadius: 8, background: "rgba(0,0,0,0.6)", fontFamily: SANS, fontSize: 14, fontWeight: 600, color: "#d6d9de" }}>Illustration</div>
        <div style={{ position: "absolute", right: 16, top: 16, padding: "6px 12px", borderRadius: 8, background: "rgba(0,0,0,0.6)", fontFamily: SANS, fontSize: 14, fontWeight: 600, color: "#d6d9de" }}>Demo · sped up</div>
      </div>
      {/* steps */}
      <div style={{ position: "absolute", left: STAGE.x - SIDEBAR + STAGE.w + 50, top: 40, right: 48 }}>
        <div style={{ fontFamily: SANS, fontSize: 15, color: GREY }}>Building</div>
        <div style={{ fontFamily: SANS, fontSize: 28, fontWeight: 750, color: "#f4f5f6", letterSpacing: "-0.03em", marginTop: 4 }}>Snowball Into Space</div>
        <div style={{ fontFamily: SANS, fontSize: 64, fontWeight: 700, color: "#f4f5f6", letterSpacing: "-0.04em", marginTop: 18, fontVariantNumeric: "tabular-nums" }}>
          {mm}:{ss}
        </div>
        <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 14 }}>
          {steps.map((s, i) => {
            const startAt = i === 0 ? t0 + 0.15 : steps[i - 1].done;
            const shown = ez(t, startAt - 0.05, startAt + 0.25);
            const done = t >= s.done;
            const pop = sp(t, s.done, { damping: 12, stiffness: 260 });
            return (
              <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 14, height: 52, padding: "0 16px", borderRadius: 13, background: done ? "rgba(166,255,77,0.07)" : "#101215", border: `1px solid ${done ? "rgba(166,255,77,0.3)" : "#23262c"}`, opacity: lerp(0.35, 1, shown) }}>
                {done ? (
                  <div style={{ transform: `scale(${lerp(0.4, 1, pop)})` }}>
                    <Check size={24} />
                  </div>
                ) : t >= startAt ? (
                  <Spinner t={t} size={24} />
                ) : (
                  <div style={{ width: 24, height: 24, borderRadius: 6, border: "2px solid #2a2e35" }} />
                )}
                <span style={{ fontFamily: SANS, fontSize: 20, fontWeight: 600, color: done ? "#f2f3f5" : "#9aa0a8" }}>{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>
      {/* publish */}
      <div style={{ position: "absolute", left: PUB_BTN.x - SIDEBAR, top: PUB_BTN.y - CHROME, width: PUB_BTN.w, height: PUB_BTN.h, opacity: pubIn, transform: `translate3d(0, ${(1 - pubIn) * 20}px, 0)` }}>
        {live < 1 && (
          <GameButton
            w={PUB_BTN.w}
            h={PUB_BTN.h}
            size={22}
            pressed={press}
            label={prog > 0 ? `Publishing… ${Math.round(prog * 100)}%` : "Publish to your account"}
            style={{ left: 0, top: 0, opacity: 1 - live }}
          />
        )}
        {prog > 0 && live < 1 && <div style={{ position: "absolute", left: 10, bottom: 12, height: 5, width: (PUB_BTN.w - 20) * prog, borderRadius: 3, background: "rgba(11,20,4,0.45)", opacity: 1 - live }} />}
        <div style={{ position: "absolute", inset: 0, borderRadius: 14, background: "#101215", border: "1px solid rgba(166,255,77,0.45)", display: "flex", alignItems: "center", gap: 14, paddingLeft: 20, opacity: live, transform: `scale(${lerp(0.9, 1, sp(t, T_LIVE, { damping: 12 }))})` }}>
          <Check size={30} />
          <div>
            <div style={{ fontFamily: SANS, fontSize: 21, fontWeight: 700, color: "#f4f5f6" }}>Live on your Roblox account</div>
            <div style={{ fontFamily: SANS, fontSize: 15, color: GREY, marginTop: 2 }}>Snowball Into Space · just now</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function NewTab({ out }: { out: number }) {
  return (
    <div style={{ position: "absolute", left: 0, top: CHROME, right: 0, bottom: 0, background: "#f6f7f9", opacity: 1 - out }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", fontFamily: SANS, fontSize: 22, color: "#a0a5ad" }}>Start page</div>
    </div>
  );
}

function StepPill({ t }: { t: number }) {
  const steps: [number, string, string][] = [
    [wordAt("Step", 0) - 0.05, "1", "Pick a game that's climbing"],
    [wordAt("Step", 1) - 0.05, "2", "Type your twist"],
    [wordAt("Step", 2) - 0.05, "3", "Hit Build"],
  ];
  const endAt = wordAt("writes") - 0.2;
  const out = ez(t, endAt, endAt + 0.3);
  let cur = -1;
  steps.forEach(([at], i) => {
    if (t >= at) cur = i;
  });
  if (cur < 0 || out >= 1) return null;
  const [at, n, label] = steps[cur];
  const pop = sp(t, at, { damping: 14, stiffness: 200 });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 34, display: "flex", justifyContent: "center", zIndex: 60, opacity: 1 - out }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, height: 60, padding: "0 26px 0 10px", borderRadius: 30, background: "rgba(255,255,255,0.96)", boxShadow: "0 14px 40px rgba(20,30,60,0.22), 0 0 0 1px rgba(0,0,0,0.05)", transform: `scale(${lerp(0.8, 1, pop)})`, opacity: Math.min(1, pop * 1.5) }}>
        <div style={{ width: 42, height: 42, borderRadius: 21, background: BLUE, color: "#fff", fontFamily: SANS, fontSize: 21, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{n}</div>
        <div style={{ fontFamily: SANS, fontSize: 24, fontWeight: 650, color: INK, letterSpacing: "-0.02em" }}>
          <span style={{ color: GREY }}>Step {n} · </span>
          {label}
        </div>
      </div>
    </div>
  );
}

function Walkthrough({ t }: { t: number }) {
  const a = T_STEP1;
  const b = T_MONDAY;
  const [, s, fx, fy] = camAt(t);
  const urlTyped = typed(URL_TEXT, t, T_URL_TYPE, T_URL_DONE);
  const urlFocus = t >= T_URL_CLICK && t < T_LOAD;
  const loadOut = ez(t, T_LOAD, T_LOAD + 0.12);
  const toBuilder = ez(t, T_BUILDER, T_BUILDER + 0.45);
  const toStage = ez(t, T_STAGE, T_STAGE + 0.4);
  const loadBar = t >= T_LOAD && t < T_LOAD + 0.5 ? ez(t, T_LOAD, T_LOAD + 0.45) : 0;
  return (
    <SceneBox t={t} a={a} b={b} bg="#e9ecf1" z={8}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 30%, #ffffff 0%, rgba(255,255,255,0) 70%), radial-gradient(ellipse 50% 40% at 80% 90%, rgba(29,99,255,0.12) 0%, rgba(29,99,255,0) 70%)" }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: `translate3d(${960 - fx * s}px, ${540 - fy * s}px, 0) scale(${s})` }}>
        <div style={{ position: "absolute", left: BX, top: BY, width: BW, height: BH, borderRadius: 18, overflow: "hidden", background: "#0b0c0f", boxShadow: "0 50px 120px rgba(15,25,60,0.28), 0 12px 30px rgba(15,25,60,0.16), 0 0 0 1px rgba(0,0,0,0.08)" }}>
          {/* chrome */}
          <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: CHROME, background: "#f2f3f5", borderBottom: "1px solid #dcdfe4" }}>
            {["#ff5f57", "#febc2e", "#28c840"].map((c, i) => (
              <div key={c} style={{ position: "absolute", left: 22 + i * 24, top: 23, width: 14, height: 14, borderRadius: 7, background: c }} />
            ))}
            <div style={{ position: "absolute", left: BW / 2 - 330, top: 12, width: 660, height: 36, borderRadius: 10, background: urlFocus ? "#fff" : "#e5e7eb", boxShadow: urlFocus ? `0 0 0 3px rgba(29,99,255,0.35)` : undefined, display: "flex", alignItems: "center", justifyContent: urlFocus || t >= T_LOAD ? "flex-start" : "center", paddingLeft: 16, gap: 8 }}>
              <svg width="14" height="16" viewBox="0 0 14 16">
                <rect x="1.5" y="7" width="11" height="8" rx="2" fill="#6b7078" />
                <path d="M4 7 V5 a3 3 0 0 1 6 0 V7" fill="none" stroke="#6b7078" strokeWidth="1.8" />
              </svg>
              <span style={{ fontFamily: SANS, fontSize: 18, color: urlTyped || t >= T_LOAD ? "#1d1d1f" : "#8a9098" }}>
                {t >= T_URL_DONE ? URL_TEXT : urlTyped || (urlFocus ? "" : "Search or enter website")}
                {urlFocus && t < T_URL_DONE + 0.05 && <span style={{ display: "inline-block", width: 2, height: 20, marginLeft: 1, background: BLUE, verticalAlign: -4, opacity: caretOn(t) ? 1 : 0 }} />}
              </span>
            </div>
            {loadBar > 0 && <div style={{ position: "absolute", left: 0, bottom: -1, height: 3, width: BW * loadBar, background: BLUE }} />}
          </div>
          {t < T_LOAD + 0.35 && <NewTab out={loadOut} />}
          {t >= T_LOAD && (
            <>
              <Sidebar active={1} />
              {toBuilder < 1 && <TrendsPage t={t} out={toBuilder} />}
              {toBuilder > 0 && toStage < 1 && <BuilderPage t={t} inP={toBuilder} out={toStage} />}
              {toStage > 0 && <BuildStage t={t} inP={toStage} />}
            </>
          )}
        </div>
        <div style={{ position: "absolute", left: BX, top: BY }}>
          <Pointer t={t} scale={s} />
        </div>
      </div>
      <StepPill t={t} />
    </SceneBox>
  );
}

/* ------------------------------------------------------- 10. Monday */

function Monday({ t }: { t: number }) {
  const a = T_MONDAY;
  const b = T_END;
  const notif = sp(t, wordAt("Monday") + 0.05, { damping: 15, stiffness: 150 });
  const phoneIn = ez(t, a, a + 0.7);
  const verdicts = [
    { label: "Update", at: wordAt("Update"), bg: `linear-gradient(#c3ff86, ${LIME})`, edge: LIME_EDGE, ink: LIME_INK },
    { label: "Keep", at: wordAt("keep"), bg: "linear-gradient(#ffffff, #e4e8ee)", edge: "#9aa3b0", ink: INK },
    { label: "Kill", at: wordAt("kill"), bg: "linear-gradient(#ff8a94, #ff5466)", edge: "#8e1a28", ink: "#2a0509" },
  ];
  const pw = 330;
  const ph = 680;
  return (
    <SceneBox t={t} a={a} b={b} bg={BLUE_BG} z={9}>
      <div style={{ position: "absolute", left: 150, top: 230, ...headline(140, "#fff") }}>
        <div>
          <W t={t} at={wordAt("every") - 0.05}>Every</W>{" "}
          <W t={t} at={wordAt("Monday") - 0.05} accent color={BLUE_SOFT} size={140}>
            Monday,
          </W>
        </div>
        <div style={{ fontSize: 58, letterSpacing: "-0.035em", color: "rgba(255,255,255,0.82)", marginTop: 14 }}>
          <W t={t} at={wordAt("tells") - 0.1}>it tells you what to do next.</W>
        </div>
      </div>
      <div style={{ position: "absolute", left: 150, top: 640, display: "flex", gap: 28 }}>
        {verdicts.map((v) => {
          const p = sp(t, v.at - 0.06, { damping: 11, stiffness: 240 });
          const glow = ez(t, v.at - 0.06, v.at + 0.15) * (1 - ez(t, v.at + 0.35, v.at + 0.9));
          return (
            <div key={v.label} style={{ position: "relative", width: 270, height: 118, opacity: Math.min(1, p * 1.4), transform: `scale(${lerp(0.6, 1, p) + glow * 0.06})` }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: 8, bottom: 0, borderRadius: 22, background: v.edge }} />
              <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 110, borderRadius: 22, background: v.bg, color: v.ink, fontFamily: SANS, fontWeight: 750, fontSize: 50, letterSpacing: "-0.035em", display: "flex", alignItems: "center", justifyContent: "center" }}>{v.label}</div>
            </div>
          );
        })}
      </div>
      {/* phone */}
      <div style={{ position: "absolute", left: 1460 - pw / 2, top: 540 - ph / 2, width: pw, height: ph, perspective: 1400, opacity: phoneIn }}>
        <div style={{ position: "absolute", inset: 0, transform: `translate3d(${(1 - phoneIn) * 120}px, 0, 0) rotateY(${-14 + (t - a) * 1.2}deg) rotateX(4deg)` }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 54, background: "linear-gradient(145deg, #c9ccd2, #7d828b 40%, #e3e5e9 60%, #8a8f98)", boxShadow: "0 50px 100px rgba(0,0,30,0.45)" }} />
          <div style={{ position: "absolute", inset: 9, borderRadius: 46, overflow: "hidden", background: "radial-gradient(ellipse 120% 80% at 30% 10%, #2b4f9e 0%, #121a35 55%, #070a14 100%)" }}>
            <div style={{ position: "absolute", left: pw / 2 - 9 - 52, top: 14, width: 104, height: 30, borderRadius: 15, background: "#000" }} />
            <div style={{ position: "absolute", left: 0, right: 0, top: 90, textAlign: "center", fontFamily: SANS, fontSize: 20, fontWeight: 600, color: "rgba(255,255,255,0.85)" }}>Monday, December 21</div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 112, textAlign: "center", fontFamily: SANS, fontSize: 104, fontWeight: 650, color: "#fff", letterSpacing: "-0.04em" }}>9:00</div>
            <div
              style={{
                position: "absolute",
                left: 14,
                right: 14,
                top: 300,
                borderRadius: 24,
                padding: "16px 16px 18px",
                background: "rgba(245,246,250,0.9)",
                opacity: notif,
                transform: `translate3d(0, ${(1 - notif) * -60}px, 0) scale(${lerp(0.9, 1, notif)})`,
                boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <div style={{ width: 30, height: 30, borderRadius: 8, background: "#0b0c0e", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <LogoMark size={24} />
                </div>
                <span style={{ fontFamily: SANS, fontSize: 15, fontWeight: 650, color: "#3a3d44", letterSpacing: "0.02em" }}>RISEBRICK</span>
                <span style={{ marginLeft: "auto", fontFamily: SANS, fontSize: 14, color: "#7b8089" }}>now</span>
              </div>
              <div style={{ fontFamily: SANS, fontSize: 18, fontWeight: 700, color: INK, marginTop: 10, letterSpacing: "-0.01em" }}>Update: Snowball Into Space</div>
              <div style={{ fontFamily: SANS, fontSize: 16, color: "#40444b", marginTop: 4, lineHeight: 1.3 }}>Players are rising this week. Add a new planet and a second pet egg.</div>
            </div>
            <div style={{ position: "absolute", left: pw / 2 - 9 - 60, bottom: 12, width: 120, height: 5, borderRadius: 3, background: "rgba(255,255,255,0.8)" }} />
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: ph + 26, textAlign: "center", fontFamily: SANS, fontSize: 19, fontWeight: 600, color: "rgba(255,255,255,0.6)" }}>Example</div>
      </div>
    </SceneBox>
  );
}

/* ------------------------------------------------------ 11. end card */

function EndCard({ t }: { t: number }) {
  const a = T_END;
  const logo = sp(t, a + 0.05, { damping: 13, stiffness: 140 });
  const tJoin = wordAt("Join");
  const btn = sp(t, tJoin - 0.08, { damping: 12, stiffness: 200 });
  const press = t >= wordAt("waitlist") && t < wordAt("waitlist") + 0.16 ? 1 : 0;
  return (
    <SceneBox t={t} a={a} b={Infinity} bg="#07080a" z={10}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 45% 40% at 50% 40%, rgba(166,255,77,0.14) 0%, rgba(166,255,77,0) 70%)" }} />
      <AbsoluteFill style={{ transform: `scale(${1 + Math.max(0, t - a) * 0.006})` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, display: "flex", justifyContent: "center", alignItems: "center", gap: 30, transform: `scale(${lerp(0.7, 1, logo)})`, opacity: Math.min(1, logo * 1.5) }}>
        <LogoMark size={150} />
        <span style={{ ...headline(150, "#f5f6f7"), fontWeight: 650 }}>risebrick</span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 470, textAlign: "center", ...headline(84, "#f5f6f7") }}>
        <W t={t} at={wordAt("launching") - 0.08}>Launching</W>{" "}
        <W t={t} at={wordAt("soon") - 0.08} accent color={LIME} size={84}>
          soon.
        </W>
      </div>
      <div style={{ position: "absolute", left: 960 - 260, top: 640, width: 520, height: 104, opacity: Math.min(1, btn * 1.4), transform: `scale(${lerp(0.7, 1, btn)})` }}>
        <GameButton w={520} h={104} size={38} pressed={press} label="Join the waitlist" style={{ left: 0, top: 0 }} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 790, textAlign: "center", ...headline(56, "#f5f6f7"), letterSpacing: "-0.03em" }}>
        <W t={t} at={wordAt("risebrick", 3) - 0.1}>risebrick.com</W>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 890, textAlign: "center", fontFamily: SANS, fontSize: 22, color: "#7b818a", opacity: ez(t, wordAt("risebrick", 3) + 0.4, wordAt("risebrick", 3) + 0.9) }}>For Roblox developers, 18+</div>
      </AbsoluteFill>
    </SceneBox>
  );
}

/* ----------------------------------------------------------- sound */

function keyTimes(a: number, b: number, n: number) {
  return Array.from({ length: n }, (_, k) => a + ((b - a) * (k + (Math.sin(k * 7.3) * 0.25 + 0.5) * 0.6)) / n);
}

const SFX: { at: number; file: string; volume: number }[] = [
  { at: 0.0, file: "whoosh", volume: 0.3 },
  { at: wordAt("81") - 0.05, file: "whoosh", volume: 0.25 },
  { at: T_EGG - 0.05, file: "whoosh", volume: 0.35 },
  { at: wordAt("space") - 0.02, file: "impact", volume: 0.3 },
  { at: T_WHOLE - 0.05, file: "whoosh", volume: 0.3 },
  { at: T_CHARTS - 0.1, file: "whoosh-long", volume: 0.35 },
  { at: T_FLOW - 0.05, file: "whoosh", volume: 0.35 },
  { at: wordAt("road") - 0.12, file: "whoosh", volume: 0.25 },
  { at: wordAt("snipe") - 0.12, file: "whoosh", volume: 0.25 },
  { at: T_IDEA - 0.05, file: "whoosh", volume: 0.3 },
  ...[0, 1, 2].map((i) => ({ at: T_IDEA + 0.3 + i * 0.22, file: "tick", volume: 0.22 })),
  { at: T_TRICK - 0.1, file: "whoosh-long", volume: 0.35 },
  { at: T_TWIST - 0.1, file: "whoosh", volume: 0.25 },
  { at: T_SHOW - 0.05, file: "whoosh", volume: 0.3 },
  ...Array.from({ length: 7 }, (_, i) => ({ at: T_SHOW + 0.25 + i * 0.25, file: "tick", volume: 0.12 })),
  { at: T_STEP1 - 0.12, file: "whoosh-long", volume: 0.4 },
  { at: T_URL_CLICK - 0.03, file: "click", volume: 0.5 },
  ...keyTimes(T_URL_TYPE, T_URL_DONE, 9).map((at, k) => ({ at, file: `key-${(k % 4) + 1}`, volume: 0.3 })),
  { at: T_LOAD - 0.03, file: "click", volume: 0.45 },
  { at: T_PICK_CLICK - 0.03, file: "click", volume: 0.6 },
  { at: T_BUILDER, file: "whoosh", volume: 0.22 },
  ...[T_NAME, T_MAP, T_CODE].map((at) => ({ at: at - 0.06, file: "tick", volume: 0.35 })),
  { at: T_FIELD_CLICK - 0.03, file: "click", volume: 0.45 },
  ...keyTimes(T_TYPE_A, T_TYPE_B, 30).map((at, k) => ({ at, file: `key-${(k % 4) + 1}`, volume: 0.26 })),
  { at: T_BUILD - 0.03, file: "click", volume: 0.7 },
  { at: T_STAGE, file: "riser", volume: 0.25 },
  ...[T_S1, T_S2, T_S3, T_S4].map((at) => ({ at, file: "tick", volume: 0.4 })),
  { at: T_PUBLISH_CLICK - 0.03, file: "click", volume: 0.65 },
  { at: T_LIVE, file: "impact", volume: 0.3 },
  { at: T_MONDAY - 0.1, file: "whoosh-long", volume: 0.35 },
  { at: wordAt("Monday") + 0.05, file: "tick", volume: 0.4 },
  ...["Update", "keep", "kill"].map((w) => ({ at: wordAt(w) - 0.06, file: "click", volume: 0.5 })),
  { at: T_END - 0.1, file: "whoosh-long", volume: 0.4 },
  { at: wordAt("waitlist") - 0.02, file: "click", volume: 0.55 },
];

function Sound() {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const bed = interpolate(t, [0, 0.4, 54.4, 55.2, 57.8], [0.12, 0.19, 0.19, 0.32, 0.32], clamp);
  return (
    <>
      <Sequence from={f(VO)} layout="none">
        <Audio src={staticFile("voiceover/explainer.mp3")} volume={1} />
      </Sequence>
      <Audio src={staticFile("sfx/explainer-beat.wav")} volume={bed} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={Math.max(0, f(s.at))} durationInFrames={f(2.4)} layout="none">
          <Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} />
        </Sequence>
      ))}
    </>
  );
}

/* ------------------------------------------------------------- main */

export function Explainer() {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  return (
    <AbsoluteFill style={{ background: "#060708", overflow: "hidden" }}>
      <Hook t={t} />
      <EggThrow t={t} />
      <WholeGame t={t} />
      <Charts t={t} />
      <Coverflow t={t} />
      <Ideas t={t} />
      <Trick t={t} />
      <ShowHow t={t} />
      <Walkthrough t={t} />
      <Monday t={t} />
      <EndCard t={t} />
      <Sound />
    </AbsoluteFill>
  );
}
