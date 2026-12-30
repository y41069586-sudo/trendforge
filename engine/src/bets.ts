/**
 * What the studio bets on before anything is built. An idea that is fun has
 * consequences one can count: whoever pays attention gets further, the first find
 * comes soon, there are two things to do at once. The blueprint names those numbers
 * and the rule of the game that shall bring them. Afterwards the three tempers of
 * fun.ts play the finished game, and what came out is laid beside the bet. A bet is
 * never changed so that it fits: the game is. Knows no genre and no single game.
 */
import { z } from "zod";
import { fair, type Felt, type Played, type Weak } from "./fun.ts";

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
type Measure = {
  /** What the number means, for whoever bets. */
  says: string;
  unit: string;
  /** Which way is better, so "at most" and "at least" never have to be asked. */
  better: "more" | "less";
  from: (f: Felt) => number | undefined;
  /** No bet may ask less of the game than what holds for every game. */
  floor: number;
  /** What nobody can keep. */
  most: number;
  /** General weaknesses of fun.ts that say the same already. */
  same: string[];
  /** Whether it only means something where one can be hurt. */
  danger?: boolean;
};
const hurts = (f: Felt) => f.hits.careful + f.hits.follow + f.hits.hasty > 0;
export const measures = {
  attention: {
    says: "How much further in percent somebody gets who heeds every warning, against somebody who heeds none",
    unit: "%",
    better: "more",
    from: (f) => {
      const span = Math.max(f.far.careful, f.far.hasty);
      return span > 0 && hurts(f)
        ? Math.round(((f.far.careful - f.far.hasty) / span) * 100)
        : undefined;
    },
    floor: fair.pays * 100,
    most: 80,
    same: ["toothless", "same"],
    danger: true,
  },
  careless: {
    says: "How often a minute danger catches somebody who heeds nothing",
    unit: "times a minute",
    better: "more",
    from: (f) => f.hits.hasty,
    floor: 0.2,
    most: 6,
    same: ["empty"],
    danger: true,
  },
  careful: {
    says: "How often a minute danger still catches somebody who heeds everything",
    unit: "times a minute",
    better: "less",
    from: (f) => (hurts(f) ? f.hits.careful : undefined),
    floor: fair.often,
    most: 0,
    same: ["deaf", "harsh"],
    danger: true,
  },
  warning: {
    says: "Seconds between the first sign of danger and the moment it hits, at the shortest",
    unit: "s",
    better: "more",
    from: (f) => f.lead,
    floor: fair.lead,
    most: 20,
    same: ["sudden"],
    danger: true,
  },
  first: {
    says: "Seconds until the slowest has gained, opened or finished something for the first time",
    unit: "s",
    better: "less",
    from: (f) => Math.round(f.first),
    floor: fair.first,
    most: 3,
    same: ["late"],
  },
  fresh: {
    says: "How many things are seen, done or asked for the first time between second 60 and 180, where new players decide to stay",
    unit: "things",
    better: "more",
    from: (f) => f.fresh,
    floor: fair.fresh,
    most: 40,
    same: ["stale"],
  },
  gains: {
    says: "How often a minute somebody gains, opens or finishes something",
    unit: "times a minute",
    better: "more",
    from: (f) => f.gains,
    floor: 0.5,
    most: 60,
    same: [],
  },
  choice: {
    says: "How many different things one could do at the same time, most of the time",
    unit: "things",
    better: "more",
    from: (f) => f.options,
    floor: 1,
    most: 12,
    same: ["single"],
  },
  answers: {
    says: "How many different answers the world gives a minute: sounds, words, movements for what one did",
    unit: "a minute",
    better: "more",
    from: (f) => f.answers,
    floor: fair.answers,
    most: 40,
    same: ["mute"],
  },
} satisfies Record<string, Measure>;
export type Name = keyof typeof measures;
const names = Object.keys(measures) as [Name, ...Name[]];
const all: Record<Name, Measure> = measures;

export const Bet = z.strictObject({
  measure: z.enum(names),
  value: z
    .number()
    .min(0)
    .max(100)
    .describe("What the finished game reaches when three people play it"),
  because: line(25, 260).describe(
    "Which rule of this game brings it, with its number: what one gains, loses or keeps by it",
  ),
  otherwise: line(20, 220).describe(
    "What you change first if it comes out worse. A rule, a price, a way, never the bet",
  ),
});
export type Bet = z.infer<typeof Bet>;

/** Systems out of which somebody comes after players. */
const hunting =
  /^(?:npc\/(?:foes|hunter|stalker|giant)|world\/hiding|combat\/)/;
const flat = (s: string) =>
  (s.toLowerCase().match(/[\p{L}\d]+/gu) ?? []).join(" ");
const beats = (m: Measure, a: number, b: number) =>
  m.better === "more" ? a >= b : a <= b;

/** Bets that are missing, that nobody could lose or that say nothing. */
export function reviewBets(
  bets: readonly Bet[],
  { mood, systems }: { mood?: string; systems: readonly string[] },
): string[] {
  const out: string[] = [];
  const has = (n: Name) => bets.some((b) => b.measure === n);
  if (bets.length < 3)
    out.push(
      "bets: name at least three numbers by which one will see that this game is fun, before it is built",
    );
  for (const n of ["first", "choice"] as const)
    if (!has(n)) out.push(`bets: ${n} is missing. ${all[n].says}`);
  if (mood === "scary" || systems.some((id) => hunting.test(id)))
    for (const n of ["attention", "careless"] as const)
      if (!has(n))
        out.push(
          `bets: something comes after players here, so ${n} belongs to it. ${all[n].says}`,
        );
  for (const [i, b] of bets.entries()) {
    const m = all[b.measure];
    const at = `bets ${b.measure}: `;
    if (bets.findIndex((x) => x.measure === b.measure) !== i)
      out.push(at + "it is there twice");
    if (!beats(m, b.value, m.floor))
      out.push(
        `${at}${b.value} ${m.unit} asks less than what holds for every game (${m.better === "more" ? "at least" : "at most"} ${m.floor})`,
      );
    if (!beats(m, m.most, b.value))
      out.push(`${at}nobody reaches ${b.value} ${m.unit}`);
    if (flat(b.because) === flat(b.otherwise))
      out.push(at + "otherwise repeats because");
    if (/\b(?:bets?|expectations?|wetten?|erwartung\w*)\b/i.test(b.otherwise))
      out.push(at + "otherwise changes the game, never the bet");
  }
  const reasons = bets.map((b) => flat(b.because));
  if (new Set(reasons).size !== reasons.length)
    out.push("bets: two of them have the same reason, each needs its own rule");
  return out;
}

export type Settled = {
  measure: Name;
  said: number;
  /** Not there if nothing happened that could be counted. */
  came?: number;
  kept: boolean;
  text: string;
};
/** What was bet and what came out. A tenth beside it still counts as kept. */
export function settle(bets: readonly Bet[], felt: Felt): Settled[] {
  return bets.map((b) => {
    const m = all[b.measure];
    const came = m.from(felt);
    const slack = b.value * 0.1;
    const kept =
      came !== undefined &&
      beats(m, came, m.better === "more" ? b.value - slack : b.value + slack);
    const bet = `${m.says}: ${m.better === "more" ? "at least" : "at most"} ${b.value} ${m.unit} was the bet`;
    return {
      measure: b.measure,
      said: b.value,
      ...(came === undefined ? {} : { came }),
      kept,
      text: kept
        ? `The bet on ${b.measure} is won: ${bet}, ${came} came out`
        : came === undefined
          ? `The bet on ${b.measure} is lost: ${bet}, nothing happened that could be counted. It was to come from: ${b.because}`
          : `The bet on ${b.measure} is lost: ${bet}, ${came} came out. It was to come from: ${b.because} Look in the story why it does not. First idea from back then: ${b.otherwise}`,
    };
  });
}
/** Lost bets as weaknesses, unless the general ones say the same already. */
export function lost(
  settled: readonly Settled[],
  weak: readonly Weak[],
): Weak[] {
  return settled.flatMap((s) =>
    s.kept || weak.some((w) => all[s.measure].same.includes(w.what))
      ? []
      : [{ what: `bet-${s.measure}`, weight: 1, text: s.text }],
  );
}
/** The minutes that were played, beside what was bet on. */
export function held(played: Played, bets: readonly Bet[] = []): Played {
  if (!bets.length) return played;
  const settled = settle(bets, played.felt);
  // Played again they are settled again, never twice.
  const weak = played.weak.filter((w) => !w.what.startsWith("bet-"));
  return { ...played, settled, weak: [...weak, ...lost(settled, weak)] };
}
/** For whoever draws up the game: what can be bet on. */
export const betting = () =>
  names.map((measure) => {
    const m = all[measure];
    return {
      measure,
      says: m.says,
      unit: m.unit,
      ...(m.danger
        ? { only: "where something can catch or hurt players" }
        : {}),
      everyGame: `${m.better === "more" ? "at least" : "at most"} ${m.floor}`,
    };
  });
export const betRule =
  "bets come before the building: by which numbers will one see that this game is fun? Three people play the finished game, one heeds every warning, one none, one is in between, and the engine lays what came out beside your bet. Think the round through with your own prices, times and ways, then name the value and the rule that brings it. A bet nobody could lose says nothing, one the rules cannot bring will be lost.";
