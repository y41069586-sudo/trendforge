import assert from "node:assert/strict";
import test from "node:test";
import { Bench, blocksOf, craft, craftable, finish } from "./craft.ts";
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
test("a shadow ends after a stud, however long the thing is", () => {
  for (const form of ["round", "box"]) {
    const [mast] = meshes(`${form}|0,20,0|1.3,40,1.3|f4f6f7|SmoothPlastic`);
    const { at, color, faces } = mast;
    // The light halfway up, read from the triangles that pass there.
    for (const height of [3, 10, 20]) {
      let seen = 0;
      for (let f = 0; f < faces.length; f += 3)
        for (let e = 0; e < 3; e++) {
          const [i, j] = [faces[f + e], faces[f + ((e + 1) % 3)]];
          const [low, high] = [at[i * 3 + 1], at[j * 3 + 1]];
          if (low > height || high <= height) continue;
          const t = (height - low) / (high - low);
          const c = color[i * 3] * (1 - t) + color[j * 3] * t;
          assert.ok(c > 220, `${form} at ${height}: ${c}`);
          seen++;
        }
      assert.ok(seen > 0);
    }
    assert.ok(Math.min(...color) < 170, "the foot lies in shadow");
  }
});
test("a door frame ends in few triangles, dark corners do not cut each other for ever", () => {
  const rows: [number[], number[], boolean][] = [
    [[-4.05, 7, 0], [0.7, 14, 1.7], false],
    [[4.05, 7, 0], [0.7, 14, 1.7], false],
    [[0, 14.2, 0], [9.6, 0.8, 1.8], false],
    [[-4.6, 7.55, -0.84], [1.1, 12.9, 0.24], true],
    [[-5.01, 7.55, -0.92], [0.28, 12.9, 0.4], true],
    [[-4.15, 7.55, -0.88], [0.14, 12.9, 0.32], true],
    [[-4.65, 0.58, -0.94], [1.36, 1.16, 0.48], false],
    [[4.6, 7.55, -0.84], [1.1, 12.9, 0.24], true],
    [[5.01, 7.55, -0.92], [0.28, 12.9, 0.4], true],
    [[4.15, 7.55, -0.88], [0.14, 12.9, 0.32], true],
    [[4.65, 0.58, -0.94], [1.36, 1.16, 0.48], false],
    [[0, 14.3, -0.9], [10.5, 0.7, 0.4], true],
    [[0, 14.7, -0.98], [10.9, 0.2, 0.62], true],
    [[-4.6, 7.55, 0.84], [1.1, 12.9, 0.24], true],
    [[-5.01, 7.55, 0.92], [0.28, 12.9, 0.4], true],
    [[-4.15, 7.55, 0.88], [0.14, 12.9, 0.32], true],
    [[-4.65, 0.58, 0.94], [1.36, 1.16, 0.48], false],
    [[4.6, 7.55, 0.84], [1.1, 12.9, 0.24], true],
    [[5.01, 7.55, 0.92], [0.28, 12.9, 0.4], true],
    [[4.15, 7.55, 0.88], [0.14, 12.9, 0.32], true],
    [[4.65, 0.58, 0.94], [1.36, 1.16, 0.48], false],
    [[0, 14.3, 0.9], [10.5, 0.7, 0.4], true],
    [[0, 14.7, 0.98], [10.9, 0.2, 0.62], true],
  ];
  const frame = rows.map(([at, size, plain]) => ({
    at,
    size,
    color: "33241b",
    material: "Wood",
    ...(plain ? { plain } : {}),
  }));
  const { meshes: all } = finish(
    new Bench(),
    frame as Parameters<typeof finish>[1],
  );
  assert.ok(all.reduce((n, m) => n + m.faces, 0) < 12_000);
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

test("rock that lies about is a boulder, hewn stone stays a block", () => {
  const normals = (line: string) => {
    const n = meshes(line)[0].normal;
    const seen = new Set<string>();
    for (let i = 0; i < n.length; i += 3)
      seen.add(
        n
          .slice(i, i + 3)
          .map((v) => v.toFixed(1))
          .join(),
      );
    return seen.size;
  };
  assert.ok(normals("box|0,2,0|5,4,4|586260|Slate|18,40,-14") > 120);
  assert.ok(normals("box|0,2,0|5,4,4|586260|Slate|0,40,0") < 60);
  // A slate on a roof is no boulder either.
  assert.ok(normals("box|0,2,0|5,0.3,4|586260|Slate|30,0,0") < 60);
});

test("rocks that lean on each other have no holes", () => {
  // Hidden faces are cut where the stone is, not where its block would be.
  const heap = [
    "box|-1.5,2,0|5,4,4|586260|Slate|18,40,-14",
    "box|1.5,2,0.5|5,4,4|4a5452|Slate|-12,10,20",
  ];
  const all = meshes(...heap).reduce((sum, m) => sum + triangles(m), 0);
  const each = heap.reduce((sum, l) => sum + triangles(meshes(l)[0]), 0);
  assert.ok(all < each, `${all} of ${each}`);
  assert.ok(all > each * 0.8, `${all} of ${each}`);
});

test("a joiner frames a chest, not the leg of a giant table", () => {
  const chest = meshes("box|0,2,0|4,4,3|8a5a34|Wood").reduce(
    (sum, m) => sum + triangles(m),
    0,
  );
  const giant = meshes("box|0,20,0|9,40,9|8a5a34|Wood").reduce(
    (sum, m) => sum + triangles(m),
    0,
  );
  assert.ok(chest > giant * 1.5, `${chest} and ${giant}`);
});
test("broken wood that leans gets no frame, a door that leans keeps it", () => {
  const count = (line: string) =>
    meshes(line).reduce((sum, m) => sum + triangles(m), 0);
  const block = count("box|0,2,0|3.1,3,3.2|d8b98c|Wood");
  const splinter = count("box|0,2,0|3.1,3,3.2|d8b98c|Wood|0,0,38");
  assert.ok(block > splinter * 1.5, `${block} and ${splinter}`);
  const door = "box|0,4,0|4,8,0.4|8a5a34|Wood";
  assert.ok(count(door + "|14,0,0") > count(door) * 0.9);
});
