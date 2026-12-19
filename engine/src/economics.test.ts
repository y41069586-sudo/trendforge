import { test } from "node:test";
import assert from "node:assert/strict";
import { allowance, breakdown } from "./economics.ts";
import { trends, trendBrief, repeatedLoop } from "./trends.ts";
import { loadLibrary } from "./library.ts";
test("budget accounts for VAT, infra and failed or repaired calls", () => {
  const base = {
    gross: 49,
    vat: 0.19,
    margin: 0.7,
    fees: 1.75,
    infra: 2,
    costPerDelivery: 2,
  };
  assert.deepEqual(allowance(base).deliveries, 4);
  assert.equal(allowance({ ...base, infra: 50 }).deliveries, 0);
  const calls = [0, 1, 2].map((round) => ({
    agent: "artist",
    model: "offline",
    usd: 1,
    input: 70,
    output: 20,
    round,
    requestBytes: 1,
  }));
  const costs = breakdown(calls);
  assert.equal(costs.repairs.usd, 2);
  assert.equal(costs.byAgent.artist.requests, 3);
});
test("all curated loops produce real library suggestions and reject verbatim reuse", () => {
  const library = loadLibrary();
  for (const id of trends) {
    const brief = trendBrief(id);
    assert.ok(brief.steps.length >= 2);
    for (const step of brief.steps)
      for (const system of step.suggestions) assert.ok(library.has(system));
    assert.ok(repeatedLoop(brief.loop, brief.loop + "!"));
    assert.ok(
      !repeatedLoop(brief.loop, "Pilot a greenhouse through a thunderstorm"),
    );
  }
});
