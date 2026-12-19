import { test } from "node:test";
import assert from "node:assert/strict";
import { World, assetsFor, validateWorld } from "./world.ts";
import { arrange } from "./layout.ts";
const room = { id: "A", kind: "room", x: 0, z: 0, light: 1 };
function world(items: unknown[], emptyReason?: string) {
  return World.parse({
    spawn: "A",
    links: [],
    rooms: [{ ...room, dressing: { purpose: "care", items, emptyReason } }],
  });
}
test("a central obstruction moves off the escape routes reproducibly", () => {
  const w = world([{ id: "bed", model: "Cot", x: 0, z: 0, turn: 1 }]);
  const plan = () => arrange(w.rooms[0], assetsFor(["Cot"]), 52);
  const [{ box, relocated }] = plan();
  assert.ok(
    relocated &&
      Math.abs(box.x) >= 3 + box.w / 2 &&
      Math.abs(box.z) >= 3 + box.d / 2,
  );
  assert.deepEqual(plan(), plan());
});
test("intentional negative space is distinct from missing furniture or missing support", () => {
  assert.throws(() => validateWorld(world([]), []), /Unfurnished/);
  validateWorld(world([], "evacuation route"), []);
  assert.throws(
    () =>
      validateWorld(
        world([
          {
            id: "bed",
            model: "Cot",
            mount: "surface",
            on: "ghost",
            x: 0,
            z: 0,
          },
        ]),
        ["Cot"],
      ),
    /supporting/,
  );
});
import { collection } from "./collection.ts";
import { clusters, furnish } from "./furnish.ts";
test("at least 100 original distinct geometries, independent of tint and names", () => {
  const shapes = new Set(
    collection.map((m) =>
      JSON.stringify(m.parts.map((p) => [p.offset, p.size]).sort()),
    ),
  );
  assert.ok(shapes.size >= 100);
  for (const m of collection)
    assert.ok(m.partCount <= 64 && m.size.every((v) => v > 0));
});
test("all functional ensembles instantiate with valid surfaces", () => {
  for (const key of Object.keys(clusters)) {
    const w = world([]);
    w.rooms[0].dressing!.groups = [key];
    const items = furnish(w.rooms[0], 0);
    assert.ok(items.length > 2);
    const a = validateWorld(w, []);
    const objects = arrange(w.rooms[0], a);
    for (const i of items.filter((i) => i.on)) {
      const item = objects.find((o) => o.id === i.id)!.box;
      const support = objects.find((o) => o.id === i.on)!.box;
      assert.equal(item.y, support.y + support.h);
    }
  }
});
test("vertical connections require stacked rooms and explicit lift travel", () => {
  const w = World.parse({
    spawn: "A",
    rooms: [room, { ...room, id: "B", floor: 8 }],
    links: [{ from: "A", to: "B", lift: true }],
  });
  validateWorld(w, []);
  delete w.links[0].lift;
  assert.throws(() => validateWorld(w, []), /Invalid dock/);
});
