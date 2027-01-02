/**
 * The director stays with a game from the first sentence to the end. Here it works
 * on the finished build at the bench (src/bench.ts), gives work back to whoever
 * made it, and hands over only what passes every check again.
 */
import { join } from "node:path";
import { handsIn, workbench, type Entry, type Hands } from "./bench.ts";
import { doneIn, pointsOf, type Design, type Studio } from "./blueprint.ts";
import { lostFrom } from "./core.ts";
import type { Played } from "./fun.ts";
import { tryGame } from "./invent.ts";
import { lasting } from "./edits.ts";
import { mend } from "./mend.ts";
import { readingOf } from "./research.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { pageOf } from "./stylesheet.ts";

export type Directed = {
  design: Design;
  diary: Entry[];
  /** What nobody could solve at the bench. */
  open: string[];
  /** What it is like to play it now. */
  felt?: Played;
};
export async function direct(
  o: Studio,
  design: Design,
  {
    sheet = o.sheet && pageOf(o.sheet),
    wanted,
    played,
    rounds,
    hands = handsIn(join(o.dir, "bench")),
    check = (spec) =>
      o.local("bench-gates", () =>
        tryGame(() => spec, join(o.dir, "bench", "whole")),
      ),
    mended = mend,
  }: {
    sheet?: unknown;
    /** What has to be better, for example why the gate stayed shut. */
    wanted?: string[];
    /** What it was like to play it before the first step. */
    played?: Played;
    rounds?: number;
    hands?: Omit<Hands, "mend">;
    check?: (spec: GameSpec) => Promise<{ findings: string[] }>;
    mended?: typeof mend;
  } = {},
): Promise<Directed> {
  let now = design;
  let diary: Entry[] = [];
  let open: string[] = [];
  let ask = wanted;
  for (let go = 0; go < 2; go++) {
    const base = now;
    // Edits that were made before a part was given back lie in it already.
    let kept = 0;
    const bench = await workbench(
      {
        ask: (data) => o.ask("director", data),
        dir: join(o.dir, "bench", String(go + 1)),
        said: o.said,
        does: doneIn(o.concept),
        idea: {
          points: pointsOf(o.concept),
          look: o.concept.look,
          ...(o.found ? { found: readingOf(o.found) } : {}),
        },
        ...(sheet ? { sheet } : {}),
        ...(ask?.length ? { wanted: ask } : {}),
        ...(played ? { played } : {}),
        bets: design.blueprint?.bets,
        ...(rounds ? { rounds: go ? Math.min(3, rounds) : rounds } : {}),
        hands: {
          ...hands,
          // The engine would put the core back without a word later.
          ...(o.core
            ? {
                held: (next: GameSpec, now: GameSpec) => {
                  // What already changed before is not the fault of this step.
                  const old = new Set(lostFrom(o.core!, now));
                  return lostFrom(o.core!, next)
                    .filter((l) => !old.has(l))
                    .map(
                      (l) =>
                        l +
                        ". It was approved by the customer and stays as it is, change something around it",
                    );
                },
              }
            : {}),
          mend: async (spec, findings, edits) => {
            now = {
              ...now,
              spec,
              polish: [
                ...(now.polish ?? []),
                ...lasting(now.spec, edits.slice(kept)),
              ],
            };
            kept = edits.length;
            const next = await mended(o, now, findings);
            now = next.design;
            return { spec: parseSpec(now.spec), open: next.open };
          },
        },
      },
      parseSpec(now.spec),
    );
    diary = [...diary, ...bench.diary];
    now = {
      ...now,
      spec: bench.spec,
      polish: [
        ...(now.polish ?? []),
        ...lasting(now.spec, bench.edits.slice(kept)),
      ],
    };
    o.save("diary.json", diary);
    const { findings } = await check(now.spec);
    if (!findings.length)
      return {
        design: now,
        diary,
        ...(bench.felt ? { felt: bench.felt } : {}),
        open: bench.done
          ? open
          : [...open, "The director was not content when the rounds were over"],
      };
    // What looks better and no longer runs is worth nothing.
    now = base;
    open = findings
      .slice(0, 6)
      .map((f) => "Broke at the bench and was taken back: " + f.slice(0, 300));
    ask = [
      ...(wanted ?? []),
      ...findings
        .slice(0, 8)
        .map((f) => "Your last changes broke this, so they are gone: " + f),
    ];
  }
  return { design: now, diary, open };
}
