/**
 * "Roblox paid these developers millions" series: one episode = one data file
 * (voice take + word timings + games + sourced numbers). MoneyShort renders
 * any episode; a new one needs a voice take, its word timings and a new
 * EpisodeSpec, nothing else. Times come from the take's word timings: a Cue
 * names a spoken word (case and punctuation ignored), optionally its nth
 * occurrence (1-based).
 *
 * Honesty: every number on screen carries its source; estimates say so.
 * Game images are the official Roblox thumbnails of the games named, shown
 * only as those games. Never show a creator's avatar or name a minor.
 */
export type Cue = string | [string, number];

export type Word = { w: string; s: number; e: number };

export type Chunk = {
  from: Cue;
  to: Cue;
  /** words in the italic serif accent */
  accent?: Cue[];
  /** words in money green */
  money?: Cue[];
  /** word that gets struck through when spoken */
  strike?: Cue;
};

export type Stat = {
  at: Cue;
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
  source: string;
  money?: boolean;
};

export type CaseSpec = {
  /** first spoken word of this case: the scene starts here */
  at: Cue;
  universeId: number;
  name: string;
  /** hd thumbnails (public/roblox/hd/<id>_t<k>.jpg), first one shows first */
  thumbs: string[];
  /** cue for each thumbnail after the first */
  swaps: Cue[];
  captions: Chunk[];
  stat: Stat;
  stamp?: { at: Cue; text: string };
};

export type ProductRow = { universeId: number; name: string; visits: string };

export type EpisodeSpec = {
  id: string;
  voice: string;
  words: Word[];
  beat: string;
  /** voice offset (s) */
  vo: number;
  /** video length (s) */
  end: number;
  /** spoken word → on-screen text ("" hides it) */
  display: Record<string, string>;
  hook: { lines: Chunk[]; until: Cue; cards: string[] };
  cases: CaseSpec[];
  pattern: { at: Cue; captions: Chunk[]; ride: Cue };
  product: { at: Cue; captions: Chunk[]; rows: ProductRow[]; build: Cue };
  /** "Comment <keyword> and I'll send you the link": between product and question */
  cta?: { at: Cue; keyword: Cue; send: Cue; captions: Chunk[]; link: string };
  outro: { at: Cue; lines: Chunk[] };
  /** rendered mascot (mascot/README): frames in public/<dir>/m_0001.png…, placed per layout preset from the cue on */
  mascot?: {
    dir: string;
    fps: number;
    frames: number;
    layout: [Cue | null, MascotPreset][];
    /** index fingertip per frame (fractions of the render, y down) and when to draw a line from it to a point on screen */
    pointer?: MascotPointer;
  };
};

export type MascotPreset = "hero" | "corner";
export type MascotPointer = {
  tips: Record<"L" | "R", number[][]>;
  beams: { from: number; to: number; side: "L" | "R"; at: number[] }[];
};

export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Index of a cue in the take. Throws on a cue that is not spoken, so a typo fails the render. */
export function cueIndex(words: Word[], c: Cue): number {
  const [text, nth] = typeof c === "string" ? [c, 1] : c;
  const key = norm(text);
  let seen = 0;
  for (let i = 0; i < words.length; i++) {
    if (norm(words[i].w) === key && ++seen === nth) return i;
  }
  throw new Error(`cue "${text}" #${nth} is not in the voice take`);
}
