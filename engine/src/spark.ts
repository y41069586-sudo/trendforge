import type { Sense } from "./mind.ts";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { same, terms, thinking } from "./brain.ts";
import { languageOf } from "./interview.ts";

/**
 * Where an idea of its own comes from, before anybody writes a concept. Whoever
 * writes three concepts straight away writes the three everybody thinks of. So
 * the first thoughts are said out loud and put aside, then come many short ideas,
 * each of them one rule the whole game follows, and only three go on.
 *
 * How far they go from what people know is up to the customer: somebody who asks
 * for a game like another one gets that with one rule of its own, somebody who
 * asks for something nobody has seen gets that. The checks refuse what is empty,
 * expected or twice there. Whether an idea is brilliant they cannot tell.
 */
const Signatures = z.strictObject({
  checked: z.iso.date(),
  read: z.int().min(1),
  note: z.string().min(40),
  moves: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[a-z-]+$/),
        move: z.string().min(40).max(200),
        why: z.string().min(30).max(160),
        seen: z.array(z.string()).min(1),
      }),
    )
    .min(12),
});
export const { moves } = Signatures.parse(
  JSON.parse(
    readFileSync(
      new URL("../research/signatures.json", import.meta.url),
      "utf8",
    ),
  ),
);

const reaches = {
  near: "The customer wants a game like one they know. What the hands do, the pace and the build of it stay close, that is what they love. Each spark adds one rule that changes what a good player does there. The three that go on are three different rules, not three different games.",
  own: "The customer leaves the way to you. Of the three that go on one is what they expect with one odd rule in it, one turns something round that is always the same in this kind of game, one comes from quite another corner. All three still are what they asked for.",
  bold: "The customer wants something nobody has seen. All three that go on break something this kind of game always has. What one does must still be clear at one look: strange is the rule, never the explanation.",
} as const;
export type Reach = keyof typeof reaches;
const near =
  /(?<![\p{L}])(?:recreat\w*|clone?\w*|klon\w*|nachbau\w*|nachgebaut|genau ?so wie|so (?:was|etwas) wie|so ähnlich wie|(?:ein )?spiel wie|game like|something like|similar to|same as|wie bei|wie in)(?![\p{L}])/iu;
const bold =
  /(?<![\p{L}])(?:verrückt\w*|abgedreht\w*|schräg\w*|ungewöhnlich\w*|noch nie|nie (?:gesehen|dagewesen)|(?:ganz|völlig|komplett|krass) (?:anders|neu)\w*|einzigartig\w*|originell\w*|mutig\w*|unique|weird|crazy|bizarre|never (?:seen|done)|nobody has|original|bolder|completely (?:new|different))(?![\p{L}])/iu;
const tame =
  /(?<![\p{L}])(?:nicht (?:so|zu) (?:verrückt|schräg|anders|abgedreht)|weniger verrückt|normaler|klassisch\w*|not (?:so|too) (?:weird|crazy|different)|less (?:weird|crazy)|classic)(?![\p{L}])/iu;
const forFun =
  /(?<![\p{L}])(?:hobby\w*|(?:nur |just )?(?:für mich|for (?:me|myself))|(?:für|mit) mein(?:e|en|er|em) (?:freund\w*|familie|kinder\w*|tochter|sohn|bruder|schwester|clan|klasse)|(?:for|with) my (?:friends?|family|kids?|son|daughter|brother|sister|clan|class)|(?:aus|zum) spaß|just for fun)(?![\p{L}])/iu;
/**
 * How far from the known, and for whom. What was said last counts most, so
 * "noch verrückter" after a look at three tame ideas is heard.
 */
export function reachOf(said: string[], named?: string) {
  let reach: Reach = named ? "near" : "own";
  for (const text of said)
    if (tame.test(text)) reach = named ? "near" : "own";
    else if (bold.test(text)) reach = "bold";
    else if (near.test(text)) reach = "near";
  return { reach, personal: said.some((t) => forFun.test(t)) };
}
export const personally =
  "This one is for the customer and the people they know, not for the charts. Take what they tell about themselves as the material, down to small things only their friends understand. Small and finished in an evening beats large. No streaks, no pressure to come back, nothing is sold unless they ask for it. It may be odd, quiet or silly in a way no company would dare.";

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
export const Spark = z.strictObject({
  law: line(20, 180).describe(
    "The one rule everything in the game follows, as a player tells it to a friend: who does what, and what happens then",
  ),
  move: z.string().describe("id of the move it uses"),
  hands: line(12, 160).describe("What one does all the time"),
  picture: line(20, 200).describe(
    "The one picture of it nobody takes for another game",
  ),
  turns: line(15, 180).describe(
    "What is always the same in games of this kind and is different here",
  ),
  nearest: line(15, 200).describe(
    "Which known kind of game comes closest, and what one plays differently, not only what looks different",
  ),
});
export type Spark = z.infer<typeof Spark>;
const Sparks = z.strictObject({
  obvious: z
    .array(line(10, 160))
    .min(6)
    .max(10)
    .describe(
      "What everybody answers to this wish first. Honest and complete, these are put aside",
    ),
  sparks: z.array(Spark).min(9).max(14),
  best: z
    .array(
      z.strictObject({
        n: z.int().min(1).describe("Place in sparks, from 1"),
        keeps: line(15, 200).describe(
          "Which word of the customer this is made of, in their word, and where one meets it in the spark",
        ),
        because: line(30, 260).describe(
          "What people do with each other or tell afterwards that no other game gives them",
        ),
      }),
    )
    .length(3),
});
export type Sparks = z.infer<typeof Sparks>;

/** How the one rule reaches into everything. Hits are made of one piece. */
export const reached = [
  "hands",
  "danger",
  "reward",
  "sound",
  "light",
  "place",
  "friends",
  "time",
] as const;
export const Law = z.strictObject({
  spark: z.int().min(1).max(14).describe("Which of the given sparks it is"),
  rule: line(20, 180).describe("The one rule, as a player tells it"),
  follows: z
    .array(
      z.strictObject({
        what: z.enum(reached),
        how: line(15, 200).describe("What it does there because of the rule"),
      }),
    )
    .min(4)
    .max(8)
    .describe("Where the rule is felt without being said"),
  without: line(20, 200).describe(
    "What is left of the game if one takes the rule away. If that is still a game, the rule carries nothing",
  ),
});
export type Law = z.infer<typeof Law>;

const wordsOf = (s: string) => [...new Set(terms(s).want)];
/** 0 to 1: how much of the shorter text is said in the other one too. */
export function overlap(a: string, b: string) {
  const [x, y] = [wordsOf(a), wordsOf(b)].sort((p, q) => p.length - q.length);
  if (x.length < 2) return 0;
  return x.filter((w) => y.some((v) => same(v, w) >= 0.8)).length / x.length;
}
/** A Toastbrot and Brotscheiben share a word: one ends with what the other begins. */
function related(a: string, b: string) {
  if (same(a, b) >= 0.6) return true;
  for (let n = 4; n <= Math.min(a.length, b.length); n++)
    if (
      a.endsWith(b.slice(0, n)) ||
      b.endsWith(a.slice(0, n)) ||
      a.slice(-n) === b.slice(-n)
    )
      return true;
  return false;
}
const whole = (s: Spark) => `${s.law}. ${s.hands}. ${s.picture}`;
export const told = (s: Spark) => `${s.law} (${s.picture})`;

export function reviewSparks(
  answer: unknown,
  wish: { said: string[]; named?: string },
  hollow?: RegExp,
): { findings: string[]; sparks?: Spark[]; all?: Sparks } {
  const parsed = Sparks.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues.map(
        (i) => i.path.join(".") + ": " + i.message,
      ),
    };
  const { obvious, sparks, best } = parsed.data;
  const findings: string[] = [];
  const text = [
    ...obvious,
    ...sparks.flatMap((s) => [s.law, s.hands, s.picture, s.turns, s.nearest]),
    ...best.map((b) => b.because),
  ].join("\n");
  if (languageOf(text) !== languageOf(wish.said[0]))
    findings.push("The customer reads these. Write in their language");
  const empty = hollow ? [...new Set(text.match(hollow) ?? [])] : [];
  if (empty.length)
    findings.push(`Empty words: ${empty.join(", ")}. Say what happens instead`);
  if (
    wish.named &&
    text.toLowerCase().includes(wish.named.toLowerCase().trim())
  )
    findings.push(`Names of real games: ${wish.named}`);
  const known = new Set(moves.map((m) => m.id));
  const strange = sparks.filter((s) => !known.has(s.move)).map((s) => s.move);
  if (strange.length)
    findings.push(`move: there is no ${[...new Set(strange)].join(", ")}`);
  if (new Set(sparks.map((s) => s.move)).size < 6)
    findings.push(
      "sparks: at least six different moves. Go to corners you would not look in",
    );
  sparks.forEach((s, i) => {
    const first = obvious.find(
      (o) => overlap(o, `${s.law}. ${s.hands}`) >= 0.6,
    );
    if (first)
      findings.push(
        `Spark ${i + 1} is one of the first thoughts you put aside: "${first}"`,
      );
    const twin = sparks
      .slice(0, i)
      .findIndex((t) => overlap(whole(t), whole(s)) >= 0.55);
    if (twin >= 0)
      findings.push(`Sparks ${twin + 1} and ${i + 1} are the same idea`);
  });
  const chosen = best.map((b) => sparks[b.n - 1]);
  if (chosen.some((s) => !s))
    findings.push(`best: there are only ${sparks.length} sparks`);
  else {
    if (new Set(best.map((b) => b.n)).size < 3)
      findings.push("best: three different sparks");
    if (new Set(chosen.map((s) => s.move)).size < 3)
      findings.push(
        "best: three different moves, or it is one idea in colours",
      );
    // Brilliant and about something else is still about something else.
    const asked = terms(wish.said.join(". ").replace(thinking, ", ")).want;
    if (asked.length)
      best.forEach((b, i) => {
        // Chalk, a register and a bell are a school without saying the word, so it
        // is said here. Whether it is true is up to the critic who reads both.
        const has = wordsOf(b.keeps);
        if (!has.some((w) => asked.some((a) => related(a, w))))
          findings.push(
            `best.${i}.keeps: names nothing the customer asked for in spark ${b.n}`,
          );
      });
  }
  return { findings, sparks: chosen.filter(Boolean), all: parsed.data };
}

export function sparkRequest(
  wish: { said: string[]; named?: string },
  o: {
    facts?: unknown;
    earlier?: { title: string; special: string }[];
    sense?: Pick<Sense, "fantasy" | "body" | "hands" | "against" | "dull">;
    last?: { answer: unknown; findings: string[] };
  } = {},
) {
  const { reach, personal } = reachOf(wish.said, wish.named);
  return {
    task: o.last
      ? "Correct your answer. Change only what the findings name."
      : "Find ideas for this wish, no concepts yet. First write down what everybody would answer and put it aside. Then look for sparks: one rule each that the whole game can follow. Take moves you would not reach for first, put them on the thing the customer named and see what happens. Throw away in your head what only sounds clever. Then choose three.",
    customer: wish.said,
    reach: { [reach]: reaches[reach] },
    ...(personal ? { personal: personally } : {}),
    how: [
      "Hits are remembered for one rule one can say in a breath, and everything in them follows it: what frightens, what one hears, where the light is, what one wins. That is what makes them of one piece.",
      "Start from the thing the customer named: what does it do in real life that no game uses? What annoys, frightens or delights people about it? What sound does it make?",
      "The rule changes what players do, not what things look like. Another place, another animal, another colour is no idea.",
      "A rule is good when two friends would argue about how to use it, and when somebody new understands it by watching for five seconds.",
      "It must be small enough that one place and one thing to do show it.",
      "moves show how games became one of a kind. Take the way of thinking, never the game it came from. Their number of players does not prove that this is the reason.",
    ],
    moves: moves.map(({ id, move, why }) => ({ id, move, why })),
    ...(o.sense
      ? {
          understood: {
            use: "What the wish means. A rule that takes the fantasy away or that works as well with another hero is out.",
            fantasy: o.sense.fantasy,
            body: o.sense.body,
            hands: o.sense.hands,
            against: o.sense.against,
            dull: o.sense.dull,
          },
        }
      : {}),
    ...(o.facts ? { facts: o.facts } : {}),
    ...(o.earlier?.length ? { alreadyShown: o.earlier } : {}),
    ...(o.last ?? {}),
    schema: z.toJSONSchema(Sparks, { io: "input" }),
  };
}

/** Whether a concept really is made of one of the given rules. */
export function reviewLaw(
  law: Law | undefined,
  sparks: Spark[],
  shown: string,
) {
  if (!law) return ["law: say the one rule of this game and where it is felt"];
  const findings: string[] = [];
  const spark = sparks[law.spark - 1];
  if (!spark) findings.push(`law.spark: there are only ${sparks.length}`);
  else if (overlap(law.rule, whole(spark)) < 0.3)
    findings.push(
      `law.rule: nothing of spark ${law.spark} is left in it. The rule may get sharper, not another one`,
    );
  if (overlap(law.rule, shown) < 0.5)
    findings.push(
      "law.rule: the concept does not tell of it. The rule has to be what players do and see from the first seconds on",
    );
  const felt = new Set(law.follows.map((f) => f.what));
  if (felt.size < law.follows.length)
    findings.push("law.follows: every part once");
  if (!felt.has("danger") && !felt.has("reward"))
    findings.push(
      "law.follows: say what one wins or what goes wrong because of the rule",
    );
  if (
    ["sound", "light", "place"].filter((w) => felt.has(w as never)).length < 2
  )
    findings.push(
      "law.follows: two of sound, light and place follow the rule too, so it is felt and not explained",
    );
  return findings;
}
