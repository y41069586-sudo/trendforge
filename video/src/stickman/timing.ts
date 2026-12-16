/**
 * Timing for the stickman skit "We made a Roblox game with ONE sentence"
 * (Risebrick, Part 1). Two ElevenLabs takes (eleven_v4): Brick (James) and
 * Stick (Sheldon), cut into lines, sped up by TEMPO and placed on the video
 * timeline (segments.json, scripts/build-stickman-vo.mjs). Word timings come
 * from the generations (words-raw.json).
 */
import SEG from "./segments.json";
import RAW from "./words-raw.json";

export const FPS = 60;
/** The 3D plates are rendered at 30 fps (Blender) and played back in the 60 fps edit. */
export const PLATE_FPS = 30;
export const TEMPO = SEG.tempo;
export const END = SEG.end;
export const DURATION = Math.round(END * FPS);

export type Voice = "brick" | "stick";
type Seg = { id: string; v: Voice; from: number; to: number; at: number };
export const SEGS = SEG.segments as Seg[];
export const line = (id: string) => {
  const s = SEGS.find((x) => x.id === id)!;
  return { start: s.at, end: s.at + (s.to - s.from) / TEMPO };
};

export type Word = { text: string; start: number; end: number; v: Voice; seg: string };
export const WORDS: Word[] = SEGS.flatMap((s) =>
  (RAW[s.v] as [string, number, number][])
    .filter(([, a]) => a >= s.from - 0.03 && a < s.to)
    .map(([text, a, b]) => ({ text, v: s.v, seg: s.id, start: s.at + (a - s.from) / TEMPO, end: s.at + (Math.min(b, s.to) - s.from) / TEMPO })),
);
/** Start of the nth word in a line that starts with `text`. */
export const wordIn = (seg: string, text: string, nth = 0) => WORDS.filter((w) => w.seg === seg && w.text.toLowerCase().startsWith(text.toLowerCase()))[nth].start;

/* ---------------------------------------------------------------- beats */

export const T_FREEZE = line("b_because").end + 0.02; // freeze frame "1 sentence earlier"
export const T_ROOM = T_FREEZE + 0.55; // cut to the room
export const T_CRASH = T_ROOM + 0.08; // Brick smashes through the window
export const T_LAND = T_CRASH + 0.42; // lands on the desk
export const T_HAND = wordIn("b_stop", "HAND");
export const T_FOUR_P = wordIn("s_bro", "four");
export const T_FOUR = wordIn("b_four", "Four");
export const T_GIVE = wordIn("b_four", "Give");
export const T_STEP1 = wordIn("b_step1", "Step");
export const T_DIVE = wordIn("b_step1", "risebrick") - 0.75; // camera dives into the laptop
export const T_UI = wordIn("b_step1", "risebrick") - 0.05; // fullscreen browser
export const T_SITE = wordIn("b_step1", "com"); // site loads
export const T_STEP2 = line("s_prompt").start - 0.25;
export const T_PROMPT = line("s_prompt").start;
export const T_TREND = line("b_trend").start;
export const T_LOUNGE = line("s_wait").start - 0.15; // couch in front of the trend wall
export const T_NOPE = line("b_nope").start;
export const T_MECH = wordIn("b_nope", "Only");
export const T_NAME = wordIn("b_nope", "name");
export const T_MAP = wordIn("b_nope", "map");
export const T_TWIST = wordIn("b_nope", "twist");
export const T_STEP3 = line("b_step3").start - 0.1; // back at the desk
export const T_UI2 = wordIn("b_step3", "hit") - 0.3; // the Build button
export const T_BUILD = wordIn("b_step3", "Build") + 0.04;
export const T_BURST = line("b_step3").end + 0.05; // bricks burst out of the screen
export const T_WORLD = T_BURST + 0.38; // the world
export const T_YEP = line("b_yep").start;
export const T_RUMBLE = line("b_yep").end - 0.35; // lava starts to rise
export const T_OHNO = line("s_ohno").start;
export const T_RUN = line("s_ohno").end + 0.05; // they run up the obby
export const T_CTA = line("b_cta").start;
export const T_TOP = line("s_part2").start - 0.15; // safe on top of the tower
export const T_PART2 = line("s_part2").start;
export const T_COMMENT = wordIn("s_part2", "Comment");

/** World action time: the cold open is a flash-forward into the run. */
export const COLD_TAU = T_RUN + 0.3;
export const worldTau = (t: number) => (t < T_FREEZE ? COLD_TAU + t : t);
