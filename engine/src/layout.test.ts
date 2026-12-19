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
