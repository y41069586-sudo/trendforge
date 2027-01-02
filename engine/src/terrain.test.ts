import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { writeProject } from "./build.ts";
import { bootGate, rojoGate, typeGate } from "./gates.ts";
import { landOf, siteProblems } from "./site.ts";
import { parseSpec } from "./spec.ts";
import {
  flatLevel,
  grow,
  Land,
  seaBed,
  waterLevel,
  written,
} from "./terrain.ts";
import { compileWorld } from "./world-plan.ts";

const land = (more = {}) =>
  Land.parse({
    top: ["Grass", "6f8f4e"],
    steep: ["Rock", "7a7a76"],
    reach: 300,
    ...more,
  });
const line = [60, 120, 180].map((x) => [x, 0, 0]);
const field = (l: Land, sea = false) =>
  grow(l, {
    seed: 5,
    bounds: { x: 0, z: 0, w: 400, d: 300 },
    flats: [{ x: 0, z: 0, w: 120, d: 80 }],
    ways: [{ half: 6, line }],
    step: 8,
    sea,
  });

test("floors and ways lie level, the land around them lives", () => {
  const peak = land({
    rises: [{ kind: "peak", at: [-30, -30], wide: 150, high: 140 }],
  });
  const f = field(peak);
  for (const [x, z] of [
    [0, 0],
    [-58, 38],
    [120, 2],
    [180, -4],
  ])
    assert.equal(f.at(x, z), flatLevel, `${x} ${z}`);
  assert.ok(Math.max(...f.heights) > 120);
  // Nobody stands before a wall at the edge of a floor.
  for (let x = 62; x < 200; x += 4) assert.ok(f.slope(x, -60) < 1.2);
  assert.deepEqual(written(f), written(field(peak)));
});
test("an island falls into the sea along a wandering shore", () => {
  const f = field(
    land({ rises: [{ kind: "island", at: [44, 0], wide: 60, high: 30 }] }),
    true,
  );
  assert.ok(f.at(0, 420) < seaBed + 8);
  assert.ok(f.at(352, 0) > 10, "another island stands in the water");
  // How far the shore lies outside, seen at many places.
  const reach = [-160, -80, 0, 80, 160].map((x) => {
    let z = 150;
    while (f.at(x, z) > waterLevel) z += 4;
    return z;
  });
  assert.ok(Math.max(...reach) - Math.min(...reach) >= 12, reach.join());
  assert.ok(f.stuff.includes(2), "sand at the water");
});
test("steep ground is rock, high ground wears its cap", () => {
  const f = field(
    land({
      cap: ["Snow", "f2f5f8", 90],
      rises: [{ kind: "peak", at: [-40, 0], wide: 140, high: 200 }],
    }),
  );
  assert.ok(f.stuff.includes(1) && f.stuff.includes(3));
});

const island = () => {
  const spec = structuredClone(compileWorld("Collect shells on a beach"));
  spec.world!.site!.land = land({
    rises: [
      { kind: "hill", at: [20, -16], wide: 120, high: 50 },
      { kind: "island", at: [-46, 12], wide: 70, high: 26 },
    ],
  });
  return spec;
};
type Seen = {
  land: { heights: string; columns: number; rows: number };
  parts: { name: string; cframe: number[]; size: number[] }[];
};
test("a map with land is grown by the game and carries its plants", () => {
  const spec = parseSpec(island());
  const dir = mkdtempSync(join(tmpdir(), "risebrick-land-"));
  try {
    const made = writeProject(spec, join(dir, "project"));
    assert.ok(made.order.includes("world/land"));
    const rojo = rojoGate(made);
    assert.ok(rojo.ok, rojo.findings.join("\n"));
    if (process.env.RISEBRICK_TYPES) {
      const typed = typeGate(made.projectDir, "src");
      assert.ok(typed.ok, typed.findings.join("\n"));
    }
    const boot = bootGate(made);
    assert.ok(boot.ok, boot.findings.join("\n"));
    const target = join(dir, "geometry.json");
    execFileSync(
      "lune",
      ["run", "scripts/geometry.luau", made.placeFile, target],
      { cwd: fileURLToPath(new URL("..", import.meta.url)) },
    );
    const seen = JSON.parse(readFileSync(target, "utf8")) as Seen;
    assert.equal(
      seen.land.heights.length,
      seen.land.columns * seen.land.rows * 2,
    );
    const f = landOf(spec.world!)!;
    const plants = seen.parts.filter((p) => /^Scatter/.test(p.name));
    assert.ok(plants.length > 10);
    // On the hills and in the plain, nothing under the water.
    const ground = plants.map((p) => f.at(p.cframe[0], p.cframe[2]));
    assert.ok(Math.max(...ground) > 8);
    assert.ok(Math.min(...ground) > waterLevel - 2);
    assert.ok(plants.every((p, i) => p.cframe[1] > ground[i] - 4));
    // No flat sheet is left over the sea.
    assert.ok(
      !seen.parts.some((p) => /^(Cape|Islet|Shallows|Sea\d*$)/.test(p.name)),
    );
  } finally {
    rmSync(dir, { recursive: true });
  }
});
test("land that cannot be is named to whoever drew it", () => {
  const w = island().world!;
  const r = w.rooms[0];
  w.site!.land!.rises = [
    { kind: "hill", at: [r.x, r.z], wide: 60, high: 30 },
    { kind: "island", at: [900, 0], wide: 60, high: 30 },
  ];
  const found = siteProblems(w).join("\n");
  assert.match(found, /rises\[0\].*top on the floor/);
  assert.match(found, /rises\[1\].*outside the land/);
  const yard = island().world!;
  yard.site!.surround = "walls";
  assert.match(siteProblems(yard).join("\n"), /site\.land goes with/);
});
