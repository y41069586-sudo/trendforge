/** Shared beats (s) for the "3 things" video, from the voiceover word timings. */
import { WORDS } from "./words";

const w = (i: number) => WORDS[i].start;

export const FPS = 60;
export const END = 30;

export const T_3 = w(2);
export const T_ONE = w(11);
export const T_RISING = w(16);
export const T_17 = w(21);
export const T_18K = w(25);
export const T_TWO = w(32);
export const T_TWIST = w(36);
export const T_KEEP = w(37);
export const T_CHANGE = w(40);
export const T_WORLD = w(44);
export const T_NAME = w(46);
export const T_ITEMS = w(48);
export const T_THREE = w(49);
export const T_FAST = w(51);
export const T_WAIT = w(54);
export const T_SHIP = w(55);
export const T_CLIMB = w(59);
export const T_RB = w(60);
export const T_TREND = w(61);
export const T_YOU = w(64);
export const T_AI = w(69);
export const T_JOIN = w(73);
export const T_URL = w(77);

/* Phone segments with the screen recordings */
export const TR_START = T_ONE + 0.3;
export const TR_RATE = 1.25;
export const TR_HOLD = TR_START + 3.3 / TR_RATE;
export const PHONE1_OUT = T_TWO - 0.35;
export const BUILD_START = T_THREE + 0.35;
export const BUILD_FROM = 3.0;
export const PHONE2_OUT = T_RB - 0.25;
export const BUILD_RATE = (10.8 - BUILD_FROM) / (PHONE2_OUT - BUILD_START);
export const BUILD_END = BUILD_START + (10.8 - BUILD_FROM) / BUILD_RATE;
export const BUILD_TAP = BUILD_START + (3.868 - BUILD_FROM) / BUILD_RATE;

/* Camera cuts (reference style: hard cuts between medium, close, cutaway) */
export const CUT_CROWD = T_RISING;
export const CUT_MED1 = T_17 - 0.05;
export const CUT_MED3 = w(52);
