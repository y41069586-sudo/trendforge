/**
 * The gate between the core and the rest of the game. Completeness is checked
 * elsewhere, here somebody who knows nothing about the game sees ten seconds of
 * it, others look at it next to real games, and the engine counts. The gate stays
 * shut until all nine hold. After six rounds the bar is not lowered, the report
 * says what does not hold. Knows no genre and no single game.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { z } from "zod";
import type { Bar } from "./bar.ts";
import { type Bet, held } from "./bets.ts";
import type { Concept } from "./concept.ts";
import { type Life, lifeOf, secondVisit, tellLife } from "./alive.ts";
import { roughThings } from "./detail.ts";
import { foreignIn } from "./essence.ts";
import { closeShots, photograph, type Picture, type Shot } from "./eyes.ts";
import { dead } from "./inside.ts";
import {
  badness,
  judged as feltBy,
  type Played,
  playFun,
  tellFelt,
} from "./fun.ts";
import { playTen } from "./stranger.ts";
import type { Studio } from "./blueprint.ts";
import { plainThings } from "./plain.ts";
import { isLittle } from "./who.ts";
import type { GameSpec } from "./spec.ts";
import type { Visit } from "./stranger.ts";

export const maxRounds = 6;
/** The finished game around a core passed the gate before, two looks are enough. */
export const grownRounds = 2;
const line = (min: number, max: number) => z.string().trim().min(min).max(max);

/** What a new player goes through first. Its first person is the one one sees. */
const first = /^first seconds/i;
/**
 * One picture a second of the first seconds, otherwise of the core action. A
 * story is filmed as it is really played, from the first thing one touches: a
 * scenario puts its player into the world and the lobby still talks to them.
 */
export function filmOf(spec: GameSpec, scenario?: string): Shot[] {
  if (spec.systems.some((s) => s.id === "story/chapters"))
    return Array.from({ length: 10 }, (_, i) => ({
      name: `film-${i + 1}`,
      shows: `Second ${i + 1} of play`,
      moment: `hands:${i + 1}`,
    }));
  const list = spec.scenarios ?? [];
  const opening = list.findIndex((s) => first.test(s.name));
  const n = Math.max(
    0,
    opening < 0 ? list.findIndex((s) => s.name === scenario) : opening,
  );
  if (!list.length) return [];
  return Array.from({ length: 10 }, (_, i) => ({
    name: `film-${i + 1}`,
    shows: `Second ${i + 1} of play`,
    moment: `film:${n + 1}@${i * 11}`,
  }));
}

// The fresh viewer ----------------------------------------------------------
export const Viewer = z.strictObject({
  doing: line(8, 300).describe(
    "What the player does with their hands, in own words",
  ),
  why: line(8, 300).describe(
    "What for: what they want to reach or get away from",
  ),
  feeling: z
    .array(line(3, 40))
    .min(1)
    .max(3)
    .describe(
      "What you feel while watching, honestly, also boredom or confusion",
    ),
  next: line(8, 300).describe(
    "What you would do next, where to go and what tells you",
  ),
  lost: line(3, 300).describe(
    "Where you did not know what is going on, or: nowhere",
  ),
  blocks: z
    .array(z.strictObject({ picture: line(1, 60), thing: line(3, 160) }))
    .max(8)
    .describe(
      "Things that look put together from boxes or unfinished, near and far",
    ),
  usable: z
    .array(z.strictObject({ picture: line(1, 60), thing: line(3, 120) }))
    .max(16)
    .describe(
      "Everything that looks as if one could press, open, enter, take or use it",
    ),
  way: z
    .strictObject({
      seen: z.boolean(),
      because: line(8, 240).describe(
        "What shows the way, or why there is none",
      ),
    })
    .describe(
      "On the phone pictures only: does one see where to go and what the goal is",
    ),
});
export type Viewer = z.infer<typeof Viewer>;
export const viewerRequest = (pictures: Picture[]) => ({
  task: "You have never heard of this game. film-1 to film-10 are ten seconds of somebody playing it, one picture a second. The others show places from close and the first look on a phone. Say what you see. Nobody told you anything about it, so do not guess what it could be meant to be.",
  rules: [
    "Only what the pictures show. Say plainly when you do not understand something, that is what you are here for.",
    "Do not be kind. Whoever made it needs the truth.",
    "Words on the screen count as far as they can be read.",
    "The small people in one plain colour per limb stand in for the avatars of the players. They are not part of the game and no blocks.",
  ],
  // What a picture is meant to show would already be an answer.
  pictures: pictures.map((p) => ({ name: p.name, file: p.file })),
  schema: z.toJSONSchema(Viewer),
});

// The judge: only words against words ---------------------------------------
const Verdict = z.strictObject({
  holds: z.boolean(),
  because: line(12, 300),
  change: line(0, 400).describe("What exactly would make it hold, or: nothing"),
});
export const Judged = z.strictObject({
  doing: Verdict.describe("The viewer named what one does"),
  why: Verdict.describe("The viewer named what for"),
  feeling: Verdict.describe(
    "One of the viewer's feelings is the promised one, in other words is fine, only close to it is not",
  ),
  way: Verdict.describe("The viewer found way and goal on the phone"),
});
export const judgeRequest = (concept: Concept, viewer: Viewer) => ({
  task: "Somebody who knew nothing saw ten seconds of this game and said what they saw. Hold their words against what the game promises. You see no pictures and you do not help.",
  promised: {
    action: concept.core.action,
    feels: concept.core.feels,
    mood: concept.mood,
    pitch: concept.pitch,
  },
  viewer: {
    doing: viewer.doing,
    why: viewer.why,
    feeling: viewer.feeling,
    next: viewer.next,
    lost: viewer.lost,
    way: viewer.way,
  },
  schema: z.toJSONSchema(Judged),
});

// Next to real games ----------------------------------------------------------
export const Order = z.strictObject({
  order: z
    .array(
      z.strictObject({
        picture: z.string(),
        because: line(12, 240),
      }),
    )
    .describe("All pictures, the one you would click first at the top"),
  lift: line(20, 500).describe(
    "What the last one would need to stand with the first",
  ),
});
/** Ours among the real ones, under names that give nothing away. */
export async function lineup(
  ours: string,
  bar: Bar,
  dir: string,
  round: number,
) {
  mkdirSync(dir, { recursive: true });
  const all = [ours, ...bar.hits.slice(0, 5).map((h) => h.file)].map(
    (file) => ({
      file,
      // By what is on it: the same pictures stand in the same order when a build
      // goes on in another folder, so an answer never lands on the wrong one.
      key: createHash("sha256")
        .update(String(round))
        .update(readFileSync(file))
        .digest("hex"),
    }),
  );
  all.sort((a, b) => a.key.localeCompare(b.key));
  return Promise.all(
    all.map(async ({ file, key }, i) => {
      const name = "picture-" + "abcdef"[i];
      const copy = join(dir, `${round}-${name}.png`);
      // Black bars, size and sharpness would give away which one is ours.
      const cut = await sharp(file)
        .trim({ background: "#000000", threshold: 18 })
        .toBuffer()
        .catch(() => file);
      await sharp(cut).resize(480, 270, { fit: "cover" }).png().toFile(copy);
      return { name, file: copy, print: key.slice(0, 8), own: file === ours };
    }),
  );
}
export const orderRequest = (
  pictures: { name: string; file: string; print: string }[],
) => ({
  task: "These are pictures of different games. Order them from the one you would click first to the one you would scroll past. Judge light, shapes, how full and how cared for it looks, and whether one sees what it is about.",
  pictures: pictures.map(({ name, file, print }) => ({ name, file, print })),
  schema: z.toJSONSchema(Order),
});

// The nine conditions -------------------------------------------------------
export type Row = {
  n: number;
  what: string;
  /** Undefined when nobody could look. An unknown is never a yes. */
  holds?: boolean;
  because: string;
  /** What has to change, for the next round. */
  change: string[];
};
export type Passed = {
  round: number;
  open: boolean;
  rows: Row[];
  /** What somebody met who only stood there. Told to the director, never a no. */
  life?: string;
  /** Which version of the game went through. */
  version?: number;
};
export const conditions = [
  "A fresh viewer understands after ten seconds what one does and why",
  "The action still changes the twentieth time",
  "Next to real games ours is not the weakest picture",
  "Everything that looks usable works",
  "Nothing looks like blocks, not even from close",
  "Way and goal can be seen, also on a phone",
  "The promised feeling arrives without being named",
  "Playing it is fair, good play pays and there is something to choose",
  "It is a game one starts again and not a film: dealt anew, growing, with the own figure in it",
] as const;

/** Whether the second ten times are still worth it, from five minutes of play. */
export function twentieth(visits: Visit[]): {
  holds: boolean;
  because: string;
} {
  const good = visits.map((v) => {
    const count = new Map<string, number[]>();
    for (const d of v.deeds)
      count.set(d.what, [...(count.get(d.what) ?? []), d.at]);
    const [what, times] = [...count].sort(
      (a, b) => b[1].length - a[1].length,
    )[0] ?? ["", []];
    // From the eleventh time on, or the second half when it is rarer.
    const from = times[10] ?? (v.minutes * 60) / 2;
    const to = times[19] ?? v.minutes * 60;
    return {
      what,
      times: times.length,
      news: v.news.filter((n) => n.at > from && n.at <= to).map((n) => n.what),
    };
  });
  const best = good.sort((a, b) => b.news.length - a.news.length)[0];
  if (!best)
    return { holds: false, because: "Nobody played it for five minutes" };
  const often =
    best.times >= 20
      ? "between the 11th and 20th time"
      : "in the second half of five minutes";
  return best.news.length >= 2
    ? {
        holds: true,
        because: `"${best.what}" ${best.times} times, new ${often}: ${best.news.slice(0, 4).join(", ")}`,
      }
    : {
        holds: false,
        because: `"${best.what}" ${best.times} times, ${best.news.length ? "only " + best.news[0] : "nothing"} new ${often}`,
      };
}

export type Looks = {
  viewer?: Viewer;
  judged?: z.infer<typeof Judged>;
  /** Place of our picture, 1 is the best, of how many. */
  place?: { at: number; of: number; because: string; lift: string };
};
/** Puts what was seen and what was counted into nine answers. */
export function judge(
  spec: GameSpec,
  looks: Looks,
  counted: {
    round: number;
    visits: Visit[];
    /** What it was like for a careful and a careless player. */
    played?: Played;
    /** Why the test players could not play, which says nothing about the game. */
    broken?: string;
    /** Usable looking things that do nothing. */
    dead: string[];
    /** Numbers of the version that was tried before the build. */
    tried?: string;
    /** The map of the approved core around which it was built. */
    approved?: GameSpec["world"];
    /** Things somebody saw from close and found ready. */
    fine?: string[];
    /** Only the core stands yet. */
    early?: boolean;
    /** What the concept says is another one each time. */
    dealt?: string[];
    /** What the place is like for somebody who does nothing. */
    life?: Life;
  },
): Passed {
  const { viewer, judged, place } = looks;
  const unseen = "Nobody could look at pictures";
  const again = counted.broken
    ? {
        holds: false,
        because: `The test player broke down, that is the fault of the engine and not of the game: ${counted.broken}`,
      }
    : twentieth(counted.visits);
  // The toy only proves the rule. Whether the game kept it, the game has to show.
  if (counted.tried)
    again.because += `. As a toy before the build: ${counted.tried}`;
  const rough = [
    ...roughThings(spec, counted.fine),
    ...(spec.world?.site
      ? plainThings(spec.world, counted.approved, isLittle(spec))
      : []),
  ];
  const lost = viewer
    ? viewer.blocks.map((b) => `${b.thing} (${b.picture})`)
    : [];
  const foreign = foreignIn(spec, counted.early);
  // A dice in the code proves nothing when nobody notices that it was thrown.
  const second = counted.broken ? undefined : secondVisit(counted.visits);
  if (second?.film && counted.dealt?.length)
    foreign.push(
      `The concept promises that these are dealt anew: ${counted.dealt.join("; ")}. Two visits of five minutes met the same things in the same order (${second.fresh.length ? "only new: " + second.fresh.join(", ") : "nothing new at all"}). Deal it where the player sees it, early enough that they meet it`,
    );
  const both = judged && [judged.doing, judged.why];
  const rows: Omit<Row, "n" | "what">[] = [
    both
      ? {
          holds: both.every((v) => v.holds),
          because: `"${viewer!.doing}" "${viewer!.why}"`,
          change: both
            .filter((v) => !v.holds)
            .map((v) => v.change || v.because),
        }
      : { because: unseen, change: [] },
    {
      ...again,
      change: again.holds
        ? []
        : [
            "Let the core action change with practice: tighter, faster, a new danger or a new answer of the world after some successes",
          ],
    },
    place
      ? {
          holds: place.at < place.of,
          because: `Place ${place.at} of ${place.of}: ${place.because}`,
          change: place.at < place.of ? [] : [place.lift],
        }
      : { because: "No real pictures to compare with", change: [] },
    {
      holds: !counted.dead.length,
      because: counted.dead.length
        ? counted.dead.slice(0, 4).join("; ")
        : "All of it answers",
      change: counted.dead.map(
        (d) => "Give it a use or make it clearly scenery: " + d,
      ),
    },
    viewer
      ? {
          holds: !rough.length && !lost.length,
          because:
            [...rough, ...lost].slice(0, 4).join("; ") || "Nothing stood out",
          change: [...lost, ...rough].map((l) => "Work it out: " + l),
        }
      : {
          ...(rough.length ? { holds: false } : {}),
          because: rough[0] ?? unseen,
          change: rough,
        },
    judged
      ? {
          holds: judged.way.holds,
          because: viewer!.way.because,
          change: judged.way.holds ? [] : [judged.way.change],
        }
      : { because: unseen, change: [] },
    judged
      ? {
          holds: judged.feeling.holds,
          because: `Felt: ${viewer!.feeling.join(", ")}`,
          change: judged.feeling.holds ? [] : [judged.feeling.change],
        }
      : { because: unseen, change: [] },
    counted.played
      ? {
          // One small thing may stay open, what kills the fun may not.
          holds: badness(counted.played.weak) < 4,
          because: [
            tellFelt(counted.played.felt),
            ...(counted.played.settled?.length
              ? [
                  `${counted.played.settled.filter((s) => s.kept).length} of ${counted.played.settled.length} bets from before the building held`,
                ]
              : []),
          ].join("; "),
          change:
            badness(counted.played.weak) < 4
              ? []
              : counted.played.weak.map((w) => w.text),
        }
      : { because: "Nobody of different temper played it", change: [] },
    {
      holds: !foreign.length,
      because:
        foreign.join("; ") || "Dealt anew, something stays, one sees oneself",
      change: foreign,
    },
  ];
  const full = rows.map(
    (r, i): Row => ({ n: i + 1, what: conditions[i], ...r }),
  );
  return {
    round: counted.round,
    open: full.every((r) => r.holds === true),
    rows: full,
    ...(counted.life ? { life: tellLife(counted.life, second) } : {}),
  };
}
/** The three worst things, understanding before looks. */
const weight = [1, 9, 8, 7, 6, 2, 5, 4, 3];
export const worst = (p: Passed): string[] =>
  weight
    .flatMap((n) => {
      const row = p.rows[n - 1];
      return row.holds === false && row.change.length
        ? [`${row.what}: ${row.because}. ${row.change.slice(0, 2).join(" ")}`]
        : [];
    })
    .slice(0, 3);

/** What fell through, what was better afterwards. */
export function tellGate(all: Passed[], german: boolean): string {
  if (!all.length) return "";
  const [first, last] = [all[0], all.at(-1)!];
  const sign = (h?: boolean) =>
    german
      ? h === undefined
        ? "unbekannt"
        : h
          ? "ja"
          : "nein"
      : h === undefined
        ? "unknown"
        : h
          ? "yes"
          : "no";
  const names = german
    ? [
        "Nach zehn Sekunden versteht man, was man tut und warum",
        "Beim zwanzigsten Mal verändert sich noch etwas",
        "Neben echten Spielen nicht das schwächste Bild",
        "Alles, was benutzbar aussieht, funktioniert",
        "Nichts sieht nach Klötzen aus",
        "Weg und Ziel sind zu sehen, auch am Handy",
        "Das versprochene Gefühl kommt an",
        "Es ist fair, gutes Spielen lohnt sich, und man hat eine Wahl",
        "Ein Spiel zum Wiederholen und kein Film: jedes Mal anders, es wächst, man sieht sich selbst",
      ]
    : conditions;
  const head = german
    ? last.open
      ? `Das Tor ist offen, nach ${all.length} Runde${all.length > 1 ? "n" : ""}.`
      : `Das Tor bleibt zu, nach ${all.length} Runde${all.length > 1 ? "n" : ""}. Die Latte wurde nicht gesenkt.`
    : last.open
      ? `The gate is open after ${all.length} round${all.length > 1 ? "s" : ""}.`
      : `The gate stays shut after ${all.length} round${all.length > 1 ? "s" : ""}. The bar was not lowered.`;
  return [
    head,
    "",
    german
      ? "| Bedingung | Runde 1 | Zuletzt | Beleg |"
      : "| Condition | Round 1 | Last | Evidence |",
    "|---|---|---|---|",
    ...last.rows.map(
      (r, i) =>
        `| ${names[i]} | ${sign(first.rows[i].holds)} | ${sign(r.holds)} | ${r.because.replaceAll("|", "/").slice(0, 260)} |`,
    ),
  ].join("\n");
}

/** One time through the gate: takes the pictures, asks three people, counts. */
export async function goThrough(
  o: Pick<
    Studio,
    "concept" | "ask" | "local" | "save" | "dir" | "bar" | "core"
  >,
  game: {
    place: string;
    spec: GameSpec;
    scenario?: string;
    tried?: string;
    fine?: string[];
    /** Only the core stands yet. */
    early?: boolean;
    /** What the blueprint bet on before anything was built. */
    bets?: readonly Bet[];
  },
  round: number,
): Promise<Passed> {
  const dir = join(o.dir, "gate", String(round));
  const film = filmOf(game.spec, game.scenario);
  const near = closeShots(game.spec);
  const wanted = [...film, ...near.slice(0, 4)];
  let broken: string | undefined;
  let played: Played | undefined;
  const [seen, visits] = await Promise.all([
    o.local("gate-pictures", () =>
      photograph(
        game.place,
        game.spec,
        dir,
        ["start", "phone", ...wanted.map((s) => s.name)],
        film,
      ),
    ),
    o
      .local("gate-play", () => playTen(game.place, game.spec, 5))
      // A tester that gets lost says so itself, a broken one may not look like
      // a boring game.
      .catch((e: unknown) => {
        broken = (e instanceof Error ? e.message : String(e)).slice(0, 160);
        return [];
      }),
  ]);
  if (!broken)
    played = await o
      .local("gate-tempers", async () =>
        held(
          feltBy(
            await playFun(game.place, game.spec, {
              minutes: 5,
              follow: visits,
            }),
          ),
          game.bets,
        ),
      )
      .catch(() => undefined);
  const life = await o
    .local("gate-life", () => lifeOf(game.place))
    .catch(() => undefined);
  const looks: Looks = {};
  if (seen.length) {
    const viewer = await valid(Viewer, (last) =>
      o.ask("viewer", { ...viewerRequest(seen), ...last }),
    );
    looks.viewer = viewer;
    looks.judged = await valid(Judged, (last) =>
      o.ask("judge", { ...judgeRequest(o.concept, viewer), ...last }),
    );
    const own = seen.find((p) => p.name === "film-4") ?? seen[0];
    if (o.bar && o.bar.hits.length >= 2) {
      const row = await lineup(own.file, o.bar, join(dir, "beside"), round);
      const names = row.map((p) => p.name).sort();
      const { order, lift } = await valid(
        Order.refine(
          ({ order }) =>
            order
              .map((p) => p.picture)
              .sort()
              .join() === names.join(),
          "order has to name every picture once",
        ),
        (last) => o.ask("viewer", { ...orderRequest(row), ...last }),
      );
      const mine = row.find((p) => p.own)!.name;
      const at = order.findIndex((p) => p.picture === mine);
      looks.place = {
        at: at + 1,
        of: order.length,
        because: order[at].because,
        lift,
      };
    }
  }
  const passed = judge(game.spec, looks, {
    round,
    visits,
    ...(played ? { played } : {}),
    ...(life ? { life } : {}),
    ...(o.concept.round ? { dealt: o.concept.round.dealt } : {}),
    ...(broken ? { broken } : {}),
    dead: dead(game.spec),
    ...(o.core ? { approved: o.core.spec.world } : {}),
    ...(game.tried ? { tried: game.tried } : {}),
    ...(game.fine ? { fine: game.fine } : {}),
    ...(game.early ? { early: true } : {}),
  });
  o.save(`gate-${round}.json`, { ...passed, looks });
  return passed;
}
async function valid<T extends z.ZodType>(
  shape: T,
  ask: (last?: { answer: unknown; findings: string[] }) => Promise<unknown>,
): Promise<z.infer<T>> {
  let last: { answer: unknown; findings: string[] } | undefined;
  for (let i = 0; i < 3; i++) {
    const answer = await ask(last);
    const { data, error } = shape.safeParse(answer);
    if (!error) return data;
    last = {
      answer,
      findings: error.issues
        .slice(0, 8)
        .map((x) => x.path.join(".") + ": " + x.message),
    };
  }
  throw Error("No usable answer at the gate: " + last!.findings.join("; "));
}
