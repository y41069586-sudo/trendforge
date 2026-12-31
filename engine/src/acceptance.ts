/**
 * Whether a game may go to its customer, asked three times, because one answer
 * cannot stand for the others:
 *
 *   customer   is it what they imagined? Said by somebody who knows their words
 *              and nothing about our plans
 *   quality    is it any good? Said by a stranger, the creative director and a
 *              reviewer who did not build it
 *   technical  does all of it work, also when it goes wrong? Counted by the engine
 *
 * Nothing in here was ever in Roblox. `evidence` says so with every report.
 */
import { z } from "zod";
import { openMoments } from "./journey.ts";
import { until } from "./research.ts";
import type { Book } from "./project.ts";

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
export const Advocate = z.strictObject({
  sees: line(20, 700).describe(
    "The game as the customer would meet it now, in their kind of words",
  ),
  items: z
    .array(
      z.strictObject({
        id: z.string().max(40),
        state: z
          .enum(["there", "different", "missing", "unseen"])
          .describe(
            "different: something else took its place. unseen: from what is here one cannot tell",
          ),
        because: line(8, 400),
      }),
    )
    .max(80),
  against: z
    .array(line(8, 300))
    .max(8)
    .describe("What is in the game although they did not want it"),
  theirs: z
    .boolean()
    .describe("Would they say: yes, that is what I had in my head?"),
  because: line(15, 500),
  next: z
    .array(z.strictObject({ do: line(8, 400), because: line(8, 300) }))
    .max(5),
});
export type Advocate = z.infer<typeof Advocate>;
export type Dimension = { ok: boolean; why: string[]; unseen?: string[] };
export type Acceptance = {
  /** The files it was about. */
  digest: string;
  customer: Dimension;
  quality: Dimension;
  technical: Dimension;
};
type Shot = { name: string; shows: string; file: string };
export const advocate = (
  o: {
    customer: unknown;
    /** What they asked for, with the words it comes from. */
    items: { id: string; what: string; from: string }[];
    visit: string;
    stranger?: unknown;
    proofs: string[];
    pictures: Shot[];
  },
  ask: (agent: string, data: unknown) => Promise<unknown>,
) =>
  until<Advocate>(
    (last) =>
      ask("advocate", {
        you: "You speak for the customer and for nobody else. You were not there when the game was planned, and nobody tells you what was meant by it.",
        task: "Hold the game against what they said. Not whether it is good: whether it is theirs. For every point say whether it is there, became something else, is missing, or cannot be told from here.",
        customer: o.customer,
        points: o.items,
        visit: o.visit,
        ...(o.stranger ? { stranger: o.stranger } : {}),
        shownByTests: o.proofs,
        pictures: o.pictures.map((p) => ({
          ...p,
          name: `${p.name} (${p.shows})`,
        })),
        ...(o.pictures.length
          ? {}
          : { unseen: "There are no pictures. How it looks is unknown" }),
        mind: [
          "A better idea of ours in the place of theirs is different, not there.",
          "What only we assumed is no wish of theirs. Do not demand it, and do not count it.",
          "If you cannot tell, say unseen. Never guess in favour of the game.",
        ],
        ...last,
        schema: z.toJSONSchema(Advocate, { io: "input" }),
      }),
    (a) => {
      const p = Advocate.safeParse(a);
      if (!p.success)
        return {
          findings: p.error.issues.map(
            (i) => i.path.join(".") + ": " + i.message,
          ),
        };
      const lost = o.items.filter(
        (i) => !p.data.items.some((x) => x.id === i.id),
      );
      return {
        findings: [
          ...(lost.length
            ? [`items: nothing about ${lost.map((i) => i.id).join(", ")}`]
            : []),
          ...(!p.data.theirs && !p.data.next.length
            ? ["next: say what would make it theirs"]
            : []),
        ],
        value: p.data,
      };
    },
  );

/** What the engine can count, on exactly these files. */
export function technically(book: Book, digest: string): Dimension {
  const now = book.versions.findLast((v) => v.digest === digest);
  const why: string[] = [];
  const bad: string[] = [];
  if (now?.green)
    why.push(`All checks pass, ${now.scenarios} scenarios were played`);
  else bad.push("These files did not pass all checks");
  if (book.trouble?.digest === digest) {
    const broken = book.trouble.found.filter((f) => f.weight === "broken");
    bad.push(...broken.map((f) => f.what));
    if (!broken.length)
      why.push(
        "Players died, fell out of the world, left, came back and joined late, and nothing broke",
      );
  } else bad.push("Nobody tried what happens when it goes wrong");
  if (book.journey) {
    const open = openMoments(book.journey, book.walked);
    if (open.length)
      bad.push(`Never walked: ${open.map((b) => b.name).join(", ")}`);
    else
      why.push(
        `All ${book.journey.beats.length} moments of the way were walked`,
      );
  }
  return { ok: !bad.length, why: bad.length ? bad : why };
}
/** What kind of proof there is. The words are the same in every report. */
export const evidenceOf = (scripted: boolean, pictures: boolean) => ({
  decisions: scripted
    ? ("a script written by hand instead of a model" as const)
    : ("a real model" as const),
  running: "a rebuilt server and client, not Roblox" as const,
  looks: pictures
    ? ("pictures drawn by the engine, not Roblox" as const)
    : ("nobody saw it" as const),
  players: "programs, no people" as const,
  studio: "never" as const,
});
