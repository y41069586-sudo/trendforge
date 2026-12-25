/** Times, easing and colours of "Keyboard Empire" (16:9). Voice times: words.json; the 3D film uses the same file (mascot/keyboard.py). */
import { Easing } from "remotion";
import WORDS from "./words.json";

export const VO = 0.35;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** start of the nth time a word is spoken, in film seconds */
export function at(word: string, n = 1) {
  for (const w of WORDS) if (norm(w.w) === word && --n === 0) return w.s + VO;
  throw new Error(`not spoken: ${word}`);
}
export const PROMPT = "Build a keyboard empire where every key is a machine that makes coins";
/** time of every typed letter; same rule as typing() in mascot/keyboard.py, so the 3D keys move with the text */
export const TYPED: number[] = (() => {
  const i0 = WORDS.findIndex((w) => w.w === "Build"), words = PROMPT.split(" "), out: number[] = [];
  words.forEach((w, k) => {
    const last = k === words.length - 1, a = WORDS[i0 + k].s, b = last ? WORDS[i0 + k].e : WORDS[i0 + k + 1].s, n = w.length + (last ? 0 : 1);
    for (let j = 0; j < n; j++) out.push(VO + a + ((b - a) * j) / n);
  });
  return out;
})();

export const INK = "#1d1c1a", SOFT = "#6f6a61", SANS = '"Instrument Sans", sans-serif';
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** very soft start and stop */
export const glide = (t: number, a: number, b: number) => { const u = clamp((t - a) / (b - a)); return u * u * u * (u * (u * 6 - 15) + 10); };
const out = Easing.bezier(0.19, 1, 0.22, 1);
export const settle = (t: number, a: number, d = 0.95) => out(clamp((t - a) / d));
export const T = {
  slab: at("you", 2) - 0.35, zoom: at("build", 2) - 0.75, enter: at("enter"), map: at("map"), scripts: at("scripts"), shop: at("shop"), out: at("it"), starts: at("and", 2), tell: at("tell"),
  where: at("where", 2), special: at("and", 3), here: at("here"), print: at("printing"), ready: at("ready"), hour: at("the", 5), now: at("now"),
};
