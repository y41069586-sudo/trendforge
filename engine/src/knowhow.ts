/**
 * Everything the engine learned about games, asked with a question. Whoever
 * builds gets the few things that help with what they are doing right now, a
 * handbook of three hundred rules nobody reads.
 */
import { readLearned } from "./learned.ts";
import { readFileSync } from "node:fs";
import { artwork } from "./art.ts";
import { design } from "./mind.ts";
import { essence } from "./essence.ts";
import { playbook } from "./playbook.ts";
import { techniques } from "./techniques.ts";
import { verdicts } from "./bar.ts";

type Bit = {
  id: string;
  from: string;
  text: string;
  /** How often each word is in it, the title counts three times. */
  words: Map<string, number>;
  size: number;
};
const small = new Set(
  "the and for that with this are not but you your from has have was were what when how who which they them their there then than into out can may must should will would one all any its it's his her our only over under also does been more most very just like some such".split(
    " ",
  ),
);
/** play, plays, player and playing are the same question. */
const stem = (w: string) =>
  w.replace(/(?:ings?|ers?|ed|es|s)$/, "").replace(/(.)\1$/, "$1");
export const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\d]+/u)
    .filter((w) => w.length > 2 && !small.has(w))
    .map(stem);
const file = (name: string) =>
  JSON.parse(
    readFileSync(new URL(`../research/${name}.json`, import.meta.url), "utf8"),
  ) as Record<string, Record<string, unknown>[]>;
/** All strings in it, told one after the other. */
const told = (value: unknown): string =>
  typeof value === "string"
    ? value
    : Array.isArray(value)
      ? value.map(told).filter(Boolean).join("; ")
      : value && typeof value === "object"
        ? Object.values(value).map(told).filter(Boolean).join(". ")
        : "";
/** How far one may believe it. */
const weight: Record<string, string> = {
  makers: "said by people who made one",
  press: "written about one",
  study: "measured in a study",
  own: "from our own games",
  opinion: "an opinion, unproven",
};
let bits: Bit[] | undefined;
let rare: Map<string, number>;
function shelf(): Bit[] {
  if (bits) return bits;
  const rows: { id: string; from: string; text: string; words?: string }[] = [
    ...essence.laws.map((l) => ({
      id: l.id,
      from: "law of Roblox",
      text: l.rule,
    })),
    ...design.cards.map((c) => ({
      id: c.id,
      from: "why it works: " + c.name,
      text: told({ ...c, id: "", name: "", shows: "", sure: "" }),
    })),
    ...playbook.plays.map((p) => ({
      id: p.id,
      from: "how to do it well: " + p.id,
      text: `${p.joy}. ${p.rules.map((r) => r.rule).join(" ")}`,
      words: p.words,
    })),
    ...artwork.families.map((f) => ({
      id: f.id,
      from: "a way to look: " + f.id,
      text: `${f.is} Good for: ${f.carries} Bad for: ${f.hurts} How: ${f.make}`,
      words: "style look art",
    })),
    ...artwork.principles.map((text, i) => ({
      id: "art-" + (i + 1),
      from: "art direction",
      text,
      words: "style look art",
    })),
    ...techniques.map((t) => ({
      id: t.id,
      from: `${t.topic} (${t.evidence})`,
      text: `${t.rule} ${t.why}`,
    })),
    ...verdicts.map((v) => ({
      id: v.id,
      from: "said by a player",
      text: v.rule,
    })),
    ...file("principles").principles.map((p) => ({
      id: String(p.id),
      from: "documentation of Roblox",
      text: `${p.claim} ${p.advice}`,
      words: String(p.topic),
    })),
    ...file("invention").rows.map((r) => ({
      id: String(r.id),
      from: `${r.about}, ${weight[String(r.from)]}`,
      text: `${r.says} ${r.so}`,
      words: String(r.about),
    })),
    ...file("tried").rows.map((r, i) => ({
      id: "tried-" + (i + 1),
      from: "a person about an idea of ours",
      text: told({ idea: r.idea, said: r.said, so: r.so }),
      words: "idea concept",
    })),
    ...file("lessons").lessons.map((l, i) => ({
      id: "lesson-" + (i + 1),
      from: "measured in our own games",
      text: told({ when: l.when, did: l.did, why: l.why }),
    })),
    ...readLearned().map((l) => ({
      id: l.id,
      from: `our own builds, met in ${l.builds}`,
      text: `${l.when} ${l.did} Sooner: ${l.early}`,
      words: l.cause,
    })),
  ];
  bits = rows.map(({ id, from, text, words = "" }) => {
    const title = wordsOf(`${id} ${from.replace(/^[^:]*: /, "")} ${words}`);
    const count = new Map<string, number>();
    for (const w of [...title, ...title, ...title, ...wordsOf(text)])
      count.set(w, (count.get(w) ?? 0) + 1);
    return { id, from, text, words: count, size: wordsOf(text).length };
  });
  const count = new Map<string, number>();
  for (const b of bits)
    for (const w of b.words.keys()) count.set(w, (count.get(w) ?? 0) + 1);
  rare = new Map(
    [...count].map(([w, n]) => [
      w,
      Math.log(1 + (bits!.length - n + 0.5) / (n + 0.5)),
    ]),
  );
  return bits;
}
/** Names of everything there is, to ask for one of them whole. */
export function shelves() {
  const out: Record<string, string[]> = {};
  for (const b of shelf())
    (out[b.from.replace(/[:(].*$/, "").trim()] ??= []).push(b.id);
  return out;
}
export function knowhow(question: string, most = 8) {
  const all = shelf();
  const exact = all.filter((b) => b.id === question.trim());
  if (exact.length)
    return exact.map(({ id, from, text }) => ({ id, from, text }));
  const asked = [...new Set(wordsOf(question))];
  const middle = all.reduce((n, b) => n + b.size, 0) / all.length;
  return all
    .map((b) => ({
      ...b,
      // A long text has every word in it once, that says little.
      score: asked.reduce((sum, w) => {
        const often = b.words.get(w) ?? 0;
        const room = 1.2 * (0.25 + (0.75 * b.size) / middle);
        return sum + ((rare.get(w) ?? 0) * often * 2.2) / (often + room);
      }, 0),
    }))
    .filter((b) => b.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, most)
    .map(({ id, from, text }) => ({ id, from, text: text.slice(0, 1600) }));
}
