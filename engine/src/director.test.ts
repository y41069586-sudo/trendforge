import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { direct, storyboard, Treatment, reviewDirection } from "./director.ts";
import { intent } from "./intent.ts";
import { generate } from "./pipeline.ts";
import { fixture } from "./fixture.ts";
import { parseSpec } from "./spec.ts";
import { catalog, holdout } from "./benchmark.ts";

const plan = (prompt: string) => direct(prompt, intent(prompt));
const hospital = parseSpec(
  JSON.parse(
    readFileSync(new URL("../examples/hospital.json", import.meta.url), "utf8"),
  ),
);

test("a novel throw changes the following shot without requiring a genre", () => {
  const text =
    "Wir werfen Planeten in schwarze Löcher und verändern die Schwerkraft";
  const d = plan(text);
  assert.deepEqual(d, plan(text));
  assert.deepEqual(d.actions, ["throw", "gravity"]);
  assert.match(d.treatment.payoff, /first impact/);
  assert.doesNotMatch(
    plan("Throw a stone without gravity").treatment.decision,
    /gravity/,
  );
  assert.ok(!plan("No throwing, no gravity").actions.includes("gravity"));
  assert.throws(() => Treatment.parse({ ...d.treatment, source: "untrusted" }));
});

test("independent cadence, user overrides, atmosphere and hybrid decisions", () => {
  const p = plan("Cozy simulator: collect moon dust and sell it");
  assert.equal(p.cadence, "continuous");
  assert.match(p.treatment.playtest, /one payment/);
  assert.match(p.mood, /Warm/);
  assert.equal(plan("Tycoon mit Runden").cadence, "rounds");
  assert.equal(plan("Arena ohne Runden").cadence, "continuous");
  const mixed = plan("Fly a plane and run a factory");
  assert.match(mixed.treatment.decision, /approach/);
  assert.match(mixed.treatment.decision, /tycoon/);
  const c = plan("Horror mit Story ohne Cutscenes");
  assert.ok(c.arc && !c.shot);
  assert.equal(c.cadence, "chapters");
  assert.equal(reviewDirection(c, hospital).flags.length, 1);
});

test("every benchmark beat resolves, retries return, only rounds reset", () => {
  for (const { prompt } of [...catalog(), ...holdout()]) {
    const d = plan(prompt);
    const beats = storyboard(d);
    assert.equal(
      beats.some((b) => b.id === "reset"),
      d.cadence === "rounds",
    );
    assert.equal(beats.find((b) => b.id === "retry")?.next, "first");
    for (const beat of beats) {
      for (const to of [
        beat.next,
        "failure" in beat ? beat.failure : undefined,
      ]) {
        if (to && to !== "end")
          assert.ok(
            beats.some((b) => b.id === to),
            prompt,
          );
      }
    }
  }
});

test("designer treatment reaches downstream agents and review in the existing model turn", async () => {
  const base = mkdtempSync(join(tmpdir(), "director-"));
  try {
    const prompt = "Coop horror with story, no cutscenes";
    const model = fixture(hospital);
    const send = model.complete;
    const seen = new Set<string>();
    const treatment = {
      ...plan(prompt).treatment,
      motif: "Pulse-shaped floor lights",
      decision: "Choose the longer illuminated path or cross the silent ward.",
    };
    model.complete = async (text, signal) => {
      const { agent, data } = JSON.parse(JSON.parse(text).messages[0].content);
      seen.add(agent);
      if (agent === "architect")
        assert.equal(data.direction.decision, treatment.decision);
      if (agent === "level-builder" || agent === "programmer")
        assert.equal(data.direction.motif, treatment.motif);
      const response = await send(text, signal);
      if (agent === "designer" && response.text)
        response.text = JSON.stringify({
          ...JSON.parse(response.text),
          treatment,
        });
      return response;
    };
    const { dir, report } = await generate(
      { prompt, repairs: 0 },
      { model, base },
    );
    assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
    assert.equal(seen.size, 5);
    assert.equal(report.cost.usd, 0);
    assert.equal(report.publishable, false);
    assert.ok(report.pending.includes("Check unwanted camera sequence"));
    const file = JSON.parse(readFileSync(join(dir, "director.json"), "utf8"));
    assert.equal(file.origin, "designer");
    assert.equal(file.beats[2].cue, treatment.decision);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
