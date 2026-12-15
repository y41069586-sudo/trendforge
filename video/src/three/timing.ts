/** Shared beats (s) for the "3 steps" video, from the voiceover word timings (three-things-2.mp3). */
import { WORDS } from "./words";

const w = (i: number) => WORDS[i].start;

export const FPS = 60;
export const END = 30;

/* Hook: "This Roblox game is only 17 days old… and 18,000 people are playing it right now." */
export const T_17 = w(5);
export const T_18K = w(9);
export const T_NOW = w(15);
/* "Here's how you build the next one." */
export const T_NEXT = w(16);
export const T_3 = T_17;
/* One */
export const T_ONE = w(23);
export const T_RISING = w(28);
export const T_PEAKS = w(31);
/* Two */
export const T_TWO = w(32);
export const T_KEEP = w(33);
export const T_CHANGE = w(36);
export const T_TWIST = T_CHANGE + 0.1;
export const T_WORLD = w(40);
export const T_NAME = w(42);
export const T_ITEMS = w(44);
/* Three */
export const T_THREE = w(45);
export const T_SHIP = w(46);
export const T_FAST = w(47);
export const T_TRENDS = w(49);
export const T_WAIT = w(51);
export const T_CLIMB = T_WAIT;
/* Recap */
export const T_RB = w(52);
export const T_ALL = w(54);
export const T_TREND = w(57);
export const T_YOU = w(60);
export const T_AI = w(64);
/* End */
export const T_JOIN = w(68);
export const T_URL = w(72);

/* Camera cuts */
export const CUT_CROWD = T_RISING - 0.4;
export const CUT_MED1 = T_TWO;
export const CUT_MED3 = T_TRENDS - 0.1;
