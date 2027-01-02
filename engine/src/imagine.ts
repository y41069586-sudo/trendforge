/**
 * Where a game gets its idea. Whoever is asked for three ideas in one go gives
 * the three everybody gives, and whoever judges their own ideas likes them. So
 * nobody here does both, and nobody hears the others:
 *
 *   muses      people with lives of their own, each beginning somewhere else, put
 *              aside what everybody would say and go on from what hardly anybody says
 *   skeptic    has not invented anything: what is it already, when is it dull, what
 *              is worth keeping, and where did nobody look
 *   director   throws most of it away, joins what helps each other, and writes three
 *              games that are not each other. Or sends everybody out again
 *   judges     players who see two of them at a time, in both orders, without
 *              knowing where they come from
 *
 * No idea gets points. The engine only draws lots, keeps the voices apart, refuses
 * two that are the same and writes everything down. What the first three steps are
 * built on is in research/invention.json (one-head-one-pool, lives-not-geniuses,
 * ask-for-the-unlikely). That the ideas become more different that way was measured
 * by others, that they become better was not, and not here either.
 */
import { randomInt } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { knowhow } from "./knowhow.ts";
import { lean } from "./lean.ts";
import { until } from "./research.ts";
import { overlap, personally, reachOf } from "./spark.ts";

const read = (name: string) =>
  JSON.parse(
    readFileSync(new URL(`../research/${name}.json`, import.meta.url), "utf8"),
  ) as unknown;
const pool = z
  .object({
    lives: z.array(z.string()).min(40),
    starts: z.array(z.object({ id: z.string(), ask: z.string() })).min(8),
    players: z.array(z.string()).min(6),
  })
  .parse(read("lives"));
export const Tried = z.strictObject({
  at: z.iso.date(),
  /** Only somebody outside of the engine can say that an idea is good. */
  from: z.enum(["person", "players", "studio"]),
  idea: z.string().min(20).max(300),
  good: z.boolean(),
  said: z.string().min(5).max(400),
  so: z.string().min(12).max(300),
});
export const tried = () =>
  z.object({ rows: z.array(Tried) }).parse(read("tried")).rows;

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
const Thought = z.strictObject({
  idea: line(20, 300).describe("The game in one breath, as one tells a friend"),
  does: line(12, 240).describe(
    "What one does with one's hands, again and again",
  ),
  then: line(20, 300).describe(
    "What comes of it between people and things that nobody planned",
  ),
  tell: line(12, 240).describe(
    "What somebody tells the next day, with I in it",
  ),
  from: line(8, 200).describe("What of your life it is made of"),
  of100: z.int().min(0).max(100),
});
export const Muse = z.strictObject({
  first: z
    .array(
      z.strictObject({
        idea: line(8, 200),
        of100: z
          .int()
          .min(0)
          .max(100)
          .describe("How many of a hundred people would say this"),
      }),
    )
    .min(4)
    .max(8),
  short: z
    .array(line(8, 200))
    .min(6)
    .max(12)
    .describe("Short ideas hardly anybody has, one sentence each"),
  ideas: z.array(Thought).min(2).max(3),
});
export const Doubt = z.strictObject({
  ideas: z.array(
    z.strictObject({
      n: z.int().min(1),
      already: line(4, 300).describe(
        "What people know that plays like this. Say none only if you are sure",
      ),
      dull: line(12, 300).describe(
        "What one does in minute ten, and why one leaves",
      ),
      keep: line(8, 300).describe(
        "What in it is worth saving, also if the rest is not",
      ),
      sameAs: z
        .array(z.int().min(1))
        .max(6)
        .default([])
        .describe(
          "Numbers of ideas that are the same at heart in other clothes",
        ),
    }),
  ),
  nobody: line(20, 500).describe(
    "Where nobody looked: a feeling, a relation between players, a kind of act that is in none of them",
  ),
});
export type Doubt = z.infer<typeof Doubt>;

/** What a game is before a line of it is written, and what it is measured by later. */
export const Direction = z.strictObject({
  idea: line(20, 300).describe("What is extraordinary here, in one breath"),
  wish: line(12, 400).describe(
    "Where the customer finds what they asked for, in their words",
  ),
  joy: line(20, 400).describe(
    "What one does every few seconds and why that is a joy before there is any reward",
  ),
  rule: line(15, 300).describe("The one rule everything here follows"),
  voice: line(20, 500).describe(
    "Its character: how it looks and sounds, how it jokes, what it is serious about, what it would never do",
  ),
  people: line(20, 400).describe("What players do with, for and to each other"),
  look: z
    .strictObject({
      form: line(12, 300).describe(
        "What everything is shaped like, so that a silhouette is enough to know this game. Never blocks because it is Roblox",
      ),
      surface: line(8, 300).describe(
        "Materials, how old and how used they are",
      ),
      light: line(8, 300).describe(
        "Where light comes from, what it leads to and what changes it",
      ),
      colours: line(8, 300).describe(
        "What rules, what is rare, and what the rare colour means",
      ),
      scale: line(8, 300).describe(
        "How large things are next to a character, and what one always sees from afar to find the way",
      ),
      never: line(8, 300).describe("What would look like another game"),
    })
    .describe("One look for the whole game, decided for this idea alone"),
  tell: line(12, 300).describe(
    "What one says to a friend so that they come along",
  ),
  moments: z
    .array(
      z.strictObject({
        what: line(15, 300),
        grows: line(12, 300).describe(
          "Out of which rules it comes about by itself",
        ),
        again: line(8, 300).describe("What is different the next time"),
      }),
    )
    .min(2)
    .max(6),
  beings: z
    .array(
      z.strictObject({
        who: line(3, 160),
        wants: line(8, 240).describe("Also when nobody is there"),
        rule: line(8, 240).describe(
          "What one can learn about it, and how one finds out",
        ),
        unlike: line(8, 240).describe(
          "What nobody else in this or another game does",
        ),
      }),
    )
    .max(8),
  places: z
    .array(
      z.strictObject({
        where: line(3, 160),
        only: line(8, 240).describe("What is true or possible only here"),
        pull: line(8, 240).describe(
          "What one sees from afar that makes one go there",
        ),
      }),
    )
    .min(1)
    .max(8),
  size: line(20, 400).describe(
    "How large this game's place has to be for this idea and why, in studs or in the time it takes to cross it. Small only where the play itself needs it small",
  ),
  amount: z
    .array(
      z.strictObject({
        what: line(12, 300).describe(
          "Something to see or do beyond the first round, in the form this kind of game has it. Something new, never only more of the same",
        ),
        when: line(4, 120).describe("When a player first meets it"),
      }),
    )
    .min(4)
    .max(10)
    .describe(
      "How much game this idea needs to be a whole game and not a sample of one, decided for this idea alone. After the first round a player has not met most of it",
    ),
  ties: z
    .array(line(15, 300))
    .min(2)
    .max(8)
    .describe("How one system changes another: when this happens, then that"),
  choices: z
    .array(line(15, 300))
    .min(1)
    .max(5)
    .describe("What one has to decide and what each way costs"),
  learned: line(20, 400).describe(
    "How one finds out how it works without reading",
  ),
  time: z.strictObject({
    first: line(10, 300).describe("The first ten seconds"),
    soon: line(10, 300).describe("After five minutes"),
    later: line(10, 300).describe("After half an hour"),
    tomorrow: line(10, 300).describe("Why one comes back"),
  }),
  unasked: z
    .array(line(10, 240))
    .min(1)
    .max(6)
    .describe("What nobody asked for and would be missed"),
  without: z
    .array(line(10, 240))
    .min(1)
    .max(6)
    .describe("What others of its kind have and this one leaves out, and why"),
  ordinary: z
    .array(line(10, 240))
    .min(2)
    .max(5)
    .describe("What one would see if it had become like all the others"),
  prove: z
    .array(
      z.strictObject({
        doubt: line(10, 240),
        build: line(10, 240).describe("The smallest thing that answers it"),
        wrong: line(10, 240).describe(
          "What one would see if the idea does not work",
        ),
      }),
    )
    .min(1)
    .max(4),
});
export type Direction = z.infer<typeof Direction>;
const Choice = z.strictObject({
  again: line(20, 400)
    .optional()
    .describe(
      "Only if none of it carries a great game: what everybody should look for instead",
    ),
  directions: z
    .array(
      Direction.extend({
        made: z
          .array(z.int().min(1))
          .min(1)
          .max(5)
          .describe("Numbers of the ideas in it"),
      }),
    )
    .max(3),
});
const Verdict = z.strictObject({
  a: line(20, 500).describe("How minute ten of A really is, for you"),
  b: line(20, 500).describe("How minute ten of B really is, for you"),
  take: z.enum(["a", "b"]),
  because: line(20, 400),
  worry: line(12, 300).describe(
    "What could still make the one you take a flop",
  ),
});

export type Idea = Omit<z.infer<typeof Thought>, "of100" | "from"> & {
  /** Kept for us. Whoever judges an idea does not see whose it is. */
  life: string;
  start: string;
  of100: number;
};
export type Imagined = {
  direction: Direction;
  /** What the judges said against it. The first things to find out. */
  worries: string[];
  others: { idea: string; lost: string[] }[];
  rounds: number;
  ideas: Idea[];
  /** What everybody would have said. */
  obvious: string[];
  /** Whether both orders of every pair led to the same winner. */
  agreed: boolean;
  spread: number;
};
type Ask = (agent: string, data: unknown) => Promise<unknown>;
type Wish = {
  said: string[];
  /** What was found out about games of this kind. The inventors do not get it. */
  known?: unknown;
};
const drawn = <T>(
  all: readonly T[],
  n: number,
  dice: (max: number) => number,
) => {
  const left = [...all];
  return Array.from(
    { length: Math.min(n, left.length) },
    () => left.splice(dice(left.length), 1)[0],
  );
};
/** 0: everybody said the same. 1: no two ideas share their words. A comparison, no mark. */
export function spreadOf(ideas: Pick<Idea, "idea" | "does">[]) {
  const all = ideas.map((i) => `${i.idea} ${i.does}`);
  let sum = 0,
    n = 0;
  all.forEach((a, i) =>
    all.slice(i + 1).forEach((b) => {
      sum += 1 - overlap(a, b);
      n++;
    }),
  );
  return n ? Math.round((sum / n) * 100) / 100 : 1;
}
const schemaOf = (s: z.ZodType) => z.toJSONSchema(s, { io: "input" });
const checked =
  <T>(schema: z.ZodType<T>, more: (v: T) => string[] = () => []) =>
  (answer: unknown): { findings: string[]; value?: T } => {
    const parsed = schema.safeParse(answer);
    if (!parsed.success)
      return {
        findings: parsed.error.issues.map(
          (i) => i.path.join(".") + ": " + i.message,
        ),
      };
    return { findings: more(parsed.data), value: parsed.data };
  };

const inside =
  "What the customer said stands, also what they do not want. The more they already decided, the more your ideas are about what they left open.";
/** One person, one beginning, one conversation. Nobody hears another one. */
function muse(
  ask: Ask,
  wish: Wish,
  who: { life?: string; start: { id: string; ask: string } },
  more: { about?: string; game?: string; look?: string },
) {
  const { reach, personal } = reachOf(wish.said);
  const you = who.life
    ? `You are somebody who ${who.life}. You know things from that life nobody else at the table knows, and you do not try to sound like a game designer.`
    : "You have played every game of this kind there is and are tired of them. You know exactly what is always the same and what you always wished for instead.";
  return until<z.infer<typeof Muse>>(
    (last) =>
      ask("muse", {
        you,
        task: more.about
          ? "Somebody makes a Roblox game and is looking for a better idea for one part of it."
          : "Somebody wants a Roblox game and has said only this. What could it be, if it were like nothing one has seen?",
        customer: wish.said,
        ...(more.game ? { theGame: more.game } : {}),
        ...(more.about ? { lookingFor: more.about } : {}),
        ...(personal ? { personal: personally } : {}),
        begin: who.start.ask,
        ...(more.look ? { alsoLookFor: more.look } : {}),
        steps: [
          "first: what comes to mind at once, with how many of a hundred people would say the same. All of that is taken and done.",
          "short: many short ideas from the edge, things perhaps two of a hundred would say. They come from what you know and from where you were told to begin.",
          "Look at them again. Which two are really the same? Which only sound clever? Make each one bolder and push it away from the others.",
          "ideas: write out the three you would want to play yourself, as different from each other as you can.",
        ],
        mind: [
          inside,
          reach === "near"
            ? "They want something like a game they know: what the hands do stays close to it, what follows from it is new."
            : "How it is played has to be new, not how it is dressed. Another place, animal or colour is no idea.",
          "Somebody who watches for five seconds understands what is going on. It is played by several people at once with their own figures, young ones too: no gore, no gambling, nothing sexual.",
          "No names of real games, brands or persons. Write in English.",
        ],
        ...last,
        schema: schemaOf(Muse),
      }),
    checked(Muse),
    3,
  );
}
async function gather(
  ask: Ask,
  wish: Wish,
  o: {
    lives: number;
    veteran: boolean;
    dice: (max: number) => number;
    about?: string;
    game?: string;
    look?: string;
  },
) {
  const starts = drawn(pool.starts, o.lives + Number(o.veteran), o.dice);
  const who = [
    ...drawn(pool.lives, o.lives, o.dice).map((life) => ({ life })),
    ...(o.veteran ? [{ life: undefined }] : []),
  ].map((w, i) => ({ ...w, start: starts[i] }));
  // One of them may fall silent, the others still have something to say.
  const said = await Promise.allSettled(who.map((w) => muse(ask, wish, w, o)));
  const heard = said.flatMap((s, i) =>
    s.status === "fulfilled" ? [{ who: who[i], ...s.value }] : [],
  );
  if (heard.length < Math.min(2, who.length))
    throw (said.find((s) => s.status === "rejected") as PromiseRejectedResult)
      .reason;
  const obvious = heard.flatMap((h) =>
    h.first.filter((f) => f.of100 >= 10).map((f) => f.idea),
  );
  const ideas = heard.flatMap((h) =>
    h.ideas.map(({ from: _, ...i }) => ({
      ...i,
      life: h.who.life ?? "has played them all",
      start: h.who.start.id,
    })),
  );
  // What one found rare another one said at once.
  const rare = ideas.filter(
    (i) => !obvious.some((o) => overlap(o, `${i.idea} ${i.does}`) >= 0.75),
  );
  return {
    obvious: [...new Set(obvious)],
    ideas: drawn(rare.length >= 3 ? rare : ideas, 99, o.dice),
  };
}
const bare = (ideas: Idea[]) =>
  ideas.map(({ idea, does, then, tell }, i) => ({
    n: i + 1,
    idea,
    does,
    then,
    tell,
  }));
const doubt = (
  ask: Ask,
  wish: Wish,
  ideas: Idea[],
  obvious: string[],
  about?: string,
) =>
  until<Doubt>(
    (last) =>
      ask("skeptic", {
        task: "People who do not know each other had these ideas for a Roblox game. You had none of them and nobody will tell you whose they are. Take each one seriously and then apart: what is it already, how is minute ten, what is worth keeping. Do not be polite and do not be clever. Give no marks.",
        customer: wish.said,
        ...(about ? { lookingFor: about } : {}),
        ideas: bare(ideas),
        everybodySays: obvious.slice(0, 40),
        ...(wish.known ? { alreadyThere: wish.known } : {}),
        mind: [
          "An idea that is only dressed differently is what it is dressed over. Say so.",
          "Whoever praises everything helps nobody, and neither does whoever finds nothing.",
          "No names of real games, say what kind it is. Write in English.",
        ],
        ...last,
        schema: schemaOf(Doubt),
      }),
    checked(Doubt, (v) => {
      const missing = ideas
        .map((_, i) => i + 1)
        .filter((n) => !v.ideas.some((d) => d.n === n));
      return missing.length
        ? [`ideas: nothing about ${missing.join(", ")}`]
        : [];
    }),
  );
const withDoubt = (ideas: Idea[], d: Doubt) =>
  bare(ideas).map((i) => {
    const { n: _, ...against } = d.ideas.find((x) => x.n === i.n)!;
    return { ...i, against };
  });

const Alone = z.strictObject({
  everybodySays: z
    .array(line(8, 200))
    .min(4)
    .max(8)
    .describe("What nearly everybody would answer. None of it is the game."),
  ideas: z
    .array(
      z.strictObject({
        idea: line(20, 300),
        dull: line(8, 200).describe("When or why this would get dull"),
      }),
    )
    .min(5)
    .max(8)
    .describe("Each from another beginning, none a variation of another one"),
  direction: Direction.describe(
    "The strongest of them, joined with what helps it, worked out",
  ),
});
/** Ideas, doubt and choice in one conversation instead of a dozen. */
async function alone(wish: Wish, ask: Ask, dice: (max: number) => number) {
  const { reach } = reachOf(wish.said);
  const v = await until<z.infer<typeof Alone>>(
    (last) =>
      ask("creative-director", {
        task: "You are the creative director. A customer who knows nothing about making games said what they want. First write down what everybody would say and put it aside. Then find ideas, each from one of the beginnings below and through the eyes of one of the people. Doubt every one of them. Take the one you would still play in minute forty, and work it out as the game that gets built.",
        customer: wish.said,
        beginnings: drawn(pool.starts, 5, dice).map((s) => s.ask),
        people: drawn(pool.lives, 5, dice),
        reach,
        ...(wish.known ? { alreadyThere: wish.known } : {}),
        saidAboutOurs: tried().map(({ idea, good, said, so }) => ({
          idea,
          good,
          said,
          so,
        })),
        craft: craftFor(wish.said.join(" ")),
        mind: [
          inside,
          "Title and idea are understood at once: what one does and what one gets.",
          "A small idea carried through everything beats a large one with parts.",
          "Say what happens and not how it feels. Use the shortest specific wording.",
          "Moments come out of rules, other people and chance, not out of a script.",
          "All ages, no gore, no gambling. No names of real games, brands or persons.",
          "It has to be built by one developer in code, parts, terrain, light and sound.",
        ],
        ...last,
        schema: schemaOf(Alone),
      }),
    checked(Alone, (a) =>
      a.everybodySays.some(
        (o) => overlap(o, `${a.direction.idea} ${a.direction.joy}`) >= 0.75,
      )
        ? ["direction: this is what everybody would say, by your own list"]
        : [],
    ),
  );
  return {
    direction: v.direction,
    worries: v.ideas
      .filter((i) => overlap(i.idea, v.direction.idea) >= 0.5)
      .map((i) => i.dull),
    others: v.ideas
      .filter((i) => overlap(i.idea, v.direction.idea) < 0.5)
      .map((i) => ({ idea: i.idea, lost: [i.dull] })),
    rounds: 1,
    ideas: [],
    obvious: v.everybodySays,
    agreed: false,
    spread: 0,
  } satisfies Imagined;
}

const pitch = (d: Direction) => ({
  idea: d.idea,
  oneDoes: d.joy,
  withOthers: d.people,
  happens: d.moments.map((m) => m.what),
  ...(d.beings.length
    ? { meets: d.beings.map((b) => `${b.who}: ${b.rule}`) }
    : {}),
  goes: d.places.map((p) => `${p.where}: ${p.only}`),
  decides: d.choices,
});
const textOf = (d: Direction) => `${d.idea} ${d.joy} ${d.rule}`;

/** From a sentence of a customer to what the game is going to be. */
export async function imagine(o: {
  wish: Wish;
  ask: Ask;
  /** Answers are kept here, so an interrupted start is not paid twice. */
  dir?: string;
  dice?: (max: number) => number;
  note?: (stage: string) => void;
  /** Whether there is enough left to go round again and to compare. */
  enough?: () => boolean;
}): Promise<Imagined> {
  const { wish, ask } = o;
  const dice = o.dice ?? ((max: number) => randomInt(max));
  const file = o.dir && join(o.dir, "imagined.json");
  type Kept = {
    rounds?: { obvious: string[]; ideas: Idea[]; look?: string }[];
    doubts?: Doubt[];
    choice?: z.infer<typeof Choice>;
    done?: Imagined;
  };
  const kept: Kept =
    file && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  const keep = () => file && writeFileSync(file, JSON.stringify(kept, null, 1));
  if (kept.done) return kept.done;
  if (lean()) {
    o.note?.("direction");
    kept.done = await alone(wish, ask, dice);
    keep();
    return kept.done;
  }
  kept.rounds ??= [];
  kept.doubts ??= [];

  for (let look: string | undefined; !kept.choice; ) {
    const compact = process.env.RISEBRICK_COMPACT_PLAN === "1";
    const last = compact || kept.rounds.length === 2 || o.enough?.() === false;
    if (kept.doubts.length === kept.rounds.length) {
      o.note?.("ideas");
      kept.rounds.push({
        ...(await gather(ask, wish, { lives: compact ? 2 : 4, veteran: true, dice, look })),
        ...(look ? { look } : {}),
      });
      keep();
    }
    const now = kept.rounds.at(-1)!;
    o.note?.("doubts");
    kept.doubts[kept.rounds.length - 1] ??= await doubt(
      ask,
      wish,
      now.ideas,
      kept.rounds.flatMap((r) => r.obvious),
    );
    keep();
    o.note?.("direction");
    const ideas = withDoubt(now.ideas, kept.doubts.at(-1)!);
    const choice = await until<z.infer<typeof Choice>>(
      (before) =>
        ask("creative-director", {
          task: "You are the creative director. A customer who knows nothing about making games said what they want, and nobody will answer questions. Out of these ideas and what was said against them make three games. They are three different games: one does something else in each, people stand differently to each other, and another feeling carries it. Throw most of it away. Join two only where one solves the problem of the other. Change what you take until it is great, nobody owns these ideas. Then decide everything the customer never thought of.",
          customer: wish.said,
          ideas,
          nobodyLooked: kept.doubts!.at(-1)!.nobody,
          everybodySays: kept.rounds!.flatMap((r) => r.obvious).slice(0, 40),
          ...(wish.known ? { alreadyThere: wish.known } : {}),
          saidAboutOurs: tried().map(({ idea, good, said, so }) => ({
            idea,
            good,
            said,
            so,
          })),
          craft: craftFor(wish.said.join(" ")),
          mind: [
            inside,
            ...(compact ? ["Use the shortest specific wording allowed for every field. Keep a single distinctive mechanic and a playable ending in each proposal. Do not repeat the pitch across fields."] : []),
            "Each of the three is worked out as if it were the one. A small idea carried through everything beats a large one with parts.",
            "Say what happens and not how it feels: words like unique, thrilling or immersive say nothing.",
            "Moments come out of rules, other people and chance, not out of a script that is over once one has seen it.",
            "Where it frightens, it frightens by what is wrong and near. All ages, no gore, no gambling. No names of real games, brands or persons.",
            "It has to be built by one developer in code, parts, terrain, light and sound. That limits how much there is, not how good it is.",
            last
              ? "There is no further round, so leave again away."
              : "If nothing here carries a great game, say in again where everybody should look, and give no directions. Sending everybody out once more is cheap, building something ordinary is not.",
          ],
          ...before,
          schema: schemaOf(Choice),
        }),
      checked(Choice, (v) => {
        if (v.again && !last) return [];
        const d = v.directions;
        if (d.length < 3) return ["directions: three, or again"];
        return [
          ...d.flatMap((x, i) =>
            x.made.some((n) => n > ideas.length)
              ? [`directions.${i}.made: there are only ${ideas.length} ideas`]
              : [],
          ),
          ...d.flatMap((x, i) =>
            d
              .slice(i + 1)
              .flatMap((y, j) =>
                overlap(textOf(x), textOf(y)) >= 0.5
                  ? [
                      `Directions ${i + 1} and ${i + j + 2} are one game told twice. Make another one`,
                    ]
                  : [],
              ),
          ),
        ];
      }),
    );
    if (choice.again && !last) {
      look = choice.again;
      continue;
    }
    kept.choice = choice;
    keep();
  }

  o.note?.("comparison");
  const three = kept.choice.directions.map(({ made: _, ...d }) => d);
  const wins = three.map(() => 0);
  const worries: string[][] = three.map(() => []);
  const lost: string[][] = three.map(() => []);
  const compared = o.enough?.() !== false;
  let agreed = compared;
  const pairs = [
    [0, 1],
    [1, 2],
    [0, 2],
  ];
  const judges = drawn(pool.players, pairs.length, dice);
  /** Both orders of one pair, because what is read first is liked better. */
  const meet = async (i: number) => {
    const [x, y] = pairs[i];
    const say = (a: number, b: number) =>
      until<z.infer<typeof Verdict>>(
        (before) =>
          ask("judge", {
            you: `You are a player who ${judges[i]}.`,
            task: "Two games that do not exist yet. Imagine really playing each: not the first minute, minute ten. Which one do you take your friends to tonight? You cannot take both.",
            wanted: wish.said,
            a: pitch(three[a]),
            b: pitch(three[b]),
            mind: "Longer or finer words are no reason. Write in English.",
            ...before,
            schema: schemaOf(Verdict),
          }),
        checked(Verdict),
      );
    const seen = await Promise.all([
      say(x, y).then((v) => ({ v, won: v.take === "a" ? x : y })),
      say(y, x).then((v) => ({ v, won: v.take === "a" ? y : x })),
    ]);
    if (seen[0].won !== seen[1].won) agreed = false;
    for (const { v, won } of seen) {
      wins[won]++;
      worries[won].push(v.worry);
      lost[won === x ? y : x].push(v.because);
    }
  };
  if (compared) {
    await Promise.all([meet(0), meet(1)]);
    // The last pair is only asked when it can still change who wins.
    const [x, y] = pairs[2];
    const ends = [0, 1, 2].map((n) =>
      wins
        .map((w, i) => w + (i === x ? n : i === y ? 2 - n : 0))
        .reduce((top, w, i, all) => (w > all[top] ? i : top), 0),
    );
    if (new Set(ends).size > 1) await meet(2);
  }
  // The director wrote the strongest first, among equals that counts.
  const winner = wins.indexOf(Math.max(...wins));
  const ideas = kept.rounds.flatMap((r) => r.ideas);
  kept.done = {
    direction: Direction.parse(three[winner]),
    worries: worries[winner],
    others: three.flatMap((d, i) =>
      i === winner ? [] : [{ idea: d.idea, lost: lost[i] }],
    ),
    rounds: kept.rounds.length,
    ideas,
    obvious: [...new Set(kept.rounds.flatMap((r) => r.obvious))],
    agreed,
    spread: spreadOf(ideas),
  };
  keep();
  return kept.done;
}
/** The customer said what they do not mean. Only that is thought about again. */
export async function adjust(
  direction: Direction,
  o: { wish: Wish; objections: string[]; ask: Ask },
): Promise<Direction> {
  return until<Direction>(
    (before) =>
      o.ask("creative-director", {
        task: "The customer read what this game becomes and said what they mean otherwise. Change the direction so that it is theirs, and as strong as before. What they did not object to stays word for word. If the heart of it was meant otherwise, find a new one that carries what they said.",
        customer: o.wish.said,
        theySaidNow: o.objections,
        direction,
        ...before,
        schema: schemaOf(Direction),
      }),
    checked(Direction),
  );
}
/** Somebody to walk through a plan, never the same one. */
export const aPlayer = () => pool.players[randomInt(pool.players.length)];
/**
 * What somebody who makes such things for a living has decided before they begin.
 * Handed out for the one part that is being thought about, never all at once.
 */
export const considerations: Partial<Record<Part["kind"], string[]>> = {
  being: [
    "What does it want, and what does it do about it when nobody is there?",
    "What does it notice, how, and how far? What does it not know, so that one can use it?",
    "How does one learn that it has noticed, how long before it acts, and what can one do then: alone, with others, as a beginner?",
    "What does it do when it cannot get there, when two do different things at once, when it lost somebody, when it has won?",
    "How does its body show all that: resting, turning, starting, hitting, being hit, giving up? What does one hear before one sees it?",
    "How does it get harder without only getting faster, and what does it do with one player and with a full server?",
  ],
  encounter: [
    "What announces it, what is the first safe chance to understand it, what does one decide in it?",
    "What do those do who are not in the middle of it? What happens if somebody runs away or joins halfway?",
    "What is it like the third time? How does it end, and what is different then?",
  ],
  animation: [
    "What gathers before it, where is the weight, what follows late, how does it come to rest?",
    "At which exact moment does it count for the game, and do sound, effect and hit happen in that moment?",
    "What does it look like when it is cut off, for others, from afar, and at the hundredth time?",
  ],
  sequence: [
    "What sets it off, and what does one feel coming before?",
    "What happens in which order, who moves how, and what do light and sound do at each step?",
    "Does the camera stay with the player? If it is taken away: why, how long, and how does it come back?",
    "What can one still do meanwhile? What do those see who are elsewhere, dead, or joined just now?",
    "What is the breath after it, and what is different from then on?",
  ],
  interaction: [
    "How does one see from afar that it can be used, and by whom?",
    "What moves, sounds and changes: when one begins, while it lasts, when one lets go too early, when it is done, when it is refused?",
    "What if two do it at once, or somebody does it a hundred times?",
  ],
  mechanic: [
    "Which states are there and what leads from one to the next? How does a player see in which one it is?",
    "How does one get better at it? What does it become together with what one already knows?",
    "What happens when somebody leaves, dies, joins late or does it twice in the middle of it?",
  ],
  place: [
    "Why was it built, by whom, and what happened to it since? What stands there because of that?",
    "Where does one come in, what does one see first, what leads on, where does one rest?",
    "What sounds here, what moves here, what does the light do? What is only possible here?",
    "What is behind, above and at the edge? Is there a corner nobody thought about?",
  ],
  environment: [
    "Would one know the game from one picture without a player in it?",
    "What is far, middle and near? Where is it calm, so that something can stand out?",
    "Do the parts of the world touch each other in a way that makes sense, and what connects them?",
  ],
  screen: [
    "What must be known right now, and could the world show it instead?",
    "Is it readable on a phone, under a thumb, in front of something bright? What closes it, on every device?",
  ],
  sound: [
    "What does one learn from it with closed eyes, and what still works with the sound off?",
    "What is quiet so that this is loud? How does it change with distance, place and tension?",
  ],
  moment: [
    "What has to be true before so that it means something? What lets it happen without a script?",
    "What does somebody see who only watches? What does one tell about it, and what is left of it in the game?",
  ],
};
/** What is known about making, for exactly what a director has to decide. */
const craftFor = (wish: string) => {
  const found = [
    "how an idea is found and what it is made of concept",
    "being creature wants rule alive",
    "place only here view",
    "moment surprise expectation again",
    "identity character voice of a game",
    "cutting what to leave out",
    "sharing tell a friend story",
    wish,
  ].flatMap((q) => knowhow(q, 3));
  return found
    .filter((b, i) => found.findIndex((x) => x.id === b.id) === i)
    .map(({ from, text }) => `${text} (${from})`);
};
/** Other heads for one question of a game that is already being built. */
export async function others(
  about: string,
  o: { wish: Wish; ask: Ask; game?: string; dice?: (max: number) => number },
) {
  const { ideas, obvious } = await gather(o.ask, o.wish, {
    lives: 3,
    veteran: false,
    dice: o.dice ?? ((max) => randomInt(max)),
    about,
    game: o.game,
  });
  const against = await doubt(o.ask, o.wish, ideas, obvious, about);
  return {
    ideas: withDoubt(ideas, against),
    everybodySays: obvious,
    nobodyLooked: against.nobody,
    note: "Ideas and what was said against them. You decide.",
  };
}

// After something was built ------------------------------------------------------
export const Glance = z.strictObject({
  is: line(10, 400).describe(
    "What this is and what one does in it, as far as you can tell",
  ),
  next: line(8, 300).describe(
    "What you want to do now, and why. Nothing is an answer too",
  ),
  remember: z
    .array(line(5, 240))
    .max(4)
    .describe("What you still know tomorrow"),
  tell: line(5, 300).describe("What you would tell a friend, honestly"),
  seenBefore: line(5, 400).describe(
    "What it looks and plays like that you know already",
  ),
  dull: line(5, 400).describe("Where you stop looking or would leave"),
});
export const Match = z.strictObject({
  parts: z
    .array(
      z.strictObject({
        what: line(2, 200).describe(
          "Id of the part, or a few words about it if it has none",
        ),
        state: z
          .enum(["there", "weak", "missing", "later"])
          .describe("later: not built yet and that is fine now"),
        because: line(10, 400).describe("What one sees or does not see"),
      }),
    )
    .min(3)
    .max(14),
  ordinary: z
    .array(line(8, 300))
    .max(5)
    .describe("Where it became like all the others"),
  better: z
    .array(line(8, 300))
    .max(4)
    .describe("What is there and better than what was planned. Follow it"),
  cut: z.array(line(8, 300)).max(5).describe("What is there and helps nothing"),
  next: z
    .array(
      z.strictObject({
        do: line(10, 500),
        because: line(10, 400),
        weight: z.enum(["blocking", "minor"]),
      }),
    )
    .max(5)
    .describe("What would lift it most, the strongest first"),
  say: z.enum(["go on", "change", "think again"]),
});
export type Match = z.infer<typeof Match>;
export type Look = {
  digest: string;
  version: number;
  turn: number;
  stranger: z.infer<typeof Glance>;
  match: Match;
};
/**
 * Somebody who does not know what was meant says what is there. Only then does
 * the one who knows compare. Whoever knows the plan sees the plan.
 */
export async function lookAt(
  game: {
    said: string[];
    direction: Direction;
    parts: Pick<Part, "id" | "what" | "state">[];
    pictures: { name: string; shows: string; file: string }[];
    /** What players without any knowledge met in it, in words. */
    played: string;
    /** It is about to go out, nothing comes later. */
    last: boolean;
    before?: Match;
    /** Changes of the direction and why. */
    changed?: string[];
  },
  ask: Ask,
): Promise<Pick<Look, "stranger" | "match">> {
  const pictures = game.pictures.map(({ name, file }) => ({ name, file }));
  const dark = pictures.length
    ? {}
    : { unseen: "There are no pictures. Say only what the visit tells" };
  const stranger = await until<z.infer<typeof Glance>>(
    (before) =>
      ask("stranger", {
        you: `You are a player who ${pool.players[randomInt(pool.players.length)]}.`,
        task: "You opened a game you know nothing about. Here is what it looks like and what somebody met in it who knew as little as you. Say what is there, not what is probably meant. If you do not understand it, that is the answer.",
        pictures,
        visit: game.played,
        ...dark,
        ...before,
        schema: schemaOf(Glance),
      }),
    checked(Glance),
  );
  const match = await until<Match>(
    (before) =>
      ask("creative-director", {
        task: "This is the direction of a game and what has been built of it. A stranger who does not know the direction said what they see. What of the idea has arrived, what became ordinary on the way, and what would lift it most now? Do not go through it like a list: a game can have every part and still not be the game.",
        customer: game.said,
        direction: game.direction,
        parts: game.parts.map(({ id, what }) => ({
          id,
          what: what.slice(0, 160),
        })),
        ...(game.changed?.length ? { changedOnTheWay: game.changed } : {}),
        stranger,
        pictures: game.pictures.map((p) => ({
          ...p,
          name: `${p.name} (${p.shows})`,
        })),
        visit: game.played,
        ...dark,
        ...(game.before
          ? {
              lastTime: {
                next: game.before.next,
                ordinary: game.before.ordinary,
              },
            }
          : {}),
        now: game.last
          ? "This is about to go to the customer. Nothing comes later. blocking: without it this is not the game that was promised."
          : "It is still being built. What is not there yet and comes later is later. Is what stands there already worth playing? If the heart is dull, no part that comes later saves it: say think again.",
        mind: [
          "The words of the stranger count more than what you know was meant.",
          "If the build found something better than the plan, the plan changes.",
          "Say what to do so that somebody can begin. Taking something away is often the strongest.",
          "The pictures are drawn by an engine and not by Roblox, the visitors are programs. Nobody knows yet how it feels.",
        ],
        ...before,
        schema: schemaOf(Match),
      }),
    checked(Match, (v) =>
      v.say !== "go on" && !v.next.length
        ? ["next: say what should be done"]
        : [],
    ),
  );
  return { stranger, match };
}

// Every part on the way ------------------------------------------------------------
/** What a single place, being, movement or sequence is for, and whether it got there. */
export const partKinds = [
  "heart",
  "moment",
  "place",
  "environment",
  "being",
  "mechanic",
  "encounter",
  "interaction",
  "animation",
  "sequence",
  "screen",
  "sound",
] as const;
export type Part = {
  id: string;
  kind: (typeof partKinds)[number];
  what: string;
  /** Comes from the direction, so it only goes when the direction changes. */
  promised?: boolean;
  /** What it does for the idea of the game, for whoever plays. */
  serves?: string;
  usual?: string;
  ours?: string;
  touches?: string[];
  files?: string[];
  state: "open" | "weak" | "there" | "accepted";
  looks: number;
  /** What the last look said should be done. */
  next?: string[];
  /** Files it was seen with. */
  seen?: string;
};
/** What the direction promises becomes work that has to be seen to arrive. */
export function partsOf(d: Direction, old: Part[] = []): Part[] {
  const made: Pick<Part, "id" | "kind" | "what">[] = [
    { id: "heart", kind: "heart", what: `${d.joy} ${d.rule}` },
    { id: "first-seconds", kind: "sequence", what: d.time.first },
    // Older projects have none yet.
    ...(d.look
      ? [
          {
            id: "whole-look",
            kind: "environment" as const,
            what: `The whole game looks like one thing. Form: ${d.look.form} Surface: ${d.look.surface} Light: ${d.look.light} Colours: ${d.look.colours} Scale: ${d.look.scale} Never: ${d.look.never}`,
          },
        ]
      : []),
    // Older projects have neither yet.
    ...(d.size
      ? [
          {
            id: "whole-size",
            kind: "environment" as const,
            what: `The place is as large and as full as the idea needs, not a model of it: ${d.size}`,
          },
        ]
      : []),
    ...(d.amount ?? []).map((a, i) => ({
      id: `more-${i + 1}`,
      kind: "moment" as const,
      what: `${a.what} First met: ${a.when}`,
    })),
    ...d.moments.map((m, i) => ({
      id: `moment-${i + 1}`,
      kind: "moment" as const,
      what: `${m.what} It comes about because: ${m.grows} Next time: ${m.again}`,
    })),
    ...d.beings.map((b, i) => ({
      id: `being-${i + 1}`,
      kind: "being" as const,
      what: `${b.who}. Wants: ${b.wants} Rule: ${b.rule} Unlike others: ${b.unlike}`,
    })),
    ...d.places.map((p, i) => ({
      id: `place-${i + 1}`,
      kind: "place" as const,
      what: `${p.where}. Only here: ${p.only} From afar: ${p.pull}`,
    })),
  ];
  return [
    ...made.map((m) => {
      const before = old.find((p) => p.promised && p.what === m.what);
      const same = before ?? old.find((p) => p.promised && p.id === m.id);
      return {
        ...(same ?? {}),
        ...m,
        promised: true as const,
        state: before?.state ?? ("open" as const),
        looks: before?.looks ?? 0,
        ...(before ? {} : { next: undefined, seen: undefined }),
      };
    }),
    ...old.filter((p) => !p.promised),
  ];
}
export const PartView = z.strictObject({
  sees: line(15, 600).describe(
    "What is there and what happens, told by somebody who does not know the plan",
  ),
  state: z.enum(["there", "weak", "missing"]),
  because: line(15, 500),
  ordinary: line(4, 300).describe(
    "What about it one would find in any other game, or nothing",
  ),
  next: z
    .array(z.strictObject({ do: line(10, 400), because: line(10, 300) }))
    .max(4),
});
export type PartView = z.infer<typeof PartView>;
/** One part, played and seen, held against what it was meant to do for the whole. */
type ViewInput = {
  part: Part;
  direction: Direction;
  /** Parts it touches, to judge it as a piece of one thing. */
  around: Pick<Part, "id" | "what" | "state">[];
  played: unknown;
  pictures: { name: string; shows: string; file: string }[];
  question?: string;
};
const viewDetails = (part: Part) => ({
  id: part.id,
  kind: part.kind,
  what: part.what,
  for: part.serves,
  othersDo: part.usual,
  oursDoes: part.ours,
});
function evidence(o: Omit<ViewInput, "part">) {
  return {
    game: {
      idea: o.direction.idea,
      rule: o.direction.rule,
      voice: o.direction.voice,
      ordinaryWouldBe: o.direction.ordinary,
    },
    ...(o.around.length ? { touches: o.around } : {}),
    ...(o.question ? { question: o.question } : {}),
    played: o.played,
    pictures: o.pictures.map((p) => ({
      ...p,
      name: `${p.name} (${p.shows})`,
    })),
    ...(o.pictures.length
      ? {}
      : {
          unseen:
            "There are no pictures. What it looks like is unknown, do not guess it",
        }),
    mind: [
      "Judge what the kind of part is about. A place: composition, light, what one does only there. A being: what it wants, how it announces itself, whether its body moves like something with weight. A movement: how it starts, carries weight and stops, read from pictures one after the other. A handling: what answers, how fast, and whether one feels it. A sequence: whether tension rises, breaks and rests.",
      "next: the few things that would change most, so that somebody can begin at once. Taking away counts.",
      "The pictures are drawn by an engine, not by Roblox. Nobody knows yet how it feels in the hand.",
    ],
  };
}
const actionNeeded = (v: PartView) =>
  v.state !== "there" && !v.next.length
    ? ["next: say what would make it arrive"]
    : [];
export const viewPart = (o: ViewInput, ask: Ask) =>
  until<PartView>(
    (before) =>
      ask("part-critic", {
        task: "One part of a game that is being built was played and seen. First say what is really there, as if you knew nothing. Then judge whether it does for the whole game what it was made for, or whether it is only present. there: a player would notice it and it could be from no other game. weak: it works and is ordinary, flat, unreadable, stiff or stands alone. missing: one does not meet it.",
        part: viewDetails(o.part),
        ...evidence(o),
        ...(o.part.next?.length ? { lastTimeYouAskedFor: o.part.next } : {}),
        ...before,
        schema: schemaOf(PartView),
      }),
    checked(PartView, actionNeeded),
  );

// Pay for the shared frames and play transcript once. Each promise still
// needs its own assessment. Never accept a missing, repeated or unknown id.
export async function viewParts(
  o: Omit<ViewInput, "part"> & { parts: Part[] },
  ask: Ask,
) {
  const ids = o.parts.map((p) => p.id);
  const shape = z.strictObject({
    views: z.array(PartView.extend({ id: z.string() })).length(ids.length),
  });
  const { views } = await until(
    (before) =>
      ask("part-critic", {
        task: "Judge each listed part independently from this one session. Describe what you actually observe before comparing to its purpose. there: distinctive and achieves its purpose. weak: ordinary, unclear or poorly connected. missing: absent or not demonstrated by this evidence. Never infer one verdict from another. Return each id exactly once.",
        parts: o.parts.map((p) => ({
          ...viewDetails(p),
          lastTimeYouAskedFor: p.next,
        })),
        ...evidence(o),
        ...before,
        schema: schemaOf(shape),
      }),
    checked(shape, ({ views }) => [
      ...ids
        .filter((id) => views.filter((v) => v.id === id).length !== 1)
        .map((id) => "Need exactly one assessment of " + id),
      ...views.flatMap((v) => actionNeeded(v).map((s) => v.id + ": " + s)),
    ]),
  );
  return ids.map((id) => views.find((v) => v.id === id)!);
}
