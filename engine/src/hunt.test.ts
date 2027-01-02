import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { writeProject } from "./build.ts";
import { giantGate, huntGate, rojoGate } from "./gates.ts";
import { planGiant, planHunt } from "./hunt.ts";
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

test("a chaser without a body here is said, never swapped in secret", () => {
  const open = (t: string) => readBrief(t).open.join();
  assert.match(open("Run away from a tsunami"), /chaser: tsunami/);
  assert.match(open("Man wird von einem Schwein gejagt"), /chaser: schwein/);
  assert.match(open("An obby with rising lava chasing you"), /chaser: lava/);
  assert.match(open("Ein Rennspiel mit Polizei, die dich verfolgt"), /pursuit/);
  for (const t of [
    "Escape from the prison while a guard chases you",
    "Ein Labyrinth, in dem dich etwas verfolgt",
    "Players fetch coins out of a maze while a monster chases them",
    "Escape from the evil grandma in a maze",
  ])
    assert.equal(open(t), "", t);
  const names = hunt("escape from the evil grandma in a maze").mazes.map(
    (m) => m.hunter.name,
  );
  assert.deepEqual(names, [
    "The grandma",
    "The angry grandma",
    "The giant grandma",
  ]);
  // A job is no chaser.
  assert.ok(
    !hunt("cook as a chef in a restaurant. a monster chases you in a maze")
      .mazes.map((m) => m.hunter.name)
      .join()
      .includes("chef"),
  );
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

test("on a course it comes from behind, whatever kind of course it is", () => {
  const systems = (t: string) => compileWorld(t).systems.map((s) => s.id);
  for (const t of [
    "Ein Obby, bei dem dich ein Yeti verfolgt",
    "+1 speed every step, escape from a robot that chases you",
  ]) {
    assert.ok(systems(t).includes("npc/giant"), t);
    assert.ok(!systems(t).includes("npc/hunter"), t);
    assert.deepEqual(readBrief(t).open, [], t);
  }
  assert.ok(!systems("Ein Obby mit Checkpoints").includes("npc/giant"));
  assert.ok(!systems("Ein Obby ohne Verfolger").includes("npc/giant"));
  // A maze stays a maze, also next to a course.
  assert.ok(
    systems("A parkour, and a maze where a monster chases you").includes(
      "npc/hunter",
    ),
  );
  const who = (t: string) =>
    planGiant(t, "Snow", ["3fa7ff"], { future: false, fear: false }).cast.map(
      (c) => c.name,
    );
  assert.deepEqual(who("ein yeti verfolgt dich"), [
    "The yeti",
    "The armored yeti",
    "The giant yeti",
    "The yeti king",
  ]);
  assert.equal(who("a giant guard chases you")[2], "The giant guard");
  assert.equal(new Set(who("run from a monster")).size, who("").length);
});

test("somebody who runs gets away along the course, a dawdler does not", () => {
  const dir = mkdtempSync(join(tmpdir(), "giant-"));
  try {
    const play = (change?: (config: Record<string, unknown>) => void) => {
      const spec: GameSpec = parseSpec(
        compileWorld("A parkour while a golem chases the players"),
      );
      change?.(spec.systems.find((x) => x.id === "npc/giant")!.config!);
      const build = writeProject(spec, dir);
      assert.equal(rojoGate(build).ok, true);
      return giantGate(build);
    };
    const good = play();
    assert.equal(good.ok, true, good.findings.join());
    assert.ok(Number(good.evidence?.chaseEscapes) >= 3);
    assert.ok(Number(good.evidence?.chaseWarned) >= 1.4);
    // As fast as the players and always right behind them nobody gets away.
    const deadly = play((c) =>
      Object.assign(c, { pace: 1, lead: 1.5, warning: 0.6 }),
    );
    assert.equal(deadly.ok, false, JSON.stringify(deadly.evidence));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("next to something else to do the course is called for in turn", () => {
  const share = (t: string) =>
    (
      compileWorld(t).systems.find((x) => x.id === "npc/giant")!.config as {
        share: boolean;
      }
    ).share;
  assert.equal(
    share("A parkour with a golem that chases you, collect crystals on fields"),
    true,
  );
  assert.equal(share("A parkour while a golem chases the players"), false);
});
