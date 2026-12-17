/**
 * Timing for the 16:9 Risebrick explainer ("This Roblox game got 81 million
 * visits …"). Voiceover: ElevenLabs Todd (Clear, Engaging and Educational),
 * eleven_v4, one take (public/voiceover/explainer.mp3). Word timings come from
 * a local Whisper pass over that take (words-raw.json, seconds in the take);
 * the take starts VO seconds into the video.
 */
import RAW from "./words-raw.json";

export const FPS = 60;
export const VO = 0.25;
export const END = 57.8;
export const DURATION = Math.round(END * FPS);

export type Word = { text: string; start: number; end: number };
export const WORDS: Word[] = (RAW as { w: string; s: number; e: number }[]).map((w) => ({ text: w.w, start: w.s + VO, end: w.e + VO }));

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9.]/g, "").replace(/\.+$/, "");
const find = (text: string, nth: number) => {
  const hits = WORDS.filter((w) => norm(w.text) === norm(text));
  if (!hits[nth]) throw new Error(`word not found: ${text} #${nth}`);
  return hits[nth];
};
/** Start (video s) of the nth occurrence of the word `text` (case and punctuation ignored). */
export const wordAt = (text: string, nth = 0) => find(text, nth).start;
export const wordEnd = (text: string, nth = 0) => find(text, nth).end;

/* scene starts (video s) */
export const T_EGG = wordAt("You") - 0.16; // full egg card: "You throw an egg … into space"
export const T_WHOLE = wordAt("That's") - 0.12; // "That's the whole game."
export const T_CHARTS = wordAt("And") - 0.08; // tilted grid of chart thumbnails
export const T_FLOW = wordAt("Build") - 0.12; // coverflow: Build an AI, Road to Area 51, Snipe For Animals
export const T_IDEA = wordAt("One") - 0.12; // "One simple idea each, climbing fast"
export const T_TRICK = wordAt("trick") - 0.3; // "The trick is to catch the idea …"
export const T_TWIST = wordAt("give") - 0.1; // "… give it your own twist"
export const T_SHOW = wordAt("I'll") - 0.12; // "I'll show you how in a few seconds"
export const T_STEP1 = wordAt("Step") - 0.12; // browser walkthrough
export const T_MONDAY = wordAt("every") - 0.24; // "And every Monday …"
export const T_END = wordAt("Risebrick", 2) - 0.12; // end card ("Risebrick is launching soon")
