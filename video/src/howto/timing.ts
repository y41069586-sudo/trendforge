/**
 * Timing for "How to make a Roblox game with one sentence" (Risebrick).
 * Voiceover: ElevenLabs James (Conversational, Energetic, Punchy), eleven_v4,
 * one take, cut into sentences and sped up by TEMPO with pitch
 * (scripts/build-howto-vo.mjs -> public/voiceover/howto.wav). Word timings come
 * from the generation and are mapped onto the video timeline here.
 */
import SEG from "./segments.json";
import RAW from "./words-raw.json";

export const FPS = 60;
export const TEMPO = 1.1;
export const END = SEG.end;
export const DURATION = Math.round(END * FPS);

type Seg = { id: string; from: number; to: number; at: number };
const SEGS = SEG.segments as Seg[];
export const seg = (id: string) => {
  const s = SEGS.find((x) => x.id === id)!;
  return { start: s.at, end: s.at + (s.to - s.from) / TEMPO };
};
const toVideo = (raw: number) => {
  const s = SEGS.find((x) => raw >= x.from && raw < x.to) ?? SEGS.find((x) => raw >= x.from - 0.05 && raw <= x.to + 0.05)!;
  return s.at + (raw - s.from) / TEMPO;
};

export type Word = { text: string; start: number; end: number };
export const WORDS: Word[] = (RAW as [string, number, number][]).map(([text, a, b]) => ({ text, start: toVideo(a), end: toVideo(b) }));
export const wordAt = (text: string, nth = 0) => WORDS.filter((w) => w.text.toLowerCase().startsWith(text.toLowerCase()))[nth].start;

/* shots (video seconds) */
export const T_HOOK = 0; // bricks rain on the dev at his desk
export const T_POP = seg("how").start - 0.05; // bricks blast away, he opens the laptop
export const T_PUSH = seg("how").end - 0.55; // camera dives into the laptop screen
export const T_UI = seg("step1").start - 0.12; // fullscreen UI: browser
export const T_SITE = wordAt("risebrick.com", 0); // site loads
export const T_PROMPT = wordAt("type") - 0.15; // prompt types
export const T_TREND = wordAt("or") - 0.05; // "or pick a viral trend"
export const T_BUILD_PRESS = wordAt("Build.") + 0.05;
export const T_WORLD = seg("game").start - 0.45; // fly into the world
export const T_CTA = seg("cta").start - 0.2;
export const T_JOIN = wordAt("Join");
