/**
 * Timing for the 9:16 Risebrick short (~30 s). Voiceover: ElevenLabs Todd
 * (Clear, Engaging and Educational), eleven_v4, one take
 * (public/voiceover/short.mp3). Word timings come with the generation
 * (words-raw.json, seconds in the take); the take starts VO seconds in.
 */
import RAW from "./words-raw.json";

export const FPS = 60;
export const VO = 0.08;
export const END = 29.9;
export const DURATION = Math.round(END * FPS);

/** Start (video s) of word i of the take, 0-based. */
export const W = (RAW as { w: string; s: number; e: number }[]).map((w) => w.s + VO);
export const WE = (RAW as { w: string; s: number; e: number }[]).map((w) => w.e + VO);
export const TEXT = (RAW as { w: string }[]).map((w) => w.w);

/* scene starts (video s), word indices from words-raw.json */
export const T_THROW = W[10] - 0.12; // "You throw an egg … into space."
export const T_WHOLE = W[16] - 0.1; // "That's the whole game."
export const T_CHARTS = W[20] - 0.1; // "And the charts are full of ideas like this."
export const T_TRICK = W[29] - 0.1; // "The trick? Catch one while it's rising, and give it your own twist."
export const T_SITE = W[42] - 0.12; // "Go to risebrick.com. Pick … Type your twist. Hit Build."
export const T_BUILDS = W[55] - 0.08; // "It writes the scripts, builds the map, and tests the game."
export const T_PUBLISH = W[66] - 0.08; // "Then publish it straight to your Roblox account."
export const T_END = W[74] - 0.1; // "Join the waitlist at risebrick.com."
