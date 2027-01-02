/**
 * The bench: whoever directs a game works on it in small steps, with hands and
 * eyes. It puts something down, looks at it from any place, measures, plays a
 * step, compares with before and sends back what does not belong. The engine does
 * each step, answers with pictures and numbers and says what would work instead
 * when something does not. Knows no genre and no single game.
 */
import { execFile } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import { z } from "zod";
import { paint } from "./paint.ts";
import type { About } from "./playbook.ts";
import { craftFor } from "./techniques.ts";
import { verdictsFor } from "./bar.ts";
import { slugify, writeProject } from "./build.ts";
import { outline, look as readParts } from "./changes.ts";
import { applyEdits, At, Edit, spell, valueAt } from "./edits.ts";
import type { Critique } from "./eyes.ts";
import {
  judged,
  lessonOf,
  playFun,
  reportOf,
  rowOf,
  tellFelt,
  verdictOf,
  type Played,
} from "./fun.ts";
import { rojoGate } from "./gates.ts";
import { runsOf } from "./moments.ts";
import { type Bet, held } from "./bets.ts";
import { type Lesson, lessonsFor, Said } from "./lessons.ts";
import type { GameSpec } from "./spec.ts";

const words = (min: number, max: number) => z.string().trim().min(min).max(max);
export const Where = z.union([
  words(1, 120),
  z.tuple([z.number(), z.number(), z.number()]),
]);
export type Where = z.infer<typeof Where>;
const Tool = z.discriminatedUnion("do", [
  z.strictObject({
    do: z.literal("edit"),
    edits: z.array(Edit).min(1).max(12),
  }),
  z.strictObject({ do: z.literal("undo") }),
  z.strictObject({
    do: z.literal("look"),
    name: z
      .string()
      .regex(/^[a-z][a-z0-9-]{1,30}$/)
      .describe(
        "Short name. The same look is taken again after every change, so before and after can be compared",
      ),
    from: Where.describe("Where the eyes are"),
    at: Where.describe("What they look at"),
    phone: z.boolean().default(false),
  }),
  z.strictObject({ do: z.literal("measure"), a: Where, b: Where.optional() }),
  z.strictObject({
    do: z.literal("play"),
    what: words(1, 120).describe(
      "Name of a scenario, or a spot where something is done",
    ),
  }),
  z
    .strictObject({ do: z.literal("test") })
    .describe(
      "Lets a careful, an ordinary and a careless player play the game as it is now, some minutes each. Brings numbers and the story of their minutes",
    ),
  z
    .strictObject({
      do: z.literal("try"),
      question: words(10, 300).describe(
        "What you want to know, for example: is it more exciting when he comes sooner but can be sent away",
      ),
      versions: z
        .array(
          z.strictObject({
            name: words(2, 50),
            edits: z.array(Edit).min(1).max(12),
          }),
        )
        .min(1)
        .max(3)
        .describe("Different ways to do it, not one way with other numbers"),
    })
    .describe(
      "Builds up to three versions beside the game, lets the same players play all of them and lays the numbers side by side. Nothing is kept: take the winner over with edit in the next round",
    ),
  z.strictObject({
    do: z.literal("compare"),
    look: words(2, 40),
    round: z.int().min(0).describe("The round it is compared with"),
  }),
  z.strictObject({ do: z.literal("read"), at: z.array(At).min(1).max(6) }),
  z.strictObject({
    do: z.literal("return"),
    to: z
      .enum(["thing", "map", "screen", "play"])
      .describe(
        "Who has to do it again: thing the sculptor, map the level builder, screen and play the one who changes windows, texts and values",
      ),
    thing: words(1, 60).optional().describe("Name of the model, for thing"),
    seen: words(10, 300),
    why: words(10, 300).describe("Why this does not belong into this game"),
    change: words(10, 400),
  }),
]);
export type Tool = z.infer<typeof Tool>;
export const Turn = z.strictObject({
  saw: words(20, 900).describe(
    "What you see in the last pictures and numbers, honestly, the worst first. In the first round: what you want to find out",
  ),
  because: words(20, 600).describe(
    "What you do about it and why this helps the feeling of the game",
  ),
  steps: z
    .array(Tool)
    .max(8)
    .describe("Small steps, done in this order. Empty only with done"),
  done: z
    .boolean()
    .default(false)
    .describe("Only when you looked after the last change and nothing hurts"),
  lesson: Said.optional(),
});
export type Turn = z.infer<typeof Turn>;

export type Box = { low: number[]; high: number[] };
export type Things = Record<
  string,
  Box & {
    things: (Box & { i: number; name: string })[];
    spots: Record<string, number[]>;
  }
>;
export type Seen = {
  name: string;
  shows: string;
  file: string;
  /** Mean light from 0 to 100, and how much of the picture is nearly black or white. */
  light?: number;
  black?: number;
  white?: number;
};
export type Result = {
  round: number;
  facts: string[];
  refused: string[];
  pictures: Seen[];
};
export type Entry = Result & {
  saw: string;
  because: string;
  changed: string[];
  returned: string[];
};
type Look = Extract<Tool, { do: "look" }>;
type Finding = Critique["findings"][number];
export type Moment = { name: string; shows: string; moment: string };
/** What the engine does for the director. Tests bring their own. */
export type Hands = {
  /** What of a change will not last, for example in an approved core. */
  held?: (next: GameSpec, now: GameSpec) => string[];
  build: (
    spec: GameSpec,
    round: number,
    /** A version beside the game, kept under a name of its own. */
    beside?: string,
  ) => Promise<{ findings: string[]; place: string; things: Things }>;
  shoot: (
    place: string,
    spec: GameSpec,
    moments: Moment[],
    round: number,
  ) => Promise<Seen[]>;
  /** Players of three tempers play it, see fun.ts. */
  feel?: (place: string, spec: GameSpec) => Promise<Played>;
  /** Gives work back to whoever made it. */
  mend?: (
    spec: GameSpec,
    findings: Finding[],
    /** Every change made so far. */
    edits: Edit[][],
  ) => Promise<{ spec: GameSpec; open: string[] }>;
};

/** Letters two words have in different places, for "did you mean". */
function far(a: string, b: string): number {
  const [s, t] = [a.toLowerCase(), b.toLowerCase()];
  let row = Array.from({ length: t.length + 1 }, (_, i) => i);
  for (let i = 1; i <= s.length; i++) {
    const next = [i];
    for (let j = 1; j <= t.length; j++)
      next[j] = Math.min(
        row[j] + 1,
        next[j - 1] + 1,
        row[j - 1] + (s[i - 1] === t[j - 1] ? 0 : 1),
      );
    row = next;
  }
  return row[t.length] - (t.toLowerCase().includes(s) ? s.length : 0);
}
const nearest = (word: string, list: string[], n = 4) =>
  [...new Set(list)].sort((a, b) => far(word, a) - far(word, b)).slice(0, n);
const round1 = (n: number) => Math.round(n * 10) / 10;
const middle = (b: Box) => b.low.map((v, k) => (v + b.high[k]) / 2);

export type Found = { label: string; at: number[]; box?: Box; area?: string };
/** "Hall", "Hall/Desk", "Hall/Desk#2", a spot as "Hall/Door", or three numbers. */
export function find(where: Where, all: Things): Found {
  if (Array.isArray(where))
    return { label: `[${where.map(round1).join(", ")}]`, at: where };
  const [area, rest] = where.split("/", 2);
  const room = all[area];
  if (!room) {
    // A thing alone is enough when it stands in one area only.
    const homes = Object.keys(all).filter(
      (id) =>
        all[id].spots[area] ||
        all[id].things.some((t) => t.name === area.split("#")[0]),
    );
    if (homes.length === 1 && !rest) return find(`${homes[0]}/${area}`, all);
    if (homes.length)
      throw Error(
        `${where} stands in ${homes.join(" and ")}, write ${homes[0]}/${area}`,
      );
    throw Error(
      `there is no ${area}. Close to it: ${nearest(area, [
        ...Object.keys(all),
        ...Object.values(all).flatMap((r) => r.things.map((t) => t.name)),
      ]).join(", ")}`,
    );
  }
  if (!rest) {
    const at = middle(room);
    return {
      label: area,
      at: [at[0], room.high[1] + 5, at[2]],
      box: { low: room.low, high: room.high },
      area,
    };
  }
  if (room.spots[rest]) return { label: where, at: room.spots[rest], area };
  const [name, n = "1"] = rest.split("#");
  const same = room.things.filter((t) => t.name === name);
  const thing = same[Number(n) - 1];
  if (!thing)
    throw Error(
      same.length
        ? `${area} has only ${same.length} of ${name}`
        : `${area} has no ${name}. It has ${nearest(name, [...room.things.map((t) => t.name), ...Object.keys(room.spots)], 6).join(", ")}`,
    );
  return { label: where, at: middle(thing), box: thing, area };
}
const gapOf = (a: Box, b: Box, k: number) =>
  Math.max(a.low[k] - b.high[k], b.low[k] - a.high[k]);
export function measure(a: Found, b: Found | undefined, all: Things): string {
  if (!b) {
    if (!a.box) return `${a.label} is a place, not a thing. Give a second one.`;
    const size = a.box.high.map((v, k) => round1(v - a.box!.low[k]));
    const room = all[a.area!];
    const lift = round1(a.box.low[1] - room.high[1]);
    const near = room.things
      .filter((t) => (t as Box) !== a.box)
      .map((t) => ({
        name: t.name,
        gap: Math.hypot(
          ...[0, 1, 2].map((k) => Math.max(0, gapOf(a.box!, t, k))),
        ),
      }))
      .sort((x, y) => x.gap - y.gap)[0];
    return `${a.label}: ${size[0]} wide, ${size[1]} high, ${size[2]} deep. A player is 5 high. ${
      Math.abs(lift) < 0.15
        ? "It stands on the ground"
        : lift > 0
          ? `Its lowest point is ${lift} above the ground`
          : `It goes ${-lift} into the ground`
    }. ${near ? `Next to it: ${near.name}, ${round1(near.gap)} away.` : "Nothing else stands here."}`;
  }
  const flat = Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]);
  const parts = [
    `${a.label} to ${b.label}: ${round1(flat)} studs from middle to middle, ${round1(flat / 16)} seconds on foot`,
    `${b.label} is ${round1(Math.abs(b.at[1] - a.at[1]))} ${b.at[1] >= a.at[1] ? "higher" : "lower"}`,
  ];
  if (a.box && b.box) {
    const gaps = [0, 1, 2].map((k) => gapOf(a.box!, b.box!, k));
    parts.push(
      gaps.every((g) => g < 0)
        ? `they stand ${round1(-Math.max(...gaps))} inside each other`
        : `${round1(Math.hypot(...gaps.map((g) => Math.max(0, g))))} of air between them`,
    );
  }
  return parts.join(", ") + ".";
}

const flat = (b: Box) => b.high[1] - b.low[1] < 0.4;
const inside = (a: Box, b: Box) =>
  Math.min(...[0, 1, 2].map((k) => -gapOf(a, b, k)));
/** The next free place for a thing in its room, going around where it stands. */
export function free(t: Box, room: Things[string]): number[] | undefined {
  const others = room.things.filter((o) => (o as Box) !== t && !flat(o));
  for (let far = 1; far <= 40; far += 1)
    for (let i = 0; i < 16; i++) {
      const [dx, dz] = [
        Math.cos((i * Math.PI) / 8) * far,
        Math.sin((i * Math.PI) / 8) * far,
      ];
      const moved = {
        low: [t.low[0] + dx, t.low[1], t.low[2] + dz],
        high: [t.high[0] + dx, t.high[1], t.high[2] + dz],
      };
      if (
        moved.low[0] < room.low[0] ||
        moved.high[0] > room.high[0] ||
        moved.low[2] < room.low[2] ||
        moved.high[2] > room.high[2]
      )
        continue;
      if (others.every((o) => inside(moved, o) < 0.1)) return [dx, dz];
    }
}
/** What stands inside of something else now and did not before, with a way out. */
export function crowded(now: Things, before: Things): string[] {
  const out: string[] = [];
  const key = (t: Box & { name: string }) =>
    t.name + [...t.low, ...t.high].map(Math.round).join();
  for (const [area, room] of Object.entries(now)) {
    const old = new Set(before[area]?.things.map(key));
    for (const t of room.things) {
      if (old.has(key(t)) || flat(t)) continue;
      const hit = room.things.find(
        (o) => o !== t && !flat(o) && inside(t, o) > 0.6,
      );
      if (!hit) continue;
      const way = free(t, room);
      const m = middle(room);
      const at = middle(t);
      out.push(
        `${area}: ${t.name} stands ${round1(inside(t, hit))} inside ${hit.name}. ${
          way
            ? `Free would be about at [${round1(at[0] + way[0] - m[0])}, ${round1(at[2] + way[1] - m[2])}] of ${area}.`
            : `${area} has no room left for it, take something out or make it smaller.`
        } If one belongs into the other, leave it.`,
      );
    }
  }
  return out;
}
/** Says at which step an address breaks and which names are there. */
export function instead(spec: GameSpec, at: At): string | undefined {
  for (let n = 1; n <= at.length; n++) {
    if (valueAt(spec, at.slice(0, n)) !== undefined) continue;
    const above = n > 1 ? valueAt(spec, at.slice(0, n - 1)) : spec;
    if (!above || typeof above !== "object")
      return `${spell(at.slice(0, n - 1))} has nothing below it`;
    const names = Array.isArray(above)
      ? above.map((row, i) => {
          const r = (row ?? {}) as Record<string, unknown>;
          const name = r.id ?? r.name ?? r.key;
          return name ? String(name) : `${i}${r.model ? ` (${r.model})` : ""}`;
        })
      : Object.keys(above);
    return `${n > 1 ? spell(at.slice(0, n - 1)) : "the game"} has no ${at[n - 1]}, but ${nearest(String(at[n - 1]), names, 8).join(", ")}`;
  }
}

const rules = [
  "You direct this game from the first sentence to the end. You decide what is good: idea, feeling, look, story. The engine knows what is true: sizes, rules, what stands there, what runs. About facts the engine is right, about taste the style sheet is.",
  "Small steps. Put one thing or one group down, look at it, change it, then the next. Never rebuild everything in one answer.",
  "Go from large to small: outline, large shapes, light, then things, then details. Details never save a bad shape.",
  "Look the way a player does: eyes 5 studs above the ground, from where one really comes. Take the phone too, half of all players see that.",
  "saw is honest. Name what is ugly, empty, unclear, too dark or does not fit, and where. A picture that is only all right is not finished.",
  "Measure before you argue about sizes. Handles sit at 3 studs, tables are 3 high, doors 8, a player is 5.",
  "Every look needs one clear goal, calm around it, something near and something far away.",
  "What does not belong into this game goes back with return: a badly made thing, a map without an idea. Never replace it silently with something simpler.",
  "Pictures do not say whether it is fun. played does: three people of different temper played it. Read their minutes like a story and ask at every line what they felt and what they could decide. Danger has to be seen coming, the right answer has to save, playing well has to bring more, and there have to be two or three things to choose from. After every change of a rule or a number do test.",
  "Lay the minutes beside the promise in idea: what somebody who practised does better, the special thing, the moment one would film. Find the line where each of them happens. What the minutes do not hold is not in the game, however good it reads in the rules. Bring it into the first two minutes and test again.",
  "You need not know in advance what plays better. When there are two ways, build both with try and let them be played. Numbers show what cannot be fun, for example that caring brings nothing. Whether it is exciting, funny or touching you have to argue yourself, with a moment out of the story.",
  "found holds what helped in other games, measured the same way. Use what fits the situation, leave the rest. When a test came out better, answer with lesson in the next round, in words that help a game of any other kind.",
  "When the engine refuses, read why and take what it offers, or find a better way.",
  "Never add what the customer did not ask for and the idea does not need. No animals, figures, sales or texts of your own.",
  "The pictures are previews. Avatars and letters look different in Roblox.",
  "done only after you looked again and would show it to the customer.",
];
export type Desk = {
  ask: (data: unknown) => Promise<unknown>;
  hands: Hands;
  dir: string;
  said: string[];
  /** The idea of the game, its research and answers, in the words of the design. */
  idea: unknown;
  /** What players do, for the pages of the playbook. */
  does?: About;
  sheet?: unknown;
  /** What has to be better, when somebody else looked before. */
  wanted?: string[];
  /** What somebody met who only stood there, and what a second visit brought. */
  life?: string;
  /** What it was like to play it, before anybody touched it. */
  played?: Played;
  /** What the blueprint bet on, every test is laid beside it. */
  bets?: readonly Bet[];
  rounds?: number;
  start?: Look[];
};
export const maxRounds = 8;
const places = (all: Things) =>
  Object.fromEntries(
    Object.entries(all).map(([id, r]) => {
      const counts = new Map<string, number>();
      for (const t of r.things)
        counts.set(t.name, (counts.get(t.name) ?? 0) + 1);
      return [
        id,
        {
          middle: middle(r).map(round1),
          size: [0, 2].map((k) => round1(r.high[k] - r.low[k])),
          things: [...counts]
            .map(([n, c]) => (c > 1 ? `${n} x${c}` : n))
            .join(", "),
          spots: Object.keys(r.spots).join(", "),
        },
      ];
    }),
  );

/** Works on a game until the director is content or the rounds are over. */
export async function workbench(o: Desk, start: GameSpec) {
  const { dir } = o;
  const { feel } = o.hands;
  const hands: Hands = {
    ...o.hands,
    ...(feel ? { feel: async (...at) => held(await feel(...at), o.bets) } : {}),
  };
  mkdirSync(dir, { recursive: true });
  const rounds = o.rounds ?? maxRounds;
  const diary: Entry[] = [];
  const looks = new Map<string, Look>((o.start ?? []).map((l) => [l.name, l]));
  const album = new Map<string, Seen>();
  let spec = start;
  let edits: Edit[][] = [];
  const past: { spec: GameSpec; edits: Edit[][] }[] = [];
  let { place, things, findings } = await hands.build(spec, 0);
  if (findings.length)
    throw Error("The game does not build: " + findings.slice(0, 3).join("; "));
  let last:
    | (Result & { read?: unknown; played?: unknown; tried?: unknown })
    | undefined;
  // A game that comes back for changes was not played by them yet.
  let felt = o.played ?? (await hands.feel?.(place, spec));
  // Rules or numbers changed and nobody has played it since.
  let unplayed = false;
  // The last two times it was played, so a lesson has numbers of its own.
  let gone = felt;
  const lessons: Lesson[] = [];
  let done = false;
  const eye = (l: Look, all: Things): Moment => {
    const [from, to] = [find(l.from, all), find(l.at, all)];
    // A place hangs at the height of a hand. Whoever stands there looks from above it.
    const [x, y, z] = from.at;
    const exact = Array.isArray(l.from) || !!from.box;
    // The last number says that somebody stands there and may step aside.
    const spot = [
      ...(exact ? from.at : [x, y + 2, z]),
      ...to.at,
      ...(exact ? [] : [1]),
    ]
      .map(round1)
      .join("_");
    return {
      name: l.name,
      shows: `${from.label} looking at ${to.label}${l.phone ? ", on a phone" : ""}`,
      moment: `${l.phone ? "phone:" : ""}eye:${spot}`,
    };
  };
  const photograph = async (moments: Moment[], round: number) => {
    const seen = moments.length
      ? await hands.shoot(place, spec, moments, round)
      : [];
    for (const s of seen) album.set(`${round}/${s.name}`, s);
    return seen;
  };
  if (looks.size)
    last = {
      round: 0,
      facts: [],
      refused: [],
      pictures: await photograph(
        [...looks.values()].map((l) => eye(l, things)),
        0,
      ),
    };
  for (let round = 1; round <= rounds && !done; round++) {
    let answer: unknown;
    let turn: Turn | undefined;
    let wrong: string[] = [];
    for (let i = 0; i < 4 && !turn; i++) {
      answer = await o.ask({
        task: wrong.length
          ? "Correct your answer. findings say what is wrong with it."
          : `Round ${round} of at most ${rounds}. Work on the game with small steps.`,
        rules,
        ...craftFor("critic", o.said, o.does),
        learned: verdictsFor("critic", [...o.said, o.idea].join(" ")),
        idea: o.idea,
        ...(o.sheet ? { sheet: o.sheet } : {}),
        ...(o.wanted?.length ? { wanted: o.wanted } : {}),
        // Everything once, later only what may have moved.
        ...(round === 1
          ? {
              game: outline(spec),
              ...(felt ? { played: reportOf(felt) } : {}),
              ...(o.life ? { life: o.life } : {}),
              found: lessonsFor(felt?.weak.map((w) => w.what) ?? []),
            }
          : {}),
        places: places(things),
        scenarios: spec.scenarios?.map((s) => s.name),
        diary: diary.map(({ round: n, saw, because, changed }) => ({
          round: n,
          saw,
          because,
          changed,
        })),
        ...(last
          ? {
              facts: last.facts,
              refused: last.refused,
              ...(last.read ? { read: last.read } : {}),
              ...(last.played ? { played: last.played } : {}),
              ...(last.tried ? { tried: last.tried } : {}),
              pictures: last.pictures,
            }
          : {}),
        ...(wrong.length ? { answer, findings: wrong } : {}),
        schema: z.toJSONSchema(Turn, { io: "input" }),
      });
      const parsed = Turn.safeParse(answer);
      wrong = parsed.success
        ? [
            ...(parsed.data.steps.length || parsed.data.done
              ? []
              : ["steps are empty, but nothing is done"]),
            ...(parsed.data.done &&
            parsed.data.steps.some((s) => s.do === "edit" || s.do === "return")
              ? ["Look at the change first, done comes in a later round"]
              : []),
            ...(parsed.data.done && !diary.some((d) => d.pictures.length)
              ? ["Nobody has looked at the game yet, take a look first"]
              : []),
            ...(parsed.data.done && unplayed && hands.feel
              ? [
                  "Rules or numbers changed and nobody has played it since, do test first",
                ]
              : []),
          ]
        : parsed.error.issues
            .slice(0, 12)
            .map((x) => x.path.join(".") + ": " + x.message);
      if (!wrong.length) turn = parsed.data;
    }
    if (!turn) throw Error("No usable answer: " + wrong.slice(0, 3).join("; "));
    const facts: string[] = [];
    const refused: string[] = [];
    const changed: string[] = [];
    const returned: string[] = [];
    const extra: Moment[] = [];
    const fresh = new Set<string>();
    const wants: Extract<Tool, { do: "compare" }>[] = [];
    let read: unknown;
    let story: unknown;
    let tried: unknown;
    if (turn.lesson) {
      // It speaks about the last test, before anything of this round happens.
      const lesson =
        gone && felt && gone !== felt
          ? lessonOf(turn.lesson, gone, felt)
          : "lesson: it needs two tests, one before the change and one after it";
      if (typeof lesson === "string") refused.push(lesson);
      else {
        lessons.push(lesson);
        writeFileSync(
          join(dir, "lessons.json"),
          JSON.stringify(lessons, null, 1),
        );
        facts.push("The lesson is written down with its numbers");
      }
    }
    const before = { spec, things, edits };
    const adopt = async (next: GameSpec) => {
      const trial = await hands.build(next, round);
      if (trial.findings.length) return trial.findings;
      facts.push(...crowded(trial.things, things));
      ({ place, things } = trial);
      spec = next;
      return [];
    };
    const back: Finding[] = [];
    for (const [i, step] of turn.steps.entries()) {
      const no = (why: string) =>
        refused.push(`steps.${i} ${step.do}: ${why}`.slice(0, 900));
      try {
        if (step.do === "edit") {
          let next: GameSpec;
          try {
            next = applyEdits(spec, step.edits).spec;
          } catch (error) {
            const ways = step.edits
              .map((e) =>
                e.set === undefined && e.add === undefined
                  ? instead(spec, e.at)
                  : e.at.length > 1
                    ? instead(spec, e.at.slice(0, -1) as At)
                    : undefined,
              )
              .filter(Boolean);
            no(
              (error as Error).message +
                (ways.length ? ". Instead: " + ways.join("; ") : ""),
            );
            continue;
          }
          const held = hands.held?.(next, spec) ?? [];
          if (held.length) {
            no(held.slice(0, 4).join("; "));
            continue;
          }
          const problems = await adopt(next);
          if (problems.length) no(problems.slice(0, 6).join("; "));
          else {
            past.push({ spec: before.spec, edits });
            edits = [...edits, step.edits];
            changed.push(...step.edits.map((e) => e.what));
            unplayed ||= step.edits.some((e) => e.at[0] !== "world");
          }
        } else if (step.do === "undo") {
          const old = past.pop();
          if (!old) no("nothing was changed yet");
          else {
            await adopt(old.spec);
            edits = old.edits;
            changed.push("Took the last change back");
          }
        } else if (step.do === "look") {
          eye(step, things);
          looks.set(step.name, step);
          fresh.add(step.name);
        } else if (step.do === "measure") {
          facts.push(
            measure(
              find(step.a, things),
              step.b === undefined ? undefined : find(step.b, things),
              things,
            ),
          );
        } else if (step.do === "play") {
          const n = (spec.scenarios ?? []).findIndex(
            (s) => s.name === step.what,
          );
          const spots = Object.values(things).flatMap((r) =>
            Object.keys(r.spots),
          );
          const spot = step.what.split("/").at(-1)!;
          if (n >= 0)
            for (const t of [4, 18])
              extra.push({
                name: `play-${n + 1}-${t}`,
                shows: `${step.what}, ${t / 10} seconds after the last action`,
                moment: `act:${n + 1}@${t}`,
              });
          else if (spots.includes(spot))
            extra.push({
              name: "play-" + slugify(spot),
              shows: `Somebody stands at ${spot} with its button`,
              moment: "touch:" + spot,
            });
          else
            no(
              `there is nothing to play called ${step.what}. There are ${nearest(step.what, [...(spec.scenarios ?? []).map((s) => s.name), ...spots], 6).join(", ")}`,
            );
        } else if (step.do === "test") {
          if (!hands.feel) no("nobody can play it here");
          else {
            const now = await hands.feel(place, spec);
            if (felt)
              facts.push(
                `Played before: ${tellFelt(felt.felt)}. Now: ${tellFelt(now.felt)}. ${verdictOf(felt, now)}`,
              );
            gone = felt;
            felt = now;
            unplayed = false;
            story = reportOf(now);
          }
        } else if (step.do === "try") {
          if (!hands.feel) {
            no("nobody can play it here");
            continue;
          }
          felt ??= await hands.feel(place, spec);
          const rows: unknown[] = [
            { name: "as it is now", ...rowOf(felt), kept: true },
          ];
          for (const [k, version] of step.versions.entries()) {
            const row = (say: string[]) =>
              rows.push({ name: version.name, broken: say.slice(0, 5) });
            try {
              const next = applyEdits(spec, version.edits).spec;
              const held = hands.held?.(next, spec) ?? [];
              if (held.length) {
                row(held);
                continue;
              }
              const trial = await hands.build(next, round, `try-${k + 1}`);
              if (trial.findings.length) {
                row(trial.findings);
                continue;
              }
              const now = await hands.feel(trial.place, next);
              rows.push({
                name: version.name,
                ...rowOf(now),
                against: verdictOf(felt, now),
                story: reportOf(now).careful.slice(0, 40),
              });
            } catch (error) {
              row([(error as Error).message.slice(0, 500)]);
            }
          }
          tried = { question: step.question, versions: rows };
          facts.push(
            `Tried ${step.versions.length} versions for "${step.question}". Nothing of it is in the game yet`,
          );
        } else if (step.do === "read") {
          ({ read } = readParts(spec, {
            kind: "look",
            at: step.at,
            search: [],
          }));
        } else if (step.do === "compare") {
          if (!looks.has(step.look))
            no(
              `there is no look ${step.look}, only ${[...looks.keys()].join(", ") || "none yet"}`,
            );
          else wants.push(step);
        } else {
          if (!hands.mend) {
            no("nobody can take it back here, change it yourself with edit");
            continue;
          }
          const names = Object.keys(spec.world?.site?.models ?? {});
          if (step.to === "thing" && !names.includes(step.thing ?? "")) {
            no(
              `thing needs the name of a model: ${nearest(step.thing ?? "", names, 6).join(", ")}`,
            );
            continue;
          }
          back.push({
            picture: last?.pictures[0]?.name ?? "",
            seen: step.seen,
            why: step.why,
            change: step.change,
            weight: "must",
            part: step.to,
            ...(step.thing ? { thing: step.thing } : {}),
          } as Finding);
          returned.push(`${step.thing ?? step.to}: ${step.change}`);
        }
      } catch (error) {
        no((error as Error).message);
      }
    }
    if (back.length) {
      const next = await hands.mend!(spec, back, edits);
      const problems = await adopt(next.spec);
      if (problems.length) refused.push(...problems.slice(0, 4));
      refused.push(...next.open);
    }
    // After a change every known look is taken again, or nobody knows what it did.
    const moved = spec !== before.spec;
    const moments = [...looks.values()]
      .filter((l) => moved || fresh.has(l.name) || !last)
      .slice(-5)
      .flatMap((l) => {
        try {
          return [eye(l, things)];
        } catch (error) {
          refused.push(`look ${l.name}: ${(error as Error).message}`);
          looks.delete(l.name);
          return [];
        }
      });
    const pictures = await photograph([...moments, ...extra], round);
    for (const p of pictures) {
      const old = [...album.entries()]
        .filter(([k]) => k.endsWith("/" + p.name) && !k.startsWith(round + "/"))
        .at(-1)?.[1];
      if (
        old?.light !== undefined &&
        p.light !== undefined &&
        Math.abs(old.light - p.light) >= 2
      )
        facts.push(
          `${p.name} is ${p.light > old.light ? "brighter" : "darker"} than before: ${p.light} of 100 instead of ${old.light}`,
        );
    }
    for (const w of wants) {
      const [now, then] = [
        [...album.entries()].filter(([k]) => k.endsWith("/" + w.look)).at(-1),
        album.get(`${w.round}/${w.look}`),
      ];
      if (!now || !then) {
        refused.push(
          `compare: ${w.look} has no picture from round ${w.round}, only from ${[
            ...album.keys(),
          ]
            .filter((k) => k.endsWith("/" + w.look))
            .map((k) => k.split("/")[0])
            .join(", ")}`,
        );
        continue;
      }
      const file = join(dir, `compare-${w.look}-${w.round}-${round}.png`);
      await beside(then.file, now[1].file, file);
      pictures.push({
        name: `compare-${w.look}`,
        shows: `Left round ${w.round}, right now`,
        file,
      });
    }
    last = {
      round,
      facts,
      refused,
      pictures,
      ...(read ? { read } : {}),
      ...(story ? { played: story } : {}),
      ...(tried ? { tried } : {}),
    };
    diary.push({
      round,
      saw: turn.saw,
      because: turn.because,
      changed,
      returned,
      facts,
      refused,
      pictures,
    });
    writeFileSync(join(dir, "diary.json"), JSON.stringify(diary, null, 1));
    writeFileSync(join(dir, "diary.md"), tellDiary(diary));
    done = turn.done;
  }
  return { spec, edits, diary, done, felt, lessons };
}
export async function beside(left: string, right: string, file: string) {
  const { width: w = 900, height: h = 506 } = await sharp(left).metadata();
  const fit = async (f: string) =>
    sharp(f).resize(w, h, { fit: "cover" }).toBuffer();
  await sharp({
    create: { width: w * 2 + 8, height: h, channels: 3, background: "#fff" },
  })
    .composite([
      { input: await fit(left), left: 0, top: 0 },
      { input: await fit(right), left: w + 8, top: 0 },
    ])
    .png()
    .toFile(file);
}
async function threeAtOnce(jobs: (() => Promise<void>)[]) {
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) await job();
    }),
  );
}
/** Mean light of a picture, and how much of it is nearly black or white. */
export async function brightness(file: string) {
  const { data } = await sharp(file)
    .resize(96, 54, { fit: "fill" })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const share = (yes: (v: number) => boolean) =>
    Math.round((data.filter(yes).length / data.length) * 100);
  return {
    light: Math.round(
      (data.reduce((n, v) => n + v, 0) / data.length / 255) * 100,
    ),
    black: share((v) => v < 16),
    white: share((v) => v > 244),
  };
}
/** The diary for people: what was seen, and what was changed because of it. */
export function tellDiary(diary: Entry[]): string {
  return [
    "# Bautagebuch",
    "",
    ...diary.flatMap((d) => [
      `## Runde ${d.round}`,
      "",
      `**Gesehen:** ${d.saw}`,
      "",
      `**Deshalb:** ${d.because}`,
      "",
      ...(d.changed.length
        ? [`**Geändert:** ${d.changed.join("; ")}`, ""]
        : []),
      ...(d.returned.length
        ? [`**Zurückgegeben:** ${d.returned.join("; ")}`, ""]
        : []),
      ...(d.refused.length
        ? [`**Ging nicht:** ${d.refused.join(" ")}`, ""]
        : []),
      ...(d.facts.length ? [`**Gemessen:** ${d.facts.join(" ")}`, ""] : []),
      ...d.pictures.map(
        (p) =>
          `- \`${p.file.split("/").slice(-2).join("/")}\` ${p.shows}${p.light === undefined ? "" : ` (Helligkeit ${p.light} von 100)`}`,
      ),
      "",
    ]),
  ].join("\n");
}

const root = fileURLToPath(new URL("..", import.meta.url));
const run = promisify(execFile);
/** The real hands: builds the game, runs it and takes the pictures. */
export function handsIn(dir: string): Omit<Hands, "mend"> {
  return {
    async build(spec, round, beside) {
      const folder = join(dir, beside ?? "game");
      const place = join(folder, "game.rbxlx");
      let result;
      try {
        result = writeProject(spec, folder);
      } catch (error) {
        return {
          findings: [(error as Error).message.slice(0, 600)],
          place,
          things: {},
        };
      }
      const gate = rojoGate(result);
      if (!gate.ok)
        return { findings: gate.findings.slice(0, 6), place, things: {} };
      const kept = join(
        dir,
        `round-${round}${beside ? "-" + beside : ""}.rbxlx`,
      );
      copyFileSync(place, kept);
      // Beside the game it is only played, nobody walks through its things.
      if (beside) return { findings: [], place: kept, things: {} };
      const { stdout } = await run(
        "lune",
        ["run", "scripts/things.luau", kept],
        {
          cwd: root,
          maxBuffer: 1 << 26,
        },
      );
      const { rooms } = JSON.parse(stdout) as {
        rooms: Record<
          string,
          Box & {
            things: (Box & { i: number })[];
            spots: Record<string, number[]>;
          }
        >;
      };
      const things: Things = {};
      for (const [id, room] of Object.entries(rooms)) {
        const set = spec.world?.rooms.find((r) => r.id === id)?.area?.set ?? [];
        things[id] = {
          ...room,
          things: (Array.isArray(room.things) ? room.things : []).map((t) => ({
            ...t,
            name: set[t.i]?.model ?? `Set${t.i}`,
          })),
          spots: Array.isArray(room.spots) ? {} : room.spots,
        };
      }
      return { findings: [], place: kept, things };
    },
    async feel(place, spec) {
      return judged(await playFun(place, spec, { minutes: 3 }));
    },
    async shoot(place, spec, moments, round) {
      const plan = join(dir, "spec.json");
      writeFileSync(plan, JSON.stringify(spec));
      const base = join(dir, `round-${round}`);
      mkdirSync(base, { recursive: true });
      const runs = runsOf(moments).map((group) => async () => {
        await run(
          "lune",
          [
            "run",
            "scripts/live.luau",
            place,
            join(base, "run.json"),
            "2",
            group.map((m) => m.moment).join(","),
          ],
          {
            cwd: root,
            maxBuffer: 1 << 26,
            timeout: 240_000,
            env: { ...process.env, SPEC: plan },
          },
        );
      });
      await threeAtOnce(runs);
      const out: Seen[] = [];
      const jobs = moments.map((m) => async () => {
        const scene = join(
          base,
          `run-${m.moment.replaceAll(/[:@]/g, "-")}.json`,
        );
        if (!existsSync(scene)) return;
        const file = join(base, m.name + ".png");
        await paint(scene, file, 900, 8);
        out.push({
          name: m.name,
          shows: m.shows,
          file,
          ...(await brightness(file)),
        });
      });
      await threeAtOnce(jobs);
      const order = moments.map((m) => m.name);
      return out.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
    },
  };
}
export const readDiary = (dir: string) =>
  JSON.parse(readFileSync(join(dir, "diary.json"), "utf8")) as Entry[];
