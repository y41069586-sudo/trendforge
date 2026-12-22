import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { describe } from "node:test";
import { fileURLToPath } from "node:url";
import { studioCheck } from "../scripts/studio-check.ts";
import { rojoBuild, writeProject } from "./build.ts";
import { typeGate } from "./gates.ts";
import { parseSpec } from "./spec.ts";
import { compileWorld } from "./world-plan.ts";

const engine = fileURLToPath(new URL("../", import.meta.url));
const lune = (script: string, ...args: string[]) => {
  const run = spawnSync("lune", ["run", join("scripts", script), ...args], {
    cwd: engine,
    encoding: "utf8",
    timeout: 60000,
  });
  assert.equal(run.status, 0, run.stderr);
  return run.stdout;
};

describe("test copies for Studio", { concurrency: true }, () => {
  test("the figure reports blocked ways, holes, lost parts and silent sounds", () => {
    const dir = mkdtempSync(join(tmpdir(), "risebrick-studio-"));
    try {
      const spec = parseSpec(
        compileWorld("Collect mushrooms in a forest and sell them"),
      );
      const result = writeProject(spec, join(dir, "project"));
      rojoBuild(result);
      const before = readFileSync(result.placeFile);
      const copy = studioCheck(result.placeFile);
      // The game that customers get stays as it was.
      assert.deepEqual(readFileSync(result.placeFile), before);
      assert.ok(!before.includes("RisebrickCheck"));
      const rooms = spec.world!.rooms.map((a) => a.id);
      const report = (...faults: string[]) => {
        const { report, player } = JSON.parse(
          lune("check-studio.luau", copy, ...faults),
        ) as { report: string; player: string };
        assert.ok(!report.includes(player), "The report names the player");
        assert.match(report, /Herabgefallene Teile: 1\n.*Crate/);
        assert.match(report, /Töne ohne Klang: 1/);
        return report;
      };
      assert.match(report(), /Auffällige Orte: 0/);
      const [wall, hole] = rooms.slice(-2);
      const bad = report(wall, hole);
      assert.match(bad, new RegExp(`${wall}: steckt fest`));
      assert.match(bad, new RegExp(`${hole}: Figur fällt durch den Boden`));
    } finally {
      rmSync(dir, { recursive: true });
    }
  });

  test(
    "the check scripts fit the Roblox types",
    { skip: !process.env.RISEBRICK_TYPES },
    () =>
      assert.deepEqual(
        typeGate(engine, "scripts/studio", "scripts/server-check.luau")
          .findings,
        [],
      ),
  );
});
