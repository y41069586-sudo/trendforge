import { test } from "node:test";
import assert from "node:assert/strict";
import { intent } from "./intent.ts";
import { references } from "./flow.ts";

test("infer a structure from related actions, not a single ambiguous prop", () => {
  for (const [text, genre] of [
    ["Maschinen kaufen und ein Förderband bauen", "tycoon"],
    ["Collect crystals, sell them and upgrade tools", "simulator"],
    ["Hinweise finden und Codes knacken", "puzzle"],
    ["Jump across gaps with checkpoints", "obby"],
    ["Pass the ball and score goals", "sports"],
    ["Haus mieten und Beruf wählen", "roleplay"],
  ]) {
    const plan = intent(text);
    assert.equal(plan.flow?.options[0].genre, genre, text);
    assert.equal(plan.experience.fit, "tentative");
  }
  const novel = intent("Weave shadows into bridges with a backpack");
  assert.equal(novel.experience.fit, "open");
  assert.ok(novel.review);
  assert.equal(novel.flow, undefined);
});

test("descriptions supply counted stages, with no imported titles or maps", () => {
  const plan = intent("Collect crystals, sell them and upgrade tools");
  const rows = references().games.filter((g) => g.genre === "simulator");
  const stats = plan.experience.samples[0];
  assert.equal(stats.sample, rows.length);
  assert.equal(
    stats.counts.progress,
    rows.filter((r) => r.stages.includes("progress")).length,
  );
  assert.ok(plan.flow!.options[0].recurring.includes("progress"));
  assert.match(plan.experience.play.followThrough.join(" "), /later attempt/);
  assert.doesNotMatch(
    JSON.stringify(plan.experience),
    /placeId|roblox\.com|title/,
  );
});

test("requested genre takes priority, with an independent secondary action", () => {
  const plan = intent("Puzzle: collect crystals, sell them and upgrade tools");
  assert.deepEqual(
    plan.flow?.options.map((x) => x.genre),
    ["puzzle", "simulator"],
  );
  assert.equal(plan.experience.fit, "requested");
  assert.match(plan.experience.play.spawn, /socket/);
  assert.ok(plan.flow?.bridge);
  assert.equal(intent("Collect, sell, no simulator").flow, undefined);
});

test("preserve horror without pursuit and separate story, camera and entry", () => {
  const p = intent(
    "Solo Horror ohne Monster, ohne Lobby mit Story, keine Cutscenes",
  );
  assert.equal(p.flow?.options[0].genre, "horror");
  assert.doesNotMatch(p.flow!.options[0].loop, /pursuit/);
  assert.equal(p.flow?.mode, "direct");
  assert.equal(p.experience.play.camera, "off");
  assert.equal(p.experience.play.narrative, "requested");
  assert.ok(!p.flow?.camera);
  assert.ok(!p.flow?.options[0].recurring.includes("social"));
  const c = intent("A cinematic intro without story");
  assert.ok(c.flow?.camera);
  assert.equal(c.experience.play.narrative, "off");
  assert.equal(c.experience.play.camera, "requested");
});

test("sports cues can disambiguate a contest, and separate projects can share one loop", () => {
  const game = intent("Pass the ball and compete to score goals");
  assert.deepEqual(
    game.flow?.options.map((x) => x.genre),
    ["sports"],
  );
  const hybrid = intent("Rebuild a stage then host a concert");
  assert.equal(hybrid.flow?.options[0].genre, "mixed");
  assert.equal(intent("Repair a fence").flow, undefined);
  assert.equal(
    intent("A relay with no sports").flow?.options.some(
      (x) => x.genre === "sports",
    ),
    false,
  );
});

test("secondary suggestions cannot restore a denied purchase or cutscene", () => {
  const p = intent("Solo simulator without shop and no upgrades, no cutscenes");
  assert.doesNotMatch(
    JSON.stringify(p.flow?.options),
    /spend|buy|improvement|upgrade/i,
  );
  assert.equal(p.experience.play.camera, "off");
  assert.equal(p.flow?.mode, "direct");
});
