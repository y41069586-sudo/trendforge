/**
 * The last look before a customer gets the game, by somebody who did not build it.
 *
 * One yes for a whole game hides things: beautiful pictures make a dull game look
 * finished, and what nobody saw is passed over in silence. So the reviewer goes
 * through the fields this game lives from, says for each what they saw and by what,
 * and the engine refuses what cannot be known that way: movement from one picture,
 * sound nobody listened to, a phone nobody held. Unseen is an answer, not a fault,
 * and it is told to the customer. No points and no average.
 */
import { z } from "zod";
import { disciplines } from "./overlooked.ts";
import { until } from "./research.ts";

type Shot = { name: string; shows: string; file: string };
export const isFilm = (s: Shot) => /\ba film\b/.test(s.shows);

const Field = z.strictObject({
  id: z.string().max(40).describe("From fields"),
  is: z
    .enum(["strong", "holds", "weak", "unseen"])
    .describe(
      "strong: players would talk about it. holds: does what the game needs. weak: it lets the game down. unseen: nothing here lets one tell",
    ),
  by: z
    .enum(["picture", "film", "play", "test", "nothing"])
    .describe(
      "What one can tell it by. play: what test players met. test: a scenario or a measurement",
    ),
  sees: z
    .string()
    .trim()
    .min(12)
    .max(300)
    .describe("What exactly you saw there, or what is missing to tell"),
});
export const Review = z.strictObject({
  criteria: z.array(
    z.strictObject({
      id: z.string(),
      met: z.boolean(),
      because: z.string().min(10).max(500),
    }),
  ),
  fields: z
    .array(Field)
    .min(5)
    .max(14)
    .describe("Only the fields this game lives from"),
  problems: z
    .array(
      z.strictObject({
        what: z.string().min(10).max(600),
        weight: z.enum(["blocking", "minor"]),
        field: z.string().max(40).optional().describe("Which field it is of"),
      }),
    )
    .max(12),
  good: z.array(z.string().max(300)).max(6),
  ship: z.boolean(),
});
export type Review = z.infer<typeof Review>;

/** No game is without these. The first two cannot be outweighed by looks. */
const always = ["first-minute", "moment-to-moment", "taste"];
const carries = ["first-minute", "moment-to-moment", "breaker"];
/** What this machine cannot do, whoever judges. */
const never: Record<string, string> = {
  ears: "nobody has listened to it",
  machine: "it never ran on a phone",
  cheater: "it never met a real one",
};
const moves = ["bodies", "moment-to-moment"];

export function wrongIn(
  r: Review,
  o: { criteria: string[]; pictures: Shot[]; played: boolean },
): string[] {
  const films = o.pictures.some(isFilm);
  const is = (id: string) => r.fields.find((f) => f.id === id);
  return [
    ...o.criteria
      .filter((id) => !r.criteria.some((c) => c.id === id))
      .map((id) => `criteria: nothing about ${id}`),
    ...always
      .filter((id) => !is(id))
      .map((id) => `fields: every game has ${id}, say something about it`),
    ...r.fields.flatMap((f, i) => {
      const at = `fields.${f.id}: `;
      if (!disciplines.some((d) => d.id === f.id))
        return [at + "there is no such field"];
      if (r.fields.findIndex((x) => x.id === f.id) !== i)
        return [at + "stands there twice"];
      if (f.is === "unseen") return [];
      if (f.by === "nothing")
        return [at + "what cannot be shown by anything is unseen"];
      if (/picture|film/.test(f.by) && !o.pictures.length)
        return [at + "there are no pictures, nobody saw it"];
      if (f.by === "film" && !films) return [at + "there is no film"];
      if (f.by === "play" && !o.played) return [at + "nobody played it"];
      if (f.is !== "weak" && f.by === "picture" && moves.includes(f.id))
        return [
          at + "one picture does not show how something moves or answers",
        ];
      if (f.is === "strong" && never[f.id])
        return [at + `strong is not known, ${never[f.id]}`];
      if (f.is === "weak" && !r.problems.some((p) => p.field === f.id))
        return [at + "weak, and no problem says what is wrong"];
      return [];
    }),
    ...(r.ship && r.problems.some((p) => p.weight === "blocking")
      ? ["ship: with something blocking it does not go out"]
      : []),
    ...(r.ship
      ? carries
          .filter((id) => is(id)?.is === "weak")
          .map(
            (id) =>
              `ship: ${id} is weak. Nothing that looks good makes up for that`,
          )
      : []),
  ];
}

export async function review(
  o: { material: Record<string, unknown>; pictures: Shot[]; played: boolean },
  ask: (agent: string, data: unknown) => Promise<unknown>,
): Promise<Review> {
  const criteria = o.material.criteria as { id: string }[];
  return until<Review>(
    (last) =>
      ask("reviewer", {
        task: "Somebody else built this game for a customer. Judge it before the customer gets it. You only know what stands here and what the pictures show: say what you see, never what you assume. For each criterion say if it is met and by what one can tell. fields: choose those this game lives from and say for each what you saw. problems: what would make the customer or their players shrug, leave or complain, the worst first. blocking: with this it must not go out. ship: would you give it to a paying customer as finished? A game that runs and is dull, empty, ugly or not what was asked for is not finished.",
        ...o.material,
        fields: disciplines,
        ...(o.pictures.length
          ? {
              pictures: o.pictures.map((s) => ({
                ...s,
                name: `${s.name} (${s.shows})`,
              })),
            }
          : {
              pictures: [],
              unseen: "There are no pictures. Say that nobody saw it",
            }),
        mind: [
          "What makes a game look made by nobody is different in every game. Ask of each thing you see: is it here because this game needs it? Places without a purpose, things strewn about, words that float in the air, a currency nobody misses, houses that are all the same, people who only stand, a change of place like a cut wire, an ending that is only a text, buttons that do nothing, rules that never touch each other: a problem where it hurts this game, and none where it is meant.",
          "Many things are no quality, and few are no fault. Do not count.",
          "A calm game may be calm and a plain one plain, if somebody wanted it so.",
          "unseen is an honest answer. Do not turn it into holds.",
        ],
        ...last,
        schema: z.toJSONSchema(Review, { io: "input" }),
      }),
    (answer) => {
      const p = Review.safeParse(answer);
      if (!p.success)
        return {
          findings: p.error.issues.map(
            (i) => i.path.join(".") + ": " + i.message,
          ),
        };
      return {
        findings: wrongIn(p.data, {
          criteria: criteria.map((c) => c.id),
          pictures: o.pictures,
          played: o.played,
        }),
        value: p.data,
      };
    },
  );
}
