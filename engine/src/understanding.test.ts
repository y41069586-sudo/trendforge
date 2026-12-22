import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { writeProject } from "./build.ts";
import { reviewExperience } from "./experience-review.ts";
import { rojoGate, runGates, startGate } from "./gates.ts";
import { checkedGames, ideas, isKnownTitle } from "./ideas.ts";
import { intent } from "./intent.ts";
import { declined, platform, principles } from "./principles.ts";
import { audit } from "./quality.ts";
import { readRules } from "./rules.ts";
import { parseSpec } from "./spec.ts";
import { compileWorld, readBrief } from "./world-plan.ts";

function build<T>(
  input: unknown,
  run: (r: ReturnType<typeof writeProject>) => T,
) {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-start-"));
  try {
    return run(writeProject(parseSpec(input), join(dir, "p")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("platform principles name their source and give way to the prompt", () => {
  const ids = principles.principles.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  const tycoon = "Tycoon mit Fabrik und Shop";
  const mechanics = intent(tycoon).mechanics.map((m) => m.id);
  const normal = platform(tycoon, mechanics);
  assert.deepEqual(normal.overruled, []);
  assert.ok(normal.principles.some((p) => p.id === "currency-sinks"));
  assert.ok(normal.principles.some((p) => p.id === "purchase-context"));
  const strict = platform(tycoon + " ohne Tutorial, kein Shop", mechanics);
  assert.deepEqual(strict.overruled.sort(), ["shop", "tutorial"]);
  assert.ok(
    !strict.principles.some((p) =>
      ["early-fun", "show-not-tell", "purchase-context"].includes(p.id),
    ),
  );
  assert.ok(
    !platform("Obby", ["climb"]).principles.some(
      (p) => p.id === "currency-sinks",
    ),
  );
  assert.deepEqual(declined("Single player horror without hints"), [
    "tutorial",
    "social",
  ]);
  assert.deepEqual(declined("Ein Shopping-Center mit Zielscheiben"), []);
});

test("ideas are new crosses that the engine reads completely", () => {
  const list = ideas(40, 5);
  assert.deepEqual(list, ideas(40, 5));
  assert.ok(new Set(list.map((i) => i.prompt)).size >= 39);
  assert.ok(new Set(list.map((i) => i.setting)).size >= 8);
  assert.ok(new Set(list.map((i) => i.twist)).size === 5);
  assert.ok(checkedGames > 100);
  for (const idea of list) {
    const brief = readBrief(idea.prompt);
    assert.deepEqual(brief.open, [], idea.prompt);
    assert.deepEqual(
      brief.activities.filter((a) => a !== "react").sort(),
      [...idea.activities].sort(),
      idea.prompt,
    );
    const spec = parseSpec(compileWorld(idea.prompt));
    assert.ok(!isKnownTitle(spec.meta.title), spec.meta.title);
  }
  assert.ok(ideas(6, 1, "climb").every((i) => i.activities[0] === "climb"));
});

test("things can be taken and appear, and two rules share one prompt", () => {
  const read = readRules(
    "Wer das Relikt nimmt, bekommt 10 Münzen. When a player takes the Relikt, the vault closes. Wenn 2 Spieler auf der Platte stehen, erscheint die Brücke. When a player pulls the lever, the wall disappears.",
  );
  assert.deepEqual(read.unread, []);
  assert.deepEqual(
    read.rules.map((r) => [r.on, r.thing, r.effects[0].act]),
    [
      ["use", "Relikt", "add"],
      ["use", "Relikt", "close"],
      ["stand", "Platte", "close"],
      ["use", "Lever", "open"],
    ],
  );
  build(
    compileWorld(
      "A race track in a neon city. Whoever takes the relic gets 20 coins. When a player takes the relic, the vault closes.",
    ),
    (r) =>
      assert.deepEqual(
        runGates(r).flatMap((g) => g.findings),
        [],
      ),
  );
});

test("a newcomer is led to a first result within a minute", () => {
  for (const prompt of [
    "Tycoon mit Fabrik auf einer Insel",
    "Sammle Kristalle und verkaufe sie in einer Wüste",
    "Obby im Himmel",
  ])
    build(compileWorld(prompt), (r) => {
      assert.deepEqual(rojoGate(r).findings, []);
      const { ok, findings, evidence } = startGate(r);
      assert.ok(ok, findings.join());
      assert.ok(Number(evidence!.firstGoalSeconds) >= 0, prompt);
      assert.ok(Number(evidence!.firstRewardSeconds) >= 0, prompt);
      assert.ok(Number(evidence!.firstRewardSeconds) <= 60, prompt);
    });
});

test("a goal that never reacts fails, a slow start becomes a question", () => {
  const spec: any = structuredClone(compileWorld("Obby im Himmel"));
  spec.systems = [
    { id: "fx/feel", config: {} },
    { id: "ui/hud", config: {} },
  ];
  spec.tests = [];
  spec.custom = [
    {
      name: "Promise",
      side: "server",
      purpose: "Shows a goal that nothing ever fulfils",
      source:
        '--!strict\nlocal S = {} :: any\nfunction S:Init(_cfg: any, _ctx: any)\n\tgame:GetService("ReplicatedStorage"):WaitForChild("Trendforge"):SetAttribute("Objective", "Find the lost crown")\nend\nreturn S\n',
      checks: [],
    },
  ];
  build(spec, (r) => {
    assert.deepEqual(rojoGate(r).findings, []);
    const gate = startGate(r);
    assert.ok(!gate.ok);
    assert.match(gate.findings.join(), /nothing happens.*lost crown/s);
  });
  const good = parseSpec(compileWorld("Obby im Himmel"));
  const notes = (start: Record<string, unknown>) =>
    reviewExperience(good, audit(good), start).notes.filter(
      (n) => n.rule === "first-minute",
    );
  const base = {
    newcomerMeasured: 1,
    firstGoalSeconds: 0,
    newcomerNeededTeam: 0,
  };
  assert.equal(notes({ ...base, firstRewardSeconds: 12 }).length, 0);
  assert.equal(
    notes({ ...base, firstRewardSeconds: 95 })[0].severity,
    "review",
  );
  assert.equal(
    notes({ ...base, firstRewardSeconds: 95, newcomerNeededTeam: 1 }).length,
    2,
  );
  assert.equal(notes({}).length, 0);
});
