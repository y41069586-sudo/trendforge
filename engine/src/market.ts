/**
 * What the market of Roblox looks like in numbers: how crowded a kind of game is,
 * whether new games still get a chance in it, how well the good ones are liked,
 * how many people share a server, what passes cost and how far newcomers get.
 * Measured over tens of thousands of public games, stored without a single name.
 * It helps to judge an idea, it never says what the idea has to be: no number in
 * here has shown that a feature makes a game fun, and that is said along with it.
 */
import { readFileSync } from "node:fs";
import { z } from "zod";
import { doings } from "./brain.ts";
import { type About, type Doing, playsIn } from "./playbook.ts";
import { declined } from "./principles.ts";

const share = z.number().min(0).max(100);
const three = z.tuple([z.number(), z.number(), z.number()]);
const Passes = z.strictObject({
  /** Games whose shop was read. */
  games: z.int().min(12),
  count: z.int().min(1),
  /** A quarter costs less than low, a fifth more than high. Robux. */
  low: z.int(),
  mid: z.int(),
  high: z.int(),
});
export const Market = z
  .strictObject({
    checked: z.iso.date(),
    note: z.string().min(80),
    games: z.int().min(1000),
    playing: z.int(),
    /** What counts as a hit below. */
    hit: z.int(),
    kinds: z.array(
      z.strictObject({
        id: z.string().min(3),
        name: z.string().min(3).max(60),
        /** How a sentence names this kind, German and English. */
        words: z.string().min(3).max(300).optional(),
        games: z.int(),
        /** Share of everybody who plays. */
        players: share,
        /** Share of its players in games younger than half a year. */
        fresh: share,
        /** Share of its players in its biggest game. */
        top: share,
        /** New games somebody plays, and those that became hits. */
        rivals: z.int(),
        hits: z.int(),
        /** Against the average new game, pulled towards 1 where few were seen. */
        chance: z.number(),
        like: share,
        best: share,
        server: three,
        passes: Passes.optional(),
      }),
    ),
    /** Which kinds the games belong to in which one mostly does this. */
    does: z.partialRecord(z.enum(doings), z.array(z.string()).min(1)),
    trends: z.array(
      z.strictObject({
        id: z.string(),
        words: z.string().min(3).max(300),
        says: z.string().min(40).max(260),
        games: z.int(),
        chance: z.number(),
      }),
    ),
    general: z
      .array(
        z.strictObject({
          for: z.array(z.enum(["concept", "lead", "critic"])).min(1),
          says: z.string().min(40).max(320),
        }),
      )
      .min(3),
    reach: z.strictObject({
      games: z.int(),
      badges: z.int(),
      /** Out of a hundred newcomers, the lower quarter, the middle, the upper one. */
      of: z.record(z.string(), three),
      minutes: z.array(z.tuple([z.int(), z.int()])),
    }),
    passes: Passes,
  })
  .superRefine((m, ctx) => {
    const known = new Set(m.kinds.map((k) => k.id));
    for (const [act, ids] of Object.entries(m.does))
      for (const id of ids)
        if (!known.has(id)) ctx.addIssue(`${act}: no such kind ${id}`);
  });
export const market = Market.parse(
  JSON.parse(
    readFileSync(new URL("../research/market.json", import.meta.url), "utf8"),
  ),
);
const test = (words: string) => new RegExp(`(?<![\\p{L}])(?:${words})`, "iu");
const kinds = market.kinds.map((k) => ({
  ...k,
  test: k.words ? test(k.words) : undefined,
}));
type Kind = (typeof kinds)[number];

/** The kinds an idea stands next to: what it is called first, then what one does. */
export function kindsOf(said: string[], about?: About, most = 2): Kind[] {
  const wish = said.join(". ");
  const named = kinds.filter((k) => k.test?.test(wish));
  const acts: Doing[] = playsIn(said, about, 2);
  const done = acts
    .flatMap((a) => (market.does[a] ?? []).slice(0, 2))
    .map((id) => kinds.find((k) => k.id === id)!);
  return [...new Set([...named, ...done])].slice(0, most);
}

const odds = (chance: number) =>
  chance >= 1.25
    ? "more often than elsewhere"
    : chance <= 0.8
      ? "less often than elsewhere"
      : "about as often as elsewhere";
export const marketRule =
  "market was measured in public games. It shows how full a kind is and what is usual, not what is fun: these numbers go together with success, nobody has shown that they cause it. Use them to say more clearly what makes this game different and to pick usual numbers. The wish of the customer beats them. Never change the idea because of a number.";

/** What one role needs to know about the market around an idea. */
export function marketFor(
  part: "concept" | "lead" | "critic",
  said: string[],
  about?: About,
) {
  const near = kindsOf(said, about);
  const wish = [...said, about?.text ?? ""].join(". ");
  const off: string[] = declined(said.join(". "));
  const sells = !off.includes("shop") && !off.includes("economy");
  const around = near.map((k) => {
    const crowd = `${k.rivals} games from the last half year have players there, ${k.hits} of them reached ${market.hit} at once, ${odds(k.chance)}. ${k.fresh}% of its players are in games younger than that${k.top >= 45 ? `, but ${k.top}% are in one single game` : ""}`;
    const liked = `Half of the played ones are liked by more than ${k.like} of 100, the best tenth by ${k.best}`;
    const [few, usual, many] = k.server;
    const room = `Usual servers hold ${usual} people, most between ${few} and ${many}`;
    const shop =
      sells && k.passes
        ? `Shops have ${k.passes.count} passes, usual prices ${k.passes.low} to ${k.passes.high} Robux, the middle one ${k.passes.mid}`
        : undefined;
    return {
      kind: k.name,
      ...(part === "concept" ? { crowd } : {}),
      liked,
      ...(part === "critic" ? {} : { room }),
      ...(part === "lead" && shop ? { shop } : {}),
    };
  });
  const trends =
    part === "concept"
      ? market.trends
          .filter((t) => test(t.words).test(wish))
          .map((t) => t.says)
          .slice(0, 3)
      : [];
  const { of, minutes, games } = market.reach;
  const reach =
    part === "concept"
      ? undefined
      : `How many of 100 newcomers of a day earn a badge for something (${games} games that count newcomers, middle and usual range, some badges ask for much): ${[
          ...Object.entries(of)
            // Nobody buys anything in a game without a shop.
            .filter(([what]) => sells || what !== "buying")
            .map(
              ([what, [low, mid, high]]) =>
                `${what} ${mid} (${low} to ${high})`,
            ),
          ...minutes.map(([m, n]) => `${m} minutes of play ${n}`),
        ].join(
          ", ",
        )}. What only comes later is seen by few: the best of this game belongs before it`;
  return {
    marketRule,
    market: {
      ...(around.length ? { around } : {}),
      ...(trends.length ? { trends } : {}),
      ...(reach ? { reach } : {}),
      general: market.general
        .filter((g) => g.for.includes(part))
        .map((g) => g.says),
    },
  };
}
