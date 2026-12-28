/** Times and footage of the cat film. Look, type and windows come from src/host/kit.tsx. */
import { footageOf, voiceOf } from "../host/kit";
import RAW from "./words.json";
import SHOTS from "./shots.json";

export const { WORDS, say, Say, LAST } = voiceOf(RAW);
/** shots.json is written by mascot/garden.py (LIST=1), so pictures and film always fit */
export const { Foot, Glow } = footageOf("cat", SHOTS as unknown as Record<string, [number, number]>);
