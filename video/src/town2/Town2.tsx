/**
 * "In this town, the music never stops" (Town 2): TikTok, 9:16, 60 fps,
 * about 60 s. Own story and characters: a town that dances day and night so
 * the giant under the mountain keeps sleeping. Four dance breaks cut from
 * the reference sound, a few seconds of Risebrick waitlist in the middle.
 *
 * 3D in Town2Stage.tsx (rendered in Blender as a plate), timing in timing.ts.
 */
import { Audio } from "@remotion/media";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { LogoMark } from "../components/Logo";
import { MONO_FONT, ez, lerp, sp } from "../ad/kit";
import { BED_SEGS, Town2Stage } from "./Town2Stage";
import {
  BREAKS,
  BREAK_END,
  END,
  FPS,
  TEMPO,
  T_BREAK,
  T_CRACK,
  T_EYES,
  T_LAST,
  T_NEVER,
  T_NOW,
  T_POWER,
  T_PROMPT,
  T_RAN,
  T_SITE,
  T_STOOD,
  T_WAITLIST,
  T_WITH,
  T_WAKES,
  T_MONSTER,
  VOICE,
  WORDS,
  breakEnd,
} from "./timing";

export const TOWN2_FPS = FPS;
export const TOWN2_DURATION = Math.round(END * FPS);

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
}

const CHUNKS: Chunk[] = [
  { from: 0, to: 2 },
  { from: 3, to: 6, marks: { 6: "red" } },
  { from: 7, to: 10 },
  { from: 11, to: 13, marks: { 13: "red" } },
  { from: 14, to: 18, marks: { 18: "red" } },
  { from: 19, to: 21, marks: { 20: "red" } },
  { from: 22, to: 24 },
  { from: 25, to: 27 },
  { from: 28, to: 30 },
  { from: 31, to: 33 },
  { from: 34, to: 36 },
  { from: 37, to: 39 },
  { from: 40, to: 42, marks: { 42: "lime" } },
  { from: 43, to: 46 },
  { from: 47, to: 49, marks: { 48: "lime" } },
  { from: 50, to: 51 },
  { from: 52, to: 56 },
  { from: 57, to: 61, marks: { 61: "lime" } },
  { from: 62, to: 64, marks: { 64: "lime" } },
  { from: 65, to: 66, marks: { 66: "lime" } },
  { from: 67, to: 69 },
  { from: 70, to: 73, marks: { 71: "red" } },
  { from: 74, to: 74 },
  { from: 75, to: 78, marks: { 78: "red" } },
  { from: 79, to: 81, marks: { 81: "red" } },
  { from: 82, to: 84, marks: { 83: "red" } },
  { from: 85, to: 86 },
  { from: 87, to: 88, marks: { 88: "lime" } },
  { from: 89, to: 92 },
  { from: 93, to: 95, marks: { 95: "lime" } },
  { from: 96, to: 98 },
  { from: 99, to: 103 },
  { from: 104, to: 107 },
  { from: 108, to: 109, marks: { 108: "lime", 109: "lime" } },
  { from: 110, to: 113 },
  { from: 114, to: 119, marks: { 119: "lime" } },
  { from: 120, to: 122 },
  { from: 123, to: 126, marks: { 126: "lime" } },
];

const STROKE = "#0a0a0c";
function outline(size: number) {
  const r = size * 0.055;
  const ring = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return `${(Math.cos(a) * r).toFixed(1)}px ${(Math.sin(a) * r).toFixed(1)}px 0 ${STROKE}`;
  });
  return [...ring, `0 ${size * 0.1}px 0 ${STROKE}`, `0 ${size * 0.13}px ${size * 0.14}px rgba(0,0,0,0.5)`].join(", ");
}

/** Chunks end when the next one starts, unless a dance break sits between them. */
function chunkEnd(i: number) {
  const c = CHUNKS[i];
  const next = CHUNKS[i + 1];
  const own = WORDS[c.to].end + 0.5;
  if (!next) return own;
  const nextStart = WORDS[next.from].start - 0.06;
  const brk = BREAKS.find((b) => b.start > WORDS[c.to].end - 0.01 && b.start < nextStart);
  return brk ? Math.min(own, brk.start) : nextStart;
}

function Captions({ t }: { t: number }) {
  const idx = CHUNKS.findIndex((c, i) => t >= WORDS[c.from].start - 0.06 && t < chunkEnd(i));
  if (idx < 0) return null;
  const chunk = CHUNKS[idx];
  const words = WORDS.slice(chunk.from, chunk.to + 1);
  const chars = words.reduce((n, w) => n + w.text.length + 1, 0);
  const size = chars <= 9 ? 160 : chars <= 15 ? 126 : chars <= 21 ? 110 : 96;
  const fadeOut = ez(t, chunkEnd(idx) - 0.12, chunkEnd(idx));
  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top: 1240,
        transform: "translateY(-50%)",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignContent: "center",
        columnGap: size * 0.26,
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

/* ------------------------------------------------------------ quick break */

const PANEL: React.CSSProperties = {
  background: "rgba(10,12,20,0.92)",
  border: "2px solid rgba(255,255,255,0.1)",
  borderRadius: 28,
  boxShadow: "0 10px 0 rgba(0,0,0,0.35), 0 30px 70px -20px rgba(0,0,0,0.7)",
};

const PROMPT = "A town where the music never stops";

/** The break: the story freezes, a sticker and the Risebrick prompt card pop in. */
function QuickBreak({ t }: { t: number }) {
  if (t < T_BREAK - 0.02 || t > BREAK_END + 0.05) return null;
  const a = T_BREAK;
  const out = ez(t, BREAK_END - 0.22, BREAK_END);
  const sticker = sp(t, a, { damping: 10, stiffness: 320 });
  const card = sp(t, a + 0.3, { damping: 15, stiffness: 220 });
  const typeEnd = T_PROMPT - 0.15;
  const n = Math.floor(PROMPT.length * ez(t, a + 0.5, typeEnd, (x) => x));
  const caret = n < PROMPT.length || Math.floor(t * 3) % 2 === 0;
  const press = t >= T_PROMPT - 0.05 ? Math.sin(Math.min(1, (t - T_PROMPT + 0.05) / 0.22) * Math.PI) : 0;
  const build = ez(t, T_PROMPT + 0.1, T_WAITLIST + 0.2, (x) => x);
  const wl = sp(t, T_WAITLIST, { damping: 12, stiffness: 260 });
  const site = sp(t, T_SITE - 0.05, { damping: 11, stiffness: 300 });
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - out }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "16px 34px",
            borderRadius: 20,
            background: "#ffd23f",
            color: "#1a1400",
            fontFamily: ROUND,
            fontWeight: 900,
            fontSize: 64,
            letterSpacing: "-0.01em",
            boxShadow: "0 8px 0 #b8901c, 0 24px 50px -12px rgba(0,0,0,0.6)",
            transform: `rotate(-4deg) scale(${lerp(0.4, 1, Math.min(1, sticker))})`,
            opacity: Math.min(1, sticker * 2),
          }}
        >
          <span style={{ display: "inline-flex", gap: 9 }}>
            <span style={{ width: 14, height: 46, borderRadius: 4, background: "#1a1400" }} />
            <span style={{ width: 14, height: 46, borderRadius: 4, background: "#1a1400" }} />
          </span>
          Quick break
        </div>
      </div>
      <div style={{ position: "absolute", left: 80, right: 80, top: 360, opacity: Math.min(1, card * 2), transform: `translate3d(0, ${(1 - card) * 60}px, 0) scale(${lerp(0.9, 1, card)})` }}>
        <div style={{ ...PANEL, padding: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <LogoMark size={44} />
            <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 34, color: "#fff" }}>risebrick</div>
            <div
              style={{
                marginLeft: "auto",
                padding: "8px 14px",
                borderRadius: 12,
                border: "2px solid rgba(255,255,255,0.22)",
                color: "rgba(255,255,255,0.8)",
                fontFamily: MONO_FONT,
                fontWeight: 700,
                fontSize: 18,
                letterSpacing: "0.12em",
              }}
            >
              COMING SOON
            </div>
          </div>
          <div style={{ marginTop: 22, minHeight: 112, fontFamily: ROUND, fontWeight: 800, fontSize: 44, lineHeight: 1.25, color: "#fff" }}>
            {PROMPT.slice(0, n)}
            <span style={{ display: "inline-block", width: 4, height: 44, marginLeft: 4, background: LIME, verticalAlign: "-6px", opacity: caret ? 1 : 0 }} />
          </div>
          <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 18 }}>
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
                fontSize: 36,
                boxShadow: `0 ${lerp(7, 1, press)}px 0 #3f8a12`,
                transform: `translate3d(0, ${lerp(0, 6, press)}px, 0)`,
              }}
            >
              {build > 0 ? "Building…" : "Build"}
            </div>
          </div>
          {t >= T_WAITLIST - 0.05 && (
            <div
              style={{
                marginTop: 24,
                paddingTop: 22,
                borderTop: "2px solid rgba(255,255,255,0.08)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                opacity: Math.min(1, wl * 2),
                transform: `translate3d(0, ${(1 - wl) * 20}px, 0)`,
              }}
            >
              <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 40, color: "#fff" }}>Join the waitlist</div>
              <div style={{ fontFamily: MONO_FONT, fontWeight: 700, fontSize: 22, letterSpacing: "0.14em", color: "rgba(255,255,255,0.7)" }}>18+</div>
            </div>
          )}
        </div>
        {t >= T_SITE - 0.08 && (
          <div style={{ marginTop: 26, display: "flex", justifyContent: "center", opacity: Math.min(1, site * 2), transform: `scale(${lerp(0.6, 1, Math.min(1, site))})` }}>
            <div style={{ ...PANEL, display: "flex", alignItems: "center", gap: 16, padding: "14px 32px 14px 18px", borderRadius: 24, border: `2px solid ${LIME}` }}>
              <LogoMark size={52} />
              <span style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 54, color: "#fff" }}>risebrick.com</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- flashes */

function Flashes({ t }: { t: number }) {
  const flash = (a: number, inD: number, outD: number) => (t < a - inD || t > a + outD ? 0 : t < a ? ez(t, a - inD, a) : 1 - ez(t, a, a + outD));
  const white = Math.max(flash(T_STOOD, 0.03, 0.35) * 0.55, flash(T_POWER, 0.02, 0.12) * 0.5, flash(T_WITH - 0.02, 0.03, 0.25) * 0.3);
  const red = Math.max(flash(T_EYES, 0.03, 0.4), flash(T_CRACK, 0.03, 0.3) * 0.6) * 0.32;
  return (
    <>
      {red > 0 && <AbsoluteFill style={{ background: RED, opacity: red, mixBlendMode: "screen" }} />}
      {white > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: white }} />}
    </>
  );
}

/* ------------------------------------------------------------------ audio */

const BED_LEN = 2.6; // seconds, 8 beats of the speaker song
const BED_VOL = 0.24;

/** The giant's stomps: every second beat of the song while he dances. */
const STOMPS: number[] = [];
for (const [a, b] of [[T_WITH, BREAKS[3].start], [T_NOW, END - 0.6]] as [number, number][]) {
  const anchor = a === T_NOW ? breakEnd(3) : T_WITH;
  for (let k = 0; ; k++) {
    const s = anchor + k * 2 * 0.325;
    if (s >= b) break;
    if (s >= a + 0.2) STOMPS.push(s);
  }
}

const SFX: { at: number; file: string; volume: number }[] = [
  { at: T_MONSTER - 0.3, file: "whoosh-long", volume: 0.3 },
  { at: T_WAKES - 0.22, file: "whoosh", volume: 0.3 },
  { at: T_BREAK - 0.02, file: "click", volume: 0.6 },
  ...Array.from({ length: 12 }, (_, k) => ({ at: T_BREAK + 0.55 + k * 0.15, file: `key-${(k % 4) + 1}`, volume: 0.24 })),
  { at: T_PROMPT - 0.05, file: "click", volume: 0.55 },
  { at: T_SITE - 0.05, file: "impact", volume: 0.28 },
  { at: BREAK_END - 0.05, file: "whoosh-long", volume: 0.35 },
  { at: T_POWER - 0.02, file: "impact", volume: 0.35 },
  { at: T_CRACK - 0.05, file: "impact", volume: 0.55 },
  { at: T_EYES - 0.2, file: "whoosh-long", volume: 0.35 },
  { at: T_RAN - 0.1, file: "whoosh", volume: 0.3 },
  { at: T_STOOD - 1.4, file: "riser", volume: 0.35 },
  { at: T_STOOD - 0.03, file: "impact", volume: 0.7 },
  { at: T_WITH - 0.1, file: "whoosh", volume: 0.3 },
  { at: T_NEVER - 0.1, file: "whoosh-long", volume: 0.25 },
  { at: T_NOW - 0.1, file: "whoosh-long", volume: 0.3 },
  { at: T_LAST + 0.05, file: "whoosh", volume: 0.25 },
  ...STOMPS.map((at) => ({ at, file: "impact", volume: 0.16 })),
];

function Bed() {
  const loops: { at: number; dur: number; vol: number }[] = [];
  for (const [a, b0] of BED_SEGS) {
    const b = Math.min(b0, END);
    for (let s = a; s < b - 0.02; s += BED_LEN) {
      // quieter under the waitlist card
      const vol = s + BED_LEN > T_BREAK && s < BREAK_END ? BED_VOL * 0.5 : BED_VOL;
      loops.push({ at: s, dur: Math.min(BED_LEN, b - s), vol });
    }
  }
  return (
    <>
      {loops.map((l, i) => (
        <Sequence key={i} from={f(l.at)} durationInFrames={Math.max(1, f(l.dur))} layout="none">
          <Audio src={staticFile("music/town2/bed.wav")} volume={l.vol} />
        </Sequence>
      ))}
    </>
  );
}

function Sound() {
  return (
    <>
      {VOICE.map((v, i) => (
        <Sequence key={`v${i}`} from={f(v.start)} durationInFrames={f(v.end - v.start) + 2} layout="none">
          <Audio src={staticFile("voiceover/town2.wav")} trimBefore={f(v.raw0 / TEMPO)} volume={1} />
        </Sequence>
      ))}
      {BREAKS.map((b, i) => (
        <Sequence key={`b${i}`} from={f(b.start)} durationInFrames={f(b.dur)} layout="none">
          <Audio src={staticFile(b.file)} volume={0.95} />
        </Sequence>
      ))}
      <Bed />
      <Sequence from={f(T_POWER)} durationInFrames={f(1)} layout="none">
        <Audio src={staticFile("music/town2/powerdown.wav")} volume={BED_VOL * 1.3} />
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

/**
 * `plate`: the Blender render of the same scene (`public/` path, 30 fps).
 * Without it the three.js scene renders live.
 */
export function Town2({ plate }: { plate?: string }) {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const brk = t >= T_BREAK - 0.02 && t < BREAK_END ? Math.min(ez(t, T_BREAK - 0.02, T_BREAK + 0.18), 1 - ez(t, BREAK_END - 0.25, BREAK_END)) : 0;
  return (
    <AbsoluteFill style={{ background: "#060708", overflow: "hidden" }}>
      <AbsoluteFill style={{ filter: brk > 0 ? `saturate(${lerp(1, 0.2, brk)}) brightness(${lerp(1, 0.5, brk)})` : undefined }}>
        {plate ? <OffthreadVideo src={staticFile(plate)} muted /> : <Town2Stage t={t} />}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.3) 100%)" }} />
      <QuickBreak t={t} />
      <Captions t={t} />
      <Flashes t={t} />
      <Sound />
    </AbsoluteFill>
  );
}
