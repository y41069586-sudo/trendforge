/**
 * What became of the ideas when they were used: a memory that every later game
 * reads. Research says how a thing should work, this says how it went here.
 *
 * Who saw it decides what it is worth. A person or a real playtest can prove
 * that something works. The rebuilt server can only warn: a thing it finds dead
 * is dead, a thing it finds alive may still be dull. Rows out of a build are laid
 * beside the build and only taken over by hand (npm run learn -- <folder> --keep),
 * never out of a private game of a customer.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import type { Passed } from "./gate.ts";
import type { Report } from "./playtest.ts";

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
export const sources = ["person", "players", "studio", "simulated"] as const;
export const Row = z.strictObject({
  at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  from: z.enum(sources),
  /** What kind of game it was, in general words and without its name. */
  game: line(8, 200),
  cards: z.array(z.string()).min(1).max(6),
  good: z.boolean(),
  happened: line(20, 400),
  /** What to do with it next time. */
  so: line(12, 300),
});
export type Row = z.infer<typeof Row>;
const Book = z.strictObject({ note: z.string(), rows: z.array(Row) });
const file = new URL("../research/record.json", import.meta.url);
export const readRows = (from: URL | string = file): Row[] =>
  existsSync(from)
    ? Book.parse(JSON.parse(readFileSync(from, "utf8"))).rows
    : [];

const seen = {
  person: "a person who saw it",
  players: "numbers of real players",
  studio: "a playtest in Roblox Studio",
  simulated: "a rebuilt server, nobody played it",
} as const;
/** The strongest witness first, among equals the latest, warnings before praise. */
export function experienceWith(card: string, all = readRows(), most = 3) {
  return (
    all
      .filter((r) => r.cards.includes(card))
      // Praise of a machine would only repeat what the machine already checks.
      .filter((r) => !(r.good && r.from === "simulated"))
      .sort(
        (a, b) =>
          sources.indexOf(a.from) - sources.indexOf(b.from) ||
          Number(a.good) - Number(b.good) ||
          b.at.localeCompare(a.at),
      )
      .slice(0, most)
      .map((r) => ({
        in: r.game,
        went: r.good ? "well" : "badly",
        happened: r.happened,
        so: r.so,
        says: seen[r.from],
      }))
  );
}
/** A word for the list of all cards, so that a burnt one is not picked blindly. */
export function recordOf(card: string, all = readRows()): string | undefined {
  const rows = all.filter(
    (r) => r.cards.includes(card) && !(r.good && r.from === "simulated"),
  );
  if (!rows.length) return undefined;
  const n = (good: boolean) => rows.filter((r) => r.good === good).length;
  return `used in our games: ${n(true)} went well, ${n(false)} badly`;
}

/** Which cards a condition of the gate speaks about. */
const about: Record<number, string[]> = {
  1: ["arrival", "goal"],
  2: ["mastery"],
  4: ["alive"],
  6: ["goal", "arrival"],
  8: ["risk", "choice", "danger"],
  9: ["rounds", "event", "run"],
};
/** What a build learned about the cards it chose. Only what did not hold. */
export function rowsFrom(
  passed: Passed[],
  needs: { card: string }[],
  game: string,
  at: string,
): Row[] {
  const first = passed[0];
  const last = passed.at(-1);
  if (!first || !last) return [];
  return first.rows.flatMap((r, i) => {
    const cards = (about[r.n] ?? []).filter((c) =>
      needs.some((n) => n.card === c),
    );
    if (r.holds !== false || !cards.length) return [];
    const mended = last.rows[i].holds === true;
    return [
      Row.parse({
        at,
        from: "simulated",
        game: game.slice(0, 200),
        cards,
        good: false,
        happened:
          `The first version did not hold "${r.what}": ${r.because}`.slice(
            0,
            400,
          ),
        so: (mended
          ? "It held after this: " + (r.change[0] ?? last.rows[i].because)
          : "Still open after " +
            passed.length +
            " rounds, plan for it before building: " +
            (r.change[0] ?? r.because)
        ).slice(0, 300),
      }),
    ];
  });
}
/** What a real playtest showed about the cards of a game. */
export function rowsOf(
  report: Report,
  needs: { card: string }[],
  game: string,
  at: string,
): Row[] {
  const cards = needs.map((n) => n.card).slice(0, 6);
  if (!cards.length) return [];
  return report.found
    .filter((f) => f.weight !== "look")
    .slice(0, 6)
    .map((f) =>
      Row.parse({
        at,
        from: "studio",
        game: game.slice(0, 200),
        cards: f.text.includes("moves at all") ? ["alive"] : cards,
        good: false,
        happened: ("In a real playtest: " + f.text).slice(0, 400),
        so: "Check this in the plan already, simulations did not see it",
      }),
    );
}
/** Takes reviewed rows over. The same happening is kept once. */
export function keepRows(more: unknown[], to: URL | string = file): number {
  const all = readRows(to);
  const known = new Set(all.map((r) => r.happened));
  const fresh = more
    .map((r) => Row.parse(r))
    .filter((r) => !known.has(r.happened) && known.add(r.happened));
  if (fresh.length)
    writeFileSync(
      to,
      JSON.stringify(
        {
          note: "How our own ideas went when they were used, see src/record.ts. person: somebody saw or played it and said so. players: measured from real players. studio: a real playtest. simulated: only the rebuilt server, can warn and never prove. Taken over by hand, never out of a game of a customer.",
          rows: [...all, ...fresh],
        },
        null,
        2,
      ) + "\n",
    );
  return fresh.length;
}
