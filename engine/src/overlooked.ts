/**
 * What is missing that nobody has said. A customer does not say it, because they
 * do not know that it has to be decided, and whoever makes the game does not see
 * it, because they are busy with what they planned. So people who look after one
 * thing each are asked, every one alone: once about the plan, before it is built,
 * and once about the finished game, before anybody calls it finished.
 *
 * Who is asked depends on the game. One of them always is somebody who is not on
 * our list (research/disciplines.json). Most of what they find is thrown away
 * again by the creative director: a game does not get better by having everything.
 */
import { readFileSync } from "node:fs";
import { z } from "zod";
import type { Direction } from "./imagine.ts";
import type { Journey } from "./journey.ts";
import { apart } from "./llm.ts";
import { until } from "./research.ts";

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
export const disciplines = z
  .object({
    rows: z
      .array(z.object({ id: z.string(), who: z.string(), asks: z.string() }))
      .min(12),
  })
  .parse(
    JSON.parse(
      readFileSync(
        new URL("../research/disciplines.json", import.meta.url),
        "utf8",
      ),
    ),
  ).rows;
const Table = z.strictObject({
  missing: line(20, 600).describe(
    "What this game in particular stands or falls with, and who looks after that in a studio",
  ),
  ask: z
    .array(
      z.strictObject({
        id: z
          .string()
          .max(40)
          .optional()
          .describe("Id from the list. Left out: somebody who is not on it"),
        who: line(6, 160),
        about: line(15, 400).describe(
          "What they should think about in this game, not in games",
        ),
      }),
    )
    .min(3)
    .max(6),
});
export const weighs = [
  "unfinished",
  "generic",
  "expected",
  "memorable",
] as const;
const Finding = z.strictObject({
  what: line(12, 400).describe("What nobody has thought of"),
  moment: line(6, 240).describe("When exactly a player would notice"),
  without: line(8, 300).describe("What they would think, do or feel then"),
  do: line(12, 500).describe(
    "What should be there instead, so concrete that one can build it",
  ),
  why: z
    .enum(weighs)
    .describe(
      "unfinished: it would feel like a prototype. generic: like any other game. expected: everybody would expect it to happen. memorable: this moment could be extraordinary",
    ),
});
const Findings = z.strictObject({ found: z.array(Finding).max(4) });
const Sieve = z.strictObject({
  keep: z
    .array(
      Finding.extend({
        of: z
          .array(z.int().min(1))
          .min(1)
          .max(6)
          .describe("Numbers it is made of"),
        because: line(12, 300).describe(
          "Why this makes the game the customer imagines better",
        ),
      }),
    )
    .max(8),
  leave: z
    .array(z.strictObject({ n: z.int().min(1), because: line(8, 300) }))
    .max(30),
});
export type Overlooked = {
  id: string;
  /** plan: seen before it was built. game: seen in what was built. */
  when: "plan" | "game";
  what: string;
  moment: string;
  without: string;
  do: string;
  why: (typeof weighs)[number];
  state: "open" | "done" | "left";
  /** Where one sees it now, or why it is better without. */
  answer?: string;
  /** Files it was found in, for what was found in the game. */
  digest?: string;
};
type Ask = (agent: string, data: unknown) => Promise<unknown>;
type Shot = { name: string; shows: string; file: string };
const schemaOf = (s: z.ZodType) => z.toJSONSchema(s, { io: "input" });
const checked =
  <T>(schema: z.ZodType<T>, more: (v: T) => string[] = () => []) =>
  (answer: unknown): { findings: string[]; value?: T } => {
    const p = schema.safeParse(answer);
    return p.success
      ? { findings: more(p.data), value: p.data }
      : {
          findings: p.error.issues.map(
            (i) => i.path.join(".") + ": " + i.message,
          ),
        };
  };

export async function overlooked(
  o: {
    customer: unknown;
    direction: Direction;
    journey?: Journey;
    /** What there is already, when the game is built. */
    built?: { visit: string; stranger?: unknown; pictures: Shot[] };
    /** Only one question of the game. */
    about?: string;
    /** What was found before, so that nobody says it again. */
    before?: Pick<Overlooked, "what" | "state">[];
  },
  ask: Ask,
): Promise<Omit<Overlooked, "id" | "state" | "digest">[]> {
  const game = {
    customer: o.customer,
    direction: o.direction,
    ...(o.journey ? { journey: o.journey } : {}),
    ...(o.built
      ? {
          visit: o.built.visit,
          ...(o.built.stranger ? { stranger: o.built.stranger } : {}),
        }
      : {}),
    ...(o.about ? { lookAtThis: o.about } : {}),
  };
  const table = await until<z.infer<typeof Table>>(
    (last) =>
      ask("producer", {
        task: o.built
          ? "This game is nearly done. Before it goes out a few people who each look after one thing should go through it. Whom does this game need?"
          : "This game is going to be built. Before that a few people who each look after one thing should read the plan. Whom does this game need?",
        ...game,
        people: disciplines.map(({ id, who }) => `${id}: ${who}`),
        mind: [
          "Choose those whose question is still open here, not those who fit every game. What was thought through already needs nobody.",
          "The list is not complete. At least one is somebody who does not stand on it and whom only this game needs: from another trade, from the place it plays in, or one of the people it is about.",
        ],
        ...last,
        schema: schemaOf(Table),
      }),
    checked(Table, (t) => [
      ...(t.ask.every((a) => a.id)
        ? ["ask: one of them has to be somebody who is not on the list"]
        : []),
      ...t.ask.flatMap((a) =>
        a.id && !disciplines.some((d) => d.id === a.id)
          ? [`ask: the list has no ${a.id}`]
          : [],
      ),
    ]),
  );
  const pictures = o.built?.pictures.map((p) => ({
    ...p,
    name: `${p.name} (${p.shows})`,
  }));
  // Each one alone, so that nobody repeats what sounded good.
  const said = await Promise.allSettled(
    table.ask.map((seat) =>
      until<z.infer<typeof Findings>>(
        (last) =>
          ask(
            "specialist",
            apart(game, {
              you: `You are ${seat.who} in a studio whose games people remember.`,
              task: `${o.built ? "Go through this game as it is now." : "Go through this plan as if it were being played."} ${seat.about} What did everybody overlook?`,
              ...(seat.id
                ? {
                    yourQuestions: disciplines.find((d) => d.id === seat.id)!
                      .asks,
                  }
                : {}),
              ...(pictures?.length ? { pictures } : {}),
              ...(o.before?.length
                ? { saidAlready: o.before.map((b) => b.what) }
                : {}),
              mind: [
                "What stands there already is not missing. What the customer does not want is not missing either.",
                "One real thing is worth more than four possible ones. Nothing is an answer too.",
                "No features for their own sake. What would a player notice, in which second?",
                ...(o.built
                  ? [
                      "The pictures are drawn by an engine and not by Roblox, the visitors are programs. Say only what one can tell from them.",
                    ]
                  : []),
              ],
              ...last,
              schema: schemaOf(Findings),
            }),
          ),
        checked(Findings),
        3,
      ),
    ),
  );
  const heard = said.flatMap((s) =>
    s.status === "fulfilled" ? s.value.found : [],
  );
  if (!heard.length) {
    const failed = said.find((s) => s.status === "rejected");
    if (failed && said.every((s) => s.status === "rejected"))
      throw (failed as PromiseRejectedResult).reason;
    return [];
  }
  const sieve = await until<z.infer<typeof Sieve>>(
    (last) =>
      ask(
        "creative-director",
        apart(game, {
          task: "People who each look after one thing found what this game overlooks. Decide what of it makes it better and what only makes it more. Join what belongs together, make it fit the idea of this game, and leave the rest.",
          found: heard.map((f, i) => ({ n: i + 1, ...f })),
          mind: [
            "What would feel unfinished comes before what would be nice.",
            "What the customer said stands above all of it, most of all what they do not want.",
            "Everything kept is built, in the time there is. Fewer and done well.",
          ],
          ...last,
          schema: schemaOf(Sieve),
        }),
      ),
    checked(Sieve, (s) => {
      const seen = new Set([
        ...s.keep.flatMap((k) => k.of),
        ...s.leave.map((l) => l.n),
      ]);
      const lost = heard.map((_, i) => i + 1).filter((n) => !seen.has(n));
      return lost.length ? [`Nothing is said about ${lost.join(", ")}`] : [];
    }),
  );
  return sieve.keep.map(({ what, moment, without, do: d, why }) => ({
    when: o.built ? ("game" as const) : ("plan" as const),
    what,
    moment,
    without,
    do: d,
    why,
  }));
}
