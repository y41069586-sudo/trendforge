/**
 * Timing for the "Dance Tower" TikTok. Word timings come from the ElevenLabs
 * take (public/voiceover/dance-tower.mp3, voice James, eleven_v4); the
 * delivery tags in the prompt are not spoken and left out here.
 *
 * Audio plan: the trend song (public/music/dance-trend.wav, not committed)
 * plays as the hook (song 5.4 s onwards under the first line), our own bed
 * (scripts/generate-dance-beat.mjs) carries the story, and the full song
 * starts again for the finale, where Leo and the whole town dance.
 */

export const FPS = 60;

export interface Word {
  text: string;
  start: number;
  end: number;
}

export const WORDS: Word[] = [
  { text: "In", start: 0.09, end: 0.25 },
  { text: "this", start: 0.37, end: 0.49 },
  { text: "town,", start: 0.65, end: 1.01 },
  { text: "the", start: 1.21, end: 1.37 },
  { text: "charts", start: 1.57, end: 1.77 },
  { text: "decide", start: 1.85, end: 2.17 },
  { text: "who", start: 2.25, end: 2.33 },
  { text: "dances.", start: 2.37, end: 3.21 },
  { text: "Every", start: 3.53, end: 3.77 },
  { text: "Monday,", start: 3.97, end: 4.29 },
  { text: "the", start: 4.41, end: 4.57 },
  { text: "number", start: 4.69, end: 4.81 },
  { text: "one", start: 4.89, end: 5.05 },
  { text: "game", start: 5.13, end: 5.37 },
  { text: "gets", start: 5.45, end: 5.61 },
  { text: "a", start: 5.69, end: 5.73 },
  { text: "dance.", start: 5.77, end: 6.54 },
  { text: "And", start: 6.6, end: 6.65 },
  { text: "the", start: 6.73, end: 6.81 },
  { text: "whole", start: 6.89, end: 7.13 },
  { text: "town", start: 7.21, end: 7.61 },
  { text: "has", start: 7.69, end: 7.85 },
  { text: "to", start: 7.93, end: 8.01 },
  { text: "do", start: 8.09, end: 8.17 },
  { text: "it.", start: 8.41, end: 8.69 },
  { text: "So", start: 8.73, end: 8.89 },
  { text: "everyone", start: 8.97, end: 9.45 },
  { text: "copied", start: 9.57, end: 9.77 },
  { text: "the", start: 9.85, end: 9.93 },
  { text: "number", start: 10.05, end: 10.17 },
  { text: "one", start: 10.25, end: 10.41 },
  { text: "game.", start: 10.73, end: 11.09 },
  { text: "But", start: 11.13, end: 11.21 },
  { text: "the", start: 11.29, end: 11.37 },
  { text: "tower", start: 11.45, end: 11.93 },
  { text: "never", start: 12.01, end: 12.25 },
  { text: "dances", start: 12.29, end: 12.65 },
  { text: "for", start: 12.73, end: 12.81 },
  { text: "copies.", start: 13.29, end: 13.78 },
  { text: "Except", start: 13.85, end: 14.17 },
  { text: "Leo.", start: 14.25, end: 15.01 },
  { text: "Leo", start: 15.05, end: 15.37 },
  { text: "kept", start: 15.49, end: 15.61 },
  { text: "the", start: 15.65, end: 15.69 },
  { text: "mechanic…", start: 15.77, end: 16.54 },
  { text: "and", start: 16.6, end: 16.65 },
  { text: "changed", start: 16.73, end: 17.13 },
  { text: "everything", start: 17.21, end: 17.61 },
  { text: "else.", start: 17.77, end: 18.33 },
  { text: "New", start: 18.41, end: 18.57 },
  { text: "world.", start: 18.65, end: 19.29 },
  { text: "New", start: 19.33, end: 19.37 },
  { text: "name.", start: 19.53, end: 20.17 },
  { text: "New", start: 20.21, end: 20.25 },
  { text: "items.", start: 20.41, end: 21.21 },
  { text: "Monday.", start: 21.29, end: 22.09 },
  { text: "The", start: 22.17, end: 22.25 },
  { text: "tower", start: 22.33, end: 22.65 },
  { text: "turned.", start: 22.85, end: 23.45 },
  { text: "Number", start: 23.53, end: 23.77 },
  { text: "one…", start: 23.85, end: 24.49 },
  { text: "Leo.", start: 24.69, end: 25.21 },
  { text: "And", start: 25.25, end: 25.29 },
  { text: "the", start: 25.37, end: 25.53 },
  { text: "whole", start: 25.65, end: 25.77 },
  { text: "town…", start: 25.85, end: 26.49 },
  { text: "danced", start: 26.53, end: 26.89 },
  { text: "his", start: 27.01, end: 27.13 },
  { text: "dance.", start: 27.21, end: 27.93 },
];

const w = (i: number) => WORDS[i].start;

/* Hook (flash-forward to the finale) */
export const T_TOWN = w(2);
export const T_CHARTS = w(4);
export const T_DANCES = w(7);
/* Story */
export const T_MONDAY1 = 3.45; // cut into the story, just before "Every"
export const T_NUMBER1 = w(11);
export const T_DANCE1 = w(16);
export const T_WHOLE = w(17);
export const T_COPIED = w(25);
export const T_GAME = w(31);
export const T_BUT = w(32);
export const T_NEVER = w(35);
export const T_COPIES = w(38);
export const T_EXCEPT = w(39);
export const T_LEO1 = w(40);
export const T_KEPT = w(41);
export const T_MECHANIC = w(44);
export const T_CHANGED = w(46);
export const T_ELSE = w(48);
export const T_WORLD = w(49);
export const T_NAME = w(51);
export const T_ITEMS = w(53);
export const T_MONDAY2 = w(55);
export const T_TOWER = w(57);
export const T_TURNED = w(58);
export const T_NUMBER2 = w(59);
export const T_LEO2 = w(61);
export const T_FINALE = w(62);

/** Trend song: one beat is 0.3852 s (155.75 BPM), first beat at 0.33 s. */
export const SONG_BEAT = 0.3852;
export const SONG_PHASE = 0.33;
/** Song position played under the hook (from the arm-cross part). */
export const HOOK_SONG_FROM = 5.4;
/** The full song starts here for the finale. */
export const SONG_AT = 25.2;
export const SONG_LEN = 11.03;
/** End card over the last seconds of the song. */
export const T_CARD = 33.2;
export const END = SONG_AT + SONG_LEN + 0.25;

/** Song position at video time t (hook and finale), or null in the story part. */
export function songTime(t: number): number | null {
  if (t < T_MONDAY1) return HOOK_SONG_FROM + t;
  if (t >= SONG_AT) return t - SONG_AT;
  return null;
}
