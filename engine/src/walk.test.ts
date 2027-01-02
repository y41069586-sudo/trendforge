import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { writeProject } from "./build.ts";
import { blocksOf, craft, craftLimbs, craftRolling } from "./craft.ts";
import { drivenIn, jointsOf, limbsIn, writeFigures } from "./figures.ts";
import { rojoGate, walkGate } from "./gates.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { compileWorld } from "./world-plan.ts";

const ant = parseSpec(
  JSON.parse(
    readFileSync(
      new URL("../concepts/beweis/ameise/spiel/spec.json", import.meta.url),
      "utf8",
    ),
  ),
);
const lines = ant.world!.site!.models!.KitchenAnt as string[];
const limbs = jointsOf(limbsIn(ant.systems).KitchenAnt);

test("what has limbs is made limb by limb and loses nothing", () => {
  const whole = craft(blocksOf(lines));
  const jointed = craftLimbs(blocksOf(lines), limbs);
  const faces = (c: typeof whole) => c.meshes.reduce((n, m) => n + m.faces, 0);
  assert.equal(faces(jointed), faces(whole));
  assert.ok(whole.bones.length === 1, "a thing stays in one piece");
  // Six legs of three pieces, a head, two feelers and the body.
  assert.equal(jointed.bones.length, 22);
  for (const m of jointed.meshes) assert.ok(jointed.bones[m.bone - 1]);
  const edge = (c: typeof whole, k: "low" | "high") =>
    [0, 1, 2].map((i) =>
      Math[k === "low" ? "min" : "max"](...c.meshes.map((m) => m[k][i])),
    );
  for (const k of ["low", "high"] as const)
    edge(jointed, k).forEach((v, i) =>
      assert.ok(Math.abs(v - edge(whole, k)[i]) < 0.01),
    );
});

const walk = (spec: GameSpec, change?: (dir: string) => void) => {
  const dir = mkdtempSync(join(tmpdir(), "walk-"));
  try {
    const build = writeProject(spec, dir);
    change?.(dir);
    assert.equal(rojoGate(build).ok, true);
    return walkGate(build);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

test("in the finished game six feet step and none of them slides", () => {
  const good = walk(ant);
  assert.equal(good.ok, true, good.findings.join());
  assert.equal(good.evidence?.legs, 6);
  assert.ok(Number(good.evidence?.steps) > 20);
  assert.ok(Number(good.evidence?.slide) < 0.02);
});

test("a body in one piece is noticed, that is how the first ant slid through the kitchen", () => {
  const bad = walk(ant, (dir) => {
    writeFigures({ KitchenAnt: craft(blocksOf(lines)) }, dir);
  });
  assert.equal(bad.ok, false);
  assert.match(bad.findings.join(), /slides along in one piece/);
});

test("enemies and hunters walk as well", () => {
  for (const said of [
    "Fight zombies and robots and beat the boss",
    "Players fetch coins out of a maze while a robot chases them",
  ]) {
    const seen = walk(parseSpec(compileWorld(said)));
    assert.equal(seen.ok, true, said + ": " + seen.findings.join());
    assert.ok(Number(seen.evidence?.legs) >= 2, JSON.stringify(seen.evidence));
  }
});

test("what drives keeps wheels that turn, what only stands stays whole", () => {
  const models = (
    JSON.parse(
      readFileSync(
        new URL(
          "../concepts/pilot/spiele/keep-it-flying/spec.json",
          import.meta.url,
        ),
        "utf8",
      ),
    ) as GameSpec
  ).world!.site!.models! as Record<string, string[]>;
  const van = craftRolling(blocksOf(models.VanWhite));
  assert.deepEqual(
    van.bones.map(([name, , , y]) => [name, y]),
    [
      ["Body", 0],
      ["WheelFR", 1.25],
      ["WheelBR", 1.25],
      ["WheelFL", 1.25],
      ["WheelBL", 1.25],
    ],
  );
  // Nothing of the body moved, and spokes make the turning visible.
  const whole = craft(blocksOf(models.VanWhite));
  assert.deepEqual(van.left, whole.left);
  assert.ok(
    van.meshes.reduce((n, m) => n + m.faces, 0) >
      whole.meshes.reduce((n, m) => n + m.faces, 0),
  );
  assert.equal(craftRolling(blocksOf(lines)).bones.length, 1);
  assert.deepEqual(
    [
      ...drivenIn({
        "world/traffic": { cars: ["VanWhite"] },
        "ui/shop": { icon: "BagCart" },
      }),
    ],
    ["VanWhite"],
  );
});
