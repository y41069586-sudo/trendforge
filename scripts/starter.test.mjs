// The way of a Starter customer as npm run starter goes it, with a script instead of the paid
// service. It proves that all parts fit together and that the books agree, nothing about any game.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { missing, rehearse } from "./starter-benchmark.mjs";

test("no paid run without the key and the word of the owner for this day", () => {
  const good = { RISEBRICK_API_KEY: "x", RISEBRICK_BENCHMARK_APPROVED: "starter-10-usd:2027-01-02", RISEBRICK_TYPES: import.meta.filename };
  const at = new Date("2027-01-02T12:00:00Z");
  assert.deepEqual(missing(good, at), []);
  assert.deepEqual(missing(good, new Date("2027-01-03T20:00:00Z")), []);
  assert.equal(missing(good, new Date("2027-01-05T12:00:00Z")).length, 1);
  assert.equal(missing(good, new Date("2026-12-31T12:00:00Z")).length, 1);
  for (const said of ["yes", "starter-100-usd:2027-01-02", "starter-10-usd:", ""]) assert.equal(missing({ ...good, RISEBRICK_BENCHMARK_APPROVED: said }, at).length, 1, said);
  assert.equal(missing({}, at).length, 3);
});

test("a customer signs up, pays, orders, agrees and downloads, and all books agree", { timeout: 400_000 }, async () => {
  const out = mkdtempSync(join(tmpdir(), "starter-"));
  const kept = { ...process.env };
  try {
    const { dir, report } = await rehearse(out);
    const { run, money, ends } = report;
    assert.equal(run.kind, "rehearsal");
    assert.equal(run.delivered.file, true);
    assert.equal(ends.state, "finished", ends.reason);
    assert.equal(run.whole.whole, true, JSON.stringify(run.whole));
    assert.ok(money.spent > 0 && money.unclear === 0);
    assert.deepEqual([money.books.engine, money.books.database], [money.books.guard, money.books.guard]);
    assert.equal(run.database.calls, money.total.requests);
    const { authorized, used, left } = run.credits;
    assert.ok(used > 0 && used <= authorized && left === 1000 - used, JSON.stringify(run.credits));
    // Every request can be read again, and what the customer saw.
    assert.equal(readdirSync(join(dir, "money/requests")).length, money.total.requests);
    for (const f of ["bericht.md", "game.rbxlx", "played.json", "database.json", "customer/01-checkout.png"]) assert.ok(existsSync(join(dir, f)), f);
    assert.ok(existsSync(dir + ".tar.gz"));
  } finally {
    process.env = kept;
    rmSync(out, { recursive: true, force: true });
  }
});
