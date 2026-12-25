import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { describe } from "node:test";
import { writeProject } from "./build.ts";
import { rojoGate, runGates, siteGate } from "./gates.ts";
import { siteProblems } from "./site.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { curve, planStride, readStride, walkOf } from "./stride.ts";
import { compileWorld, readBrief } from "./world-plan.ts";

function project<T>(spec: GameSpec, run: (dir: string) => T): T {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-stride-"));
  try {
    return run(join(dir, "project"));
  } finally {
    rmSync(dir, { recursive: true });
  }
}

describe("steps that make faster", { concurrency: true }, () => {
  test("the mechanic is read from many wordings and nowhere else", () => {
    for (const yes of [
      "Every step makes you faster",
      "+1 Speed Keyboard Escape",
      "Mit jedem Schritt wird man schneller",
      "Pro Schritt bekommt man Tempo, im Schnee",
      "Speed simulator in a jungle",
    ])
      assert.equal(readStride(yes), true, yes);
    for (const no of [
      "A race with fast cars",
      "Step on the plate to open the gate",
      "An obby on a volcano",
      "Ein Tycoon Schritt für Schritt",
    ])
      assert.equal(readStride(no), false, no);
    const speed = readBrief("Every step makes you faster, run through stages");
    assert.deepEqual([speed.activities, speed.open], [["stride"], []]);
    // Being hunted is built from behind, really in the game and not only read.
    const hunted = "+1 speed per step while a monster chases you";
    assert.deepEqual(readBrief(hunted).activities, ["stride"]);
    assert.deepEqual(readBrief(hunted).open, []);
    assert(
      compileWorld(hunted).systems.some((s) => s.id === "npc/giant"),
      "a chaser that is not reported as open must be in the plan",
    );
    // Whoever has no body here stays open and is said.
    assert.match(
      readBrief("+1 speed per step while a tsunami chases you").open.join(),
      /chaser: tsunami/,
    );
    // A camera flight is a scene, no airport.
    assert.deepEqual(
      readBrief("An obby. The game opens with a camera flight.").activities,
      ["climb"],
    );
  });

  test("every stage needs clearly more than the one before", () => {
    for (const level of [1, 2, 3, 4]) {
      const { stages, machines, rebirth } = planStride(level);
      for (const [i, s] of stages.entries()) {
        assert(s.speed <= walkOf(s.need) || s.need === 0);
        if (!i) continue;
        assert(s.need > stages[i - 1].need * 2);
        assert(s.speed > stages[i - 1].speed + 2, "a stage must feel faster");
        assert(s.coins > stages[i - 1].coins);
      }
      machines.reduce((a, b) => {
        assert(b.gain > a.gain && b.price > a.price);
        return b;
      });
      assert(rebirth.need > stages[2].need, "starting over comes after stages");
    }
    // The game and the plan walk at the same speed.
    const system = JSON.parse(
      readFileSync(
        new URL("../library/player/stride/system.json", import.meta.url),
        "utf8",
      ),
    ).config;
    assert.deepEqual(
      [system.soft.default, system.curve.default, system.top.default],
      [curve.soft, curve.power, curve.top],
    );
  });

  test("fresh briefs become different worlds that pass every gate", () => {
    const seen = new Set<string>();
    for (const brief of [
      "Each step gives +1 speed. Race through stages in a mushroom forest",
      "Jeder Schritt macht schneller, in der Wüste mit Kristallen zum Sammeln",
    ]) {
      const spec = parseSpec(compileWorld(brief));
      assert.deepEqual(siteProblems(spec.world!), [], brief);
      seen.add(spec.meta.title + spec.world!.site!.ground.color);
      project(spec, (dir) => {
        const result = writeProject(spec, dir);
        const bad = runGates(result).filter((g) => !g.ok);
        assert.deepEqual(bad, [], brief);
      });
    }
    assert.equal(seen.size, 2);
  });

  test("broken progress is found by playing it", () => {
    const spec = parseSpec(compileWorld("Every step makes you faster"));
    const broken = (file: string, from: string, to: string) =>
      project(spec, (dir) => {
        const result = writeProject(spec, dir);
        const path = join(dir, file);
        const code = readFileSync(path, "utf8");
        assert(code.includes(from), from);
        writeFileSync(path, code.replace(from, to));
        assert(rojoGate(result).ok);
        return siteGate(result);
      });
    const slow = broken(
      "src/server/Systems/player/stride.luau",
      "h.WalkSpeed = S:Walk(p)",
      "h.WalkSpeed = 16",
    );
    assert.equal(slow.ok, false, "steps that change nothing pass");
    const bare = broken(
      "src/server/Systems/player/rebirth.luau",
      "table.insert(S.training.Factors",
      "table.insert({} :: any",
    );
    assert.equal(bare.ok, false, "a rebirth without a bonus passes");
  });
});
