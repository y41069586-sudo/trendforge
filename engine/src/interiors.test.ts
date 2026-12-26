import { test } from "node:test";
import assert from "node:assert/strict";
import { World, openings, validateWorld } from "./world.ts";
import { arrange } from "./layout.ts";
import { compose, concepts } from "./interiors.ts";

const groups = Object.keys(concepts);
const room = (group: string, extra: object = {}) => ({
  id: "Main",
  kind: group === "approach" ? "yard" : "room",
  x: 0,
  z: 0,
  light: 1,
  dressing: { purpose: "Test", scheme: "composed", groups: [group] },
  ...extra,
});
const world = (main: object, seed = 0) =>
  World.parse({
    seed,
    spawn: "Main",
    rooms: [
      main,
      { id: "North", kind: "room", x: 0, z: -1, light: 1, pickup: "Card" },
      { id: "East", kind: "room", x: 1, z: 0, light: 1 },
    ],
    links: [
      { from: "Main", to: "North" },
      { from: "Main", to: "East", lock: "Card" },
    ],
  });
const place = (w: ReturnType<typeof world>) =>
  arrange(w.rooms[0], validateWorld(w, []), w.seed, openings(w, w.rooms[0]));

test("every concept fills every corner around the reason of its zone", () => {
  for (const group of groups)
    for (let seed = 0; seed < 4; seed++) {
      const w = world(room(group), seed);
      const placed = place(w);
      assert.ok(placed.length >= 20, group + " " + placed.length);
      assert.deepEqual(placed, place(w));
      const main = compose(w.rooms[0], seed)!.zones[0].entries[0].model;
      assert.ok(
        placed.some((p) => p.model === main),
        group + " without " + main,
      );
      for (const [dx, dz] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ])
        assert.ok(
          placed.filter(
            ({ box: b }) =>
              b.x * dx > 2 && b.z * dz > 2 && b.y < 7 && b.h > 0.3,
          ).length >= 3,
          group + " " + seed + " leaves a corner empty",
        );
      for (const p of placed) {
        const { x, z, w: width, d, y, h } = p.box;
        assert.ok(
          Math.abs(x) + width / 2 <= 15.01 && Math.abs(z) + d / 2 <= 15.01,
          group + " " + p.model + " leaves the room",
        );
        // The ways from the center to both open doors stay free to walk.
        if (h > 0.3 && y < 6.5)
          for (const [left, right, back, front] of [
            [-2.9, 2.9, -15, 0],
            [0, 15, -2.9, 2.9],
          ])
            assert.ok(
              x + width / 2 <= left ||
                x - width / 2 >= right ||
                z + d / 2 <= back ||
                z - d / 2 >= front,
              group + " " + p.model + " blocks a way",
            );
      }
    }
});

test("companions never stand without their main object", () => {
  for (const group of groups) {
    const w = world(
      room(group, group === "approach" ? {} : { hide: true, pickup: "Key" }),
    );
    const placed = place(w);
    for (const zone of compose(w.rooms[0], 0)!.zones) {
      const own = placed.filter((p) => p.group === zone.name);
      if (own.length)
        assert.ok(
          own.some((p) => p.model === zone.entries[0].model),
          zone.name,
        );
    }
    for (const p of placed.filter((p) => p.on))
      assert.ok(
        placed.some((o) => o.id === p.on),
        group,
      );
  }
});

test("a locked door stays in sight and the author wins over decor", () => {
  for (const group of ["care", "power", "storage", "waiting"])
    for (let seed = 0; seed < 4; seed++) {
      const w = world(room(group), seed);
      for (const p of place(w)) {
        const { x, z, w: a, d, y, h } = p.box;
        // Straight line from the north entrance to the middle of the east door.
        for (let t = 0; t <= 1; t += 0.01) {
          const px = 15 * t,
            pz = -13.5 * (1 - t),
            eye = 5 - 0.5 * t;
          assert.ok(
            Math.abs(px - x) > a / 2 ||
              Math.abs(pz - z) > d / 2 ||
              y + h < eye ||
              y > eye,
            group + " " + p.model,
          );
        }
      }
    }
  const items = [{ id: "Clue", model: "CoffeeTable", x: 9, z: 9 }];
  const main = room("care");
  const w = world({ ...main, dressing: { ...main.dressing, items } });
  const clue = place(w).find((p) => p.id === "Clue")!;
  assert.deepEqual([clue.box.x, clue.box.z, clue.decor], [9, 9, false]);
});

test("intended emptiness, plain specs and unknown uses keep their form", () => {
  const plain = room("care");
  const variants = [
    { ...plain.dressing, scheme: undefined },
    { ...plain.dressing, emptyReason: "Silence before the reveal" },
    { ...plain.dressing, groups: ["approach"] },
  ];
  for (const dressing of variants)
    assert.equal(
      compose(World.parse(world({ ...plain, dressing })).rooms[0], 0),
      undefined,
    );
  const worn = room("study");
  const traces = (condition?: string) =>
    place(world({ ...worn, dressing: { ...worn.dressing, condition } })).filter(
      (p) => p.model === "CeilingDebris",
    ).length;
  assert.equal(traces(), 0);
  assert.equal(traces("abandoned"), 1);
});
