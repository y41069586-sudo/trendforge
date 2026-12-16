/**
 * Timing for "In this town, the music never stops" (Town 2).
 * Voiceover: ElevenLabs James (eleven_v4), one take, sped up 12 % with pitch
 * (public/voiceover/town2.mp3, made by scripts/town2-audio.sh). Word timings
 * are raw seconds of the take (tags removed).
 *
 * The voice is cut into five parts; between them four dance breaks play
 * sounds cut from the reference (public/music/town2/break1-4.wav). Each break
 * carries the beat grid measured on its sound.
 */
export const FPS = 60;
export const TEMPO = 1.12;

const RAW: [string, number, number][] = [
  ["In", 0.08, 0.24],
  ["this", 0.36, 0.48],
  ["town…", 0.56, 1.36],
  ["the", 1.44, 1.52],
  ["music", 1.6, 2.08],
  ["never", 2.32, 2.56],
  ["stops.", 2.72, 3.48],
  ["Because", 3.76, 4.0],
  ["under", 4.08, 4.32],
  ["the", 4.36, 4.4],
  ["mountain", 4.48, 4.88],
  ["sleeps", 5.12, 5.4],
  ["a", 5.44, 5.52],
  ["monster.", 5.6, 6.16],
  ["And", 6.64, 6.72],
  ["if", 6.8, 6.88],
  ["the", 6.92, 6.96],
  ["music", 7.04, 7.36],
  ["stops…", 7.44, 8.4],
  ["he", 8.48, 8.56],
  ["wakes", 8.64, 8.88],
  ["up.", 8.96, 9.56],
  ["Every", 9.92, 10.16],
  ["speaker", 10.24, 10.64],
  ["plays", 10.72, 10.96],
  ["the", 11.04, 11.2],
  ["same", 11.28, 11.52],
  ["song.", 11.6, 12.2],
  ["Day", 12.4, 12.64],
  ["and", 12.8, 12.88],
  ["night.", 13.04, 13.6],
  ["The", 13.84, 13.92],
  ["baker", 14.0, 14.32],
  ["dances", 14.48, 14.88],
  ["while", 14.96, 15.04],
  ["he", 15.12, 15.2],
  ["bakes.", 15.28, 15.84],
  ["The", 16.0, 16.08],
  ["mayor", 16.24, 16.56],
  ["dances", 16.72, 17.04],
  ["in", 17.12, 17.2],
  ["his", 17.28, 17.36],
  ["sleep.", 17.44, 18.04],
  ["Grandma", 18.24, 18.64],
  ["hasn't", 18.72, 19.04],
  ["sat", 19.16, 19.28],
  ["down", 19.44, 19.6],
  ["in", 19.68, 19.92],
  ["forty", 20.0, 20.36],
  ["years.", 20.48, 21.08],
  ["Quick", 21.48, 21.52],
  ["break.", 21.64, 21.92],
  ["If", 22.08, 22.16],
  ["you", 22.2, 22.24],
  ["want", 22.32, 22.4],
  ["to", 22.44, 22.48],
  ["make", 22.56, 22.64],
  ["Roblox", 22.72, 23.12],
  ["games", 23.2, 23.36],
  ["with", 23.44, 23.6],
  ["one", 23.68, 23.84],
  ["prompt,", 23.92, 24.28],
  ["join", 24.4, 24.56],
  ["the", 24.6, 24.64],
  ["waitlist", 24.72, 25.12],
  ["at", 25.2, 25.28],
  ["risebrick.com", 25.4, 26.44],
  ["Then,", 26.976, 27.28],
  ["on", 27.36, 27.52],
  ["Tuesday…", 27.8, 28.56],
  ["the", 28.64, 28.72],
  ["power", 28.88, 29.04],
  ["went", 29.12, 29.28],
  ["out.", 29.4, 29.76],
  ["Silence.", 30.16, 31.08],
  ["The", 31.36, 31.52],
  ["whole", 31.6, 31.84],
  ["town", 31.92, 32.32],
  ["froze.", 32.4, 33.36],
  ["The", 33.4, 33.44],
  ["mountain", 33.6, 34.0],
  ["cracked.", 34.08, 34.96],
  ["Two", 35.08, 35.2],
  ["eyes", 35.36, 35.76],
  ["opened.", 35.84, 36.56],
  ["Everyone", 36.64, 37.12],
  ["ran.", 37.2, 37.84],
  ["I", 38.24, 38.32],
  ["didn't.", 38.4, 39.12],
  ["I", 39.2, 39.28],
  ["hummed", 39.36, 39.52],
  ["the", 39.6, 39.68],
  ["song…", 39.88, 40.4],
  ["and", 40.44, 40.48],
  ["I", 40.56, 40.64],
  ["danced.", 40.773, 41.44],
  ["He", 41.52, 41.76],
  ["stood", 41.88, 42.0],
  ["up.", 42.08, 42.64],
  ["Taller", 42.68, 43.04],
  ["than", 43.12, 43.2],
  ["the", 43.28, 43.36],
  ["clock", 43.52, 43.68],
  ["tower.", 43.76, 44.48],
  ["Then", 44.56, 44.96],
  ["he", 45.04, 45.12],
  ["started", 45.2, 45.52],
  ["dancing…", 45.68, 46.4],
  ["with", 46.52, 46.64],
  ["me.", 46.76, 47.28],
  ["He", 47.36, 47.44],
  ["was", 47.52, 47.6],
  ["never", 47.68, 47.92],
  ["sleeping.", 48.0, 48.8],
  ["He", 48.88, 48.96],
  ["was", 49.04, 49.12],
  ["waiting", 49.2, 49.52],
  ["for", 49.6, 49.68],
  ["a", 49.72, 49.76],
  ["partner.", 49.84, 50.64],
  ["Now", 50.72, 50.96],
  ["nobody", 51.2, 51.52],
  ["in", 51.6, 51.68],
  ["this", 51.76, 51.84],
  ["town", 51.92, 52.16],
  ["dances", 52.24, 52.56],
  ["alone.", 52.64, 53.28],
];

/** Voice parts in raw seconds; a break follows each part but the last. */
const PARTS: [number, number][] = [
  [0, 3.62],
  [3.62, 21.2],
  [21.2, 41.47],
  [41.47, 47.31],
  [47.31, 53.24],
];

export interface Break {
  file: string;
  dur: number; // seconds of the sound used
  beat: number; // seconds per beat
  first: number; // first downbeat, seconds into the sound
  start: number; // video seconds (filled in below)
}
export const BREAKS: Break[] = [
  { file: "music/town2/break1.wav", dur: 2.62, beat: 0.325, first: 0.07, start: 0 },
  { file: "music/town2/break2.wav", dur: 3.55, beat: 0.7, first: 0.07, start: 0 },
  { file: "music/town2/break3.wav", dur: 3.1, beat: 0.44, first: 0.07, start: 0 },
  { file: "music/town2/break4.wav", dur: 2.06, beat: 0.32, first: 0.14, start: 0 },
];

export interface VoicePart {
  raw0: number;
  raw1: number;
  start: number; // video seconds
  end: number;
}
export const VOICE: VoicePart[] = [];
{
  let v = 0.12;
  PARTS.forEach(([a, b], i) => {
    const len = (b - a) / TEMPO;
    VOICE.push({ raw0: a, raw1: b, start: v, end: v + len });
    v += len;
    if (i < BREAKS.length) {
      BREAKS[i].start = v;
      v += BREAKS[i].dur;
    }
  });
}

/** Raw take seconds to video seconds. */
export function rawToVideo(r: number) {
  const p = VOICE.find((x) => r >= x.raw0 && r < x.raw1) ?? VOICE[VOICE.length - 1];
  return p.start + (r - p.raw0) / TEMPO;
}

export interface Word {
  text: string;
  start: number;
  end: number;
}
export const WORDS: Word[] = RAW.map(([text, a, b]) => ({ text, start: rawToVideo(a), end: rawToVideo(b) }));
const at = (i: number) => WORDS[i].start;

/** Break i: is t inside it, and its beat position (beats since the first downbeat). */
export const inBreak = (t: number, i: number) => t >= BREAKS[i].start && t < BREAKS[i].start + BREAKS[i].dur;
export const breakBeat = (t: number, i: number) => (t - BREAKS[i].start - BREAKS[i].first) / BREAKS[i].beat;
export const breakEnd = (i: number) => BREAKS[i].start + BREAKS[i].dur;

/* story beats (video seconds) */
export const T_MOUNTAIN = at(10); // "under the mountain sleeps a monster"
export const T_MONSTER = at(13);
export const T_STOPS = at(17); // "And if the music stops…"
export const T_WAKES = at(20); // "he wakes up"
export const T_SPEAKER = at(22); // "Every speaker plays the same song."
export const T_NIGHT = at(28); // "Day and night."
export const T_BAKER = at(31);
export const T_MAYOR = at(37);
export const T_GRANDMA = at(43);
export const T_BREAK = at(50); // "Quick break."
export const T_PROMPT = at(61); // "prompt,"
export const T_WAITLIST = at(62); // "join the waitlist"
export const T_SITE = at(66); // "risebrick.com"
export const BREAK_END = VOICE[2].start + (26.7 - 21.2) / TEMPO; // story resumes
export const T_TUESDAY = at(67);
export const T_POWER = at(71); // "the power went out."
export const T_OUT = at(73);
export const T_SILENCE = at(74);
export const T_FROZE = at(78);
export const T_CRACK = at(80); // "The mountain cracked."
export const T_EYES = at(82); // "Two eyes opened."
export const T_RAN = at(85); // "Everyone ran."
export const T_DIDNT = at(87);
export const T_HUM = at(89); // "I hummed the song"
export const T_DANCED = at(93);
export const T_STOOD = at(96); // "He stood up."
export const T_TALLER = at(99);
export const T_WITH = at(104); // "Then he started dancing… with me."
export const T_NEVER = at(110); // "He was never sleeping."
export const T_PARTNER = at(114);
export const T_NOW = at(120); // "Now nobody in this town dances alone."
export const T_LAST = WORDS[WORDS.length - 1].end;
export const END = T_LAST + 1.4;
