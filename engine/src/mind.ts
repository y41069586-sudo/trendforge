/**
 * Thinking about a game before anybody plans it. Three things happen here:
 *
 * 1. `makeSense`: the whole meaning of a sentence is written down. Who one is,
 *    what that body does to walking, camera, world and play, what the hands do
 *    and how the world answers. What the customer said and what we concluded
 *    from it stand apart, so nobody later mistakes a guess for a wish.
 * 2. The model reads when and why each part of a game is used and picks what
 *    this game needs, with a reason. Only then it gets the full cards. Nothing
 *    here looks for words, and no game is forced into a kind.
 * 3. `walkThrough`: a player goes through the finished concept minute by minute
 *    and says where there is nothing. What closes such a hole becomes part of
 *    the concept as `ours`, so every later step builds and checks it.
 */
import { experienceWith, recordOf } from "./record.ts";
import { readFileSync } from "node:fs";
import { z } from "zod";
import {
  type GameRecord,
  type Relative,
  type Studied,
  doings,
  lessonsFor,
  parts,
  studied,
} from "./brain.ts";
import { type Concept, type Wish, limits, touches } from "./concept.ts";
import { type Round, shapes } from "./essence.ts";
import { loadLibrary } from "./library.ts";

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
const text = line(20, 600);
export const Card = z.strictObject({
  id: z.string().regex(/^[a-z-]+$/),
  name: line(5, 60),
  why: text,
  when: line(10, 600),
  not_when: text,
  intro: text,
  look: text,
  move: text,
  sound: text,
  use: text,
  ties: text,
  grows: text,
  feels: line(5, 200),
  /** Systems of the library that can carry it, none has to. */
  blocks: z.array(z.string()).max(6),
  /** Words under which reasons of real games were written down. */
  shows: z.array(z.string()).min(1).max(8),
  /** Where it comes from. A real playtest is worth more than any of them. */
  sure: z.enum(["studied", "documentation", "owner", "hypothesis"]),
});
export type Card = z.infer<typeof Card>;
export const design = z
  .strictObject({
    checked: z.iso.date(),
    note: line(80, 1200),
    cards: z.array(Card).min(12),
  })
  .parse(
    JSON.parse(
      readFileSync(new URL("../research/design.json", import.meta.url), "utf8"),
    ),
  );
const ids = design.cards.map((c) => c.id) as [string, ...string[]];
const cardId = z.enum(ids);
/** Short enough to read all of them before choosing. */
export const cardIndex = () =>
  design.cards.map((c) => ({
    id: c.id,
    is: c.name,
    why: c.why,
    when: c.when,
    not: c.not_when,
    ...(recordOf(c.id) ? { record: recordOf(c.id) } : {}),
  }));
export type Need = { card: string; how: string };
/** The whole cards of what was picked, each with what it means in this game. */
export const cardsFor = (needs: Need[]) =>
  needs.flatMap((need) => {
    const card = design.cards.find((c) => c.id === need.card);
    if (!card) return [];
    const { shows: _, sure, ...rest } = card;
    const experience = experienceWith(card.id);
    return [
      {
        ...rest,
        here: need.how,
        ...(sure === "hypothesis" ? { sure } : {}),
        // How it went here counts for more than how it should go.
        ...(experience.length ? { experience } : {}),
      },
    ];
  });

const some = line(12, 400);
export const Sense = z.strictObject({
  fantasy: some.describe(
    "Who one is, what one can do that one cannot do elsewhere and why that is wanted. One breath",
  ),
  said: z
    .array(
      z.strictObject({
        words: line(2, 300).describe("Exact words of the customer"),
        means: some.describe("What they ask for with it, all of it"),
      }),
    )
    .min(1)
    .max(14)
    .describe("Only what the customer really said. It is fixed"),
  expected: z
    .array(
      z.strictObject({
        what: some,
        because: some,
        sure: z.enum(["everybody", "likely", "maybe"]),
      }),
    )
    .min(3)
    .max(10)
    .describe(
      "What nobody said and everybody who reads the sentence takes for granted. Ours, not the customer's",
    ),
  body: z.strictObject({
    size: some.describe(
      "How large one is beside a Roblox figure, a door, a car and a house, and what is large or tiny around one",
    ),
    moves: some.describe(
      "What that does to setting off, walking, turning, stopping and falling, seen and felt",
    ),
    sees: some.describe("Where the camera therefore is and what one sees"),
    world: some.describe(
      "What the surroundings have to be so that this body is fun in them, and how they give way, break, flee or tower",
    ),
    play: some.describe("What this body does by just being there"),
  }),
  hands: z
    .array(
      z.strictObject({
        does: some.describe("What one does"),
        answer: some.describe("What the world does back within a second"),
        again: some.describe("Why one wants to do it again, differently"),
      }),
    )
    .min(2)
    .max(5),
  against: some.describe(
    "What makes it not easy: a danger, a limit, a rival, a clock, one's own greed. Or why there is nothing of that on purpose",
  ),
  mood: some.describe("How it feels, in the first minute and in the tenth"),
  acts: z
    .array(z.enum(doings))
    .min(1)
    .max(4)
    .describe("What players do, the main thing first"),
  parts: z
    .array(z.enum(parts))
    .min(3)
    .max(12)
    .describe("What games with this pull are made of"),
  shapes: z
    .array(
      z.strictObject({
        shape: z.enum(shapes),
        game: some.describe("The whole game in this shape, in two sentences"),
        wins: some.describe("What this shape gives to the fantasy"),
        loses: some.describe("What it costs"),
      }),
    )
    .length(3)
    .describe(
      "Three really different ways to make a game of it, the best one first",
    ),
  needs: z
    .array(
      z.strictObject({
        card: cardId,
        how: some.describe("How it looks in this game, not in general"),
      }),
    )
    .min(3)
    .max(8)
    .describe("What this game lives from, the most important first"),
  leaves: z
    .array(z.strictObject({ card: cardId, because: some }))
    .min(2)
    .max(8)
    .describe("What games often have and this one is better without"),
  open: z
    .array(
      z.strictObject({
        unclear: some,
        took: some.describe("What we assume"),
        because: some,
      }),
    )
    .max(6)
    .describe("Where the sentence can be read in two ways"),
  dull: some.describe(
    "The dead version of this idea: what comes out if the sentence is only fulfilled word by word",
  ),
});
export type Sense = z.infer<typeof Sense>;

type Last = { answer: unknown; findings: string[] };
export function senseRequest(
  wish: Wish,
  o: { found?: unknown; last?: Last } = {},
) {
  return {
    task: o.last
      ? "Correct your answer. Change only what the findings name."
      : "Somebody wishes for a Roblox game. Before anybody plans one, understand the whole wish: not the words, what the person sees when saying them.",
    customer: wish.said,
    ...(wish.named
      ? {
          named: `They name ${wish.named}. Understand why people love it, never write its name.`,
        }
      : {}),
    how: [
      "Read the sentence as one picture. Every word changes the others: an animal that is giant is no animal with a larger number, it is slow to start, sees over roofs, and the street is its floor.",
      "Think in consequences: if one is this, then the ground, the doors, the people and the camera cannot stay as they are. Say each of them.",
      "Think of the hands of somebody twelve years old. What do they try in the first ten seconds, without being told? That has to work and has to be answered.",
      "Think of others: up to thirty people share a server on Roblox. What happens between two who are the same thing, or something else?",
      "said holds only what is written there. Whatever you conclude goes into expected or open, with its reason. A guess that is sold as a wish is the worst mistake here.",
      "parts of games are described in cards. Pick what this fantasy needs and say how it looks here. No card is a must except that somebody has to arrive somewhere. A small wish may need four, a large one eight. More is not better.",
      "leaves is as important: name what people would add by habit and what it would do to this game.",
      "The three shapes differ in what a visit is like, not in the theme. Take the ones in which the fantasy is used most, not the ones that are usual.",
    ],
    cards: cardIndex(),
    ...(o.found ? { found: o.found } : {}),
    ...(o.last ?? {}),
    schema: z.toJSONSchema(Sense, { io: "input" }),
  };
}
const flat = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim();
const twice = (list: string[]) => list.filter((x, i) => list.indexOf(x) !== i);
const spell = (error: z.ZodError) =>
  error.issues.slice(0, 16).map((i) => i.path.join(".") + ": " + i.message);
export function reviewSense(
  answer: unknown,
  wish: Wish,
): { findings: string[]; sense?: Sense } {
  const parsed = Sense.safeParse(answer);
  if (!parsed.success) return { findings: spell(parsed.error) };
  const sense = parsed.data;
  const findings: string[] = [];
  const said = flat(wish.said.join("\n"));
  sense.said.forEach((s, i) => {
    if (!said.includes(flat(s.words)))
      findings.push(
        `said.${i}: "${s.words}" is not what the customer wrote. Quote exactly, or move it to expected`,
      );
  });
  // Every word that carries something is understood, not only the first ones.
  const l = limits(wish);
  const quoted = flat(sense.said.map((s) => s.words).join(" ")).split(" ");
  const lost = [...l.want, ...l.no].filter((w) =>
    w.split("-").some((part) => !quoted.includes(part)),
  );
  if (lost.length)
    findings.push(
      `said: nothing says what these words mean: ${lost.join(", ")}`,
    );
  if (new Set(sense.shapes.map((s) => s.shape)).size < 3)
    findings.push("shapes: three different ones");
  const picked = [...sense.needs, ...sense.leaves].map((n) => n.card);
  if (twice(picked).length)
    findings.push(
      `needs and leaves: ${[...new Set(twice(picked))].join(", ")} more than once. Decide`,
    );
  return { findings, sense };
}

/** How rare something is among the studied games, so common things say little. */
const weigh = (games: Studied[], has: (r: GameRecord) => readonly string[]) => {
  const count = new Map<string, number>();
  for (const g of games)
    for (const x of new Set(has(g.record)))
      count.set(x, (count.get(x) ?? 0) + 1);
  return (x: string) =>
    Math.log((1 + games.length) / (1 + (count.get(x) ?? 0)));
};
/**
 * Studied games that work like this one, whatever they are about. A giant dog
 * is played like a game about storms or monsters, not like one with police dogs.
 */
export function playedAlike(
  sense: Pick<Sense, "acts" | "parts">,
  limit = 8,
  games = studied(),
): Relative[] {
  const act = weigh(games, (r) => r.acts);
  const part = weigh(games, (r) => r.parts);
  const rows = games.map((game) => {
    const { record: r } = game;
    const acts = sense.acts.filter((a) => r.acts.includes(a));
    const same = sense.parts.filter((p) => r.parts.includes(p));
    const sum = (list: readonly string[], by: (x: string) => number) =>
      list.reduce((s, x) => s + by(x), 0);
    const score =
      (acts.includes(sense.acts[0]) ? 2 : 1) * sum(acts, act) +
      // A game that has everything is no relative of everybody.
      (2 * sum(same, part)) / Math.sqrt(4 + r.parts.length);
    return {
      game,
      score: acts.length ? score : 0,
      because: [...acts, ...same].map((x) => "played alike: " + x),
    };
  });
  const kinds = new Map<string, number>();
  return rows
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || b.game.playing - a.game.playing)
    .filter(({ game }) => {
      const n = (kinds.get(game.kind) ?? 0) + 1;
      kinds.set(game.kind, n);
      return n <= Math.ceil(limit / 3);
    })
    .slice(0, limit);
}
/** Lessons of games that work alike, without their names. */
export const lessonsLike = (sense: Sense) => lessonsFor(playedAlike(sense));

/** What everybody who works on the game gets to know about it. */
export function understoodFor(sense: Sense) {
  const { needs, leaves, acts: _, parts: __, ...rest } = sense;
  return {
    understood: {
      use: "The wish thought through. said is what the customer wrote and is fixed. Everything else are our own conclusions: use them, and do better where you know better.",
      ...rest,
      leaves,
    },
    design: {
      use: "What this game lives from and how such things are made well. No list to work through: bend each one to this idea, and leave one out if the game gets better without it.",
      cards: cardsFor(needs),
    },
  };
}

/** The mind of the game for one of the people who build it, only what they need. */
export function mindFor(
  o: { sense?: Sense; needs?: Need[] },
  part: "lead" | "steps" | "map",
) {
  const needs = o.needs ?? o.sense?.needs ?? [];
  if (!needs.length) return {};
  const fields = {
    lead: ["why", "not_when", "use", "ties", "grows", "feels", "blocks"],
    steps: ["intro", "use", "ties", "grows", "feels"],
    map: ["intro", "look", "move", "sound"],
  } as const;
  const { fantasy, body, hands, against, mood } = o.sense ?? {};
  return {
    mind: {
      use: "Why the parts of this game are there and how such things are made well. Knowledge to think with, no list to work through. Whoever sees a better way for this idea takes it and says why.",
      ...(o.sense
        ? part === "map"
          ? { body, mood }
          : { fantasy, body, hands, against, mood }
        : {}),
      cards: cardsFor(needs).map((card) => ({
        id: card.id,
        here: card.here,
        ...Object.fromEntries(fields[part].map((f) => [f, card[f]])),
      })),
    },
  };
}

export const moments = {
  arrive:
    "The first ten seconds: I stand somewhere and nobody told me anything",
  minute: "One minute in",
  three: "Three minutes in, when most have left other games",
  ten: "Ten minutes in: do I still do the same as in minute one?",
  lose: "I lose, fail, fall or a round ends",
  alone: "Nobody else is on the server",
  together: "A friend and a stranger are there too",
  tomorrow: "I come back the next day",
} as const;
type Moment = keyof typeof moments;
const names = Object.keys(moments) as [Moment, ...Moment[]];
export const Walk = z.strictObject({
  moments: z
    .array(
      z.strictObject({
        at: z.enum(names),
        sees: some.describe("What is in front of me and moves"),
        does: some.describe("What my hands do"),
        wants: some.describe("What I want next and why"),
        state: z.enum(["alive", "thin", "empty"]),
      }),
    )
    .length(names.length),
  adds: z
    .array(
      z.strictObject({
        what: line(30, 300).describe(
          "The thing itself: what is there, who does what with it, what happens",
        ),
        at: z.array(z.enum(names)).min(1).max(4),
        card: cardId.optional().describe("If a card is about it"),
        better: some.describe(
          "What the player feels or decides because of it that was not there before",
        ),
        without: some.describe("What a player would say if it were missing"),
        by: z
          .array(z.string().max(40))
          .max(5)
          .describe("Systems of the library that carry it, empty if it is new"),
      }),
    )
    .max(6)
    .describe("Only what makes this game better, the most important first"),
  stays: z
    .array(z.strictObject({ at: z.enum(names), because: some }))
    .max(8)
    .describe(
      "Moments that are thin or empty on purpose, and why that is good",
    ),
  leaves: z
    .array(z.strictObject({ what: some, because: some }))
    .min(2)
    .max(8)
    .describe("What one could add too and should not"),
  needs: z
    .array(z.strictObject({ card: cardId, how: some }))
    .min(3)
    .max(9)
    .describe("What this very game lives from now, with your additions"),
});
export type Walk = z.infer<typeof Walk>;
/** Something the studio added. It can go when the customer says so. */
export type Ours = { what: string; because: string; by: string[] };

export function walkRequest(
  concept: Concept,
  wish: Wish,
  o: { sense?: Sense; last?: Last } = {},
) {
  const { ours: _, ...idea } = concept;
  return {
    task: o.last
      ? "Correct your answer. Change only what the findings name."
      : "You did not invent this game. You have played Roblox for years and have thirty games open in your head. Play this one in your mind, moment by moment, exactly as it is written. Where nothing is written, there is nothing. Then say what is missing so that you would stay, and what must not be added.",
    customer: wish.said,
    concept: idea,
    moments,
    how: [
      "Be exact and not polite. alive means: something happens that I did not start, I have something to do and I want something. thin means one of them is missing.",
      "In minute ten something has to be possible that was not possible in minute one, or somebody else has to have changed my game. Otherwise ten is thin.",
      "An addition grows out of the rule of this game and makes its feeling stronger. If it could stand in any other game word for word, it is a habit and no idea.",
      "One addition that closes three holes is better than three. Rather change what is there than put something beside it.",
      "Counting does not help: a crowd nobody can touch, a level that only adds percent and an event that doubles a number make a game fuller and not better.",
      "What the customer said is fixed. What they ruled out stays out, also in a clever form.",
      "Quiet, darkness, loneliness and slowness can be the point. Then say so in stays and leave the moment alone.",
      "leaves: name the things such games usually have and that would hurt this one.",
      "The customer reads what and better, write them in their language, short and concrete.",
    ],
    ...(o.sense
      ? { understood: { fantasy: o.sense.fantasy, dull: o.sense.dull } }
      : {}),
    cards: cardIndex(),
    systems: Object.fromEntries(
      [...loadLibrary()].map(([id, s]) => [id, s.summary.split(/(?<=\.) /)[0]]),
    ),
    ...(o.last ?? {}),
    schema: z.toJSONSchema(Walk, { io: "input" }),
  };
}
export function reviewWalk(
  answer: unknown,
  concept: Concept,
  wish: Wish,
): { findings: string[]; walk?: Walk } {
  const parsed = Walk.safeParse(answer);
  if (!parsed.success) return { findings: spell(parsed.error) };
  const walk = parsed.data;
  const findings: string[] = [];
  if (new Set(walk.moments.map((m) => m.at)).size < names.length)
    findings.push("moments: every moment once");
  for (const m of walk.moments) {
    if (m.state === "alive") continue;
    if (
      !walk.adds.some((a) => a.at.includes(m.at)) &&
      !walk.stays.some((s) => s.at === m.at)
    )
      findings.push(
        `moments ${m.at}: it is ${m.state} and nothing is done about it. Add something or say in stays why this is good`,
      );
  }
  const library = loadLibrary();
  walk.adds.forEach((a, i) => {
    const wrong = a.by.filter((id) => !library.has(id));
    if (wrong.length)
      findings.push(
        `adds.${i}.by: no such system: ${wrong.join(", ")}. Leave by empty if it is new`,
      );
    for (const no of touches(a.what, wish))
      findings.push(`adds.${i}: the customer ruled that out (${no})`);
    if (a.card && !walk.needs.some((n) => n.card === a.card))
      findings.push(`needs: ${a.card} is missing, adds.${i} uses it`);
  });
  if (twice(walk.needs.map((n) => n.card)).length)
    findings.push("needs: every card once");
  // Alone on a server or with thirty, one of the two is always somebody's game.
  if (
    concept.players.max > 1 &&
    walk.stays.some((s) => s.at === "together") &&
    walk.moments.find((m) => m.at === "together")?.state === "empty"
  )
    findings.push(
      "stays together: a game for several in which others mean nothing is no choice, it is a hole",
    );
  return { findings, walk };
}
/** The concept with what the studio added, told apart from every wish. */
export const withOurs = (concept: Concept, walk: Walk): Concept => ({
  ...concept,
  ...(walk.adds.length
    ? {
        ours: walk.adds.map(({ what, better, by }) => ({
          what,
          because: better,
          by,
        })),
      }
    : {}),
});

type Until = <T>(
  ask: (last?: Last) => Promise<unknown>,
  check: (answer: unknown) => { findings: string[] } & T,
) => Promise<{ findings: string[] } & T>;
/** Reads a wish. Whoever cannot answer usefully leaves the wish as it is. */
export async function makeSense(
  wish: Wish,
  ask: (data: unknown) => Promise<unknown>,
  found?: unknown,
  tries = 4,
): Promise<{ sense?: Sense; refused: string[][] }> {
  const refused: string[][] = [];
  let last: Last | undefined;
  for (let i = 0; i < tries; i++) {
    const answer = await ask(senseRequest(wish, { found, last }));
    const { sense, findings } = reviewSense(answer, wish);
    if (sense && !findings.length) return { sense, refused };
    refused.push(findings);
    last = { answer, findings: findings.slice(0, 16) };
  }
  return { refused };
}
export async function walkThrough(o: {
  concept: Concept;
  said: string[];
  sense?: Sense;
  ask: (data: unknown) => Promise<unknown>;
  until: Until;
}): Promise<{ concept: Concept; walk: Walk }> {
  const wish = { said: o.said };
  const { walk } = await o.until<{ walk?: Walk }>(
    (last) => o.ask(walkRequest(o.concept, wish, { sense: o.sense, last })),
    (answer) => reviewWalk(answer, o.concept, wish),
  );
  return { concept: withOurs(o.concept, walk!), walk: walk! };
}
/** Three journeys on rails are one idea told three times. */
export function sameShape(rounds: (Round | undefined)[]) {
  const all = rounds.flatMap((r) => (r ? [r.shape] : []));
  return all.length > 2 && new Set(all).size < 2
    ? [
        `round.shape: all of them are "${all[0]}". At least two shapes, or the customer has no choice`,
      ]
    : [];
}
