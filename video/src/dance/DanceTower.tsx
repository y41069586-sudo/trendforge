/**
 * "Dance Tower": TikTok, 9:16, 60 fps, about 36 s. An "In this town" story
 * with the trend dance and its sound: in this town the charts decide who
 * dances; everyone copies the number one game, the tower never dances for
 * copies; Leo keeps only the mechanic and changes everything else, his game
 * goes number one and the whole town dances his dance. Risebrick shows up as
 * the prompt Leo types (same mechanic, new world, new name, new items) and on
 * the end card.
 *
 * Story, town and games are fictional (own shapes, own names). 3D stage in
 * DanceStage.tsx, timing in timing.ts. The trend sound is not ours and not
 * committed (public/music is gitignored).
 */
import { Audio } from "@remotion/media";
import type React from "react";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { LogoMark } from "../components/Logo";
import { ez, lerp, MONO_FONT, shake, sp } from "../ad/kit";
import { DanceStage } from "./DanceStage";
import {
  END,
  FPS,
  HOOK_SONG_FROM,
  SONG_AT,
  SONG_LEN,
  T_CARD,
  T_CHANGED,
  T_COPIED,
  T_COPIES,
  T_ELSE,
  T_EXCEPT,
  T_ITEMS,
  T_KEPT,
  T_LEO2,
  T_MECHANIC,
  T_MONDAY1,
  T_MONDAY2,
  T_NAME,
  T_NUMBER2,
  T_TURNED,
  T_WORLD,
  WORDS,
} from "./timing";

export const DANCE_FPS = FPS;
export const DANCE_DURATION = Math.round(END * FPS);

const f = (s: number) => Math.round(s * FPS);
const ROUND = "Nunito, ui-rounded, sans-serif";
const LIME = "#a6ff4d";
const LIME_INK = "#0b1404";
const RED = "#ff4d5e";

/* --------------------------------------------------------------- captions */

type Mark = "lime" | "red";
interface Chunk {
  from: number;
  to: number;
  marks?: Record<number, Mark>;
  /** Caption centre in px when the default line would sit on the board. */
  top?: number;
}

const CHUNKS: Chunk[] = [
  { from: 0, to: 2 },
  { from: 3, to: 5, marks: { 4: "lime" } },
  { from: 6, to: 7, marks: { 7: "lime" } },
  { from: 8, to: 9, marks: { 9: "lime" } },
  { from: 10, to: 13 },
  { from: 14, to: 16, marks: { 16: "lime" } },
  { from: 17, to: 20 },
  { from: 21, to: 24 },
  { from: 25, to: 27, marks: { 27: "red" } },
  { from: 28, to: 31 },
  { from: 32, to: 34 },
  { from: 35, to: 38, marks: { 38: "red" } },
  { from: 39, to: 40, marks: { 40: "lime" } },
  { from: 41, to: 44, marks: { 44: "lime" } },
  { from: 45, to: 48, marks: { 47: "lime", 48: "lime" } },
  { from: 49, to: 50, marks: { 50: "lime" } },
  { from: 51, to: 52, marks: { 52: "lime" } },
  { from: 53, to: 54, marks: { 54: "lime" } },
  { from: 55, to: 55, marks: { 55: "lime" } },
  { from: 56, to: 58 },
  { from: 59, to: 60 },
  { from: 61, to: 61, top: 1690 },
  { from: 62, to: 65 },
  { from: 66, to: 68, marks: { 68: "lime" } },
];

const STROKE = "#0a0a0c";
/** Thick black outline (text-shadow ring) plus a drop edge, like the "In this town" captions. */
function outline(size: number) {
  const r = size * 0.055;
  const ring = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return `${(Math.cos(a) * r).toFixed(1)}px ${(Math.sin(a) * r).toFixed(1)}px 0 ${STROKE}`;
  });
  return [...ring, `0 ${size * 0.1}px 0 ${STROKE}`, `0 ${size * 0.13}px ${size * 0.14}px rgba(0,0,0,0.5)`].join(", ");
}

function Captions({ t }: { t: number }) {
  const idx = CHUNKS.findIndex((c, i) => {
    const start = WORDS[c.from].start - 0.06;
    const next = CHUNKS[i + 1];
    const end = next ? WORDS[next.from].start - 0.06 : WORDS[c.to].end + 0.9;
    return t >= start && t < end;
  });
  if (idx < 0) return null;
  const chunk = CHUNKS[idx];
  const words = WORDS.slice(chunk.from, chunk.to + 1);
  const chars = words.reduce((n, w) => n + w.text.length + 1, 0);
  const size = chars <= 8 ? 150 : chars <= 14 ? 128 : chars <= 20 ? 112 : 100;
  const last = CHUNKS[CHUNKS.length - 1];
  const fadeOut = chunk === last ? ez(t, WORDS[last.to].end + 0.5, WORDS[last.to].end + 0.9) : 0;
  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top: chunk.top ?? 1180,
        transform: "translateY(-50%)",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignContent: "center",
        columnGap: size * 0.26,
        rowGap: 0,
        fontFamily: ROUND,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1.04,
        letterSpacing: "-0.02em",
        textAlign: "center",
        opacity: 1 - fadeOut,
      }}
    >
      {words.map((w, k) => {
        const i = chunk.from + k;
        const mark = chunk.marks?.[i];
        const p = sp(t, w.start - 0.04, { damping: 14, stiffness: 340 });
        const visible = t >= w.start - 0.04;
        const color = mark === "lime" ? LIME : mark === "red" ? RED : "#ffffff";
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: visible ? Math.min(1, p * 2.4) : 0,
              transform: `translate3d(0, ${lerp(30, 0, p)}px, 0) scale(${Math.min(1.04, lerp(0.6, 1, p))})`,
              color,
              textShadow: outline(size),
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------- UI inserts */

const PANEL: React.CSSProperties = {
  background: "rgba(10,12,20,0.9)",
  border: "2px solid rgba(255,255,255,0.1)",
  borderRadius: 28,
  boxShadow: "0 10px 0 rgba(0,0,0,0.35), 0 30px 70px -20px rgba(0,0,0,0.7)",
};

/** Calendar chip: "MONDAY · 9:00". */
function MondayChip({ t, at, until }: { t: number; at: number; until: number }) {
  if (t < at - 0.05 || t > until) return null;
  const p = sp(t, at, { damping: 12, stiffness: 260 });
  const out = ez(t, until - 0.2, until);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 230, display: "flex", justifyContent: "center", opacity: Math.min(1, p * 2) * (1 - out) }}>
      <div style={{ ...PANEL, display: "flex", alignItems: "center", gap: 20, padding: "16px 30px 16px 16px", transform: `translate3d(0, ${(1 - p) * -40}px, 0) scale(${lerp(0.7, 1, p)})` }}>
        <div style={{ width: 84, borderRadius: 16, overflow: "hidden", background: "#fff", textAlign: "center", boxShadow: "0 5px 0 rgba(0,0,0,0.3)" }}>
          <div style={{ background: RED, color: "#fff", fontFamily: ROUND, fontWeight: 900, fontSize: 20, padding: "4px 0" }}>MON</div>
          <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 44, color: "#14161c", padding: "2px 0 6px" }}>9</div>
        </div>
        <div>
          <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 46, color: "#fff", lineHeight: 1 }}>Monday, 9:00</div>
          <div style={{ fontFamily: MONO_FONT, fontWeight: 700, fontSize: 20, letterSpacing: "0.16em", color: LIME, marginTop: 8 }}>CHART DAY</div>
        </div>
      </div>
    </div>
  );
}

const PROMPT = "Keep the mechanic. New world, new name, new items.";

/** Leo's prompt: types itself, "Build" is pressed on "changed", then it builds. */
function PromptCard({ t }: { t: number }) {
  const a = T_KEPT - 0.1;
  const b = T_ELSE + 0.5;
  if (t < a || t > b) return null;
  const p = sp(t, a, { damping: 15, stiffness: 220 });
  const out = ez(t, b - 0.25, b);
  const n = Math.floor(PROMPT.length * ez(t, a + 0.2, T_CHANGED - 0.3, (x) => x));
  const press = t >= T_CHANGED - 0.05 ? Math.sin(Math.min(1, (t - T_CHANGED + 0.05) / 0.22) * Math.PI) : 0;
  const build = ez(t, T_CHANGED + 0.1, T_ELSE, (x) => x);
  const caret = n < PROMPT.length || Math.floor(t * 3) % 2 === 0;
  const mechanic = sp(t, T_MECHANIC, { damping: 12, stiffness: 300 });
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: 220, opacity: Math.min(1, p * 2) * (1 - out), transform: `translate3d(0, ${(1 - p) * 60}px, 0) scale(${lerp(0.9, 1, p)})` }}>
      <div style={{ ...PANEL, padding: 26 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <LogoMark size={40} />
          <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 30, color: "#fff" }}>risebrick</div>
          {t >= T_MECHANIC - 0.04 && (
            <div
              style={{
                marginLeft: "auto",
                padding: "8px 16px",
                borderRadius: 12,
                background: "rgba(166,255,77,0.14)",
                border: `2px solid ${LIME}`,
                color: LIME,
                fontFamily: MONO_FONT,
                fontWeight: 700,
                fontSize: 18,
                letterSpacing: "0.12em",
                transform: `scale(${lerp(0.6, 1, Math.min(1, mechanic))})`,
                opacity: Math.min(1, mechanic * 2),
              }}
            >
              MECHANIC KEPT ✓
            </div>
          )}
        </div>
        <div style={{ marginTop: 20, minHeight: 112, fontFamily: ROUND, fontWeight: 800, fontSize: 40, lineHeight: 1.25, color: "#fff" }}>
          {PROMPT.slice(0, n)}
          <span style={{ display: "inline-block", width: 4, height: 40, marginLeft: 4, background: LIME, verticalAlign: "-6px", opacity: caret ? 1 : 0 }} />
        </div>
        <div style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ flex: 1, height: 14, borderRadius: 7, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
            <div style={{ width: `${build * 100}%`, height: "100%", background: LIME, borderRadius: 7 }} />
          </div>
          <div
            style={{
              padding: "14px 34px",
              borderRadius: 16,
              background: LIME,
              color: LIME_INK,
              fontFamily: ROUND,
              fontWeight: 900,
              fontSize: 34,
              boxShadow: `0 ${lerp(7, 1, press)}px 0 #3f8a12`,
              transform: `translate3d(0, ${lerp(0, 6, press)}px, 0)`,
            }}
          >
            {build > 0 ? (build < 1 ? "Building…" : "Built") : "Build"}
          </div>
        </div>
      </div>
    </div>
  );
}

function Tag({ t, at, children }: { t: number; at: number; children: React.ReactNode }) {
  const p = sp(t, at - 0.04, { damping: 11, stiffness: 300 });
  const style: React.CSSProperties = {
    fontFamily: ROUND,
    fontWeight: 900,
    fontSize: 40,
    padding: "14px 26px",
    borderRadius: 18,
    whiteSpace: "nowrap",
    color: LIME_INK,
    background: LIME,
    boxShadow: "0 7px 0 #3f8a12, 0 18px 40px -10px rgba(0,0,0,0.6)",
  };
  if (t < at - 0.04) return <div style={{ ...style, visibility: "hidden" }}>{children}</div>;
  return <div style={{ ...style, opacity: Math.min(1, p * 2), transform: `translate3d(0, ${(1 - p) * 30}px, 0) scale(${lerp(0.5, 1, p)}) rotate(${(1 - p) * -6}deg)` }}>{children}</div>;
}

function NewTags({ t }: { t: number }) {
  const b = T_MONDAY2 - 0.04;
  if (t < T_WORLD - 0.1 || t > b) return null;
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 250, display: "flex", justifyContent: "center", gap: 14, opacity: 1 - ez(t, b - 0.2, b) }}>
      <Tag t={t} at={T_WORLD}>New world</Tag>
      <Tag t={t} at={T_NAME}>New name</Tag>
      <Tag t={t} at={T_ITEMS}>New items</Tag>
    </div>
  );
}

/** The copy stamp: one big red stamp slams onto the screen on "copies". */
function CopyStamp({ t }: { t: number }) {
  const a = T_COPIES - 0.02;
  if (t < a || t > T_EXCEPT - 0.03) return null;
  const p = sp(t, a, { damping: 13, stiffness: 420 });
  const out = ez(t, T_EXCEPT - 0.2, T_EXCEPT - 0.03);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 300, display: "flex", justifyContent: "center", opacity: Math.min(1, p * 3) * (1 - out) }}>
      <div
        style={{
          padding: "8px 40px",
          border: `12px solid ${RED}`,
          borderRadius: 26,
          color: RED,
          fontFamily: ROUND,
          fontWeight: 900,
          fontSize: 150,
          letterSpacing: "0.04em",
          background: "rgba(255,77,94,0.08)",
          transform: `rotate(-9deg) scale(${lerp(2.4, 1, Math.min(1, p))})`,
          textShadow: "0 6px 0 rgba(0,0,0,0.25)",
        }}
      >
        COPY
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- end card */

function EndCard({ t }: { t: number }) {
  if (t < T_CARD - 0.05) return null;
  const dim = ez(t, T_CARD, T_CARD + 0.5);
  const l1 = sp(t, T_CARD + 0.05, { damping: 14, stiffness: 220 });
  const l2 = sp(t, T_CARD + 0.4, { damping: 11, stiffness: 260 });
  const url = sp(t, T_CARD + 0.85, { damping: 12, stiffness: 240 });
  const [sx, sy] = shake(t, T_CARD + 0.85, 7, 0.3);
  return (
    <>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 60% at 50% 40%, rgba(6,7,12,${0.55 * dim}) 0%, rgba(6,7,12,${0.82 * dim}) 100%)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, textAlign: "center", fontFamily: ROUND, fontWeight: 900, letterSpacing: "-0.02em" }}>
        <div style={{ fontSize: 104, lineHeight: 1.02, color: "#fff", opacity: Math.min(1, l1 * 2), transform: `translate3d(0, ${(1 - l1) * 40}px, 0)`, textShadow: "0 7px 0 rgba(0,0,0,0.4)" }}>
          Build from
          <br />
          the trend.
        </div>
        <div style={{ marginTop: 18, fontSize: 132, lineHeight: 1, color: LIME, opacity: Math.min(1, l2 * 2), transform: `scale(${lerp(1.4, 1, Math.min(1, l2))})`, textShadow: "0 7px 0 #3f7d12, 0 16px 34px rgba(0,0,0,0.5)" }}>
          Not a copy.
        </div>
      </div>
      {t >= T_CARD + 0.8 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1010, display: "flex", flexDirection: "column", alignItems: "center", gap: 22, opacity: Math.min(1, url * 2), transform: `translate3d(${sx}px, ${sy + (1 - url) * 30}px, 0) scale(${lerp(0.7, 1, url)})` }}>
          <div style={{ ...PANEL, display: "flex", alignItems: "center", gap: 16, padding: "16px 34px 16px 20px", borderRadius: 26 }}>
            <LogoMark size={58} />
            <span style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 56, color: "#fff" }}>risebrick.com</span>
          </div>
          <div style={{ fontFamily: MONO_FONT, fontWeight: 700, fontSize: 22, letterSpacing: "0.16em", color: "rgba(255,255,255,0.88)" }}>JOIN THE WAITLIST · 18+</div>
        </div>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- flashes */

function Flashes({ t }: { t: number }) {
  const flash = (a: number, inD: number, outD: number) => (t < a - inD || t > a + outD ? 0 : t < a ? ez(t, a - inD, a) : 1 - ez(t, a, a + outD));
  const white = Math.max(flash(T_ELSE + 0.55, 0.12, 0.35), flash(T_MONDAY1, 0.04, 0.18) * 0.5, flash(SONG_AT, 0.04, 0.25) * 0.6);
  const lime = flash(T_LEO2, 0.03, 0.45) * 0.55;
  return (
    <>
      {white > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: white }} />}
      {lime > 0 && <AbsoluteFill style={{ background: LIME, opacity: lime, mixBlendMode: "screen" }} />}
    </>
  );
}

/* ------------------------------------------------------------------ audio */

const SFX: { at: number; file: string; volume: number }[] = [
  { at: 1.22, file: "whoosh", volume: 0.25 },
  { at: 2.32, file: "whoosh", volume: 0.25 },
  { at: T_MONDAY1 - 0.08, file: "whoosh-long", volume: 0.35 },
  { at: 3.53, file: "click", volume: 0.4 },
  { at: 4.62, file: "whoosh", volume: 0.3 },
  { at: 6.55, file: "whoosh", volume: 0.3 },
  { at: 8.7, file: "whoosh", volume: 0.3 },
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => ({ at: T_COPIED - 0.25 + k * 0.11, file: "click", volume: 0.22 })),
  { at: 10.0, file: "whoosh", volume: 0.3 },
  { at: 11.1, file: "whoosh-long", volume: 0.3 },
  { at: T_COPIES - 0.02, file: "impact", volume: 0.55 },
  { at: T_COPIES + 0.2, file: "tick", volume: 0.35 },
  { at: T_COPIES + 0.32, file: "tick", volume: 0.3 },
  { at: T_EXCEPT - 0.05, file: "whoosh", volume: 0.3 },
  ...Array.from({ length: 10 }, (_, k) => ({ at: T_KEPT + 0.1 + k * 0.11, file: `key-${(k % 4) + 1}`, volume: 0.28 })),
  { at: T_CHANGED - 0.05, file: "click", volume: 0.55 },
  { at: T_ELSE + 0.3, file: "riser", volume: 0.35 },
  { at: T_WORLD - 0.05, file: "impact", volume: 0.35 },
  { at: T_NAME - 0.05, file: "impact", volume: 0.4 },
  { at: T_ITEMS - 0.05, file: "click", volume: 0.45 },
  { at: T_ITEMS + 0.07, file: "click", volume: 0.4 },
  { at: T_ITEMS + 0.19, file: "click", volume: 0.4 },
  { at: T_MONDAY2 - 0.06, file: "whoosh-long", volume: 0.35 },
  { at: T_MONDAY2, file: "click", volume: 0.4 },
  { at: T_TURNED - 0.1, file: "whoosh-long", volume: 0.5 },
  { at: T_TURNED - 0.05, file: "impact", volume: 0.3 },
  { at: T_NUMBER2 - 0.05, file: "whoosh", volume: 0.3 },
  { at: T_LEO2 - 0.02, file: "impact", volume: 0.6 },
  { at: T_CARD + 0.85, file: "impact", volume: 0.35 },
];

function Sound() {
  return (
    <>
      {/* hook: the trend sound under the first line */}
      <Sequence from={0} durationInFrames={f(T_MONDAY1 + 0.02)} layout="none">
        <Audio
          src={staticFile("music/dance-trend.wav")}
          trimBefore={f(HOOK_SONG_FROM)}
          volume={(fr: number) => interpolate(fr / FPS, [0, 0.08, T_MONDAY1 - 0.15, T_MONDAY1], [0, 0.5, 0.5, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        />
      </Sequence>
      <Audio src={staticFile("voiceover/dance-tower.mp3")} volume={1} />
      <Audio src={staticFile("sfx/dance-beat.wav")} volume={0.22} />
      {/* finale: the full trend sound, louder once the voiceover is done */}
      <Sequence from={f(SONG_AT)} durationInFrames={f(SONG_LEN + 0.2)} layout="none">
        <Audio
          src={staticFile("music/dance-trend.wav")}
          volume={(fr: number) => interpolate(fr / FPS, [0, 0.1, 2.75, 3.1, SONG_LEN - 0.5, SONG_LEN], [0, 0.45, 0.45, 0.95, 0.95, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        />
      </Sequence>
      {SFX.map((s, i) => (
        <Sequence key={i} from={f(s.at)} durationInFrames={f(2.4)} layout="none">
          <Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} />
        </Sequence>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------- main */

export function DanceTower() {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  return (
    <AbsoluteFill style={{ background: "#060708", overflow: "hidden" }}>
      <AbsoluteFill>
        <DanceStage t={t} />
      </AbsoluteFill>
      {/* soft vignette, so captions read on bright sky */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.32) 100%)" }} />
      <MondayChip t={t} at={3.53} until={4.62} />
      <MondayChip t={t} at={T_MONDAY2} until={T_TURNED - 0.15} />
      <CopyStamp t={t} />
      <PromptCard t={t} />
      <NewTags t={t} />
      <Captions t={t} />
      <EndCard t={t} />
      <Flashes t={t} />
      <Sound />
    </AbsoluteFill>
  );
}
