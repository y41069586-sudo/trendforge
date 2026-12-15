/**
 * "3 things before you build your next Roblox game": TikTok, 9:16, 60 fps,
 * exactly 30 s. Format of a Roblox-dev explainer: the host (our own 3D avatar,
 * Stage3D.tsx) talks behind a desk in a block world, hard cuts between medium,
 * close and cutaway shots. On top a small kicker with a dot, a chapter bar,
 * two or three words per beat as the headline (one word in lime), dark cards
 * with real data, mono tag pills that pop in sequence, website inserts, a
 * recap where the three cards fly to the centre and line up, and the
 * waitlist ending.
 *
 * Timing follows ./words.ts (voiceover word timings). Recordings in
 * public/rec were made with Playwright from the production build; the beat
 * comes from scripts/generate-three-beat.mjs.
 *
 * Honesty: game numbers are Roblox's public data as of Dec 15, 2026; the build
 * is the site's demo and labelled "Demo, sped up".
 */
import { Audio, Video } from "@remotion/media";
import type React from "react";
import { AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { LogoMark } from "../components/Logo";
import { C } from "../theme";
import { AD_FPS, ez, lerp, MONO_FONT, shake, sp } from "../ad/kit";
import { Stage3D } from "./Stage3D";
import {
  CUT_CROWD,
  CUT_MED3,
  END,
  T_17,
  T_18K,
  T_AI,
  T_ALL,
  T_CHANGE,
  T_FAST,
  T_ITEMS,
  T_JOIN,
  T_KEEP,
  T_NAME,
  T_NEXT,
  T_ONE,
  T_RB,
  T_THREE,
  T_TREND,
  T_TRENDS,
  T_TWIST,
  T_TWO,
  T_URL,
  T_WORLD,
  T_YOU,
} from "./timing";
import { WORDS } from "./words";

export const THREE_FPS = AD_FPS;
export const THREE_DURATION = 30 * THREE_FPS;

const f = (s: number) => Math.round(s * THREE_FPS);
const ROUND = "Nunito, ui-rounded, sans-serif";
const INK = "#ffffff";
const LIME = C.accent;
const LIME_INK = "#0b1404";
const SOFT = "0 5px 0 rgba(0,0,0,0.2), 0 10px 28px rgba(0,0,0,0.45)";
/** Lime words get a darker toy edge (like the site's headlines), so they read on bright sky. */
const SOFT_LIME = "0 5px 0 #3f7d12, 0 10px 28px rgba(0,0,0,0.5)";
const CARD: React.CSSProperties = {
  background: "rgba(10,12,20,0.86)",
  border: "2px solid rgba(255,255,255,0.08)",
  borderRadius: 30,
  boxShadow: "0 24px 60px -18px rgba(0,0,0,0.6)",
};

/** Fade + blur in at `a`, out at `b`. */
function reveal(t: number, a: number, b: number, inDur = 0.42, outDur = 0.22) {
  const i = ez(t, a, a + inDur);
  const o = ez(t, b - outDur, b);
  return { p: i, o, style: { opacity: i * (1 - o), filter: `blur(${(1 - i) * 18 + o * 12}px)` } };
}
const popIn = (t: number, at: number) => sp(t, at - 0.04, { damping: 12, stiffness: 280 });

/* ------------------------------------------------------------------ kicker */

const KICKERS: [number, string][] = [
  [0, "RISEBRICK · ROBLOX DEV"],
  [T_NEXT, "HOW TO BUILD THE NEXT ONE"],
  [T_ONE, "STEP 01 · FIND THE TREND"],
  [T_TWO, "STEP 02 · ADD YOUR TWIST"],
  [T_THREE, "STEP 03 · SHIP FAST"],
  [T_RB, "RISEBRICK DOES ALL 3"],
  [T_JOIN, "RISEBRICK · EARLY ACCESS"],
];

function Kicker({ t }: { t: number }) {
  let i = 0;
  while (i + 1 < KICKERS.length && t >= KICKERS[i + 1][0]) i++;
  const [at, text] = KICKERS[i];
  const p = i === 0 ? ez(t, 0.1, 0.5) : ez(t, at, at + 0.35);
  const shown = Math.ceil(text.length * Math.min(1, p * 1.4));
  return (
    <div style={{ position: "absolute", left: 52, top: 66, display: "flex", alignItems: "center", gap: 13 }}>
      <div style={{ width: 13, height: 13, borderRadius: 99, background: LIME, boxShadow: "0 0 0 5px rgba(166,255,77,0.18)" }} />
      <div style={{ fontFamily: MONO_FONT, fontWeight: 600, fontSize: 20, letterSpacing: "0.26em", color: "rgba(255,255,255,0.92)", textShadow: "0 2px 10px rgba(0,0,0,0.45)" }}>
        {text.slice(0, shown)}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- chapter bar */

const CH: { at: number; label: string }[] = [
  { at: T_ONE, label: "Trend" },
  { at: T_TWO, label: "Twist" },
  { at: T_THREE, label: "Speed" },
];

function ChapterBar({ t }: { t: number }) {
  const show = ez(t, 0.25, 0.7) * (1 - ez(t, T_JOIN - 0.2, T_JOIN));
  if (show <= 0) return null;
  const recap = t >= T_RB;
  return (
    <div
      style={{
        position: "absolute",
        left: 46,
        top: 104,
        display: "flex",
        alignItems: "center",
        gap: 6,
        padding: 6,
        borderRadius: 99,
        background: "rgba(14,16,34,0.82)",
        border: "2px solid rgba(255,255,255,0.07)",
        opacity: show,
        transform: `translate3d(0, ${(1 - show) * -14}px, 0)`,
      }}
    >
      {CH.map((c, i) => {
        const next = CH[i + 1]?.at ?? T_RB;
        const active = !recap && t >= c.at && t < next ? ez(t, c.at, c.at + 0.35) * (1 - ez(t, next - 0.15, next)) : 0;
        const done = recap ? ez(t, T_RB + i * 0.12, T_RB + i * 0.12 + 0.3) : 0;
        return (
          <div
            key={c.label}
            style={{
              display: "flex",
              alignItems: "center",
              height: 44,
              padding: "0 16px",
              borderRadius: 99,
              background: `rgba(166,255,77,${active})`,
              boxShadow: done > 0 ? `inset 0 0 0 2px rgba(166,255,77,${done})` : undefined,
            }}
          >
            <span
              style={{
                fontFamily: MONO_FONT,
                fontWeight: 700,
                fontSize: 20,
                letterSpacing: "0.06em",
                color: active > 0.5 ? LIME_INK : done > 0.5 ? LIME : "rgba(255,255,255,0.5)",
              }}
            >
              0{i + 1}
            </span>
            <span
              style={{
                display: "inline-block",
                overflow: "hidden",
                whiteSpace: "nowrap",
                maxWidth: active * 120,
                marginLeft: active * 10,
                fontFamily: ROUND,
                fontWeight: 900,
                fontSize: 24,
                color: LIME_INK,
                opacity: active,
              }}
            >
              {c.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* --------------------------------------------------------------- headlines */

type Seg = [string, boolean?];

function Headline({ t, a, b, lines, top = 250, size = 86 }: { t: number; a: number; b: number; lines: Seg[][]; top?: number; size?: number }) {
  if (t < a || t > b) return null;
  const r = reveal(t, a, b);
  return (
    <div
      style={{
        position: "absolute",
        left: 40,
        right: 40,
        top,
        textAlign: "center",
        fontFamily: ROUND,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1.02,
        letterSpacing: "-0.02em",
        textShadow: SOFT,
        ...r.style,
        transform: `translate3d(0, ${(1 - r.p) * 26}px, 0) scale(${lerp(1.06, 1, r.p)})`,
      }}
    >
      {lines.map((l, i) => (
        <div key={i}>
          {l.map(([s, acc], k) => (
            <span key={k} style={{ color: acc ? LIME : INK, textShadow: acc ? SOFT_LIME : SOFT }}>
              {s}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/** "Here's how you build / the next one" */
function NextOne({ t }: { t: number }) {
  const a = T_NEXT - 0.02;
  const b = T_ONE - 0.05;
  if (t < a || t > b) return null;
  const r = reveal(t, a, b, 0.4, 0.2);
  const l2 = reveal(t, WORDS[20].start - 0.05, b, 0.35, 0.2);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 200, textAlign: "center", fontFamily: ROUND, fontWeight: 900, textShadow: SOFT }}>
      <div style={{ fontSize: 60, lineHeight: 1.1, color: INK, ...r.style, transform: `translate3d(0, ${(1 - r.p) * 24}px, 0)` }}>Here's how you build</div>
      <div
        style={{
          fontSize: 128,
          lineHeight: 1,
          letterSpacing: "-0.03em",
          color: LIME,
          textShadow: SOFT_LIME,
          ...l2.style,
          transform: `translate3d(0, ${(1 - l2.p) * 30}px, 0) scale(${lerp(1.12, 1, l2.p)})`,
        }}
      >
        the next one
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- tags */

function Tag({ t, at, children, dark = false, size = 23 }: { t: number; at: number; children: React.ReactNode; dark?: boolean; size?: number }) {
  const p = popIn(t, at);
  const base: React.CSSProperties = {
    fontFamily: MONO_FONT,
    fontWeight: 700,
    fontSize: size,
    letterSpacing: "0.12em",
    padding: "12px 20px",
    borderRadius: 99,
    whiteSpace: "nowrap",
    color: dark ? INK : LIME_INK,
    background: dark ? "rgba(10,12,20,0.86)" : LIME,
    border: dark ? "2px solid rgba(255,255,255,0.1)" : "2px solid transparent",
    boxShadow: "0 10px 30px -8px rgba(0,0,0,0.55)",
  };
  if (t < at - 0.04) return <div style={{ ...base, visibility: "hidden" }}>{children}</div>;
  return <div style={{ ...base, opacity: Math.min(1, p * 2), transform: `translate3d(0, ${(1 - p) * 24}px, 0) scale(${lerp(0.6, 1, p)})` }}>{children}</div>;
}

function TagRow({ top, children }: { top: number; children: React.ReactNode }) {
  return <div style={{ position: "absolute", left: 40, right: 40, top, display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>{children}</div>;
}

/* --------------------------------------------------------------- chapter 1 */

function ThumbUp({ size = 30, color = "rgba(255,255,255,0.7)" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <path d="M2 10h4v11H2zM8 21h9.2a2 2 0 0 0 2-1.6l1.4-7A2 2 0 0 0 18.6 10H14l.8-4.2A2 2 0 0 0 12.9 3.4L8 10v11z" />
    </svg>
  );
}

/** Corner brackets that snap onto a highlighted tile. */
function Brackets({ p }: { p: number }) {
  const off = lerp(30, -8, p);
  const L = 34;
  const s: React.CSSProperties = { position: "absolute", width: L, height: L, borderColor: LIME, borderStyle: "solid", borderWidth: 0, opacity: Math.min(1, p * 2) };
  return (
    <>
      <div style={{ ...s, left: -off, top: -off, borderLeftWidth: 5, borderTopWidth: 5, borderTopLeftRadius: 16 }} />
      <div style={{ ...s, right: -off, top: -off, borderRightWidth: 5, borderTopWidth: 5, borderTopRightRadius: 16 }} />
      <div style={{ ...s, left: -off, bottom: -off, borderLeftWidth: 5, borderBottomWidth: 5, borderBottomLeftRadius: 16 }} />
      <div style={{ ...s, right: -off, bottom: -off, borderRightWidth: 5, borderBottomWidth: 5, borderBottomRightRadius: 16 }} />
    </>
  );
}

/** Hook: a real rising game, its age and live players (Roblox public data). */
function HookCard({ t }: { t: number }) {
  const a = 0.12;
  const b = T_NEXT - 0.05;
  if (t < a - 0.1 || t > b) return null;
  const card = sp(t, a, { damping: 15, stiffness: 190 });
  const out = ez(t, b - 0.22, b);
  const br = sp(t, T_17 - 0.02, { damping: 13, stiffness: 240 });
  const count = Math.round(18110 * ez(t, T_18K - 0.02, T_18K + 0.85));
  const [sx, sy] = shake(t, T_18K, 6, 0.25);
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 150,
          top: 196,
          width: 780,
          padding: 18,
          display: "flex",
          alignItems: "center",
          gap: 22,
          ...CARD,
          opacity: Math.min(1, card * 2) * (1 - out),
          filter: `blur(${out * 10}px)`,
          transform: `translate3d(0, ${(1 - card) * 60}px, 0) scale(${lerp(0.9, 1, card)})`,
        }}
      >
        <div style={{ position: "relative", flex: "none" }}>
          <Img src={staticFile("rec/aes-thumb.jpg")} style={{ display: "block", width: 300, height: 169, objectFit: "cover", borderRadius: 14 }} />
          <Brackets p={br} />
        </div>
        <div>
          <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 36, lineHeight: 1.08, color: INK }}>
            Advanced Engine
            <br />
            Simulator
          </div>
          <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8, fontFamily: ROUND, fontWeight: 800, fontSize: 24, color: "rgba(255,255,255,0.7)" }}>
            <ThumbUp size={24} /> 95% Rating
          </div>
        </div>
      </div>
      <div style={{ opacity: 1 - out }}>
        <TagRow top={430}>
          <Tag t={t} at={T_17}>
            17 DAYS OLD
          </Tag>
          <div style={{ transform: `translate3d(${sx}px, ${sy}px, 0)` }}>
            <Tag t={t} at={T_18K}>
              {count.toLocaleString("en-US")} PLAYING NOW
            </Tag>
          </div>
        </TagRow>
        <TagRow top={504}>
          <div
            style={{
              fontFamily: MONO_FONT,
              fontWeight: 600,
              fontSize: 18,
              letterSpacing: "0.18em",
              color: "rgba(255,255,255,0.8)",
              textShadow: "0 2px 8px rgba(0,0,0,0.6)",
              opacity: ez(t, T_18K + 0.6, T_18K + 1.0),
            }}
          >
            ROBLOX DATA · DEC 15, 2026
          </div>
        </TagRow>
      </div>
    </>
  );
}

/* --------------------------------------------------------------- chapter 2 */

const TWIST = "In space, with 4-player co-op";

function TwistCard({ t }: { t: number }) {
  const a = T_TWIST;
  const b = T_THREE - 0.05;
  if (t < a || t > b) return null;
  const card = sp(t, a, { damping: 15, stiffness: 200 });
  const out = ez(t, b - 0.22, b);
  const n = Math.floor(TWIST.length * ez(t, a + 0.15, a + 1.1, (x) => x));
  const caret = Math.floor(t * 3) % 2 === 0 || n < TWIST.length;
  return (
    <div
      style={{
        position: "absolute",
        left: 170,
        right: 170,
        top: 360,
        padding: "20px 26px",
        ...CARD,
        opacity: Math.min(1, card * 2) * (1 - out),
        filter: `blur(${out * 10}px)`,
        transform: `translate3d(0, ${(1 - card) * 50}px, 0) scale(${lerp(0.9, 1, card)})`,
      }}
    >
      <div style={{ fontFamily: MONO_FONT, fontWeight: 700, fontSize: 18, letterSpacing: "0.2em", color: LIME }}>YOUR TWIST</div>
      <div style={{ marginTop: 8, fontFamily: ROUND, fontWeight: 900, fontSize: 38, color: INK, whiteSpace: "nowrap" }}>
        {TWIST.slice(0, n)}
        <span style={{ display: "inline-block", width: 4, height: 38, marginLeft: 4, background: LIME, verticalAlign: "-6px", opacity: caret ? 1 : 0 }} />
      </div>
    </div>
  );
}

function ChapterTwo({ t }: { t: number }) {
  return (
    <>
      <Headline t={t} a={T_TWO + 0.05} b={T_CHANGE - 0.04} lines={[[["Keep the"]], [["mechanic", true]]]} top={210} size={96} />
      {t >= T_KEEP && t < T_CHANGE && (
        <div style={{ opacity: 1 - ez(t, T_CHANGE - 0.24, T_CHANGE - 0.04) }}>
          <TagRow top={440}>
            <Tag t={t} at={WORDS[35].start} dark>
              SAME CORE LOOP
            </Tag>
          </TagRow>
        </div>
      )}
      <Headline t={t} a={T_CHANGE} b={T_THREE - 0.05} lines={[[["Change the "], ["rest", true]]]} top={230} />
      <TwistCard t={t} />
      {t >= T_WORLD - 0.1 && t < T_THREE - 0.05 && (
        <div style={{ opacity: 1 - ez(t, T_THREE - 0.27, T_THREE - 0.05) }}>
          <TagRow top={510}>
            <Tag t={t} at={T_WORLD}>
              NEW WORLD
            </Tag>
            <Tag t={t} at={T_NAME}>
              NEW NAME
            </Tag>
            <Tag t={t} at={T_ITEMS}>
              NEW ITEMS
            </Tag>
          </TagRow>
        </div>
      )}
    </>
  );
}

/* --------------------------------------------------------------- chapter 3 */

/** Build insert: the site's builder, cropped to the build stage, sped up. */
const BUILD_SRC_FROM = 6.2;
const BUILD_SRC_TO = 10.35;
const INS_A = CUT_MED3 + 0.02;
const INS_B = T_RB - 0.05;
const INS_RATE = (BUILD_SRC_TO - BUILD_SRC_FROM) / (INS_B - 0.35 - INS_A);
const INS_END = INS_A + (BUILD_SRC_TO - BUILD_SRC_FROM) / INS_RATE;
/** Source crop of the build stage in the 1080×1920 recording (x 40..1040). */
const CROP = { y: 448, h: 760 };

function BuildInsert({ t }: { t: number }) {
  const w = 480;
  const k = w / 1000;
  const style: React.CSSProperties = { position: "absolute", left: -40 * k, top: -CROP.y * k, width: 1080 * k, height: 1920 * k };
  return (
    <div style={{ position: "relative", width: w, height: CROP.h * k, overflow: "hidden", borderRadius: 18, background: "#0d0f12" }}>
      <Sequence from={f(INS_A)} durationInFrames={f(INS_END - INS_A + 0.05)} layout="none">
        <Video src={staticFile("rec/build.mp4")} muted trimBefore={f(BUILD_SRC_FROM)} playbackRate={INS_RATE} style={style} />
      </Sequence>
      {t >= INS_END && <Img src={staticFile("rec/build-done.jpg")} style={style} />}
    </div>
  );
}

function ChapterThree({ t }: { t: number }) {
  const card = sp(t, INS_A, { damping: 15, stiffness: 190 });
  const out = ez(t, INS_B - 0.2, INS_B);
  return (
    <>
      <Headline t={t} a={T_THREE + 0.05} b={CUT_MED3 - 0.03} lines={[[["Ship "], ["fast", true]]]} top={210} size={124} />
      {t >= INS_A - 0.05 && t < INS_B && (
        <>
          <div
            style={{
              position: "absolute",
              left: 282,
              top: 196,
              padding: 18,
              ...CARD,
              opacity: Math.min(1, card * 2) * (1 - out),
              filter: `blur(${out * 10}px)`,
              transform: `translate3d(0, ${(1 - card) * 60}px, 0) scale(${lerp(0.9, 1, card)})`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 6px 14px" }}>
              {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
                <div key={c} style={{ width: 16, height: 16, borderRadius: 99, background: c, opacity: 0.85 }} />
              ))}
              <div style={{ marginLeft: 14, fontFamily: MONO_FONT, fontSize: 16, color: "rgba(255,255,255,0.55)", letterSpacing: "0.04em" }}>risebrick.com/dashboard</div>
              <div style={{ marginLeft: "auto", padding: "5px 12px", borderRadius: 99, background: LIME, color: LIME_INK, fontFamily: MONO_FONT, fontWeight: 700, fontSize: 14, letterSpacing: "0.12em" }}>DEMO, SPED UP</div>
            </div>
            <BuildInsert t={t} />
          </div>
          <div style={{ opacity: 1 - out }}>
            <TagRow top={640}>
              <Tag t={t} at={T_TRENDS}>
                TRENDS DON'T WAIT
              </Tag>
            </TagRow>
          </div>
        </>
      )}
    </>
  );
}

/* ------------------------------------------------------------------- recap */

const RECAP: { at: number; done: number; label: string; img: string; cropY: number; cropH: number }[] = [
  { at: T_TREND - 0.3, done: T_YOU - 0.05, label: "Spots the trend", img: "rec/trends-hold.jpg", cropY: 640, cropH: 520 },
  { at: T_YOU - 0.05, done: T_AI - 0.08, label: "You add the twist", img: "rec/world-space.jpg", cropY: 620, cropH: 640 },
  { at: T_AI - 0.08, done: T_AI + 0.95, label: "AI builds the game", img: "rec/build-done.jpg", cropY: 450, cropH: 700 },
];

function RecapCard({ t, i }: { t: number; i: number }) {
  const r = RECAP[i];
  if (t < r.at) return null;
  const fly = sp(t, r.at, { damping: 15, stiffness: 170 });
  const shrink = sp(t, r.done, { damping: 17, stiffness: 190 });
  const big = { x: 230, y: 250, w: 620 };
  const small = { x: 84 + i * 312, y: 184, w: 288 };
  const w = lerp(big.w, small.w, shrink);
  const x = lerp(big.x, small.x, shrink);
  const y = lerp(big.y, small.y, shrink) + (1 - fly) * 900;
  const h = w * 0.6;
  const out = ez(t, T_JOIN - 0.25, T_JOIN);
  // scale the 1080×1920 source so the crop height fills the card, centred horizontally
  const sc = h / r.cropH;
  const sw = 1080 * sc;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        opacity: Math.min(1, fly * 2) * (1 - out),
        filter: `blur(${out * 10}px)`,
        transform: `rotate(${(1 - fly) * (i % 2 ? 8 : -8)}deg)`,
      }}
    >
      <div
        style={{
          position: "relative",
          width: w,
          height: h,
          overflow: "hidden",
          borderRadius: lerp(28, 16, shrink),
          border: `${lerp(5, 3, shrink)}px solid rgba(255,255,255,0.92)`,
          boxShadow: "0 24px 60px -16px rgba(0,0,0,0.65)",
          background: "#0d0f12",
        }}
      >
        <Img src={staticFile(r.img)} style={{ position: "absolute", left: -(sw - w) / 2, top: -r.cropY * sc, width: sw, height: 1920 * sc }} />
        <div
          style={{
            position: "absolute",
            left: lerp(18, 10, shrink),
            top: lerp(18, 10, shrink),
            width: lerp(58, 40, shrink),
            height: lerp(58, 40, shrink),
            borderRadius: 99,
            background: LIME,
            color: LIME_INK,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: MONO_FONT,
            fontWeight: 800,
            fontSize: lerp(26, 18, shrink),
          }}
        >
          0{i + 1}
        </div>
      </div>
      <div
        style={{
          marginTop: lerp(18, 10, shrink),
          textAlign: "center",
          fontFamily: ROUND,
          fontWeight: 900,
          fontSize: lerp(46, 24, shrink),
          lineHeight: 1.05,
          color: INK,
          textShadow: SOFT,
          whiteSpace: "nowrap",
        }}
      >
        {r.label}
      </div>
    </div>
  );
}

/** "Risebrick does all 3" with the logo, before the cards fly in. */
function AllThree({ t }: { t: number }) {
  const a = T_RB - 0.02;
  const b = T_TREND - 0.32;
  if (t < a || t > b) return null;
  const r = reveal(t, a, b, 0.4, 0.2);
  const three = sp(t, T_ALL + 0.1, { damping: 9, stiffness: 260 });
  const logo = sp(t, a + 0.05, { damping: 12, stiffness: 220 });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 196, textAlign: "center", fontFamily: ROUND, fontWeight: 900, textShadow: SOFT, ...r.style }}>
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 18, transform: `translate3d(0, ${(1 - r.p) * 24}px, 0)` }}>
        <div style={{ transform: `scale(${lerp(0.4, 1, logo)}) rotate(${(1 - logo) * -20}deg)` }}>
          <LogoMark size={86} />
        </div>
        <span style={{ fontSize: 92, color: INK, letterSpacing: "-0.02em" }}>Risebrick</span>
      </div>
      <div style={{ marginTop: 4, fontSize: 70, color: INK }}>
        does all{" "}
        <span style={{ display: "inline-block", fontSize: 128, color: LIME, textShadow: SOFT_LIME, transform: `scale(${t >= T_ALL ? lerp(1.5, 1, Math.min(1, three)) : 0})`, verticalAlign: "-0.12em" }}>
          3
        </span>
      </div>
    </div>
  );
}

function Recap({ t }: { t: number }) {
  if (t < T_TREND - 0.35 || t > T_JOIN) return null;
  return (
    <>
      {RECAP.map((_, i) => (
        <RecapCard key={i} t={t} i={i} />
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ ending */

function Ending({ t }: { t: number }) {
  if (t < T_JOIN - 0.05) return null;
  const r = reveal(t, T_JOIN - 0.02, END + 1, 0.45);
  const url = popIn(t, T_URL);
  const [sx, sy] = shake(t, T_URL, 8, 0.3);
  const small = ez(t, T_URL + 0.35, T_URL + 0.75);
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 196,
          textAlign: "center",
          fontFamily: ROUND,
          fontWeight: 900,
          lineHeight: 0.98,
          letterSpacing: "-0.02em",
          textShadow: SOFT,
          ...r.style,
          transform: `translate3d(0, ${(1 - r.p) * 30}px, 0) scale(${lerp(1.08, 1, r.p)})`,
        }}
      >
        <div style={{ fontSize: 100, color: INK }}>Join the</div>
        <div style={{ fontSize: 132, color: LIME }}>waitlist</div>
      </div>
      {t >= T_URL - 0.05 && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 462,
            display: "flex",
            justifyContent: "center",
            transform: `translate3d(${sx}px, ${sy + (1 - url) * 30}px, 0) scale(${lerp(0.6, 1, url)})`,
            opacity: Math.min(1, url * 2),
          }}
        >
          <div style={{ ...CARD, display: "flex", alignItems: "center", gap: 14, padding: "14px 30px 14px 18px", borderRadius: 99 }}>
            <LogoMark size={50} />
            <span style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 48, color: INK }}>risebrick.com</span>
          </div>
        </div>
      )}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 572,
          textAlign: "center",
          fontFamily: MONO_FONT,
          fontWeight: 600,
          fontSize: 19,
          letterSpacing: "0.16em",
          color: "rgba(255,255,255,0.88)",
          textShadow: "0 2px 10px rgba(0,0,0,0.6)",
          opacity: small,
        }}
      >
        FREE TO JOIN · FOR CREATORS 18+
      </div>
    </>
  );
}

/* -------------------------------------------------------------------- main */

const SFX: { at: number; file: string; volume: number }[] = [
  { at: 0.12, file: "whoosh", volume: 0.35 },
  { at: 0.4, file: "impact", volume: 0.45 },
  { at: T_17 - 0.03, file: "click", volume: 0.45 },
  { at: T_18K - 0.03, file: "click", volume: 0.45 },
  { at: T_NEXT - 0.08, file: "whoosh", volume: 0.4 },
  { at: WORDS[20].start - 0.05, file: "impact", volume: 0.25 },
  { at: T_ONE - 0.1, file: "whoosh", volume: 0.4 },
  { at: CUT_CROWD, file: "whoosh-long", volume: 0.25 },
  { at: WORDS[29].start - 0.03, file: "click", volume: 0.45 },
  { at: T_TWO - 0.1, file: "whoosh", volume: 0.4 },
  { at: WORDS[35].start - 0.03, file: "click", volume: 0.4 },
  { at: T_CHANGE, file: "whoosh-long", volume: 0.4 },
  { at: T_TWIST, file: "whoosh", volume: 0.3 },
  { at: T_WORLD - 0.03, file: "click", volume: 0.45 },
  { at: T_NAME - 0.03, file: "click", volume: 0.45 },
  { at: T_ITEMS - 0.03, file: "click", volume: 0.45 },
  { at: T_THREE - 0.1, file: "whoosh", volume: 0.4 },
  { at: T_FAST - 0.15, file: "impact", volume: 0.35 },
  { at: INS_A, file: "whoosh", volume: 0.35 },
  { at: T_TRENDS - 0.03, file: "click", volume: 0.45 },
  { at: T_RB - 0.08, file: "whoosh-long", volume: 0.4 },
  { at: T_ALL + 0.08, file: "impact", volume: 0.3 },
  { at: T_TREND - 0.32, file: "whoosh", volume: 0.35 },
  { at: T_YOU - 0.05, file: "whoosh", volume: 0.35 },
  { at: T_AI - 0.08, file: "whoosh", volume: 0.35 },
  { at: T_JOIN - 0.1, file: "whoosh", volume: 0.4 },
  { at: T_URL - 0.03, file: "impact", volume: 0.35 },
];

export function ThreeThings() {
  const frame = useCurrentFrame();
  const t = frame / THREE_FPS;
  return (
    <AbsoluteFill style={{ background: "#060708", overflow: "hidden" }}>
      <AbsoluteFill>
        <Stage3D t={t} />
      </AbsoluteFill>
      {/* soft top shade so the white type always reads */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.16) 0%, rgba(0,0,0,0.05) 14%, rgba(0,0,0,0) 26%)" }} />

      <HookCard t={t} />
      <NextOne t={t} />
      <Headline t={t} a={T_ONE + 0.05} b={T_TWO - 0.05} lines={[[["Find what's"]], [["rising", true]]]} top={210} size={104} />
      {t >= WORDS[29].start - 0.1 && t < T_TWO - 0.05 && (
        <div style={{ opacity: 1 - ez(t, T_TWO - 0.27, T_TWO - 0.05) }}>
          <TagRow top={450}>
            <Tag t={t} at={WORDS[29].start}>
              BEFORE IT PEAKS
            </Tag>
          </TagRow>
        </div>
      )}
      <ChapterTwo t={t} />
      <ChapterThree t={t} />
      <AllThree t={t} />
      <Recap t={t} />
      <Ending t={t} />
      <Kicker t={t} />
      <ChapterBar t={t} />

      <Audio src={staticFile("voiceover/three-things-2.mp3")} volume={1} />
      <Audio src={staticFile("sfx/three-beat.wav")} volume={0.24} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={f(s.at)} durationInFrames={f(2.4)} layout="none">
          <Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
