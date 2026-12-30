import assert from "node:assert/strict";
import test from "node:test";
import {
  type Alive,
  type Life,
  otherMap,
  secondVisit,
  tellLife,
} from "./alive.ts";
import type { Visit } from "./stranger.ts";

const visit = (...what: string[]) =>
  ({
    minutes: 5,
    news: what.map((w, i) => ({ at: i * 9, what: w, kind: "text" })),
    goals: [],
    deeds: [],
  }) as unknown as Visit;
const all = Array.from(
  { length: 20 },
  (_, i) => `room ${"abcdefghijklmnopqrst"[i]}`,
);

test("a second visit that brings nothing else is a film", () => {
  // Numbers that differ are no news.
  const same = secondVisit([
    visit(...all, "3 of 9 found"),
    visit(...all, "5 of 9 found"),
  ])!;
  assert.deepEqual([same.fresh, same.order, same.film], [[], 1, true]);
  // Shuffled rooms are another round although each room is known.
  const shuffled = [...all.slice(10), ...all.slice(0, 10)];
  assert.equal(secondVisit([visit(...all), visit(...shuffled)])!.film, false);
  const other = secondVisit([
    visit(...all),
    visit(...all.slice(0, 17), "a storm", "a thief", "a parade"),
  ])!;
  assert.deepEqual(other.fresh, ["a storm", "a thief", "a parade"]);
  assert.equal(other.film, false);
});

test("too little to compare is no finding", () => {
  assert.equal(secondVisit([visit("a"), visit("a")]), undefined);
  assert.equal(secondVisit([visit(...all)]), undefined);
});

test("life is told and not demanded", () => {
  const at = (server: string[]) => ({ server }) as unknown as Alive;
  assert.equal(otherMap(at(["a", "b"]), at(["a", "b"])), 0);
  assert.equal(otherMap(at(["a", "b"]), at(["a", "c"])), 2 / 3);
  const still: Life = {
    doable: ["Chew bench"],
    words: [],
    colour: { strong: 0.3, light: 0.8, hues: 2 },
    parts: 900,
    moving: 0,
    moved: 0,
    movers: [],
    happened: [],
    stats: [],
    above: 0,
    other: 0,
  };
  const said = tellLife(still);
  assert.match(said, /0 in the first twelve seconds/);
  assert.match(said, /same map down to the last part/);
  assert.match(said, /quiet on purpose/);
  assert.doesNotMatch(said, /\bmust\b|at least|add more/i);
});
