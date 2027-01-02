import { test } from "node:test";
import assert from "node:assert/strict";
import { heaviest, heavy, phone, weigh, type Shot } from "./phone.ts";
import { sentences } from "./player-view.ts";

const at = (x: number, y = 0, z = 0) => [x, y, z, 1, 0, 0, 0, 1, 0, 0, 0, 1];
const box = (x: number, size = 4, more = {}) => ({
  room: "Hall",
  size: [size, size, size],
  cframe: at(x),
  ...more,
});
const shot = (parts: Shot["parts"], more: Partial<Shot> = {}): Shot => ({
  camera: { at: [0, 0, 0] },
  parts,
  ...more,
});

test("only one look counts, and nothing behind or too far away", () => {
  const open = (x: number, size = 4) => ({ ...box(x, size), room: undefined });
  const w = weigh(shot([open(20), open(30), open(-20), open(2000)]));
  assert.deepEqual(w.things, { count: 2, place: "start" });
  assert.equal(w.triangles.count, 24);
  // A crumb in the distance is left out, whoever stands in its room sees it.
  assert.equal(weigh(shot([open(200, 0.5)])).things.count, 0);
  assert.deepEqual(weigh(shot([box(200, 0.5)])).things, {
    count: 1,
    place: "Hall",
  });
});
test("a mesh counts with its light version once it is far away", () => {
  const counts = {
    Cow: { long: 6, faces: [9000] },
    Cow_far: { long: 6, faces: [1500] },
  };
  const herd = (x: number) =>
    weigh(
      shot([{ size: [6, 6, 6], cframe: at(x), drawn: 7 }], {
        sculpted: { 7: "Cow/1" },
        drawings: { 7: { faces: Array(27000).fill(0) } },
      }),
      counts,
    ).triangles.count;
  assert.equal(herd(20), 9000);
  assert.equal(herd(90), 1500);
});
test("lamps that are out do not count, too many are told", () => {
  const lamp = (bright: number) => ({
    cframe: at(10),
    lamp: { range: 20, bright },
  });
  const w = weigh(
    shot([box(20)], { lights: [...Array(50)].map((_, i) => lamp(i % 5)) }),
  );
  assert.equal(w.lights.count, 40);
  assert.deepEqual(heavy(w), []);
  const more = heaviest([
    w,
    { ...w, lights: { count: phone.lights + 1, place: "Yard" } },
  ]);
  assert.deepEqual(heavy(more), [
    `${phone.lights + 1} lights in one look at Yard, phones get ${phone.lights}`,
  ]);
});
test("the report names what a player sees and whether a phone can take it", () => {
  const w = weigh(shot([box(20)]));
  const view = {
    plain: w,
    full: w,
    limits: { triangles: 1, things: 2, lights: 3 },
    uploaded: 0,
    tooMuch: ["x"],
  };
  assert.match(sentences(view).de, /einfache Fassung[^]*zu viel[^]*ungemessen/);
  assert.match(
    sentences({ ...view, uploaded: 8, tooMuch: [] }).en,
    /8 uploaded[^]*That fits/,
  );
});
