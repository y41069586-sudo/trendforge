import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { example, generate, Request, mechanic } from "./pipeline.ts";
import { lookupApi, searchDocs } from "./reference.ts";
import { parseSpec } from "./spec.ts";
import { simulate } from "./simulation.ts";
const base = mkdtempSync(join(tmpdir(), "risebrick-"));
const ward = parseSpec(
  JSON.parse(
    readFileSync(new URL("../examples/hospital.json", import.meta.url), "utf8"),
  ),
);
const mock = (rows: unknown[]) => ({
  name: "local-test",
  reserve: () => ({ tokens: 40, usd: 0.01 }),
  async complete() {
    if (!rows.length) throw Error("unavailable");
    return {
      text: JSON.stringify(rows.shift()),
      input: 12,
      output: 21,
      usd: 0.005,
    };
  },
});
test("reference selection does not turn unrelated prompts into the hospital", () => {
  assert.ok(
    ward.meta.source.kind === "prompt" && example(ward.meta.source.prompt),
  );
  assert.equal(example("A different hospital"), undefined);
  assert.ok(lookupApi("Part", "Anchored"));
  assert.equal(lookupApi("Humanoid", "Invented"), null);
  assert.ok(searchDocs("luau").length);
  assert.throws(() => Request.parse({ prompt: "test", trend: 1 }));
  assert.throws(() => mechanic(1));
});
test("simulation separates unmeasured runtime requirements and detects invalid chapter order", () => {
  assert.deepEqual(simulate(ward).pending, [
    "playersTested",
    "simulatedAnimatedRooms",
    "scaresWithSound",
  ]);
  assert.equal(
    simulate({ ...ward, story: [...ward.story].reverse() }).gate.ok,
    false,
  );
});
test("budget reserved before a call and no prompt-to-API fallback", async () => {
  const rows = [{}];
  const { report } = await generate(
    { prompt: "A new game" },
    { model: mock(rows), base },
  );
  assert.equal(rows.length, 1);
  assert.equal(report.status, "failed");
  assert.equal(report.cost.usd, 0);
  const run = await generate({ prompt: "A new game", budgetUsd: 1 }, { base });
  assert.equal(run.report.status, "failed");
  assert.equal(run.report.publishable, false);
});
test("uncertain usage stops the run and retains reservation", async () => {
  const { report } = await generate(
    { prompt: "A new game", budgetUsd: 1 },
    { model: mock([]), base },
  );
  assert.equal(report.cost.unconfirmedUsd, 0.01);
  assert.equal(report.cost.repairs, 0);
});
test("repair is bounded, paid drafts cannot discard tests, last failure is recorded", async () => {
  const rows = [
    { meta: ward.meta, design: ward.design },
    { systems: ward.systems, tests: ward.tests, story: ward.story },
    { world: ward.world, assets: ward.assets },
    { systems: [{ id: "fake/missing" }] },
    { ...ward, tests: [] },
  ];
  const { report } = await generate(
    { prompt: "A new game", budgetUsd: 1, repairs: 1 },
    { model: mock(rows), base },
  );
  assert.equal(report.cost.inputTokens, 60);
  assert.equal(report.cost.repairs, 1);
  assert.equal(report.status, "failed");
  assert.match(report.issues.at(-1)!.text, /Changed acceptance/);
});
test(
  "local model repairs a bad system and passes real gates",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const rows = [
      { meta: ward.meta, design: ward.design },
      { systems: ward.systems, story: ward.story, tests: ward.tests },
      { world: ward.world, assets: ward.assets },
      { systems: [{ id: "fake/missing" }] },
      ward,
    ];
    const { report } = await generate(
      { prompt: "Local repair fixture", budgetUsd: 1 },
      { model: mock(rows), base },
    );
    assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
    assert.equal(report.history.length, 1);
    assert.equal(report.cost.repairs, 1);
    assert.equal(report.studio, "ungesehen");
  },
);
test(
  "BM25 finds earlier work and exact reuse avoids another repair",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const { rank, searchSkills } = await import("./skills.ts");
    assert.equal(
      rank("flight landing", ["indoor party", "flight and landing"])[0].index,
      1,
    );
    const localBase = mkdtempSync(join(tmpdir(), "reuse-"));
    const request = {
      prompt: "Restore the signal in an isolated ward",
      budgetUsd: 1,
    };
    const rows = [
      { meta: ward.meta, design: ward.design },
      { systems: ward.systems, story: ward.story, tests: ward.tests },
      { world: ward.world, assets: ward.assets },
      { systems: [{ id: "fake/missing" }] },
      ward,
    ];
    const first = await generate(request, {
      model: mock(rows),
      base: localBase,
    });
    const hits = searchSkills(join(localBase, "skills"), "isolated ward");
    assert.equal(hits[0].build, first.report.id);
    const second = await generate(request, { base: localBase });
    assert.equal(second.report.mode, "skill-replay");
    assert.equal(second.report.status, "local-pass");
    assert.ok(second.report.cost.inputTokens < first.report.cost.inputTokens);
    assert.ok(second.report.cost.repairs < first.report.cost.repairs);
  },
);
test("benchmark has five distinct cases per category", async () => {
  const { catalog } = await import("./benchmark.ts");
  const rows = catalog();
  assert.equal(rows.length, 60);
  for (const tag of new Set(rows.map((r) => r.tags[0])))
    assert.equal(rows.filter((r) => r.tags[0] === tag).length, 5);
});
