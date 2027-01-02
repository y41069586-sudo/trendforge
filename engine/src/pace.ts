import { z } from "zod";

/**
 * The numbers of a game as a table, and seven days played with them. This is
 * arithmetic over what the designer claims, not a playtest: how much a round
 * really brings is only known once somebody played it.
 */
const line = (min: number, max: number) => z.string().trim().min(min).max(max);
const Yield = z.strictObject({
  progress: z.number().min(0).max(1e9),
  coins: z.number().min(0).max(1e9),
});
export const Goal = z.strictObject({
  what: line(3, 100),
  by: z
    .enum(["progress", "coins", "repeats", "days"])
    .describe(
      "What it takes. progress adds up over all rounds, coins are spent, days is the day somebody plays",
    ),
  values: z
    .array(z.number().min(0).max(1e12))
    .min(1)
    .max(40)
    .describe("Rising thresholds, or prices"),
  again: z
    .boolean()
    .default(false)
    .describe(
      "After the last value the last step repeats, the last price is paid again",
    ),
  gives: line(3, 140).describe("What the player sees, gets or can do then"),
  in: z
    .string()
    .max(200)
    .describe(
      "Where these numbers stand in the game: 'id.key' with the id of a system or ability and a key of its config or tune, 'map.zones' for where the zones of a launch begin, or 'map.Start>First>Second' for the distances between areas, added up in studs",
    ),
});
export const Numbers = z.strictObject({
  unit: line(2, 20).describe("What progress is counted in"),
  repeat: z.int().min(3).max(900).describe("Seconds one round takes"),
  minutes: z.int().min(5).max(120).describe("Play time per day"),
  slow: Yield.describe("One round of a new player with nobody to help"),
  fast: Yield.describe("One round of practised players in a full server"),
  why: line(20, 400).describe("Where slow and fast come from"),
  goals: z.array(Goal).min(2).max(16),
});
export type Numbers = z.infer<typeof Numbers>;

export const limits = {
  /** Seconds until something happens that was not there before. */
  first: 90,
  /** Seconds of play in which nothing new happens. */
  drought: 480,
  days: 7,
};
type Moment = { day: number; second: number; what: string };
export function play(n: Numbers, yields: Numbers["slow"], days = limits.days) {
  const moments: Moment[] = [];
  let progress = 0,
    coins = 0,
    repeats = 0;
  const next = n.goals.map((g) => ({ g, i: 0, base: 0 }));
  /** The value a goal waits for, undefined once it is used up. */
  const target = (s: (typeof next)[number]) =>
    s.i < s.g.values.length ? s.base + s.g.values[s.i] : undefined;
  const reach = (day: number, second: number) => {
    // Cheap things first, one after the other, like somebody who shops.
    for (;;) {
      const open = next
        .filter((s) => target(s) !== undefined)
        .filter((s) =>
          s.g.by === "coins"
            ? coins >= s.g.values[s.i]
            : { progress, repeats, days: day }[s.g.by] >= target(s)!,
        )
        .sort((a, b) => a.g.values[a.i] - b.g.values[b.i]);
      const s = open[0];
      if (!s) return;
      if (s.g.by === "coins") coins -= s.g.values[s.i];
      s.i++;
      if (s.g.again && s.i === s.g.values.length) {
        // Prices are paid each time, thresholds go on from the last one.
        if (s.g.by !== "coins") s.base += s.g.values[s.i - 1];
        s.i = s.g.values.length > 1 ? s.g.values.length - 1 : 0;
        // A list that starts over keeps the length of its last step.
        if (s.g.values.length > 1 && s.g.by !== "coins")
          s.base -= s.g.values[s.i - 1];
      }
      moments.push({ day, second, what: s.g.what });
      if (moments.length > 20000) return;
    }
  };
  const rounds = Math.floor((n.minutes * 60) / n.repeat);
  for (let day = 1; day <= days; day++) {
    reach(day, 0);
    for (let r = 1; r <= rounds; r++) {
      progress += yields.progress;
      coins += yields.coins;
      repeats++;
      reach(day, r * n.repeat);
    }
  }
  const length = rounds * n.repeat;
  const at = (m: Moment) => (m.day - 1) * length + m.second;
  const earned = moments.filter((m) => at(m) > 0);
  let drought = 0,
    from = 0;
  for (const t of [...earned.map(at), days * length]) {
    drought = Math.max(drought, t - from);
    from = t;
  }
  const seen = new Set<string>();
  return {
    first: earned.length ? at(earned[0]) : Infinity,
    drought,
    days: Array.from({ length: days }, (_, i) => {
      const today = moments.filter((m) => m.day === i + 1);
      const fresh = [...new Set(today.map((m) => m.what))].filter(
        (w) => !seen.has(w),
      );
      fresh.forEach((w) => seen.add(w));
      return { day: i + 1, moments: today.length, fresh };
    }),
  };
}
const time = (s: number) =>
  s === Infinity
    ? "never"
    : s < 120
      ? `${s} s`
      : `${Math.round(s / 6) / 10} min`;
/** What a week with these numbers would feel like, in words the designer can act on. */
// "+10% coins" is a number, "a second oven" is something to look forward to.
const bare =
  /^(?:[\d\s.,+x×%/-]|\b(?:more|better|faster|higher|stronger|extra|double|twice|triple|times|boost|bonus|coins?|cash|money|gold|damage|speed|power|income|strength|luck|points?|per|second|minute|an?|and|the|of|for|to|percent)\b)+$/i;
/** `first` judges only the first minutes: a core has no week yet. */
export function reviewNumbers(n: Numbers, core: number, first = false) {
  const findings: string[] = [];
  if (n.repeat < core / 2 || n.repeat > core * 2)
    findings.push(
      `numbers.repeat: the concept repeats every ${core} seconds, not every ${n.repeat}`,
    );
  if (n.fast.progress < n.slow.progress || n.fast.coins < n.slow.coins)
    findings.push("numbers: practice must not bring less than being new");
  for (const [i, g] of n.goals.entries())
    if (g.values.some((v, k) => k > 0 && v <= g.values[k - 1]))
      findings.push(`numbers.goals.${i}.values have to rise`);
    else if (g.again && !g.values.at(-1))
      findings.push(`numbers.goals.${i}: only a value above 0 can start over`);
  const bought = n.goals.filter((g) => g.by === "coins");
  const plain = bought.filter((g) => bare.test(g.gives.trim()));
  if (plain.length * 2 > bought.length)
    findings.push(
      `numbers: ${plain.map((g) => g.what).join(", ")} are only a higher number, say and build what one sees, hears or can do afterwards`,
    );
  if (findings.length) return { findings };
  const slow = play(n, n.slow);
  const fast = play(n, n.fast);
  for (const [who, week] of [
    ["a new player alone", slow],
    ["practised players in a full server", fast],
  ] as const) {
    if (week.first > limits.first)
      findings.push(
        `numbers: ${who} wait ${time(week.first)} for the first reward, at most ${limits.first} s`,
      );
    if (first) continue;
    if (week.drought > limits.drought)
      findings.push(
        `numbers: ${who} get nothing new for ${time(week.drought)}, at most ${limits.drought / 60} min`,
      );
    const empty = week.days.filter((d) => !d.moments).map((d) => d.day);
    if (empty.length)
      findings.push(
        `numbers: nothing happens for ${who} on day ${empty.join(", ")}`,
      );
  }
  if (!first && !slow.days.slice(1).some((d) => d.fresh.length))
    findings.push(
      "numbers: from day 2 to 7 nothing comes that day 1 did not have, a goal by days or a far one is missing",
    );
  return { findings, slow, fast };
}
export type Week = ReturnType<typeof play>;
