/**
 * What it is like to play the finished game. Three tempers play the real place:
 * one does what every warning says, one listens to none, one is in between. What
 * differs between them says whether it matters how one plays, what they met says
 * whether danger is fair and whether there is a choice. The one who designs the
 * game gets the numbers and the story of the minutes, may let versions play
 * against each other and keeps what plays better. A bot is never thrilled: this
 * finds what cannot be fun, whether it is fun a person has to say. Knows no genre
 * and no single game.
 */
import {
  friendsIn,
  type Temper,
  tells,
  type Visit,
  visit,
} from "./stranger.ts";
import type { Settled } from "./bets.ts";
import type { Lesson, Said } from "./lessons.ts";
import type { GameSpec } from "./spec.ts";

export type Party = Record<Temper, Visit[]>;
export const fair = {
  /** Seconds between the first warning and the moment it hits. */
  lead: 1.5,
  /** Seconds until something was gained for the first time. */
  first: 45,
  /** Setbacks a minute for somebody who listens to everything. */
  often: 0.7,
  /** How much further one gets who listens, against one who never does. */
  pays: 0.1,
  /** Refusals and small mistakes a minute. */
  nagging: 8,
  /** Share of the time in which at most one thing could be done. */
  single: 0.7,
  /** Different answers of the world a minute. */
  answers: 3,
  /**
   * Things seen, done or asked for the first time between second 60 and 180.
   * Roblox counts who leaves before 60 s and who leaves before 180 s, and shows a
   * game to fewer people for it. Measured in our own games on 2026-12-30: the one
   * the owner liked at once has 7, a dull round 0 to 3, a full one 13 to 31.
   */
  fresh: 4,
};
/** The second window in which Roblox counts who leaves (create.roblox.com, discovery). */
const window = [60, 180] as const;
const mean = (l: number[]) =>
  l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
const two = (v: number) => Math.round(v * 100) / 100;
const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const good = new Set(["collect", "reward", "coins", "gate", "lap", "finish"]);
const nags = new Set(["deny", "fail"]);

/** Everybody plays twice, so that one unlucky minute is not taken for a rule. */
export async function playFun(
  place: string,
  spec: GameSpec,
  {
    minutes = 4,
    seeds = [1, 2],
    follow,
    go = visit,
  }: {
    minutes?: number;
    seeds?: number[];
    /** Visits that were already made by somebody in between. */
    follow?: Visit[];
    go?: typeof visit;
  } = {},
): Promise<Party> {
  const jobs = (["careful", "hasty", "follow"] as const)
    .filter((t) => t !== "follow" || !follow || tells(spec))
    .flatMap((t) => seeds.map((seed) => ({ t, seed })));
  const party: Party = {
    careful: [],
    hasty: [],
    follow: follow && !tells(spec) ? follow : [],
  };
  // Three at once, a game takes a core for itself.
  const next = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { t, seed } = job;
      party[t].push(await go(place, friendsIn(spec), seed, minutes, false, t));
    }
  };
  await Promise.all([next(), next(), next()]);
  return party;
}

export type Felt = {
  /** Per temper: how far, how often something went wrong, both a minute. */
  far: Record<Temper, number>;
  hits: Record<Temper, number>;
  /** Shortest warning before a hit, -1 when there was none. */
  lead?: number;
  /** Seconds until the first gain, of the slowest. */
  first: number;
  /** Things one could do at the same time, in the middle. */
  options: number;
  gains: number;
  nags: number;
  answers: number;
  warned: number;
  /** New things between second 60 and 180, not there if nobody stayed that long. */
  fresh?: number;
};
/** One number for how far somebody came: the count of the game, else coins, else gains. */
function reach(v: Visit, by: "parts" | "coins" | "gains"): number {
  if (by === "gains")
    return (v.beats ?? []).filter((b) => good.has(b.cue)).length / v.minutes;
  return (v.gained?.[by] ?? 0) / v.minutes;
}
export function feel(party: Party): Felt {
  const all = Object.values(party).flat();
  const by = all.some((v) => (v.gained?.parts ?? 0) > 0.05)
    ? "parts"
    : all.some((v) => (v.gained?.coins ?? 0) > 0)
      ? "coins"
      : "gains";
  const per = (f: (v: Visit) => number) =>
    Object.fromEntries(
      Object.entries(party).map(([t, vs]) => [t, two(mean(vs.map(f)))]),
    ) as Record<Temper, number>;
  const beats = (v: Visit, set: Set<string>) =>
    (v.beats ?? []).filter((b) => set.has(b.cue)).length / v.minutes;
  const leads = all.flatMap((v) => (v.hurts ?? []).map((h) => h.lead));
  const options = all.flatMap((v) => v.options ?? []).sort((a, b) => a - b);
  const sane = [...party.careful, ...party.follow];
  const stayed = sane.filter((v) => v.minutes * 60 >= window[1]);
  return {
    far: per((v) => reach(v, by)),
    hits: per((v) => (v.hurts ?? []).length / v.minutes),
    ...(leads.length ? { lead: Math.min(...leads) } : {}),
    first: Math.max(
      ...all.map((v) => {
        const at = [
          v.gained?.first ?? -1,
          (v.beats ?? []).find((b) => good.has(b.cue))?.at ?? -1,
        ].filter((t) => t >= 0);
        return at.length ? Math.min(...at) : v.minutes * 60;
      }),
    ),
    options: options[options.length >> 1] ?? 0,
    gains: two(mean(sane.map((v) => beats(v, good)))),
    nags: two(mean(sane.map((v) => beats(v, nags)))),
    answers: two(
      mean(
        sane.map(
          (v) =>
            new Set((v.beats ?? []).map((b) => b.cue + b.what)).size /
            v.minutes,
        ),
      ),
    ),
    warned: all.reduce(
      (n, v) => n + (v.beats ?? []).filter((b) => b.cue === "alert").length,
      0,
    ),
    ...(stayed.length
      ? {
          fresh: two(
            mean(
              stayed.map(
                (v) =>
                  v.news.filter((n) => n.at >= window[0] && n.at < window[1])
                    .length,
              ),
            ),
          ),
        }
      : {}),
  };
}

export type Weak = { what: string; weight: number; text: string };
/** What cannot be fun, the worst first. Every line says what was seen. */
export function weakIn(party: Party): Weak[] {
  const f = feel(party);
  const out: Weak[] = [];
  const add = (what: string, weight: number, text: string) =>
    out.push({ what, weight, text });
  const sane = [...party.careful, ...party.follow];
  const hits = sane.flatMap((v) => v.hurts ?? []);
  const sudden = hits.filter((h) => h.lead < fair.lead);
  if (sudden.length >= 2)
    add(
      "sudden",
      5,
      `${sudden.length} of ${hits.length} times it hit somebody who listens with ${sudden[0].lead < 0 ? "no warning at all" : `a warning only ${sudden[0].lead} s before`} ("${sudden[0].what}" at ${clock(sudden[0].at)}). One has to see it coming and be able to do something, ${fair.lead} s at least`,
    );
  const sent = hits.filter((h) => h.led);
  // Once can be chance: something bumped into them on the way to a marker.
  if (sent.length >= 2)
    add(
      "led",
      6,
      `The game itself sent them to the place where it hit them ("${sent[0].what}" at ${clock(sent[0].at)}): the marker or call of the warning stands there. A warning shows the way out, never the danger as a goal`,
    );
  // A bump now and then is no danger. Where there is one, it finds somebody every time.
  const danger = [party.careful, party.follow, party.hasty].some(
    (all) => all.length > 0 && all.every((v) => v.hurts?.length),
  );
  const span = Math.max(f.far.careful, f.far.hasty, 1e-6);
  const lead = (f.far.careful - f.far.hasty) / span;
  if (danger) {
    if (f.hits.careful >= f.hits.hasty && f.hits.careful > 0)
      add(
        "deaf",
        5,
        `Whoever does what every warning says is caught ${f.hits.careful} times a minute, whoever never listens ${f.hits.hasty}. The answer the game asks for does not save anybody. Read in the story what was asked and what happened: too late, two demands at once, or an answer without effect`,
      );
    if (lead < -fair.pays)
      add(
        "toothless",
        4,
        `Whoever ignores all danger gets further than whoever is careful (${f.far.hasty} against ${f.far.careful}). Being caught has to cost more than taking care, or taking care has to cost less time`,
      );
    else if (lead < fair.pays)
      add(
        "same",
        4,
        `It makes no difference how one plays: careful ${f.far.careful}, careless ${f.far.hasty}. Good play has to bring visibly more, by time, by price or by what one keeps`,
      );
  } else if (f.warned >= 6)
    add(
      "empty",
      2,
      `${f.warned} warnings and not once anything happened, not even to somebody who never listens. A danger that never comes is none after two minutes, and what is no danger sounds different from one`,
    );
  if (f.hits.careful > fair.often)
    add(
      "harsh",
      3,
      `Somebody who listens to everything is hit ${f.hits.careful} times a minute. That is punishment, not tension`,
    );
  const options = sane.flatMap((v) => v.options ?? []);
  const single = options.filter((n) => n <= 1).length / (options.length || 1);
  if (options.length >= 6 && single >= fair.single)
    add(
      "single",
      3,
      `In ${Math.round(single * 100)} % of the time there is at most one thing to do. Without a choice nobody makes a plan: let two or three things be open at once that differ in worth, danger or way`,
    );
  if (f.first > fair.first)
    add(
      "late",
      3,
      `The first gain comes after ${Math.round(f.first)} s, at most ${fair.first}`,
    );
  if (f.fresh !== undefined && f.fresh < fair.fresh)
    add(
      "stale",
      3,
      `Between second ${window[0]} and ${window[1]} only ${f.fresh} things happen for the first time, at least ${fair.fresh}. After the first minute everything has been seen, and this is where new players leave. Open something then: a place, a tool, a visitor, a twist of the rule. Not one more message`,
    );
  if (f.nags > fair.nagging)
    add(
      "nagging",
      2,
      `${f.nags} refusals and small mistakes a minute, even for somebody careful. Forgive more or show earlier what is wrong`,
    );
  if (f.answers < fair.answers)
    add(
      "mute",
      2,
      `Only ${f.answers} different answers of the world a minute. What one does often has to answer differently, by how well it went`,
    );
  return out.sort((a, b) => b.weight - a.weight);
}
export const badness = (weak: Weak[]) =>
  weak.reduce((sum, w) => sum + w.weight, 0);
/** One line of numbers, so versions can be laid beside each other. */
export const tellFelt = (f: Felt) =>
  `got ahead a minute: careful ${f.far.careful}, in between ${f.far.follow}, careless ${f.far.hasty}; hit a minute: ${f.hits.careful}, ${f.hits.follow}, ${f.hits.hasty}; shortest warning ${f.lead === undefined ? "none needed" : f.lead + " s"}; first gain after ${Math.round(f.first)} s; ${f.options} things to do at once; ${f.gains} gains, ${f.nags} refusals and mistakes, ${f.answers} different answers a minute${f.fresh === undefined ? "" : `; ${f.fresh} new things in minutes two and three`}`;

/** The minutes of one of them in words, what repeats is put together. */
export function storyOf(v: Visit, most = 60): string[] {
  const rows = [
    ...v.goals.map((g) => ({ at: g.at, say: `goal: ${g.what}` })),
    ...v.deeds.map((d) => ({ at: d.at, say: `does: ${d.what}` })),
    ...(v.beats ?? [])
      // What hit them stands there as a hit already, a good landing does not.
      .filter(
        (b) =>
          (b.cue !== "hurt" && b.cue !== "fall") ||
          (b.what !== "" &&
            !(v.hurts ?? []).some((h) => Math.abs(h.at - b.at) < 3)),
      )
      .map((b) => ({
        at: b.at,
        say:
          b.cue === "asks"
            ? `the screen asks: ${b.what}`
            : `${b.cue}${b.what ? `: ${b.what}` : ""}`,
      })),
    ...(v.hurts ?? []).map((h) => ({
      at: h.at,
      say: `HIT: ${h.what} (${h.lead < 0 ? "no warning" : `first warned ${h.lead} s before`}${h.led ? ", the marker had led here" : ""})`,
    })),
  ].sort((a, b) => a.at - b.at);
  const out: { at: number; say: string; n: number }[] = [];
  for (const row of rows) {
    const old = out.at(-1);
    if (old?.say === row.say) old.n++;
    else out.push({ ...row, n: 1 });
  }
  const lines = out.map(
    ({ at, say, n }) => `${clock(at)} ${say}${n > 1 ? ` (${n} times)` : ""}`,
  );
  if (lines.length <= most) return lines;
  // The minutes around a hit say most, the rest is cut.
  const hot = new Set<number>();
  out.forEach((row, i) => {
    if (row.say.startsWith("HIT"))
      for (let k = i - 12; k <= i + 3; k++) hot.add(k);
  });
  const kept = lines.map((l, i) => ({ l, i })).filter(({ i }) => hot.has(i));
  const rest = lines
    .map((l, i) => ({ l, i }))
    .filter(({ i }) => !hot.has(i))
    .slice(0, Math.max(10, most - kept.length));
  return [...kept, ...rest]
    .sort((a, b) => a.i - b.i)
    .slice(0, most + 20)
    .map(({ l }) => l);
}
export type Played = {
  party: Party;
  felt: Felt;
  weak: Weak[];
  /** What was bet on before the building, and what came out (bets.ts). */
  settled?: Settled[];
};
/** What a designer gets to read about it. */
export const reportOf = ({ party, felt, weak, settled }: Played) => ({
  numbers: tellFelt(felt),
  ...(settled?.length ? { bets: settled.map((s) => s.text) } : {}),
  weak: weak.map((w) => w.text),
  careful: party.careful[0] ? storyOf(party.careful[0]) : [],
  careless: party.hasty[0] ? storyOf(party.hasty[0], 30) : [],
});
export const judged = (party: Party): Played => ({
  party,
  felt: feel(party),
  weak: weakIn(party),
});

export const rowOf = ({ felt, weak }: Played) => ({
  numbers: tellFelt(felt),
  weak: weak.map((w) => w.text),
});
/** What clearly changed, also where no weakness came or went. */
const moved = (a: Felt, b: Felt) =>
  (["careful", "follow", "hasty"] as const).flatMap((t) => {
    const who = { careful: "careful", follow: "ordinary", hasty: "careless" }[
      t
    ];
    const far = Math.abs(b.far[t] - a.far[t]) > 0.15 * Math.max(a.far[t], 0.01);
    const hit = Math.abs(b.hits[t] - a.hits[t]) >= 0.3;
    return [
      ...(far
        ? [`${who} players get ${b.far[t]} ahead instead of ${a.far[t]}`]
        : []),
      ...(hit
        ? [`${who} players are hit ${b.hits[t]} times instead of ${a.hits[t]}`]
        : []),
    ];
  });
/** Which of two versions has less that cannot be fun, in one sentence. */
export function verdictOf(old: Played, now: Played): string {
  const [a, b] = [badness(old.weak), badness(now.weak)];
  const names = (list: Weak[], other: Weak[]) =>
    list
      .filter((w) => !other.some((x) => x.what === w.what))
      .map((w) => w.text.split(/[.(:]/)[0]);
  const gone = names(old.weak, now.weak);
  const fresh = names(now.weak, old.weak);
  return [
    b < a
      ? "It plays better"
      : b > a
        ? "It plays worse"
        : "No better, no worse",
    ...(gone.length ? [`gone: ${gone.join("; ")}`] : []),
    ...(fresh.length ? [`new: ${fresh.join("; ")}`] : []),
    ...moved(old.felt, now.felt),
  ].join(", ");
}

const side = (p: Played) => ({
  numbers: tellFelt(p.felt),
  weak: p.weak.map((w) => w.what),
  badness: badness(p.weak),
});
/** Numbers come from the engine. What did not measurably help is no lesson. */
export function lessonOf(
  said: Said,
  before: Played,
  after: Played,
): Lesson | string {
  const [a, b] = [side(before), side(after)];
  // Also if nothing is off the list yet: whoever listens is hit clearly less and
  // comes just as far.
  const safer =
    b.badness === a.badness &&
    before.felt.hits.careful - after.felt.hits.careful >= 0.3 &&
    after.felt.far.careful >= 0.85 * before.felt.far.careful;
  return b.badness < a.badness || safer
    ? { ...said, before: a, after: b }
    : "The test did not come out better than the one before, so this is no lesson yet";
}
