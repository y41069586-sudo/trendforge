import assert from "node:assert/strict";
import { test } from "node:test";
import { Numbers, play, reviewNumbers } from "./pace.ts";

const numbers = (goals: unknown[], more = {}) =>
  Numbers.parse({
    unit: "metres",
    repeat: 20,
    minutes: 20,
    slow: { progress: 10, coins: 1 },
    fast: { progress: 40, coins: 2 },
    why: "Alone a throw goes ten metres, in a full group forty.",
    goals,
    ...more,
  });
const goal = (what: string, by: string, values: number[], again = false) => ({
  what,
  by,
  values,
  again,
  gives: "Something to see",
  in: "map.A>B",
});

test("a week is played with the numbers, thresholds and prices alike", () => {
  const n = numbers([
    goal("village", "progress", [30, 100], true),
    goal("sticker", "coins", [5]),
    goal("piano", "days", [3]),
  ]);
  const week = play(n, n.slow, 3);
  // 60 rounds a day of 10 metres: 30, 100, then every 70 more.
  assert.equal(week.first, 60);
  const metres = 3 * 60 * 10;
  const villages = 2 + Math.floor((metres - 100) / 70);
  assert.equal(
    week.days.reduce((s, d) => s + d.moments, 0),
    villages + 1 + 1,
  );
  assert.deepEqual(week.days[2].fresh, ["piano"]);
  assert.equal(week.drought, 140);
});

test("a price is paid again and again, never for free", () => {
  const n = numbers([
    goal("hat", "coins", [10], true),
    goal("lamp", "days", [2]),
  ]);
  const week = play(n, n.slow, 1);
  assert.equal(week.days[0].moments, 6);
});

test("late rewards, droughts and empty days are named", () => {
  const good = numbers([
    goal("village", "progress", [40], true),
    goal("piano", "days", [4]),
  ]);
  assert.deepEqual(reviewNumbers(good, 20).findings, []);
  const late = reviewNumbers(
    numbers([goal("sea", "progress", [2000]), goal("piano", "days", [4])]),
    20,
  ).findings.join("\n");
  assert.match(late, /first reward/);
  assert.match(late, /nothing new for/);
  assert.match(late, /on day 1, 2/);
  const same = reviewNumbers(
    numbers([
      goal("gate", "progress", [40], true),
      goal("bell", "repeats", [2]),
    ]),
    20,
  ).findings;
  assert.equal(same.length, 1);
  assert.match(same[0], /day 2 to 7/);
  assert.match(reviewNumbers(good, 60).findings[0], /every 60 seconds/);
});
