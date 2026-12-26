import assert from "node:assert/strict";
import test from "node:test";
import { blocksOf, craft, craftable } from "./craft.ts";
import { unpack } from "./figures.ts";

const made = (...lines: string[]) => craft(blocksOf(lines));
const meshes = (...lines: string[]) => unpack(made(...lines)).meshes;
const triangles = (m: { faces: number[] }) => m.faces.length / 3;
const cupboard = [
  "box|0,.4,0|5,.8,3|33241b|Wood",
  "box|0,4.6,0|4.6,7.6,2.6|573a27|WoodPlanks",
  "box|0,4.6,-1.4|4,7,.2|7d5a3c|Wood",
  "ball|.4,4.6,-1.6|.2,.2,.2|b08d3f|Metal",
];

test("nothing leaves the joiner as a bare box", () => {
  for (const material of [
    "Wood",
    "WoodPlanks",
    "Metal",
    "SmoothPlastic",
    "Fabric",
    "Concrete",
    "Marble",
  ]) {
    const [mesh, ...more] = meshes(`box|0,2,0|3,4,2|7d5a3c|${material}`);
    assert.equal(more.length, 0, material);
    assert.ok(triangles(mesh) > 12, `${material}: ${triangles(mesh)}`);
    // Broken edges: some normals point between two sides.
    const between = mesh.normal.some(
      (v) => Math.abs(v) > 0.2 && Math.abs(v) < 0.95,
    );
    assert.ok(between, material);
  }
});
test("the material decides how a thing is made", () => {
  const box = (m: string) =>
    triangles(meshes(`box|0,3,0|4,6,.3|7d5a3c|${m}`)[0]);
  // A door leaf of wood has panels, one of plastic is painted smooth.
  assert.ok(box("Wood") > box("SmoothPlastic"));
  assert.equal(
    meshes("box|0,3,0|4,6,.3|7d5a3c|WoodPlanks")[0].material,
    "Wood",
  );
  // A column is fluted: on one height its shaft is not equally far from the middle.
  const uneven = (m: string) => {
    const { at } = meshes(`round|0,6,0|2,12,2|7d5a3c|${m}`)[0];
    const rings = new Map<string, number[]>();
    for (let i = 0; i < at.length; i += 3) {
      const far = Math.hypot(at[i], at[i + 2]);
      const y = at[i + 1].toFixed(2);
      if (far > 0.25) rings.set(y, [...(rings.get(y) ?? []), far]);
    }
    return Math.max(
      ...[...rings.values()].map((r) => Math.max(...r) - Math.min(...r)),
    );
  };
  assert.ok(uneven("Marble") > 0.02, String(uneven("Marble")));
  assert.ok(uneven("SmoothPlastic") < 0.02, String(uneven("SmoothPlastic")));
});
test("a mesh stays where its blocks are", () => {
  for (const line of [
    "box|2,3,-1|4,6,1|7d5a3c|Wood",
    "round|2,3,-1|1,6,1|7d5a3c|Marble",
    "box|2,3,-1|3,1,2|6b1f26|Fabric",
    "slope0|2,3,-1|3,2,4|5b6165|Concrete",
  ]) {
    const size = line.split("|")[2].split(",").map(Number);
    const at = line.split("|")[1].split(",").map(Number);
    for (const m of meshes(line))
      m.at.forEach((v, i) =>
        assert.ok(
          Math.abs(v - at[i % 3]) <= size[i % 3] / 2 + 0.45,
          `${line} axis ${i % 3}: ${v}`,
        ),
      );
  }
});
test("light, studs and panes stay parts and are named", () => {
  const c = made(
    ...cupboard,
    "ball|0,9,0|1,1,1|ffe0b0|Neon",
    "box|0,12,0|4,2,4|44aa44|Plastic",
    "box|0,5,-2|4,6,.1|8fa9a6|Glass",
  );
  assert.deepEqual(c.left, [5, 6, 7]);
  assert.ok(!c.meshes.some((m) => ["Neon", "Plastic"].includes(m.material)));
});
test("bodies get a skin instead, things made of light alone stay", () => {
  const ball = "ball|0,1,0|2,2,2|aa8866|SmoothPlastic";
  assert.equal(craftable([ball, ball, ball, cupboard[0]]), false);
  assert.equal(craftable(["box|0,1,0|2,2,2|ffffff|Neon"]), false);
  assert.equal(craftable(cupboard), true);
});
test("corners lie in shadow, the middle of a face does not", () => {
  const [alone] = meshes("box|0,5,0|2,2,2|c0c0c0|SmoothPlastic");
  const [crowded] = meshes(
    "box|0,5,0|2,2,2|c0c0c0|SmoothPlastic",
    "box|2.1,5,0|2,6,6|c0c0c0|SmoothPlastic",
  );
  const least = (m: { color: number[] }) => Math.min(...m.color);
  assert.ok(least(crowded) < least(alone));
});
test("the same lines give the same mesh, within what a device can take", () => {
  assert.deepEqual(made(...cupboard), made(...cupboard));
  const much = Array.from(
    { length: 90 },
    (_, i) =>
      `round|${(i % 10) * 1.4},${Math.floor(i / 10) * 1.4},0|1.2,1.2,1.2|6b1f26|Fabric`,
  );
  for (const m of [...made(...much).meshes, ...made(...cupboard).meshes]) {
    assert.ok(m.faces <= 20_000 && m.points <= 60_000);
    assert.ok(m.points < 65_536);
  }
  // A cupboard is no film prop: a shop holds dozens of them.
  const sum = made(...cupboard).meshes.reduce((n, m) => n + m.faces, 0);
  assert.ok(sum < 4000, String(sum));
});
