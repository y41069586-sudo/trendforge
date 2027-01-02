import assert from "node:assert/strict";
import { test } from "node:test";
import { bodies, creature } from "./creatures.ts";
import { partsOf, pattern, scaled } from "./models.ts";
import { plainModel } from "./plain-model.ts";
import { projectiles, scenery } from "./scenery.ts";
import { Scene } from "./scene.ts";
import { hull, spin } from "./shapes.ts";
import { dice, paneClear } from "./site.ts";

const colors = { main: "6fc8ff", second: "3d7be0", glow: "8ff6ff" };
test("every generated model is valid text and balls stay round", () => {
  const all = [
    ...bodies.flatMap((b, i) =>
      [1, 2, 3, 4].map((t) =>
        creature(b, Object.values(colors), t, dice(i, b + t)),
      ),
    ),
    ...Object.values(scenery).map((f, i) => f(colors, dice(i, "s"))),
    ...Object.values(projectiles).map((f) => f(colors)),
  ];
  for (const lines of all) {
    assert.ok(lines.length > 2 && lines.length <= 90);
    for (const l of lines) assert.match(l, pattern);
    for (const p of partsOf(lines)) {
      assert.ok(p.size.every((v) => v > 0));
      if (p.form === "ball") assert.equal(new Set(p.size).size, 1);
      // Sphere meshes ignore most materials, so an egg is always plain.
      if (p.form === "egg")
        assert.equal(p.material ?? "SmoothPlastic", "SmoothPlastic");
    }
  }
});
test("rare creatures have more parts and are larger", () => {
  for (const b of bodies) {
    const [low, high] = [1, 4].map((t) =>
      partsOf(creature(b, Object.values(colors), t, dice(1, b))),
    );
    const tall = (p: typeof low) =>
      Math.max(...p.map((v) => v.offset[1] + v.size[1] / 2));
    assert.ok(high.length > low.length && tall(high) > tall(low));
  }
});
test("scaling changes position and size alike", () => {
  const [p] = partsOf(scaled(["box|1,2,3|2,2,2|ffffff|Metal"], 2));
  assert.deepEqual(
    [p.offset, p.size],
    [
      [2, 4, 6],
      [4, 4, 4],
    ],
  );
});
test("a tilted egg is as large as its curve, not as its box", () => {
  const size = [2, 6, 2];
  const flat = hull({ size, form: "egg", tilt: [90, 0, 0] });
  assert.ok(Math.abs(flat[2] - 6) < 1e-9 && Math.abs(flat[1] - 2) < 1e-9);
  const half = { size, tilt: [0, 0, 45] };
  assert.ok(hull({ ...half, form: "egg" })[0] < hull(half)[0]);
  // Turning keeps lengths: every row of the rotation is a unit vector.
  const r = spin([20, 130, -70]);
  for (let i = 0; i < 3; i++)
    assert.ok(Math.abs(Math.hypot(...r.slice(i * 3, i * 3 + 3)) - 1) < 1e-9);
});
test("sight passes the corner of an egg and ends at its curve", () => {
  const scene = new Scene({
    parts: [
      {
        room: "",
        name: "Egg",
        size: [4, 8, 4],
        cframe: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
        color: [1, 1, 1],
        material: "SmoothPlastic",
        collide: true,
        shape: "Egg",
      },
    ],
  });
  const hit = scene.cast([0, 0, -20], [0, 0, 1]);
  assert.ok(hit && Math.abs(hit.distance - 18) < 1e-6);
  assert.equal(scene.cast([1.8, 3.8, -20], [0, 0, 1]), undefined);
});

test("glass says how clear it is and a tilt may have one decimal", () => {
  const [pane, plain] = partsOf([
    "box|0,1,0|2,2,0.1|a9dcf2|Glass70|12.5,0,-3.4",
    "box|0,1,0|2,2,0.1|a9dcf2|Glass",
  ]);
  assert.equal(pane.material, "Glass");
  assert.equal(pane.clear, 0.7);
  assert.deepEqual(pane.tilt, [12.5, 0, -3.4]);
  assert.equal(plain.clear, undefined);
  // A cockpit whose windscreen was a painted board: nobody saw the storm outside.
  assert.equal(paneClear("Glass", "box", [2.3, 0.1, 2.3]), 0.72);
  assert.equal(paneClear("Glass", "round", [1, 0.1, 1]), undefined);
  assert.equal(paneClear("Metal", "box", [2, 0.1, 2]), undefined);
  assert.ok(pattern.test("box|0,1,0|2,2,0.1|a9dcf2|Glass70|12.5,0,-3.4"));
  assert.ok(!pattern.test("box|0,1,0|2,2,0.1|a9dcf2|Glass7"));
});

test("a wide and flat ball is a cap, and no triangle is without a surface", () => {
  const snow = "ball|0,4.95,0|6.6,0.5,3.2|dfe8f0|Snow";
  assert.equal(partsOf([snow])[0].form, "egg");
  assert.equal(partsOf(["ball|0,1,0|1,1,1|dfe8f0|Snow"])[0].form, "ball");
  const [mesh] = plainModel([snow]).meshes;
  const at = (i: number) => mesh.at.slice(i * 3, i * 3 + 3);
  const same = (a: number, b: number) =>
    Math.hypot(...at(a).map((v, i) => v - at(b)[i])) < 1e-6;
  for (let i = 0; i < mesh.faces.length; i += 3) {
    const [a, b, c] = mesh.faces.slice(i, i + 3);
    assert.ok(!same(a, b) && !same(b, c) && !same(a, c));
  }
  for (let i = 0; i < mesh.normal.length; i += 3)
    assert.ok(Math.hypot(...mesh.normal.slice(i, i + 3)) > 0.99);
});

test("a cup is glazed, tiles stay on floors and walls", () => {
  const [cup, stave, wall, ledge] = partsOf([
    "round|0,1,0|4,2,4|f7f3ea|CeramicTiles",
    "box|2,4,0|1,8,3|f7f3ea|CeramicTiles|0,24,-9",
    "box|0,5,0|20,10,1|f7f3ea|CeramicTiles",
    "box|0,5,0|20,1,3|f7f3ea|CeramicTiles|0,90,0",
  ]);
  assert.equal(cup.material, "SmoothPlastic");
  assert.equal(stave.material, "SmoothPlastic");
  assert.equal(wall.material, "CeramicTiles");
  assert.equal(ledge.material, "CeramicTiles");
});
