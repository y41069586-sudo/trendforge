import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { compileRoute } from "./route.ts";
import { composeDraft } from "./room-plan.ts";
import { parseSpec } from "./spec.ts";
import { generate } from "./pipeline.ts";
import { simulate } from "./simulation.ts";
const prompt = "Archiv → Werkstatt → Apotheke → Funkraum";
test("bounded route grammar, deterministic plans and no key behind its own lock", () => {
  for (const bad of [
    "Lobby > Office",
    "Office → Jungle → Lobby",
    Array(11).fill("Archive").join(">"),
  ])
    assert.throws(() => compileRoute(bad));
  for (const n of [3, 4, 10]) {
    const text = Array(n).fill("Warehouse").join("->");
    const plan = () => parseSpec(composeDraft(compileRoute(text))!.draft);
    const spec = plan();
    assert.deepEqual(spec, plan());
    assert.equal(spec.story.length, n * 2 - 1);
    assert.equal(simulate(spec).gate.ok, true);
    spec.world!.rooms[0].pickup = "Missing";
    assert.throws(() => parseSpec(spec), /Unreachable/);
  }
});
test(
  "new route runs exported team logic after the key holder leaves",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const { dir, report } = await generate(
      { prompt, maxTokens: 0, repairs: 0 },
      { route: true, base: mkdtempSync(join(tmpdir(), "passage-")) },
    );
    assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
    assert.equal(report.mode, "local-route");
    assert.equal(report.cost.usd, 0);
    assert.equal(report.cost.inputTokens + report.cost.outputTokens, 0);
    const proof = report.gates.find((g) => g.gate === "custom")!.evidence!;
    assert.deepEqual(proof.storyPartySizes, [1, 2, 4]);
    assert.equal(proof.storyStepsPerRun, 7);
    assert.equal(report.quality?.score, null);
    assert.ok(report.pending.includes("playersTested"));
    assert.equal(
      JSON.parse(readFileSync(dir + "/room-plan-0.json", "utf8")).length,
      4,
    );
  },
);
