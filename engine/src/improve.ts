/**
 * Looks at a finished game and makes it better, whatever it was built from:
 * pictures of the running game, a critic, a small change as its own version,
 * new pictures. A version that looks worse is left again.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { doneIn, until } from "./blueprint.ts";
import { measureLook, type Bar } from "./bar.ts";
import {
  answerWish,
  digestOf,
  type Game,
  goTo,
  specOf,
  type Tools,
} from "./changes.ts";
import { applyEdits, broken, type Edit, show } from "./edits.ts";
import { type Entry, type Hands, handsIn, workbench } from "./bench.ts";
import type { Concept } from "./concept.ts";
import { maxRounds, type Passed, worst } from "./gate.ts";
import {
  type Critique,
  critiqueRequest,
  type Idea,
  ideaOf,
  maxLooks,
  type Picture,
  reviewCritique,
  taught,
} from "./eyes.ts";

import { enliven, handlesEdits } from "./inside.ts";
import type { GameSpec } from "./spec.ts";
import { dullWish, longest, reviewVisits, type Visit } from "./stranger.ts";
import { craftFor } from "./techniques.ts";

export type Eyes = Tools & {
  /** Pictures of a version, in a folder of their own. */
  shoot: (spec: GameSpec, name: string) => Promise<Picture[]>;
  /** Pictures of the most played games of this kind, if they could be loaded. */
  bar?: Bar;
};
export type Round = {
  version: number;
  pictures: Picture[];
  critique: Critique;
};
/** What the game wants to be: its concept, otherwise what it says about itself. */
export function ideaIn(folder: string, spec: GameSpec): Idea {
  const file = join(folder, "concept.json");
  if (existsSync(file))
    return ideaOf(JSON.parse(readFileSync(file, "utf8")) as Concept);
  const { title, pitch } = spec.meta;
  return { title, pitch };
}
const doesIn = (folder: string) => {
  const file = join(folder, "concept.json");
  return existsSync(file)
    ? doneIn(JSON.parse(readFileSync(file, "utf8")) as Concept)
    : undefined;
};
/** The musts of a critic as one wish the changer can work on. */
export const wishOf = (musts: Critique["findings"]) =>
  [
    "Somebody looked at pictures of the game. Fix all of this in one version, for every place where it is true, and leave everything else as it is:",
    ...musts.map(
      (f, i) =>
        `${i + 1}. Picture ${f.picture}: ${f.seen} ${f.why} Change: ${f.change}`,
    ),
  ].join("\n");

/**
 * A stranger plays ten minutes of it, what bores them is changed, then they play
 * again. A version that does not make the gap shorter is not kept.
 */
export async function playGame(
  folder: string,
  start: Game,
  tools: Tools & { visit: (spec: GameSpec) => Promise<Visit[]> },
  save: (game: Game) => void = () => {},
): Promise<{ game: Game; quiet: number[]; open: string[] }> {
  let game = start;
  const wait = (visits: Visit[]) =>
    Math.min(...visits.map(longest).map((g) => g.to - g.from));
  let visits = await tools.visit(specOf(folder, game));
  const quiet = [wait(visits)];
  const de = game.language === "de";
  for (;;) {
    const open = reviewVisits(visits);
    if (!open.length || quiet.length > maxLooks) return { game, quiet, open };
    const answer = await answerWish(folder, game, dullWish(open), tools);
    if (answer.kind !== "change")
      return { game, quiet, open: [answer.say, ...open] };
    const next = {
      ...answer.game,
      versions: answer.game.versions.map((v) =>
        v.n === answer.game.current
          ? {
              ...v,
              wish: de ? "Zehn Minuten gespielt" : "Played it for ten minutes",
              played: open,
            }
          : v,
      ),
    };
    save(next);
    visits = await tools.visit(answer.spec!);
    const now = wait(visits);
    quiet.push(now);
    if (now >= quiet.at(-2)!) {
      game = goTo(folder, next, game.current).game;
      save(game);
      return { game, quiet, open };
    }
    game = next;
  }
}

/**
 * The director works on a finished game at the bench. Every change becomes a
 * version of its own, so each of them can be taken back later.
 */
export async function benchGame(
  folder: string,
  start: Game,
  tools: Tools & {
    dir: string;
    hands?: Omit<Hands, "mend">;
    rounds?: number;
    wanted?: string[];
    sheet?: unknown;
  },
): Promise<{ game: Game; diary: Entry[]; done: boolean; findings: string[] }> {
  const before = specOf(folder, start);
  let spec = before;
  let wanted = tools.wanted;
  let done = false;
  let all: string[] = [];
  let checks: { gates: number; scenarios: number } | undefined;
  const edits: Edit[][] = [];
  const diary: Entry[] = [];
  // What the checks refuse goes back to the bench once, with the reason.
  for (let go = 0; go < 2; go++) {
    const bench = await workbench(
      {
        ask: (data) => tools.ask("director", data),
        hands: tools.hands ?? handsIn(tools.dir),
        dir: go ? join(tools.dir, "again") : tools.dir,
        said: start.said,
        idea: ideaIn(folder, before),
        does: doesIn(folder),
        ...(tools.sheet ? { sheet: tools.sheet } : {}),
        ...(wanted?.length ? { wanted } : {}),
        ...(tools.rounds ? { rounds: tools.rounds } : {}),
      },
      spec,
    );
    diary.push(...bench.diary);
    done = bench.done;
    if (!bench.edits.length) break;
    edits.push(...bench.edits);
    spec = bench.spec;
    const hurt = start.kept.filter((k) => broken(k, before, spec).length);
    const { findings, gates, scenarios } = await tools.build(spec, "bench");
    checks = { gates: gates.length, scenarios };
    all = [
      ...hurt.map((k) => "This was praised and may not change: " + k.what),
      ...findings,
    ];
    if (!all.length) break;
    wanted = all.map((f) => "The checks refuse your version: " + f);
  }
  if (!edits.length || all.length)
    return { game: start, diary, done, findings: all };
  const de = start.language === "de";
  let game = start;
  const changed = diary.filter((d) => d.changed.length);
  edits.forEach((list, i) => {
    const n = game.versions.length + 1;
    const from = specOf(folder, game);
    const next = applyEdits(from, list).spec;
    const last = i === edits.length - 1;
    game = {
      ...game,
      current: n,
      versions: [
        ...game.versions,
        {
          n,
          from: game.current,
          wish: de ? "Die Regie hat hingeschaut" : "The director took a look",
          title: list
            .map((e) => e.what)
            .join(", ")
            .slice(0, 70),
          say: (changed[i] ?? changed.at(-1))?.because.slice(0, 600),
          edits: list,
          shown: show(from, next, list, de),
          // Only the last one went through all checks.
          ...(last && checks ? { checks } : {}),
          digest: digestOf(next),
        },
      ],
    };
  });
  return { game, diary, done, findings: [] };
}

/** Everything that looks usable and does nothing gets an answer, as a version of its own. */
export async function liveGame(
  folder: string,
  start: Game,
  tools: Tools,
): Promise<Game> {
  const before = specOf(folder, start);
  const { answers } = await enliven(before, ideaIn(folder, before), (data) =>
    tools.ask("resident", data),
  );
  const list = handlesEdits(before, answers);
  if (!list.length) return start;
  const next = applyEdits(before, list).spec;
  const { findings, gates, scenarios } = await tools.build(next, "live");
  if (findings.length) return start;
  const de = start.language === "de";
  const n = start.versions.length + 1;
  return {
    ...start,
    current: n,
    versions: [
      ...start.versions,
      {
        n,
        from: start.current,
        wish: de ? "Alles antwortet" : "Everything answers",
        title: answers.things
          .map((t) => t.model)
          .join(", ")
          .slice(0, 70),
        edits: list,
        shown: show(before, next, list, de),
        checks: { gates: gates.length, scenarios },
        digest: digestOf(next),
      },
    ],
  };
}
/**
 * Sends a finished core through the gate. As long as it stays shut the director
 * works on the three worst rows, every change a version of its own.
 */
export async function gateGame(
  folder: string,
  start: Game,
  tools: Parameters<typeof benchGame>[2] & {
    pass: (spec: GameSpec, round: number) => Promise<Passed>;
  },
  save: (game: Game, all: Passed[]) => void = () => {},
  before: Passed[] = [],
): Promise<{ game: Game; all: Passed[]; findings: string[] }> {
  let game = start;
  const all = [...before];
  for (;;) {
    // Stopped in between: the same version need not be looked at again.
    const last = all.at(-1);
    const passed =
      last?.version === game.current
        ? last
        : {
            ...(await tools.pass(specOf(folder, game), all.length + 1)),
            version: game.current,
          };
    if (passed !== last) all.push(passed);
    save(game, all);
    if (passed.open || all.length >= maxRounds)
      return { game, all, findings: [] };
    // Dead things need no director, only somebody who knows this world.
    const lively = await liveGame(folder, game, tools);
    if (lively.current !== game.current) {
      game = lively;
      save(game, all);
    }
    const next = await benchGame(folder, game, {
      ...tools,
      dir: join(tools.dir, String(all.length)),
      wanted: worst(passed),
      ...(passed.life ? { life: passed.life } : {}),
      rounds: tools.rounds ?? 3,
    });
    // Without a change the next look would say the same.
    if (next.findings.length || next.game.current === passed.version)
      return { game, all, findings: next.findings };
    game = next.game;
    save(game, all);
  }
}

export async function improveGame(
  folder: string,
  start: Game,
  tools: Eyes,
  save: (game: Game) => void = () => {},
): Promise<{ game: Game; rounds: Round[]; open: string[] }> {
  let game = start;
  const rounds: Round[] = [];
  const de = game.language === "de";
  for (;;) {
    const spec = specOf(folder, game);
    const pictures = await tools.shoot(spec, `v${game.current}`);
    if (!pictures.length) throw Error("No pictures could be taken");
    const last = rounds.at(-1);
    const compared = !!tools.bar?.hits.length;
    const bar = compared
      ? {
          ...tools.bar!,
          ours: await measureLook(pictures.map((p) => p.file)),
        }
      : undefined;
    const before = last && {
      pictures: last.pictures,
      findings: last.critique.findings,
    };
    const { critique } = await until(
      (failed) =>
        tools.ask("critic", {
          ...critiqueRequest(ideaIn(folder, spec), spec, pictures, before, bar),
          ...craftFor("critic", game.said, doesIn(folder)),
          ...(failed ?? {}),
        }),
      (answer) => reviewCritique(answer, pictures, !!before, compared, taught),
    );
    rounds.push({ version: game.current, pictures, critique: critique! });
    if (last && critique!.better === "before") {
      game = goTo(folder, game, last.version).game;
      save(game);
      return {
        game,
        rounds,
        open: last.critique.findings.map((f) => `${f.picture}: ${f.seen}`),
      };
    }
    const musts = critique!.findings.filter((f) => f.weight === "must");
    const open = critique!.findings.map((f) => `${f.picture}: ${f.seen}`);
    if (!musts.length || rounds.length > maxLooks)
      return { game, rounds, open };
    const from = game.current;
    const answer = await answerWish(folder, game, wishOf(musts), tools);
    // It may be against something the customer praised, then they decide.
    if (answer.kind !== "change")
      return { game, rounds, open: [answer.say, ...open] };
    game = {
      ...answer.game,
      versions: answer.game.versions.map((v) =>
        v.n === answer.game.current && v.from === from
          ? {
              ...v,
              wish: de ? "Selbst angeschaut" : "Looked at it",
              looked: musts,
            }
          : v,
      ),
    };
    save(game);
  }
}
