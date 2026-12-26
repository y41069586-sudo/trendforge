import assert from "node:assert/strict";
import { test } from "node:test";
import { tooClose } from "../lib/backend/similar.ts";
import { berlin, verdict } from "../lib/backend/verdict.ts";

const week = "2026-12-21";
const judge = (playing, { published_at = "2026-11-01", days = 14, visits = 500 } = {}) =>
  verdict({
    week, published_at, de: false,
    days: Array.from({ length: 14 }, (_, i) => ({ taken_at: new Date(Date.UTC(2026, 11, 7 + i)).toISOString(), playing: playing(i), visits: i * visits })).slice(-days),
  });

test("the recommendation follows the players", () => {
  assert.equal(judge((i) => 20 + i * 4).action, "update");
  assert.equal(judge(() => 12).action, "keep");
  assert.equal(judge((i) => 50 - i * 3).action, "kill");
  assert.equal(judge(() => 0).action, "kill");
});
test("chance, a young game and missing numbers are no verdict", () => {
  // Three players, then four: plus 33 %, but one player.
  assert.equal(judge((i) => (i < 7 ? 3 : 4)).action, "keep");
  assert.equal(judge((i) => 50 - i * 3, { published_at: "2026-12-06" }).action, "keep");
  assert.match(judge((i) => i * 9, { days: 2 }).reasoning, /too few days/);
  assert.match(judge(() => 9, { days: 6 }).reasoning, /no earlier week/);
  // Hardly any visits: no claim about how long players stay.
  assert.doesNotMatch(judge(() => 9, { visits: 1 }).reasoning, /minutes/);
});

test("titles close to a hit are refused, own titles are not", () => {
  const charts = ["[🥚UPD] Throw an Egg", "Grow a Garden 🌱", "Steal a Brainrot", "Fly"];
  for (const t of ["Throw an Egg 2", "THROW  AN EGG!!", "Grow a Gardenn", "Super Throw an Egg Simulator", "Steal the Brainrot"]) assert.ok(tooClose(t, charts), t);
  for (const t of ["Throw a Pie", "My Garden Farm", "Steel Works", "Pie Bay", "Flying Whales"]) assert.equal(tooClose(t, charts), null, t);
});

test("the clock asks for Monday in exactly one hour, summer and winter", async (t) => {
  process.env.CRON_TOKEN = "x";
  t.mock.method(console, "log", () => {});
  const { default: clock } = await import("../netlify/functions/clock.mts");
  for (const [day, monday] of [["2026-12-21", "2026-12-21"], ["2026-07-06", "2026-07-06"]]) {
    const due = [];
    t.mock.timers.enable({ apis: ["Date"] });
    const fetched = t.mock.method(globalThis, "fetch", async (url) => {
      const now = new Date();
      if (url.endsWith("/monday") && berlin(now).due) {
        due.push(now.toISOString().slice(11, 16));
        assert.equal(berlin(now).week, monday);
      }
      return new Response("{}");
    });
    for (let m = 0; m < 1440; m += 10) {
      t.mock.timers.setTime(Date.parse(day) + m * 60_000);
      await clock();
    }
    assert.equal(due.length, 6);
    assert.equal(new Set(due.map((x) => x.slice(0, 2))).size, 1);
    assert.equal(fetched.mock.calls.filter((c) => c.arguments[0].endsWith("/scan")).length, 8);
    fetched.mock.restore();
    t.mock.timers.reset();
  }
  assert.equal(berlin(new Date("2026-12-20T23:30:00Z")).week, week);
});
