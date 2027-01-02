import { spawn } from "node:child_process";
import { z } from "zod";
import { ENGINE_DIR } from "./gates.ts";
import type { GameSpec } from "./spec.ts";

/**
 * Ten minutes of somebody who does not know the game, played by a bot in the
 * exported place (scripts/stranger.luau). It answers one question the other
 * checks do not ask: how long does nothing new happen? A person has to answer
 * whether it is fun.
 */
const At = z.object({ at: z.number(), what: z.string() });
/** An empty table of Luau arrives as {}. */
const list = <T extends z.ZodType>(row: T) =>
  z.array(row).or(z.record(z.string(), z.never()).transform(() => []));
export const Visit = z.object({
  minutes: z.number(),
  /** Everything that happened for the first time. */
  news: z.array(At.extend({ kind: z.string() })),
  deeds: z.array(At).or(z.record(z.string(), z.never()).transform(() => [])),
  goals: z.array(At).or(z.record(z.string(), z.never()).transform(() => [])),
  stuck: z.object({ seconds: z.number(), goal: z.string(), at: z.number() }),
  /** Where a call led them and nothing was to be done. */
  empty: z
    .array(At)
    .or(z.record(z.string(), z.never()).transform(() => []))
    .optional(),
  /** The longest time in which the number beside the goal did not move while they worked. */
  counter: z
    .object({
      seconds: z.number(),
      what: z.string(),
      at: z.number(),
      deeds: z.number(),
    })
    .optional(),
  /** Second at which something said how far it is to the next thing, -1 never. */
  aimed: z.number().optional(),
  /** Shots placed by the game that show one near thing and nothing else. */
  blind: z
    .array(
      At.extend({ seconds: z.number(), share: z.number(), after: z.string() }),
    )
    .or(z.record(z.string(), z.never()).transform(() => []))
    .optional(),
  /** Work of a story that somebody alone who gets disturbed does over and over. */
  treads: z.array(At.extend({ to: z.number(), task: z.string() })).optional(),
  /** What went wrong for them, see fun.ts. lead is -1 without any warning. */
  hurts: list(
    At.extend({ lead: z.number(), led: z.boolean(), after: z.string() }),
  ).optional(),
  /** What the game answered and asked, in order. */
  beats: list(
    z.object({ at: z.number(), cue: z.string(), what: z.string() }),
  ).optional(),
  /** How far they got: parts of whatever the game counts, coins, first gain. */
  gained: z
    .object({ parts: z.number(), coins: z.number(), first: z.number() })
    .optional(),
  /** Different things one could do, looked at every ten seconds. */
  options: list(z.number()).optional(),
  purchases: z.number(),
  walking: z.number(),
  waiting: z.number(),
  coins: z
    .array(z.number())
    .or(z.record(z.string(), z.never()).transform(() => [])),
});
export type Visit = z.infer<typeof Visit>;

export const patience = {
  minutes: 10,
  /**
   * Seconds without anything new. The one game its customer was happy with at
   * once stays below 90, games that felt like work had gaps of five minutes.
   */
  quiet: 120,
  /** Seconds in which the goal stays the same and nothing answers. */
  stuck: 45,
  /** Seconds of work after which the number beside the goal has to have moved. */
  counter: 120,
  /** Times and seconds of the same work for one task of a story. */
  tread: { times: 10, seconds: 90 },
  findings: 3,
};
const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Friends come along where the game is made for playing together. */
export const friendsIn = (spec: GameSpec) =>
  spec.multiplayer
    ? Math.max(
        spec.multiplayer.min - 1,
        spec.multiplayer.progress === "team"
          ? Math.min(2, spec.multiplayer.max - 1)
          : 0,
      )
    : 0;

/** A story is played from its lobby to its last page, alone and with a friend. */
export const tells = (spec: GameSpec) =>
  spec.systems.some((s) => s.id === "story/chapters");

export type Temper = "careful" | "follow" | "hasty";
export function visit(
  place: string,
  friends: number,
  seed: number,
  minutes: number,
  story: boolean,
  temper: Temper = "follow",
) {
  return new Promise<Visit>((done, failed) => {
    const run = spawn(
      "lune",
      story
        ? [
            "run",
            "scripts/check-story.luau",
            place,
            ...(seed === 1 ? ["solo"] : []),
            "visit",
            String(minutes),
          ]
        : [
            "run",
            "scripts/stranger.luau",
            place,
            String(minutes),
            temper,
            String(seed),
            String(friends),
          ],
      // Half an hour: a slow machine is no fault of the game. With ten minutes a
      // flight that was fine went back to be repaired whenever others were built.
      { cwd: ENGINE_DIR, timeout: 1_800_000, killSignal: "SIGKILL" },
    );
    let out = "",
      err = "";
    run.stdout.on("data", (d) => (out += d));
    run.stderr.on("data", (d) => (err += d));
    run.on("error", failed);
    run.on("close", () => {
      const mark = "RISEBRICK_STRANGER ";
      const line = out.split("\n").find((l) => l.startsWith(mark));
      if (!line)
        return failed(Error((err || out || "It took too long").slice(0, 900)));
      done(Visit.parse(JSON.parse(line.slice(mark.length))));
    });
  });
}
/** Two strangers, so that one unlucky throw is not taken for a rule. */
export async function playTen(
  place: string,
  spec: GameSpec,
  minutes = patience.minutes,
) {
  const story = tells(spec);
  const [first, second, alone] = await Promise.all([
    visit(place, friendsIn(spec), 1, minutes, story),
    visit(place, friendsIn(spec), 2, minutes, story),
    // The two above know the way through a story. Somebody alone who lets go when
    // danger comes shows whether the work can be done at all.
    ...(story ? [visit(place, 0, 1, minutes, false)] : []),
  ]);
  if (alone) first.treads = treadsOf(alone);
  return [first, second];
}
/** Tasks at which the same work is done again and again and does not get done. */
export function treadsOf(v: Visit) {
  const { times, seconds } = patience.tread;
  return v.goals.flatMap((goal, i) => {
    const to = v.goals[i + 1]?.at ?? v.minutes * 60;
    const count = new Map<string, number>();
    for (const d of v.deeds)
      if (d.at >= goal.at && d.at < to)
        count.set(d.what, (count.get(d.what) ?? 0) + 1);
    const [what, n] = [...count].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
    return n >= times && to - goal.at >= seconds
      ? [{ at: goal.at, to, what: `${n} x "${what}"`, task: goal.what }]
      : [];
  });
}

export type Gap = { from: number; to: number };
export function gaps(v: Visit): Gap[] {
  const end = v.minutes * 60;
  const times = [
    0,
    ...v.news.map((n) => n.at).filter((t) => t < end),
    end,
  ].sort((a, b) => a - b);
  return times.slice(1).map((to, i) => ({ from: times[i], to }));
}
export const longest = (v: Visit) =>
  gaps(v).reduce((a, b) => (b.to - b.from > a.to - a.from ? b : a));

/** At most three things, the one that costs the most time first. */
export function reviewVisits(visits: Visit[]): string[] {
  // The luckier of the two decides, what bores both is the fault of the game.
  const v = visits.reduce((a, b) => {
    const [x, y] = [longest(a), longest(b)];
    return y.to - y.from < x.to - x.from ? b : a;
  });
  const found: { lost: number; text: string }[] = [];
  for (const { from, to } of gaps(v)) {
    const lost = to - from;
    if (lost <= patience.quiet) continue;
    const count = new Map<string, number>();
    for (const d of v.deeds)
      if (d.at >= from && d.at < to)
        count.set(d.what, (count.get(d.what) ?? 0) + 1);
    const deeds = [...count]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([what, n]) => `${n} x "${what}"`);
    const goal = v.goals.filter((g) => g.at <= from + 1).at(-1)?.what;
    found.push({
      lost,
      text: `From ${clock(from)} to ${clock(to)} nothing happens for the first time.${deeds.length ? ` A stranger does ${deeds.join(", ")}.` : ""}${goal ? ` The goal says "${goal}".` : ""}`,
    });
  }
  const { seconds, goal, at } = v.stuck;
  if (seconds > patience.stuck)
    found.push({
      lost: seconds,
      text: `From ${clock(at)} on nothing answers for ${Math.round(seconds)} s while the goal says "${goal}".`,
    });
  for (const { at, what } of v.empty ?? [])
    found.push({
      lost: patience.quiet / 2,
      text: `At ${clock(at)} "${what}" calls them, they walk there and stand before it, but nothing can be done and nothing says why. The thing has to say what it waits for, and to wait less while somebody stands there.`,
    });
  if (v.counter && v.counter.seconds > patience.counter)
    found.push({
      lost: v.counter.seconds,
      text: `The line beside the goal says "${v.counter.what}" and does not move for ${Math.round(v.counter.seconds)} s from ${clock(v.counter.at)} on, though they did ${v.counter.deeds} things meanwhile. Everything that serves this goal has to count, the first time within a minute, and one has to see where it goes.`,
    });
  for (const { at, to, what, task } of visits.flatMap((x) => x.treads ?? []))
    found.push({
      lost: to - at,
      text: `From ${clock(at)} to ${clock(to)} somebody alone does ${what} for "${task}" and does not get done. Look at what a try gains and at what a break takes back: the first has to outweigh the second.`,
    });
  if (v.aimed === -1 && !v.treads)
    for (const [what, n] of repeated(v))
      found.push({
        lost: patience.quiet,
        text: `They do "${what}" ${n} times and nothing says what for: no next thing with how far it is. Set Aim, AimHave and AimNeed (the next room, piece or guest and how many it takes) from the first minute on.`,
      });
  // One wrong shot is wrong for everybody, so both of them are asked.
  const shots = new Map<string, (typeof found)[number]>();
  for (const { at, what, seconds, share, after } of visits.flatMap(
    (x) => x.blind ?? [],
  ))
    if (seconds >= 1.5 && !shots.has(after))
      shots.set(after, {
        lost: patience.quiet + seconds,
        text: `At ${clock(at)}${after ? ` after "${after}"` : ""} the game places the camera so that ${Math.round(share * 100)} % of the picture is one near thing (${what}), ${Math.round(seconds)} s long. Place it where one sees the people and what they do, with nothing closer than 6 studs in between, and test the way there with a ray.`,
      });
  found.push(...shots.values());
  return found
    .sort((a, b) => b.lost - a.lost)
    .slice(0, patience.findings)
    .map((f) => f.text);
}
/** The work somebody did most, if they did it often enough to ask what for. */
const repeated = (v: Visit) => {
  const count = new Map<string, number>();
  for (const d of v.deeds) count.set(d.what, (count.get(d.what) ?? 0) + 1);
  return [...count]
    .filter(([, n]) => n >= patience.tread.times)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 1);
};
/** The first time it is repaired, after that it is said openly instead. */
export const afterPlay = (last: boolean, dull: string[]) => ({
  dull,
  issues: last ? [] : dull,
  pending: last ? dull.map((d) => "Ten minutes of play: " + d) : [],
});
/** What a designer should do about it. */
export const cure = `In the first ten minutes something new has to come at least every ${patience.quiet / 60} minutes: another place, another thing to do, a purchase that changes what one sees or can do. A higher number, more of the same or a shorter wait is nothing new. If the game has more to do than what was done, players do not know of it: give it a line in calls of ui/guide, with its spot of the map and the second after which it calls.`;
export const dullWish = (findings: string[]) =>
  [
    "Somebody who had never seen the game played it for ten minutes. Fix this and leave everything else as it is:",
    ...findings.map((f, i) => `${i + 1}. ${f}`),
    cure,
  ].join("\n");
