import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { badness, tellFelt, type Played } from "./fun.ts";

/**
 * What the studio found out by letting people play: what was wrong, what was
 * done about it and what the numbers said before and after. Written down by the
 * director in general words, measured by the engine, read by every later game.
 */
const words = (min: number, max: number) => z.string().trim().min(min).max(max);
export const Said = z
  .strictObject({
    when: words(20, 220).describe(
      "The situation in general words, so it helps a game of any other kind. No names, no texts and no places of this game",
    ),
    did: words(20, 300).describe("What you did about it, as a rule to follow"),
    why: words(20, 240).describe("Why it plays better, as far as you can tell"),
  })
  .describe(
    "Only after a test that came out better: what every later game can learn from it",
  );
export type Said = z.infer<typeof Said>;
const Side = z.strictObject({
  numbers: z.string(),
  weak: z.array(z.string()),
  badness: z.number(),
});
export const Lesson = z.strictObject({
  ...Said.shape,
  before: Side,
  after: Side,
});
export type Lesson = z.infer<typeof Lesson>;
const Book = z.strictObject({ note: z.string(), lessons: z.array(Lesson) });

const side = (p: Played) => ({
  numbers: tellFelt(p.felt),
  weak: p.weak.map((w) => w.what),
  badness: badness(p.weak),
});
/** Numbers come from the engine. What did not measurably help is no lesson. */
export function lessonOf(
  said: Said,
  before: Played,
  after: Played,
): Lesson | string {
  const [a, b] = [side(before), side(after)];
  // Also if nothing is off the list yet: whoever listens is hit clearly less and
  // comes just as far.
  const safer =
    b.badness === a.badness &&
    before.felt.hits.careful - after.felt.hits.careful >= 0.3 &&
    after.felt.far.careful >= 0.85 * before.felt.far.careful;
  return b.badness < a.badness || safer
    ? { ...said, before: a, after: b }
    : "The test did not come out better than the one before, so this is no lesson yet";
}
const file = new URL("../research/lessons.json", import.meta.url);
export const readLessons = (from: URL | string = file): Lesson[] =>
  existsSync(from)
    ? Book.parse(JSON.parse(readFileSync(from, "utf8"))).lessons
    : [];
/** The ones about the same weakness first, then those that helped most. */
export function lessonsFor(
  weak: string[],
  all = readLessons(),
  most = 8,
): { when: string; did: string; why: string; helped: string }[] {
  const near = (l: Lesson) =>
    l.before.weak.filter((w) => weak.includes(w)).length;
  const gain = (l: Lesson) => l.before.badness - l.after.badness;
  return [...all]
    .sort((a, b) => near(b) - near(a) || gain(b) - gain(a))
    .slice(0, most)
    .map((l) => ({
      when: l.when,
      did: l.did,
      why: l.why,
      helped: `${l.before.weak.filter((w) => !l.after.weak.includes(w)).join(", ") || "nothing"} gone, measured in one game. Before: ${l.before.numbers.split("; ").slice(0, 2).join("; ")}. After: ${l.after.numbers.split("; ").slice(0, 2).join("; ")}`,
    }));
}
/** Takes reviewed lessons over. The same situation is only kept once, the better one. */
export function keepLessons(more: Lesson[], to: URL | string = file): number {
  const all = readLessons(to);
  let n = 0;
  for (const l of more.map((l) => Lesson.parse(l))) {
    const at = all.findIndex(
      (o) => o.when.toLowerCase() === l.when.toLowerCase(),
    );
    const gain = (x: Lesson) => x.before.badness - x.after.badness;
    if (at >= 0 && gain(all[at]) >= gain(l)) continue;
    if (at >= 0) all[at] = l;
    else all.push(l);
    n++;
  }
  if (n)
    writeFileSync(
      to,
      JSON.stringify(
        {
          note: "Found out by letting three tempers play a built game before and after. Taken over by hand after a review, never by itself out of a game of a customer. Measured in the rebuilt server, not with people.",
          lessons: all,
        },
        null,
        2,
      ) + "\n",
    );
  return n;
}
