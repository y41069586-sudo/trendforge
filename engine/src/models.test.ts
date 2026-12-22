import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bodies,
  creature,
  partsOf,
  pattern,
  projectiles,
  scaled,
  scenery,
} from "../src/models.ts";
import { dice } from "../src/site.ts";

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
    assert.ok(lines.length > 2);
    for (const l of lines) assert.match(l, pattern);
    for (const p of partsOf(lines)) {
      assert.ok(p.size.every((v) => v > 0));
      if (p.form === "ball") assert.equal(new Set(p.size).size, 1);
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
  assert.deepEqual([p.offset, p.size], [
    [2, 4, 6],
    [4, 4, 4],
  ]);
});
