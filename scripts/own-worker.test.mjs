// The way of the owner on their own website: let in by hand with 450 credits, an order from the
// page, a machine that builds. A script answers instead of the paid service.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { lacking, newest, takeOrders } from "./own-worker.mjs";
import { rehearse } from "./starter-benchmark.mjs";

test("the machine does not start without key, password and address, and the secrets are gone", () => {
  const good = { key: "k", token: "t".repeat(32), site: "https://example.com", types: "x" };
  assert.deepEqual(lacking(good), []);
  for (const [n, v] of [["key", ""], ["token", "short"], ["site", "http://example.com"], ["types", undefined]]) assert.equal(lacking({ ...good, [n]: v }).length, 1, n);
  const dir = mkdtempSync(join(tmpdir(), "own-"));
  const file = join(dir, "secrets.json");
  writeFileSync(file, JSON.stringify({ key: "very-secret", token: "short" }));
  const r = spawnSync("node", [join(import.meta.dirname, "own-worker.mjs"), "--secrets", file], { encoding: "utf8", env: { ...process.env, RISEBRICK_SITE: "" } });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /nothing was spent/);
  assert.doesNotMatch(r.stdout + r.stderr, /very-secret/);
  assert.equal(existsSync(file), false);
  rmSync(dir, { recursive: true });
  // GitHub starts it when this file is pushed, and never with more than one customer may cost.
  const job = JSON.parse(readFileSync(join(import.meta.dirname, "../engine/worker-job.json"), "utf8"));
  assert.ok(job.usd > 0 && job.usd <= 5.52 && job.minutes <= 180);
});

test("the executable reaches model discovery without an import cycle or paid request", () => {
  const dir = mkdtempSync(join(tmpdir(), "own-start-"));
  try {
    const file = join(dir, "secrets.json");
    const mock = join(dir, "offline.mjs");
    writeFileSync(file, JSON.stringify({ key: "fake-key", token: "t".repeat(32) }));
    writeFileSync(mock, 'globalThis.fetch = async () => { throw Error("offline-model-discovery-test"); };');
    const r = spawnSync("node", ["--import", mock, join(import.meta.dirname, "own-worker.mjs"), "--secrets", file], {
      encoding: "utf8", env: { ...process.env, RISEBRICK_SITE: "https://example.com", RISEBRICK_TYPES: "test-types", RISEBRICK_JOB_USD: "5.52" },
    });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /offline-model-discovery-test/);
    assert.doesNotMatch(r.stderr, /unsettled top-level await|fake-key/);
    assert.equal(existsSync(file), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("of a family it takes the newest with a price", () => {
  const offered = ["claude-big-5", "claude-big-5-2", "claude-big-9", "claude-small-4-1"];
  const prices = new Map([["claude-big-5", 1], ["claude-big-5-2", 1], ["claude-small-4-1", 1]]);
  assert.equal(newest("big", offered, prices), "claude-big-5-2");
  assert.equal(newest("claude-big-5", offered, prices), "claude-big-5");
  assert.throws(() => newest("huge", offered, prices), /Nothing called huge/);
});

test("it stops when the time is over, and at once when the password is wrong", async () => {
  let asked = 0;
  const log = [];
  const worker = { step: async () => ++asked === 2 };
  assert.equal(await takeOrders(worker, { minutes: 0.003, pause: 20, say: (l) => log.push(l) }), 1);
  assert.ok(asked > 3);
  assert.deepEqual(log, ["Order 1 is over"]);
  await assert.rejects(takeOrders({ step: async () => { throw Error("claim answered 401", { cause: "final" }); } }, { minutes: 1, pause: 1 }), /401/);
});

test("with 450 credits by hand a prompt on the page becomes a game", { timeout: 400_000 }, async () => {
  const out = mkdtempSync(join(tmpdir(), "own-"));
  const kept = { ...process.env };
  try {
    const { dir, report } = await rehearse(out, 350, { letIn: 450, usd: 5.52 });
    assert.equal(report.run.delivered.file, true);
    const { authorized, used, left } = report.run.credits;
    assert.ok(authorized === 350 && used > 0 && left === 450 - used, JSON.stringify(report.run.credits));
    const books = JSON.parse(readFileSync(join(dir, "database.json"), "utf8"));
    assert.equal(books.credit_payments.length, 0, "nobody paid");
    assert.equal(books.credit_grants[0].kind, "promo");
    assert.ok(existsSync(join(dir, "game.rbxlx")));
    if (process.env.KEEP_SHOTS) spawnSync("cp", ["-r", join(dir, "customer"), process.env.KEEP_SHOTS]);
  } finally {
    process.env = kept;
    rmSync(out, { recursive: true, force: true });
  }
});
