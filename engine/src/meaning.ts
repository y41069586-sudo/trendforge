/**
 * Compares texts by what they mean, on this machine and for nothing: a table with
 * one vector for every piece of a word (Model2Vec "potion", MIT licence), a text
 * is the mean of its pieces. Weaker than a big model and good enough to find the
 * page about network ownership for somebody who asks why a crate jitters.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

export type Meaning = { size: number; of: (text: string) => Float32Array };
export const meaningFolder = () =>
  [
    process.env.RISEBRICK_MEANING,
    process.env.RISEBRICK_TYPES &&
      join(dirname(process.env.RISEBRICK_TYPES), "meaning"),
  ].find((d) => d && existsSync(join(d, "model.safetensors")));

export function readMeaning(folder: string): Meaning {
  const raw = readFileSync(join(folder, "model.safetensors"));
  const head = Number(raw.readBigUInt64LE(0));
  const { embeddings } = JSON.parse(
    raw.subarray(8, 8 + head).toString("utf8"),
  ) as {
    embeddings: {
      dtype: string;
      shape: [number, number];
      data_offsets: [number, number];
    };
  };
  if (embeddings?.dtype !== "F32")
    throw Error("The table of meanings has another form than expected");
  const [, size] = embeddings.shape;
  const [from, to] = embeddings.data_offsets;
  // Copied, because numbers have to begin at a multiple of four.
  const table = new Float32Array(
    new Uint8Array(raw.subarray(8 + head + from, 8 + head + to)).buffer,
  );
  const { vocab } = (
    JSON.parse(readFileSync(join(folder, "tokenizer.json"), "utf8")) as {
      model: { vocab: Record<string, number> };
    }
  ).model;
  const known = new Map(Object.entries(vocab));
  const seen = new Map<string, number[]>();
  /** The longest known beginning, then the longest known rest, as BERT does it. */
  const pieces = (word: string): number[] => {
    const old = seen.get(word);
    if (old) return old;
    let out: number[] = [];
    for (let at = 0; at < word.length; ) {
      let end = word.length;
      let id: number | undefined;
      for (; end > at; end--) {
        id = known.get((at ? "##" : "") + word.slice(at, end));
        if (id !== undefined) break;
      }
      if (id === undefined) {
        out = [];
        break;
      }
      out.push(id);
      at = end;
    }
    seen.set(word, out);
    return out;
  };
  return {
    size,
    of: (text) => {
      const sum = new Float32Array(size);
      const words =
        text
          .normalize("NFD")
          .replace(/\p{Mn}/gu, "")
          .toLowerCase()
          .match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) ?? [];
      for (const word of words)
        for (const id of pieces(word.slice(0, 100)))
          for (let k = 0, at = id * size; k < size; k++)
            sum[k] += table[at + k];
      let long = 0;
      for (const v of sum) long += v * v;
      long = Math.sqrt(long) || 1;
      for (let k = 0; k < size; k++) sum[k] /= long;
      return sum;
    },
  };
}
