import assert from "node:assert/strict";
import { test } from "node:test";
import { doings } from "./brain.ts";
import { playbook, playFor, playsIn } from "./playbook.ts";
import { craftFor } from "./techniques.ts";

test("there is a page for everything players do and every rule says where it comes from", () => {
  assert.deepEqual(playbook.plays.map((p) => p.id).sort(), [...doings].sort());
  const rules = playbook.plays.flatMap((p) => p.rules);
  assert.equal(new Set(rules.map((r) => r.rule)).size, rules.length);
  const used = new Set(rules.flatMap((r) => r.by));
  for (const s of Object.keys(playbook.sources)) assert.ok(used.has(s), s);
  // Own judgement may stand there, but it is not most of it.
  const own = rules.filter((r) => r.by.every((b) => b === "own")).length;
  assert.ok(own < rules.length * 0.1, `${own} of ${rules.length}`);
});
test("what one does is read out of one sentence, in both languages", () => {
  for (const [said, first] of [
    [
      "Baue ein Horrorspiel in einem Haus, in dem sich die Möbel bewegen",
      "hide",
    ],
    ["Ein Restaurant, das man führt", "serve"],
    ["Pilot sein und ein Flugzeug landen", "fly"],
    ["Man ist eine Ameise und trägt Essen nach Hause", "gather"],
    ["A cozy fishing village with friends", "fish"],
    ["Fashion show where everybody votes", "dress"],
    ["Ein Golfspiel mit verrückten Bahnen", "sport"],
    ["Find the anomaly in a hotel hallway", "spot"],
  ])
    assert.equal(playsIn([said])[0], first, said);
  // What they rule out is not what players do, and the order to build is none.
  assert.deepEqual(playsIn(["Kuchen backen ohne Kämpfe und ohne Shop"]), [
    "serve",
  ]);
  assert.ok(!playsIn(["Build me a game about sharks"]).includes("build"));
});
test("a concept that says what players do gets the page for it first", () => {
  const about = { act: "defend" as const, text: "They hold a bridge." };
  assert.equal(playsIn(["Something with ducks"], about)[0], "defend");
  assert.deepEqual(
    craftFor("lead", ["Something with ducks"], about).play?.[0].does,
    "defend",
  );
});
test("every role gets what it can use", () => {
  const said = ["A climbing course over a lake"];
  const lead = playFor("lead", said).play!,
    map = playFor("map", said).play!;
  assert.ok(map[0].rules.length < lead[0].rules.length);
  assert.ok(map[0].rules.every((r) => lead[0].rules.includes(r)));
  assert.ok("alsoTry" in lead[0] && !("alsoTry" in map[0]));
  assert.ok(!("play" in craftFor("things", said)));
});
