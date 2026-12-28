import assert from "node:assert/strict";
import test from "node:test";
import { beforeEyes, inTheAir, missesPeople, most } from "./nearby.ts";

const straight = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/** Somebody at 0, 5, 0 who looks to -z. */
const camera = { at: [0, 5, 0, ...straight], fov: 70 };
const part = (name: string, at: number[], size: number[], more = {}) => ({
  name,
  cframe: [...at, ...straight],
  size,
  ...more,
});
test("arms across the picture are found, arms at its lower edge are not", () => {
  const wall = part("Wall", [0, 10, -40], [80, 20, 1]);
  const across = beforeEyes({
    camera,
    parts: [
      wall,
      part("Arm", [0, 5, -2], [2, 1.2, 1.2], { thing: "Hands#1" }),
      part("Arm", [0, 5.4, -1.8], [1.2, 1.6, 0.8], { thing: "Hands#1" }),
    ],
  });
  assert.ok(across.share > most, String(across.share));
  assert.equal(across.what[0], "Hands");
  const below = beforeEyes({
    camera,
    parts: [wall, part("Arm", [0.6, 3.4, -2], [0.5, 0.5, 1.8])],
  });
  assert.ok(below.share < 0.05, String(below.share));
  // Glass and the box around a large mesh do not hide anything.
  const pane = part("Pane", [0, 5, -2], [6, 6, 0.1], { clear: 0.72 });
  const mesh = part("Figure", [0, 5, -3], [9, 9, 4], { drawn: 1 });
  assert.equal(beforeEyes({ camera, parts: [pane, mesh] }).share, 0);
});
test("whoever plays in a scene stands on the floor", () => {
  const floor = part("Floor", [0, -0.5, 0], [40, 1, 40]);
  const at = (y: number) => ({
    camera,
    parts: [floor, part("Leg", [2, y, 2], [1, 2, 1], { thing: "Cast#1" })],
  });
  assert.deepEqual(inTheAir("scene-A", at(1)), []);
  // This is how every stage at a named place stood: three studs up.
  assert.match(inTheAir("scene-A", at(4))[0], /hangs 3 studs/);
});

test("a scene in which nobody's face is ever seen is found", () => {
  const body = (y: number) => [
    { ...part("Leg", [0, y - 3, -6], [1, 4, 1]), thing: "Cast#1" },
    { ...part("Head", [0, y, -6], [1.2, 1.4, 1.2]), thing: "Cast#1" },
  ];
  const shot = (name: string, y: number) => ({
    name,
    scene: { camera, parts: body(y) },
  });
  // The head sticks out above the picture in both moments.
  assert.equal(
    missesPeople([shot("scene-Wake-20", 13), shot("scene-Wake-60", 14)]).length,
    1,
  );
  // One shot of the face is enough, and a scene about a thing needs nobody.
  assert.deepEqual(
    missesPeople([shot("scene-Wake-20", 13), shot("scene-Wake-60", 5)]),
    [],
  );
  assert.deepEqual(
    missesPeople([{ name: "scene-Lamps-20", scene: { camera, parts: [] } }]),
    [],
  );
});
