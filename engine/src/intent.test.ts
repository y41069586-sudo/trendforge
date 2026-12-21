import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import { intent, compareIntent } from "./intent.ts";
import { probeProduction } from "./production.ts";
import { readFileSync, mkdtempSync } from "node:fs";
import { parseSpec } from "./spec.ts";
import { generate } from "./pipeline.ts";
import { fixture } from "./fixture.ts";
const prompt =
  "Build me a multiplayer underwater restaurant tycoon where players catch fish, hire staff and expand their restaurant.";
const ids = (text: string) =>
  intent(text)
    .mechanics.map((m) => m.id)
    .sort();
test("ten distinct briefs combine mechanics independently of genre", () => {
  for (const [text, expected] of [
    [
      prompt,
      ["team", "submerged", "catch", "orders", "hire", "produce", "grow"],
    ],
    ["Fly cargo and deliver supplies", ["flight", "delivery"]],
    ["Auto Rennen mit Freunden", ["drive", "race", "team"]],
    ["Monster jagen und verstecken", ["pursuit", "hide"]],
    ["Solve puzzles with friends", ["solve", "team"]],
    ["Parkour mit beweglichen Plattformen", ["climb", "transport"]],
    ["Combat in cars", ["combat", "drive"]],
    ["Share oxygen underwater", ["submerged", "oxygen"]],
    ["Restaurant mit Shop und Dialogen", ["orders", "shop", "story"]],
    ["Build a factory with conveyors", ["produce", "transport"]],
  ] as [string, string[]][]) {
    assert.deepEqual(ids(text), expected.sort(), text);
    const p = intent(text);
    assert.ok(p.dependencies.length && p.spaces.length);
    assert.ok(p.mechanics.every((m) => m.check.length));
  }
  assert.ok(!intent("Fly a plane").spaces.some((s) => s.includes("room")));
});
test("reject empty, flag unknowns, conflicts and explicit exclusions", () => {
  assert.throws(() => intent(""));
  assert.equal(intent("a kaleidoscope of poetry").review, true);
  assert.deepEqual(intent("Flight without combat, no shop").excluded.sort(), [
    "combat",
    "shop",
  ]);
  assert.deepEqual(ids("Flugzeug ohne Kampf"), ["flight"]);
  assert.deepEqual(intent("race, but no race").conflicts, ["race"]);
  assert.deepEqual(ids("carpet showcase"), []);
});
test("a bounded economic witness distinguishes deadlock from budget exhaustion", () => {
  const p = intent(prompt).production!;
  assert.equal(p.result, "reachable");
  assert.equal(p.path.filter((x) => x.action === "serve").length, 5);
  assert.deepEqual(p.path.at(-1)?.state, {
    stock: 0,
    coins: 0,
    staff: 1,
    expansions: 1,
  });
  assert.ok(p.path.every((x) => Object.values(x.state).every((n) => n >= 0)));
  assert.equal(
    probeProduction(ids(prompt), { sale: 0, hire: 8, expand: 12 })?.result,
    "unreachable",
  );
  assert.equal(
    probeProduction(ids(prompt), undefined, 1)?.result,
    "inconclusive",
  );
  assert.equal(intent("Fly to the moon").production, undefined);
});
const demo = parseSpec(
  JSON.parse(
    readFileSync(new URL("../examples/tycoon.json", import.meta.url), "utf8"),
  ),
);
test("library matches never imply working customer orders", () => {
  const review = compareIntent(intent(prompt), demo);
  assert.ok(review.every((m) => m.status === "unverified"));
  assert.ok(review.find((m) => m.id === "orders")?.customNeeded);
});
test(
  "an offline role fixture cannot certify unimplemented features",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const { dir, report } = await generate(
      { prompt },
      { base: mkdtempSync(join(tmpdir(), "intent-")), model: fixture(demo) },
    );
    assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
    assert.equal(report.cost.usd, 0);
    assert.ok(report.pending.includes("Mechanic playtest: catch"));
    assert.equal(report.quality?.score, null);
    assert.deepEqual(
      JSON.parse(readFileSync(dir + "/intent.json", "utf8")),
      JSON.parse(JSON.stringify(intent(prompt))),
    );
  },
);
test("an arena need not imply combat and a race need not imply cars", () => {
  assert.ok(!ids("Compete in a balloon race without cars").includes("drive"));
  assert.ok(!ids("Arena without combat").includes("combat"));
  assert.ok(ids("Defend the base against opponents").includes("defense"));
  assert.ok(ids("Land safely at the airfield").includes("flight"));
  assert.equal(intent("Flight, no flight").review, true);
});
