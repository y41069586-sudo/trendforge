import { test } from "node:test";
import assert from "node:assert/strict";
import { City, cityProblems, gaps, plan } from "./city.ts";

const city = City.parse({
  at: [-20, -20],
  columns: [120, 96, 140],
  rows: [100, 88],
  tones: ["b9a58c", "8d6b57"],
  floors: [3, 14],
  centre: [1, 1],
  free: [[1, 0]],
  parks: [[2, 1]],
  shops: ["Bread and Butter"],
});

test("blocks of a city follow each other with a street between them", () => {
  const p = plan(city, 8);
  assert.equal(p.columns.length, 3);
  assert.equal(p.rows.length, 2);
  p.columns.forEach(([a, b], i) => {
    assert.equal(b - a, city.columns[i]);
    if (i) assert.equal(a - p.columns[i - 1][1], city.street);
  });
});

test("a place of the game only stands in a block kept free for it", () => {
  const [x0, x1] = plan(city, 8).columns[1];
  const [z0, z1] = plan(city, 8).rows[0];
  const rect = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: 40, d: 40 };
  assert.deepEqual(cityProblems(city, 8, [{ id: "Flat", rect }]), []);
  assert.match(
    cityProblems({ ...city, free: [] }, 8, [{ id: "Flat", rect }]).join(),
    /Flat lies in block 1,0/,
  );
});

test("blocks that do not exist and floors upside down are named", () => {
  const wrong = { ...city, floors: [9, 4] as [number, number], parks: [[7, 0]] as [number, number][] };
  const told = cityProblems(wrong, 8, []).join();
  assert.match(told, /lowest first/);
  assert.match(told, /parks names block 7,0/);
});

test("houses fill what the places leave of a row", () => {
  const left = gaps(0, 100, [{ x: 50, z: 0, w: 20, d: 10 }]);
  assert.deepEqual(left, [[0, 0, 40], [1, 60, 100]]);
});
