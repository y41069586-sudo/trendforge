/**
 * Kinetic captions: one phrase at a time, every word pops in on its spoken
 * timestamp (from words.ts). Key words get the lime toy edge, bad news red.
 */
import { DISPLAY, lerp, sp } from "./kit";
import { HOOK_WORDS, WORDS as MAIN_WORDS } from "./words";

type Mark = "lime" | "red" | "grey";

export interface Chunk {
  /** Inclusive word index range in WORDS. */
  from: number;
  to: number;
  marks?: Record<number, Mark>;
  /** Visual carries the words (buttons, CTA): no caption. */
  hidden?: boolean;
}

export const MAIN_CHUNKS: Chunk[] = [
  { from: 0, to: 2 },
  { from: 3, to: 6, marks: { 4: "lime" } },
  { from: 7, to: 9 },
  { from: 10, to: 11 },
  { from: 12, to: 15, marks: { 15: "red" } },
  { from: 16, to: 19, marks: { 18: "red", 19: "red" } },
  { from: 20, to: 24, marks: { 22: "lime", 23: "lime", 24: "lime" } },
  { from: 25, to: 28 },
  { from: 29, to: 30 },
  { from: 31, to: 33 },
  { from: 34, to: 35, marks: { 35: "red" } },
  { from: 36, to: 39, marks: { 39: "lime" } },
  { from: 40, to: 43, marks: { 42: "lime", 43: "lime" } },
  { from: 44, to: 47 },
  { from: 48, to: 48, hidden: true },
  { from: 49, to: 50 },
  { from: 51, to: 51, marks: { 51: "lime" } },
  { from: 52, to: 55 },
  { from: 56, to: 57, marks: { 57: "lime" } },
  { from: 58, to: 59 },
  { from: 60, to: 61, marks: { 60: "lime", 61: "lime" } },
  { from: 62, to: 62, marks: { 62: "lime" } },
  { from: 63, to: 66 },
  { from: 67, to: 70, marks: { 68: "lime", 69: "lime", 70: "lime" } },
  { from: 71, to: 72, marks: { 72: "lime" } },
  { from: 73, to: 74, marks: { 74: "lime" } },
  { from: 75, to: 75, marks: { 75: "lime" } },
  { from: 76, to: 79, marks: { 79: "lime" } },
  { from: 80, to: 81, marks: { 81: "lime" } },
  { from: 82, to: 84 },
  { from: 85, to: 88, hidden: true },
  { from: 89, to: 92, marks: { 91: "lime", 92: "lime" } },
  { from: 93, to: 96 },
  { from: 97, to: 99 },
  { from: 100, to: 103 },
  { from: 104, to: 107, marks: { 107: "lime" } },
  { from: 108, to: 112, hidden: true },
  { from: 113, to: 122, hidden: true },
];

export const HOOK_CHUNKS: Chunk[] = [
  // "You want to make money with Roblox" is the picture itself, no caption.
  { from: 0, to: 3, hidden: true },
  { from: 4, to: 6, hidden: true },
  { from: 7, to: 8, marks: { 8: "red" } },
  { from: 9, to: 11, marks: { 11: "red" } },
  { from: 12, to: 13, marks: { 12: "lime", 13: "lime" } },
];

type Word = { text: string; start: number; end: number };

const SHADOW: Record<Mark | "fg", string> = {
  fg: "0 0.06em 0 rgba(0,0,0,0.55), 0 0.1em 0.18em rgba(0,0,0,0.55)",
  lime: "0 0.045em 0 #4f9e1c, 0 0.09em 0 #2c5c0f, 0 0.16em 0.12em rgba(0,0,0,0.5)",
  red: "0 0.045em 0 #c22a3b, 0 0.09em 0 #6d1220, 0 0.16em 0.12em rgba(0,0,0,0.5)",
  grey: "0 0.045em 0 #8a8f98, 0 0.09em 0 #4a4e55, 0 0.16em 0.12em rgba(0,0,0,0.5)",
};
const COLOR: Record<Mark | "fg", string> = { fg: "#f4f6f8", lime: "#a6ff4d", red: "#ff5c6c", grey: "#c9ced6" };

export function Caption({ t, y = 1330, hook = false }: { t: number; y?: number; hook?: boolean }) {
  const WORDS: Word[] = hook ? HOOK_WORDS : MAIN_WORDS;
  const CHUNKS = hook ? HOOK_CHUNKS : MAIN_CHUNKS;
  const idx = CHUNKS.findIndex((c, i) => {
    const start = WORDS[c.from].start - 0.06;
    const next = CHUNKS[i + 1];
    const end = next ? WORDS[next.from].start - 0.06 : WORDS[c.to].end + 2;
    return t >= start && t < end;
  });
  if (idx < 0) return null;
  const chunk = CHUNKS[idx];
  if (chunk.hidden) return null;
  const words = WORDS.slice(chunk.from, chunk.to + 1);
  const chars = words.reduce((n, w) => n + w.text.length + 1, 0);
  const fontSize = chars <= 12 ? 150 : chars <= 20 ? 128 : chars <= 28 ? 112 : 100;
  return (
    <div
      style={{
        position: "absolute",
        left: 70,
        right: 70,
        top: y,
        transform: "translateY(-50%)",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignContent: "center",
        columnGap: fontSize * 0.28,
        rowGap: fontSize * 0.02,
        fontFamily: DISPLAY,
        fontWeight: 900,
        fontSize,
        lineHeight: 1.08,
        letterSpacing: "-0.035em",
        textAlign: "center",
      }}
    >
      {words.map((w, k) => {
        const i = chunk.from + k;
        const mark = chunk.marks?.[i] ?? "fg";
        const p = sp(t, w.start - 0.04, { damping: 17, stiffness: 320 });
        const scale = Math.min(1.03, lerp(0.55, 1, p));
        const visible = t >= w.start - 0.04;
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: visible ? Math.min(1, p * 2.2) : 0,
              transform: `translate3d(0, ${lerp(36, 0, p)}px, 0) scale(${scale})`,
              color: COLOR[mark],
              textShadow: SHADOW[mark],
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
}
