/**
 * What the developer learns out of its own builds.
 *
 * While it builds, everything that went wrong is kept in the notebook of that
 * game: refused calls, failed checks, what broke in the disturbances, what the
 * reviewer refused, what the customer corrected. The same thing twice is one row
 * with a two. In the end somebody asks what lay behind it, in words that would
 * help with any other game, and the answer lies beside the build.
 *
 * It is a proposal and stays there: `npm run learn -- <folder> --keep` takes it
 * over by hand, never a build itself, never out of a private game without a yes.
 * Taken over, it does not wait to be searched for. Whoever runs into the same
 * thing is told in that moment what helped the last time, and whether it helped
 * is counted. The model itself learns nothing from any of this.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { lookupApi } from "./reference.ts";
import { until } from "./research.ts";

export const kinds = {
  tool: "a call that was refused",
  check: "a check that failed",
  break: "it broke when players did something unforeseen",
  review: "the reviewer said not yet",
  wish: "the customer corrected it afterwards",
} as const;
export type Kind = keyof typeof kinds;
export type Incident = {
  kind: Kind;
  /** The same for the same mistake in every game. */
  sign: string;
  /** What it said here. Stays in the project of the customer. */
  text: string;
  n: number;
  /** Version of the files at the first and the last time. */
  from: number;
  to: number;
};
const roblox = new Map<string, boolean>();
const known = (word: string) => {
  let is = roblox.get(word);
  if (is === undefined)
    roblox.set(word, (is = /^[A-Z]\w+$/.test(word) && !!lookupApi(word)));
  return is;
};
/** An error without what only this game has: names, places, numbers, stories. */
export function general(text: string): string {
  const [first = ""] = text
    .replace(/\\"/g, '"')
    .split("\n")
    .filter((l) => l.trim());
  return first
    .replace(
      /(?:[\w.-]+\/)+[\w.-]+(?::\d+)*(?:\(\d+,\d+\))?:?|\[string "[^"]*"\]:?\d*:?/g,
      "",
    )
    .replace(/(["'`])((?:(?!\1).){1,80})\1/g, (_, q, word: string) =>
      known(word) ? word : "…",
    )
    .replace(/-?\d+(?:\.\d+)?/g, "#")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}
const most = 80;
/** Puts it into the notebook. Tells the row, so that a second time is seen. */
export function meet(
  book: { met?: Incident[]; versions: { n: number }[] },
  kind: Kind,
  text: string,
  sign = general(text),
): Incident {
  const rows = (book.met ??= []);
  const now = book.versions.at(-1)?.n ?? 0;
  const old = rows.find((r) => r.kind === kind && r.sign === sign);
  if (old) {
    old.n++;
    old.to = now;
    return old;
  }
  const row = {
    kind,
    sign,
    text: text.slice(0, 500),
    n: 1,
    from: now,
    to: now,
  };
  rows.push(row);
  // A long build keeps what came back before what happened once.
  if (rows.length > most)
    rows.splice(
      rows.findIndex((r) => r.n === 1 && r !== row),
      1,
    );
  return row;
}

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
export const causes = {
  knowledge: "nobody knew how this part of Roblox really behaves",
  idea: "the idea did not carry it, better work would not have helped",
  plan: "it was begun in the wrong order or without what it needs",
  tool: "the wrong tool was taken, or the right one was used wrongly",
  ability: "the tools here cannot do it, somebody has to build that first",
  thread: "it had been known or decided and was lost on the way",
  making: "it was clear what to do and it was done wrongly",
  noticing: "it had been wrong for long and nobody looked",
  checking: "a check said yes to something that was not good",
} as const;
type Cause = keyof typeof causes;
const Lesson = z.strictObject({
  from: z
    .array(z.int().min(1))
    .min(1)
    .max(8)
    .describe("Numbers of what happened that this explains"),
  cause: z.enum(Object.keys(causes) as [Cause, ...Cause[]]),
  when: line(20, 260).describe(
    "The situation in general words. No name, text, place or story of this game",
  ),
  did: line(20, 340).describe(
    "What to do in it, so that one can begin at once",
  ),
  early: line(12, 260).describe("How one would have noticed it sooner"),
});
export const Lessons = z.strictObject({ lessons: z.array(Lesson).max(4) });
export const Learned = z.strictObject({
  id: z.string().max(60),
  at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  cause: Lesson.shape.cause,
  when: Lesson.shape.when,
  did: Lesson.shape.did,
  early: Lesson.shape.early,
  /** Seeing one of these is running into it again. */
  signs: z.array(z.string().max(160)).max(8),
  /** In how many builds it was met, was told in time, and came back all the same. */
  builds: z.int().min(1),
  told: z.int().min(0),
  again: z.int().min(0),
});
export type Learned = z.infer<typeof Learned>;
const Book = z.strictObject({ note: z.string(), rows: z.array(Learned) });
const file = new URL("../research/learned.json", import.meta.url);
/** RISEBRICK_LEARNED=off builds without them: what they are worth is measured by leaving them out. */
export const readLearned = (from: URL | string = file): Learned[] =>
  process.env.RISEBRICK_LEARNED === "off" || !existsSync(from)
    ? []
    : Book.parse(JSON.parse(readFileSync(from, "utf8"))).rows;

/** What helped somebody who ran into the same before. */
export function helps(
  book: { helped?: Record<string, { told: number; again: number }> },
  sign: string,
  all = readLearned(),
): string {
  const hit = all.find((l) => sign.length > 12 && l.signs.includes(sign));
  if (!hit) return "";
  const row = ((book.helped ??= {})[hit.id] ??= { told: 0, again: 0 });
  // Told once and back again: it did not help, saying it louder does not either.
  if (row.told) {
    row.again++;
    return "";
  }
  row.told++;
  return `\n[Met before in another game. ${hit.when} What helped: ${hit.did} Sooner next time: ${hit.early}]`;
}

/** Rows of words that somebody used, to see whether they were carried over. */
const runs = (text: string, n: number) => {
  const words = text.toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
  return new Set(
    words
      .slice(0, Math.max(0, words.length - n + 1))
      .map((_, i) => words.slice(i, i + n).join(" ")),
  );
};
export type Private = {
  /** Everything the customer said and what was made up for them. */
  texts: string[];
  /** Title, files and parts of this game. */
  names: string[];
};
export function carries(text: string, of: Private): string | undefined {
  const mine = runs(text, 5);
  for (const t of of.texts)
    for (const r of runs(t, 5)) if (mine.has(r)) return r;
  return of.names.find(
    (n) =>
      n.length > 4 &&
      !known(n) &&
      new RegExp(
        `(?<![\\p{L}\\d])${n.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}(?![\\p{L}\\d])`,
        "iu",
      ).test(text),
  );
}
type Ask = (agent: string, data: unknown) => Promise<unknown>;
/** Asks once, after the build, what lay behind what went wrong. */
export async function learn(
  o: { met: Incident[]; versions: number; private: Private; at?: string },
  ask: Ask,
): Promise<Learned[]> {
  // A slip that never came back teaches nothing.
  const rows = o.met
    .filter((r) => r.n > 1 || r.kind !== "tool")
    .sort((a, b) => b.n - a.n)
    .slice(0, 30);
  // One wish for later is no mistake anybody made.
  if (rows.every((r) => r.kind === "wish")) return [];
  const { lessons } = await until<z.infer<typeof Lessons>>(
    (last) =>
      ask("learner", {
        task: "A game was built, and this went wrong on the way. Find what lay behind it. Several rows often have one cause. Only what would help with a game of a completely different kind is a lesson, and none at all is a good answer when it was ordinary work.",
        happened: rows.map((r, i) => ({
          no: i + 1,
          what: kinds[r.kind],
          said: r.text,
          times: r.n,
          versions: `${r.from} to ${r.to} of ${o.versions}`,
        })),
        causes,
        mind: [
          "Ask why until the answer is something one can do. An error message is never the cause.",
          "Do not write a rule that forbids ideas. Write down what to know, to look at or to try first.",
          "This belongs to a customer. Nothing in it may tell which game it was.",
        ],
        ...last,
        schema: z.toJSONSchema(Lessons, { io: "input" }),
      }),
    (a) => {
      const p = Lessons.safeParse(a);
      if (!p.success)
        return {
          findings: p.error.issues.map(
            (i) => i.path.join(".") + ": " + i.message,
          ),
        };
      return {
        findings: p.data.lessons.flatMap((l, i) => {
          const told = carries(`${l.when} ${l.did} ${l.early}`, o.private);
          return [
            ...(told
              ? [
                  `lessons.${i}: "${told}" belongs to this game, say it generally`,
                ]
              : []),
            ...l.from
              .filter((n) => !rows[n - 1])
              .map((n) => `lessons.${i}.from: there is no ${n}`),
          ];
        }),
        value: p.data,
      };
    },
  );
  const at = o.at ?? new Date().toISOString().slice(0, 10);
  return lessons.map((l) => ({
    id: idOf(l.when),
    at,
    cause: l.cause,
    when: l.when,
    did: l.did,
    early: l.early,
    // Only what a machine says is the same in another game.
    signs: [
      ...new Set(
        l.from
          .map((n) => rows[n - 1])
          .filter((r) => r.kind === "tool" || r.kind === "check")
          .map((r) => r.sign)
          .filter((s) => s.length > 12 && !carries(s, o.private)),
      ),
    ].slice(0, 8),
    builds: 1,
    told: 0,
    again: 0,
  }));
}
const idOf = (when: string) =>
  (when.toLowerCase().match(/[a-z]{4,}/g) ?? ["lesson"])
    .slice(0, 5)
    .join("-")
    .slice(0, 60);

/**
 * Takes over what somebody has read and agreed to. What is known already gets
 * another build behind it instead of a second row, and what never helped anybody
 * who was told is thrown out.
 */
export function keepLearned(
  more: Learned[],
  helped: Record<string, { told: number; again: number }> = {},
  to: URL | string = file,
): { added: number; known: number; dropped: string[] } {
  const all = existsSync(to)
    ? Book.parse(JSON.parse(readFileSync(to, "utf8"))).rows
    : [];
  let added = 0;
  let old = 0;
  for (const l of more.map((l) => Learned.parse(l))) {
    const same = all.find(
      (o) => o.id === l.id || o.signs.some((s) => l.signs.includes(s)),
    );
    if (same) {
      same.builds++;
      same.signs = [...new Set([...same.signs, ...l.signs])].slice(0, 8);
      old++;
    } else {
      all.push(l);
      added++;
    }
  }
  for (const [id, h] of Object.entries(helped)) {
    const l = all.find((x) => x.id === id);
    if (!l) continue;
    l.told += h.told;
    if (h.again) l.again++;
  }
  const useless = (l: Learned) => l.told >= 4 && l.again / l.told > 0.6;
  const dropped = all.filter(useless).map((l) => l.id);
  writeFileSync(
    to,
    JSON.stringify(
      {
        note: "What the developer ran into in its own builds and what lay behind it, in general words. Taken over by hand (npm run learn), never by itself and never out of a private game without a yes. told and again count whether it helped.",
        rows: all.filter((l) => !useless(l)),
      },
      null,
      2,
    ) + "\n",
  );
  return { added, known: old, dropped };
}
