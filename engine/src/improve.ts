/**
 * Looks at a finished game and makes it better, whatever it was built from:
 * pictures of the running game, a critic, a small change as its own version,
 * new pictures. A version that looks worse is left again.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { until } from "./blueprint.ts";
import { measureLook, type Bar } from "./bar.ts";
import { answerWish, type Game, goTo, specOf, type Tools } from "./changes.ts";
import type { Concept } from "./concept.ts";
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
          ...craftFor("critic", game.said),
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
