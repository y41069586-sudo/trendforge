/**
 * How one does each thing well that people do in games: what is good about
 * fighting, hiding, serving or just being there, which rules bring it out, how it
 * usually fails and what players try besides. Ordered by what one does, never by
 * genre, so it also helps with a mixture nobody has built yet. Whoever designs or
 * judges a game only gets the pages about what one does in it.
 */
import { readFileSync } from "node:fs";
import { z } from "zod";
import { doings, habits, recall } from "./brain.ts";

const words = (min: number, max: number) => z.string().trim().min(min).max(max);
export type Doing = (typeof doings)[number];
export const Playbook = z
  .strictObject({
    checked: z.iso.date(),
    note: z.string().min(40),
    sources: z.record(
      z.string(),
      z.strictObject({
        url: z.string().min(8),
        /** summary: only read as the summary of a search. */
        read: z.enum(["opened", "summary"]),
      }),
    ),
    plays: z.array(
      z.strictObject({
        id: z.enum(doings),
        joy: words(10, 200),
        /** How a sentence says that this is done, German and English. */
        words: words(3, 600),
        rules: z
          .array(
            z.strictObject({
              rule: words(40, 420),
              by: z.array(z.string()).min(1),
              /** Whoever draws the map has to answer it. */
              map: z.literal(true).optional(),
            }),
          )
          .min(4),
        fails: words(30, 260),
        tries: z.array(words(8, 90)).min(3),
      }),
    ),
  })
  .superRefine((book, ctx) => {
    for (const p of book.plays)
      for (const r of p.rules)
        for (const by of r.by)
          if (by !== "own" && !book.sources[by])
            ctx.addIssue(`${p.id}: nobody knows the source ${by}`);
  });
export const playbook = Playbook.parse(
  JSON.parse(
    readFileSync(new URL("../research/playbook.json", import.meta.url), "utf8"),
  ),
);
const pages = playbook.plays.map((p) => ({
  ...p,
  test: new RegExp(`(?<![\\p{L}])(?:${p.words})`, "giu"),
}));

/** What somebody does not want is not what one does in the game. */
const refused =
  /(?<!\p{L})(?:ohne|kein\p{L}*|nicht|nie|no|not|never|without)\s+(?:\p{L}+\s+){0,1}?\p{L}+(?:\s+(?:und|oder|or|and)\s+\p{L}+)?/giu;
/** "Build me a game" is said to the studio, it is not what players do. */
const order =
  /^\s*(?:bitte |please )?(?:baue?n?|mach\p{L}*|erstell\p{L}*|build|make|create)\s+(?:mir |me |us )?(?:ein\p{L}*|an?|the|das|den|die)(?=\s+(?:\p{L}+[\s-]+){0,2}(?:\p{L}*spiel|games?)(?!\p{L}))/iu;
const plain = (text: string) => text.replace(order, " ").replace(refused, " ");
const count = (text: string, test: RegExp) =>
  new Set([...text.matchAll(test)].map((m) => m[0].toLowerCase())).size;
/**
 * What one does in this game, the main thing first. The words of the customer
 * count most, what a concept says about it decides the rest. If neither says it,
 * the games closest to the idea do.
 */
/** What a concept says players do. */
export type About = { act?: Doing; text: string };
export function playsIn(said: string[], about?: About, most = 3): Doing[] {
  const wish = said.map(plain).join(". ");
  const more = plain(about?.text ?? "");
  const found = pages
    .map((p) => ({
      id: p.id,
      by:
        count(wish, p.test) * 3 +
        Math.min(4, count(more, p.test)) +
        // Whoever designed the game said what players do most of the time.
        (p.id === about?.act ? 20 : 0),
    }))
    // One word somewhere in a long concept is no activity.
    .filter((p) => p.by >= 2)
    .sort((a, b) => b.by - a.by)
    .slice(0, most)
    .map((p) => p.id);
  if (found.length) return found;
  return habits(recall(said.join(". ")))
    .acts.filter((a) => a.share >= 0.5)
    .slice(0, most)
    .map((a) => a.id);
}

export const playRule =
  "play tells for what one does in this game what is good about it, how others make it good, how it usually fails and what players try besides. Take the reason and find the form that fits this game. The wish of the customer and the mood beat it, and nothing gets added only because it stands here.";
/** The pages one role needs. Whoever draws the map only gets what a place answers. */
export function playFor(
  part: "concept" | "lead" | "map" | "critic",
  said: string[],
  about?: About,
) {
  const play = playsIn(said, about).flatMap((id) => {
    const p = pages.find((x) => x.id === id)!;
    const rules = p.rules
      .filter((r) => part !== "map" || r.map)
      .map((r) => r.rule);
    if (!rules.length) return [];
    return [
      part === "map"
        ? { does: id, rules }
        : {
            does: id,
            joy: p.joy,
            rules,
            fails: p.fails,
            ...(part === "concept" ? {} : { alsoTry: p.tries }),
          },
    ];
  });
  return play.length ? { playRule, play } : {};
}
