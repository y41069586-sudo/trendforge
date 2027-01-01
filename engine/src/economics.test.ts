import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allowance,
  breakdown,
  fits,
  inDollar,
  inEuro,
  month,
  tariffs,
  turns,
} from "./economics.ts";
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

test("a month of 29 euros leaves 20, in whole millionths", () => {
  const [small, big, vat] = tariffs();
  // 29 - 0.888 - 1.50 - 1.19 x 5.50
  const full = month(small);
  assert.deepEqual(
    [full.fees, full.spent, full.tax, full.left, full.ok],
    [888_000, 5_500_000, 1_045_000, 20_067_000, true],
  );
  // The most that still leaves 20, to the last millionth.
  assert.ok(month(small, full.most).ok);
  assert.ok(!month(small, full.most + 1).ok);
  assert.equal(full.most, 5_556_302);
  // 750 credits do not, whoever calculates it.
  assert.deepEqual([month(big).left, month(big).ok], [16_497_000, false]);
  // With ordinary sales tax it is another business.
  assert.deepEqual([month(vat).left, month(vat).ok], [16_481_747, false]);
  // A month in which nothing is built.
  assert.equal(month(small, 0).left, 26_612_000);
  // There and back never makes money.
  for (const n of [1, 999, 3_500_000, 5_500_000])
    assert.ok(inEuro(inDollar(n, small), small) <= n);
});
test("nobody says a build fits before builds were paid for", () => {
  const [t] = tariffs();
  const builds = (n: number, usd: number, accepted = true) =>
    Array.from({ length: n }, () => ({ usd, accepted }));
  assert.equal(fits(t, []).verdict, "unknown");
  assert.equal(fits(t, builds(9, 0.01)).verdict, "unknown");
  assert.equal(fits(t, builds(10, 3)).verdict, "fits");
  // Cheap failures are no success, and they count.
  assert.equal(fits(t, builds(10, 0.5, false)).verdict, "unsuitable");
  assert.equal(
    fits(t, [...builds(6, 3), ...builds(6, 3, false)]).verdict,
    "unsuitable",
  );
  const opus = { input: 4, output: 20, write: 5, read: 0.2 };
  const shape = { start: 10_000, adds: 4_500, answers: 1_500 };
  const pot = inDollar(t.firstBuild * t.perCredit, t);
  assert.ok(turns(pot, opus, shape) < turns(2 * pot, opus, shape));
  assert.equal(turns(0, opus, shape), 0);
});
