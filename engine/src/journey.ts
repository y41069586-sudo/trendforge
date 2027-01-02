/**
 * The way of a player through the whole game, written down before it is built and
 * walked again when it is. Every moment says what one sees, understands, wants
 * and does, what answers and where it leads, also when it goes wrong. Which
 * moments there are and in what order is up to the game. That none of them ends
 * in nothing is checked here.
 */
import { lean } from "./lean.ts";
import { z } from "zod";
import type { Direction, Part } from "./imagine.ts";
import { until } from "./research.ts";

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
const id = z.string().regex(/^[a-z][a-z0-9-]{1,39}$/);
/** What happens to players in every game, whether it was planned or not. */
export const mishaps = {
  dies: "One dies or loses, or resets the own character",
  fails: "One does not reach what one was after",
  alldead: "Everybody is dead or lost at the same moment",
  friend: "A teammate dies, is lost or leaves",
  late: "Somebody joins a game that has been running for a while",
  leaves: "One leaves or loses the connection in the middle of something",
  back: "One comes back after leaving",
  interrupted: "Something one was doing is interrupted halfway",
  lost: "One falls out of the world, gets stuck or walks where nothing is",
  alone: "One is the only player on the server",
} as const;
export type Mishap = keyof typeof mishaps;
const Staging = z.strictObject({
  trigger: line(6, 200),
  before: line(6, 240).describe("How one feels it coming"),
  during: line(10, 400).describe(
    "What happens in which order, who moves how, light and sound with it",
  ),
  camera: line(4, 200).describe("Also: stays with the player"),
  control: line(4, 200).describe(
    "What one can still do. Taking it away needs a reason",
  ),
  others: line(4, 240).describe("What those see who are elsewhere"),
  after: line(6, 240).describe(
    "What is different in the world or for the player, and the breath after it",
  ),
});
export const Beat = z.strictObject({
  id,
  name: line(3, 80),
  sees: line(10, 400).describe("What one sees and hears, and where one stands"),
  understands: line(8, 300).describe("What one knows now, and from what"),
  wants: line(6, 240),
  does: line(6, 300).describe("What the hands do"),
  answer: line(6, 300).describe("What the world does back at once"),
  goes: z
    .array(
      z.strictObject({
        when: line(3, 200),
        to: z.string().max(40).describe("Id of a moment"),
      }),
    )
    .min(1)
    .max(6)
    .describe("Where it leads, also when it goes wrong"),
  how: line(6, 240).describe(
    "How one gets from here to there without a cut that nobody understands",
  ),
  new: line(4, 240).describe(
    "What is here that was not before, and which known thing it uses",
  ),
  staged: Staging.optional().describe(
    "Only where something is shown or happens to the player. Most moments need none",
  ),
  parts: z.array(z.string().max(40)).max(12).default([]),
});
const choice = z.strictObject({
  what: line(8, 400),
  because: line(10, 300),
  not: line(6, 300).describe("What one could expect here and is left out, why"),
});
export const Journey = z.strictObject({
  start: z.string().max(40).describe("Id of the first moment after Play"),
  opening: choice.describe("How it begins, chosen for this game"),
  story: choice.describe(
    "What is told and through what one plays, or why nothing is",
  ),
  end: choice.describe(
    "How it ends or goes on, what one earned by then and what stays afterwards",
  ),
  round: z
    .strictObject({
      won: z.string().max(40).optional(),
      lost: z.string().max(40).optional(),
      again: z.string().max(40),
      because: line(10, 300),
    })
    .optional()
    .describe(
      "How a round closes, by ids of moments. won, lost: where one sees that it is decided. again: where one is in the middle of it once more. because: what is different the next time, or why this game cannot be won or lost",
    ),
  beats: z.array(Beat).min(4).max(40),
  mishaps: z
    .array(
      z.strictObject({
        what: z.enum(Object.keys(mishaps) as [Mishap, ...Mishap[]]),
        happens: line(12, 400).describe(
          "What one sees, how one learns why, what is kept and what is gone, or why it cannot happen here",
        ),
        to: z
          .string()
          .max(40)
          .optional()
          .describe("Id of the moment one goes on with"),
      }),
    )
    .max(20),
});
export type Journey = z.infer<typeof Journey>;
/** Shown to belong to the running game. */
export type Walked = Record<
  string,
  { by: "scenario" | "picture" | "play"; what: string; digest: string }
>;

/** Whether one gets from one moment to another. */
function leads(j: Journey, from: string, to: string) {
  const reach = new Set([from]);
  // A set grows while one goes through it, and every moment comes once.
  for (const id of reach)
    for (const g of j.beats.find((b) => b.id === id)?.goes ?? []) {
      if (g.to === to) return true;
      reach.add(g.to);
    }
  return false;
}

/** Whatever leads nowhere, comes from nowhere or belongs to nothing. */
export function holesIn(
  j: Journey,
  parts: Pick<Part, "id" | "promised">[] = [],
): string[] {
  const out: string[] = [];
  const beats = new Map(j.beats.map((b) => [b.id, b]));
  if (beats.size < j.beats.length) out.push("Two moments have the same id");
  if (!beats.has(j.start)) return [...out, `start: there is no ${j.start}`];
  const round = j.round;
  if (!round)
    out.push(
      "round: say in which moment one has won or lost and where one plays again",
    );
  else {
    const { won, lost, again } = round;
    for (const to of [won, lost, again])
      if (to && !beats.has(to))
        out.push(`round leads to ${to}, which is not there`);
    // Whoever is done has to be able to play on without leaving the game.
    for (const from of [won, lost])
      if (from && beats.has(from) && !leads(j, from, again))
        out.push(`round: from ${from} nobody gets to ${again} again`);
  }
  for (const b of j.beats) {
    for (const g of b.goes)
      if (!beats.has(g.to))
        out.push(`${b.id} leads to ${g.to}, which is not there`);
    if (b.goes.every((g) => g.to === b.id))
      out.push(`${b.id} is a dead end, it only leads to itself`);
    for (const p of b.parts)
      if (parts.length && !parts.some((x) => x.id === p))
        out.push(`${b.id}: there is no part ${p}`);
  }
  for (const m of j.mishaps)
    if (m.to && !beats.has(m.to))
      out.push(`${m.what} leads to ${m.to}, which is not there`);
  const reach = new Set([j.start]);
  const more = [j.start, ...j.mishaps.flatMap((m) => m.to ?? [])];
  for (const m of more) reach.add(m);
  while (more.length)
    for (const g of beats.get(more.pop()!)?.goes ?? [])
      if (!reach.has(g.to)) {
        reach.add(g.to);
        more.push(g.to);
      }
  for (const b of j.beats)
    if (!reach.has(b.id)) out.push(`Nobody ever gets to ${b.id}`);
  for (const what of Object.keys(mishaps) as Mishap[])
    if (!j.mishaps.some((m) => m.what === what))
      out.push(`mishaps: nothing says what happens when: ${mishaps[what]}`);
  const used = new Set(j.beats.flatMap((b) => b.parts));
  // A thing nobody meets on the way is not in the game for a player.
  for (const p of parts)
    if (p.promised && !/^(?:heart|whole-look|whole-size)$/.test(p.id) && !used.has(p.id))
      out.push(`Nobody meets ${p.id} on the way (parts of a moment)`);
  return out;
}

export const Walk = z.strictObject({
  told: line(40, 1500).describe(
    "The first minutes as you live them, with what you think and where you hesitate",
  ),
  holes: z
    .array(
      z.strictObject({
        at: z.string().max(60).describe("Id of the moment, or between two"),
        what: line(10, 400).describe(
          "What is missing, unclear, dull or unfair",
        ),
        need: line(8, 300).describe("What you would have needed there"),
      }),
    )
    .max(12),
  best: line(8, 300),
});
export type Walk = z.infer<typeof Walk>;
type Ask = (agent: string, data: unknown) => Promise<unknown>;
const issues = (e: z.ZodError) =>
  e.issues.slice(0, 16).map((i) => i.path.join(".") + ": " + i.message);

/**
 * One writes the way, somebody who has only that way goes along it and says
 * where they would be lost, and it is written once more.
 */
export async function plan(o: {
  said: string[];
  customer?: unknown;
  direction: Direction;
  parts: Part[];
  ask: Ask;
  /** Who walks it, one line about a person. */
  walker?: string;
  known?: string[];
}): Promise<{ journey: Journey; walk?: Walk }> {
  const write = (more: object) =>
    until<Journey>(
      (last) =>
        o.ask("journey-designer", {
          task: "Write the whole way of a player through this game, from pressing Play to the reason to come back tomorrow, as if you were living it. Every moment follows from the one before.",
          customer: o.said,
          ...(o.customer ? { whatIsTheirsAndWhatIsOurs: o.customer } : {}),
          direction: o.direction,
          parts: o.parts.map(({ id, kind, what }) => ({ id, kind, what })),
          mishaps,
          ...(o.known?.length ? { known: o.known } : {}),
          mind: [
            "Decide what kind of beginning this game needs: at once in the middle of it, a room where one waits with others, a first minute that teaches by playing, something one watches. Nothing of it is owed. If there is a lobby, it is a place with something to do and a clear way out of it.",
            "What one does in the middle grows out of what one already can: it is combined, turned around, put under pressure. No moment is only there to last longer.",
            "Every moment has an answer to: what do I do now, and how do I know?",
            "Tension rises, breaks and rests. After something big comes a breath.",
            "Failing is a moment as well: one sees what happened and why, and what one does next is better than waiting.",
            "Story is told by what one finds, does and causes. If the game needs none, say so.",
            "The end uses what one has learned, and somebody who wants more knows what for. An endless game has arcs instead of an end.",
            "staged only for what is shown or done to the player. The camera is taken away rarely and shortly.",
            "Several play at once with their own figures: one may be somewhere else when it happens.",
          ],
          ...more,
          ...last,
          schema: z.toJSONSchema(Journey, { io: "input" }),
        }),
      (a) => {
        const parsed = Journey.safeParse(a);
        return parsed.success
          ? {
              findings: holesIn(parsed.data, o.parts),
              value: parsed.data,
            }
          : { findings: issues(parsed.error) };
      },
    );
  const first = await write({});
  // Programs walk it in the running game anyway, and for nothing.
  if (lean()) return { journey: first };
  let walk: Walk;
  try {
    walk = await walkIt(first, o.ask, o.walker);
  } catch (error) {
    if (!(error as Error).message.startsWith("No usable")) throw error;
    return { journey: first };
  }
  if (!walk.holes.length) return { journey: first, walk };
  const journey = await write({
    yourFirstWay: first,
    somebodyWalkedIt: walk,
    now: "Close these holes. Leave what works as it is.",
  });
  return { journey, walk };
}
/** Goes the way as somebody who knows nothing but what the moments show. */
export const walkIt = (
  j: Journey,
  ask: Ask,
  walker = "plays after school with two friends and leaves when nothing happens",
) =>
  until<Walk>(
    (last) =>
      ask("walker", {
        you: `You are a player who ${walker}.`,
        task: "Go through this game in your mind, moment by moment, also the wrong way: you die, you walk off, your friend joins later, you do not understand the first thing. You only know what a moment shows you. Where are you lost, bored, treated unfairly, or left standing?",
        way: { start: j.start, beats: j.beats, mishaps: j.mishaps },
        mind: [
          "A hole is what would really happen to you, not what could be written nicer.",
          "No holes is an answer too.",
        ],
        ...last,
        schema: z.toJSONSchema(Walk, { io: "input" }),
      }),
    (a) => {
      const parsed = Walk.safeParse(a);
      return parsed.success
        ? { findings: [], value: parsed.data }
        : { findings: issues(parsed.error) };
    },
  );

/** The way in few lines, for whoever builds. */
/**
 * Moments nobody has shown yet. That a round is decided and begins again is what
 * makes it a game, so that is not taken on somebody's word: a scenario has to
 * have played up to it.
 */
export function openMoments(
  { beats, round }: Pick<Journey, "beats" | "round">,
  walked: Walked = {},
  has: (scenario: string) => boolean = () => true,
) {
  const closes = [round?.won, round?.lost, round?.again];
  return beats.filter(({ id }) => {
    const w = walked[id];
    if (!w) return true;
    return w.by === "scenario" ? !has(w.what) : closes.includes(id);
  });
}
export const tellJourney = (j: Journey, walked: Walked = {}) => ({
  opening: j.opening,
  story: j.story,
  end: j.end,
  ...(j.round ? { round: j.round } : {}),
  way: j.beats.map(
    (b) =>
      `${b.id}${b.id === j.start ? " (start)" : ""}: ${b.name}. ${b.does} -> ${b.answer} | goes on: ${b.goes.map((g) => `${g.when}: ${g.to}`).join("; ")}${b.staged ? " | staged" : ""} | ${walked[b.id] ? "walked" : "not walked yet"}`,
  ),
  whenItGoesWrong: j.mishaps.map(
    (m) => `${m.what}: ${m.happens}${m.to ? ` Goes on with ${m.to}` : ""}`,
  ),
});
