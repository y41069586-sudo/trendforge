import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { writeProject } from "./build.ts";
import { huntGate, rojoGate } from "./gates.ts";
import { planHunt } from "./hunt.ts";
import { layMaze, mazeProblems } from "./maze.ts";
import { siteProblems } from "./site.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { compileWorld, readBrief } from "./world-plan.ts";

/** Always the same numbers, so a failure can be repeated. */
const dice = (seed: number) => () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};
const hunt = (text: string, place = "Valley", fear = false) =>
  planHunt(
    text,
    place,
    ["3fa7ff", "ff8a5c"],
    { future: false, fear, goods: "coins" },
    dice(7),
  );

test("a maze always leaves whoever is hunted another way", () => {
  const seen = new Set<string>();
  for (let i = 1; i <= 60; i++) {
    const rows = layMaze(4 + (i % 4), 4 + ((i >> 2) % 4), {
      roll: dice(i * 31),
      safe: 2 + (i % 3),
      hunters: 1 + (i % 2),
    });
    assert.deepEqual(mazeProblems(rows), [], rows);
    seen.add(rows);
  }
  assert.ok(seen.size > 55, "mazes look alike");
});

test("unfair mazes are refused", () => {
  const good = layMaze(5, 5, { roll: dice(3), safe: 3, hunters: 1 });
  const bad = (from: RegExp, to: string) =>
    mazeProblems(good.replace(from, to)).join();
  assert.match(bad(/d/, "#"), /only way in/);
  assert.match(bad(/h/, "."), /needs a home/);
  assert.match(mazeProblems("###/#d#/###").join(), /at least 7/);
  assert.match(
    mazeProblems(
      "#d#####/#s..o.#/#.###.#/#o.o#o#/#####.#/#s.oho#/#######",
    ).join(),
    /Dead end|shuts the hunter/,
  );
});

test("the sentence decides who hunts, the place decides the rest", () => {
  const names = (p: ReturnType<typeof hunt>) =>
    p.mazes.map((m) => m.hunter.name);
  assert.deepEqual(names(hunt("a zombie chases them through a maze")), [
    "The zombie",
    "The armored zombie",
    "The giant zombie",
  ]);
  for (const place of ["Space", "Candy", "Snow", "Island", "Nowhere"]) {
    const plan = hunt("run from a monster", place);
    assert.equal(new Set(names(plan)).size, 3, place);
    assert.equal(new Set(plan.mazes.map((m) => m.sign)).size, 3, place);
    for (const m of plan.mazes) {
      assert.ok(plan.models[m.hunter.model], place);
      // Slower than a sprint, or nobody ever gets away.
      assert.ok(m.hunter.speed < 16 * 1.45 && m.hunter.speed > 12);
    }
  }
});

test("being hunted is understood, and so is not wanting it", () => {
  const has = (t: string) => readBrief(t).activities.includes("chase");
  assert.ok(has("Ein Labyrinth, in dem dich ein Monster verfolgt"));
  assert.ok(has("Escape from the guard who chases you"));
  assert.ok(!has("Ein Labyrinth ohne Verfolger"));
  assert.ok(!has("Chase your dreams and build a city"));
  assert.ok(!has("Fight monsters in an arena"));
});

test("mazes fit onto a map with every other thing to do", () => {
  for (const [i, more] of [
    "",
    " Players sell crops from a field.",
    " A factory tycoon with 4 plots.",
    " A parkour with checkpoints.",
    " Players explore a wild land and find its hidden secrets.",
    " Players fight aliens and defeat the boss.",
  ].entries()) {
    const spec = compileWorld(
      `Players run through a maze while a monster chases them.${more}`,
      i,
    );
    assert.ok(spec.systems.some((s) => s.id === "npc/hunter"));
    assert.deepEqual(siteProblems(spec.world!), []);
  }
});

test("all mazes can be emptied, and nobody is caught without a warning", () => {
  const dir = mkdtempSync(join(tmpdir(), "hunt-"));
  try {
    const play = (change?: (config: Record<string, unknown>) => void) => {
      const spec: GameSpec = parseSpec(
        compileWorld(
          "Players fetch coins out of a maze while a robot chases them",
        ),
      );
      change?.(spec.systems.find((x) => x.id === "npc/hunter")!.config!);
      const build = writeProject(spec, dir);
      assert.equal(rojoGate(build).ok, true);
      return huntGate(build);
    };
    const good = play();
    assert.equal(good.ok, true, good.findings.join());
    assert.equal(good.evidence?.mazesOpened, 3);
    assert.ok(Number(good.evidence?.warned) >= 0.8);
    assert.ok(Number(good.evidence?.minutes) < 12);
    // The check notices a maze nobody finishes and a hunt without any danger.
    const endless = play((c) => {
      (c.mazes as { need: number }[])[0].need = 900;
    });
    assert.equal(endless.ok, false, JSON.stringify(endless.evidence));
    const tame = play((c) => {
      for (const m of c.mazes as { hunter: { sight: number } }[])
        m.hunter.sight = 12;
      c.warning = 4;
      c.memory = 0.5;
      c.breath = 5;
    });
    assert.equal(tame.ok, false, JSON.stringify(tame.evidence));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
