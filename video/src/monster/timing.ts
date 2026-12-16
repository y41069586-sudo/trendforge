/**
 * Timing for "The Giant" (In this town, if the giant points at you, you dance).
 * Voiceover: ElevenLabs James (eleven_v4), take A, sped up 12 % WITH pitch
 * (ffmpeg asetrate, like a CapCut speed-up; public/voiceover/monster.mp3). Word timings come from the
 * generation (raw seconds, tags removed) and are scaled here by 1 / TEMPO.
 */
export const FPS = 60;
export const TEMPO = 1.12;

const RAW: [string, number, number][] = [
  ["In", 0.08, 0.24],
  ["this", 0.36, 0.48],
  ["town,", 0.56, 1.2],
  ["if", 1.28, 1.36],
  ["the", 1.44, 1.52],
  ["giant", 1.6, 1.92],
  ["points", 2.0, 2.24],
  ["at", 2.32, 2.4],
  ["you…", 2.48, 3.2],
  ["you", 3.28, 3.44],
  ["dance.", 3.72, 4.28],
  ["It", 4.56, 4.72],
  ["shows", 4.84, 4.96],
  ["you", 5.04, 5.12],
  ["the", 5.2, 5.28],
  ["moves", 5.44, 5.6],
  ["once.", 5.68, 6.48],
  ["Miss", 6.56, 6.8],
  ["one", 6.88, 7.04],
  ["step…", 7.12, 7.92],
  ["and", 8.0, 8.08],
  ["it", 8.16, 8.32],
  ["eats", 8.4, 8.64],
  ["you.", 8.72, 9.52],
  ["The", 9.6, 9.68],
  ["mayor", 9.76, 10.08],
  ["missed", 10.16, 10.48],
  ["one", 10.56, 10.64],
  ["step.", 10.8, 11.2],
  ["Gulp.", 12.2, 13.04],
  ["The", 13.12, 13.2],
  ["baker", 13.24, 13.68],
  ["added", 13.76, 13.92],
  ["a", 14.0, 14.08],
  ["spin.", 14.28, 14.51],
  ["Gulp.", 15.36, 16.24],
  ["Quick", 16.38, 16.4],
  ["break.", 16.48, 17.04],
  ["If", 17.12, 17.2],
  ["you", 17.24, 17.28],
  ["want", 17.36, 17.44],
  ["to", 17.48, 17.52],
  ["make", 17.6, 17.68],
  ["Roblox", 17.76, 18.16],
  ["games", 18.32, 18.48],
  ["with", 18.6, 18.72],
  ["one", 18.8, 18.96],
  ["prompt,", 19.12, 19.44],
  ["or", 19.52, 19.68],
  ["build", 19.76, 19.84],
  ["on", 19.92, 20.08],
  ["games", 20.2, 20.32],
  ["that", 20.4, 20.48],
  ["already", 20.56, 20.88],
  ["work,", 21.0, 21.36],
  ["join", 21.44, 21.6],
  ["the", 21.64, 21.68],
  ["waitlist", 21.76, 22.16],
  ["at", 22.24, 22.32],
  ["risebrick.com", 22.48, 23.92],
  ["Then", 24.0, 24.32],
  ["it", 24.4, 24.56],
  ["pointed", 24.68, 24.88],
  ["at", 24.96, 25.04],
  ["me.", 25.12, 25.76],
  ["Everyone", 25.96, 26.16],
  ["yelled,", 26.24, 26.64],
  ["“Just", 26.76, 26.88],
  ["copy", 27.04, 27.2],
  ["it!”", 27.28, 27.84],
  ["I", 27.92, 28.0],
  ["didn't.", 28.08, 28.72],
  ["I", 28.8, 28.88],
  ["danced", 28.92, 29.2],
  ["my", 29.28, 29.44],
  ["own", 29.52, 29.76],
  ["dance.", 29.96, 30.56],
  ["The", 30.64, 30.8],
  ["giant", 30.84, 31.2],
  ["froze…", 31.28, 32.24],
  ["then", 32.38, 32.4],
  ["it", 32.48, 32.56],
  ["started", 32.64, 32.96],
  ["copying", 33.12, 33.44],
  ["me.", 33.52, 34.16],
  ["Now", 34.24, 34.4],
  ["it", 34.48, 34.52],
  ["eats", 34.56, 34.8],
  ["anyone", 34.88, 35.2],
  ["who", 35.28, 35.36],
  ["can't", 35.44, 35.6],
  ["do", 35.72, 35.84],
  ["my", 35.92, 36.08],
  ["dance.", 36.16, 36.88],
  ["Sorry,", 37.6, 37.92],
  ["town.", 38.0, 38.56],
];

export interface Word {
  text: string;
  start: number;
  end: number;
}
export const WORDS: Word[] = RAW.map(([text, a, b]) => ({ text, start: a / TEMPO, end: b / TEMPO }));

const at = (i: number) => WORDS[i].start;

/* story beats (video seconds) */
export const T_POINTS = at(6); // "points"
export const T_DANCE1 = at(10); // "dance."
export const T_SHOWS = at(11); // "It shows you the moves once."
export const T_MISS = at(17); // "Miss one step…"
export const T_EATS = at(22); // "eats you."
export const T_MAYOR = at(24); // "The mayor missed one step."
export const T_MAYOR_STEP = at(28); // "step." – the misstep
export const T_GULP1 = at(29);
export const T_BAKER = at(30);
export const T_SPIN = at(34);
export const T_GULP2 = at(35);
export const T_BREAK = at(36); // "Quick break."
export const T_PROMPT = at(47); // "prompt,"
export const T_WAITLIST = at(55); // "join the waitlist"
export const T_SITE = at(59); // "risebrick.com"
export const T_ME = at(60); // "Then it pointed at me."
export const T_YELL = at(65); // "Everyone yelled"
export const T_COPY = at(68); // "copy"
export const T_DIDNT = at(70); // "I didn't."
export const T_OWN = at(72); // "I danced my own dance."
export const T_FROZE = at(77); // "The giant froze…"
export const T_COPYING = at(80); // "then it started copying me."
export const T_NOW = at(85); // "Now it eats anyone…"
export const T_SORRY = at(94); // "Sorry, town."

/** The break ends where the story resumes. */
export const BREAK_END = T_ME - 0.05;
/** Last word, then the town dances out. */
export const T_LAST = WORDS[WORDS.length - 1].end;
export const T_CARD = T_LAST + 0.2;
export const END = T_LAST + 2.6;

/**
 * Music grid: own bed at 155.75 BPM (same tempo as the hero's dance), first
 * downbeat at BEAT0. songTime() feeds the hero dance (trendDance expects the
 * grid of the trend song: phase 0.33, beat 0.3852).
 */
export const BEAT = 0.3852;
/**
 * Clock of the dance from DANCE_FROM on. Default: our own bed (BEAT). The
 * Blender export can set it to the trend song's tempo (TREND_BEAT, ~150 BPM)
 * so the plate fits the sound picked in the TikTok app.
 */
declare const __DANCE_BEAT__: number | undefined;
export const TREND_BEAT = 0.4005;
export const DANCE_BEAT: number = typeof __DANCE_BEAT__ === "number" ? __DANCE_BEAT__ : BEAT;
export const BEAT0 = 0.0;
/** Hero dance clock: starts on "I danced my own dance". */
export const DANCE_FROM = T_OWN - 0.2;
