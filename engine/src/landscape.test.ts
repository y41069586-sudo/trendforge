import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { landscape } from "./landscape.ts";
import { validateWorld, workspaceFor } from "./world.ts";
import { writeProject } from "./build.ts";
import { placeGate, rojoGate } from "./gates.ts";

test("seeded outdoor networks keep their cycle count and plots off through traffic", () => {
  for (let seed = 0; seed < 24; seed++) {
    const opts = {
      seed,
      loops: seed % 5,
      relief: seed % 4,
      style: seed % 2 ? ("sky" as const) : ("coast" as const),
    };
    const w = landscape(opts).world!;
    assert.deepEqual(w, landscape(opts).world);
    assert.equal(w.links.length - w.rooms.length + 1, opts.loops);
    const seen = new Set([w.spawn]);
    for (let i = 0; i < w.rooms.length; i++)
      for (const { from, to } of w.links) {
        if (seen.has(from)) seen.add(to);
        if (seen.has(to)) seen.add(from);
      }
    assert.equal(seen.size, w.rooms.length);
    assert.equal(w.rooms.filter((r) => r.pad).length, 6);
    for (const r of w.rooms.filter((r) => r.pad))
      assert.equal(
        w.links.filter((l) => l.to === r.id || l.from === r.id).length,
        1,
      );
  }
  const w = landscape({ seed: 83 }).world!;
  assert.deepEqual(workspaceFor(w, []), workspaceFor(structuredClone(w), []));
  assert.notDeepEqual(w.links, landscape({ seed: 84 }).world!.links);
});
test("reject impossible slopes, blocked plots and overbooked terrain", () => {
  assert.throws(() => landscape({ columns: 2, rows: 2, plots: 9 }), /capacity/);
  assert.throws(() => landscape({ columns: 2, rows: 2, loops: 2 }), /capacity/);
  const w = landscape({ relief: 0 }).world!;
  const a = w.rooms.find(
    (r) => w.links.filter((l) => l.from === r.id || l.to === r.id).length > 1,
  )!;
  a.floor = 4;
  assert.throws(() => validateWorld(w, []), /steep/);
  a.floor = 0;
  a.pad = 80;
  assert.throws(() => validateWorld(w, []), /through traffic/);
  delete a.pad;
  w.links[0].lock = "Key";
  assert.throws(() => validateWorld(w, []), /locked/);
});
test(
  "Lune checks both deck ends and clear lanes in the actual Rojo export",
  { skip: !process.env.RISEBRICK_TYPES },
  () => {
    const dir = mkdtempSync(join(tmpdir(), "deck-"));
    try {
      const spec = landscape({ seed: 44, loops: 3 });
      const result = writeProject(spec, join(dir, "project"));
      const file = join(result.projectDir, "default.project.json");
      const original = readFileSync(file, "utf8");
      const { from, to } = spec.world!.links[0];
      for (const failure of ["intact", "seam", "wall", "missing"]) {
        const data = JSON.parse(original);
        const node = data.tree.Workspace.Map[from];
        const road = node["Road_" + to];
        if (failure === "seam") road.$properties.CFrame[1] += 1;
        if (failure === "missing") delete node["Road_" + to];
        if (failure === "wall") {
          node.Barrier = structuredClone(node.Floor);
          node.Barrier.$properties.CFrame[1] += 3;
        }
        writeFileSync(file, JSON.stringify(data));
        const built = rojoGate(result);
        assert.ok(built.ok, built.findings.join());
        const inspected = placeGate(result);
        if (failure === "intact")
          assert.ok(inspected.ok, inspected.findings.join());
        else {
          assert.equal(inspected.ok, false);
          assert.match(
            inspected.findings.join(),
            failure === "seam"
              ? /Road seam/
              : failure === "wall"
                ? /Blocked road/
                : /invalid road/,
          );
        }
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);
