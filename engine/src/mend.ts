/**
 * What a critic saw goes to whoever can mend it: a badly made thing to the
 * sculptor, a window, a text or a value to the changer, the rest to the level
 * builder. All of it stays in the design, so a later round does not lose it.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { redraw, type Design, type Studio, until } from "./blueprint.ts";
import { dress } from "./cast.ts";
import { answerWish, openGame, type Tools } from "./changes.ts";
import { pointsOf } from "./blueprint.ts";
import type { Edit } from "./edits.ts";
import { applyEdits, lasting } from "./edits.ts";
import type { Critique } from "./eyes.ts";
import { fitThings, type Room } from "./fitting.ts";
import { wishOf } from "./improve.ts";
import { tryGame } from "./invent.ts";
import { type GameSpec, parseSpec } from "./spec.ts";

type Findings = Critique["findings"];
export const roomOf = (o: Studio): Room => ({
  idea: { said: o.said, idea: pointsOf(o.concept), look: o.concept.look },
  dir: o.dir,
  ask: o.ask,
  until,
  photos: o.photos,
  ...(o.shoot ? { shoot: o.shoot } : {}),
});
/** Small changes on top of a game drawn anew. What no longer fits is named. */
export function polished(spec: GameSpec, polish: Edit[][] = []) {
  const lost: string[] = [];
  let out = parseSpec(spec);
  for (const edits of polish)
    try {
      out = applyEdits(out, edits).spec;
    } catch (error) {
      lost.push((error as Error).message.split("\n")[0]);
    }
  return { spec: out, lost };
}

export async function mend(
  o: Studio,
  design: Design,
  findings: Findings,
): Promise<{ design: Design; open: string[] }> {
  const open: string[] = [];
  const of = (...parts: (string | undefined)[]) =>
    findings.filter((f) => parts.includes(f.part));
  let now = design;
  const things = of("thing").filter((f) => f.thing);
  if (things.length && now.cast) {
    const seen: Record<string, string[]> = {};
    for (const f of things)
      (seen[f.thing!] ??= []).push(`${f.seen} ${f.why} ${f.change}`);
    const fitted = await fitThings(roomOf(o), now.spec, now.cast, seen);
    open.push(...fitted.open);
    now = {
      ...now,
      cast: fitted.cast,
      fine: [...new Set([...(now.fine ?? []), ...fitted.fine])],
      spec: dress(now.spec, fitted.cast),
    };
  }
  const map = of("map", undefined);
  if (map.length) now = await redraw(o, now, map);
  // The map was put together anew, what was changed before goes back on top.
  if (map.length && now.polish) {
    const { spec, lost } = polished(now.spec, now.polish);
    now = { ...now, spec };
    open.push(...lost.map((l) => "A change from before no longer fits: " + l));
  }
  const rest = of("screen", "play");
  if (rest.length) {
    const before = now.spec;
    const folder = join(o.dir, "polish", String(Date.now()));
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "spec.json"), JSON.stringify(now.spec));
    const game = { ...openGame(folder), said: o.said };
    const tools: Tools = {
      ask: (_, data) => o.ask("changer", data),
      build: (spec, name) =>
        o.local("polish", () => tryGame(() => spec, join(folder, name))),
    };
    try {
      const answer = await answerWish(folder, game, wishOf(rest), tools);
      if (answer.spec) {
        const { edits } = answer.game.versions.at(-1)!;
        now = {
          ...now,
          spec: answer.spec,
          polish: [...(now.polish ?? []), ...lasting(before, [edits!])],
        };
      } else open.push(answer.say);
    } catch (error) {
      open.push((error as Error).message.slice(0, 300));
    }
  }
  return { design: now, open };
}

/**
 * What the customer asked for and does not get. Without it no game is finished.
 * A core promises only its moment, everything else is built around it later.
 */
export const unmet = (
  points: { point: string; kept: string; because: string }[] = [],
  core = false,
) =>
  (core ? [] : points)
    .filter((p) => p.point.startsWith("wish") && p.kept === "lost")
    .map((p) => `Asked for, but missing: ${p.because}`);
