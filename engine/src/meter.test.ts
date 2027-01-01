import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { billOf, refusals, Rejected, type Completion } from "./llm.ts";
import type { Model } from "./llm.ts";
import { meter, spent, type Bank } from "./meter.ts";

const prices = { input: 4, output: 20, write: 5, read: 0.2, cache: true };
const answer = (more: Partial<Completion> = {}): Completion => ({
  text: "{}",
  input: 100,
  output: 10,
  usd: 0.1,
  stop: "end_turn",
  content: [{ type: "text", text: "{}" }],
  ...more,
});
const fake = (
  complete: Model["complete"] = async () => answer(),
  more: Partial<Model> = {},
): Model => ({
  name: "fake",
  protocol: "messages",
  prices,
  reserve: () => ({ usd: 0.5, tokens: 1000 }),
  complete,
  ...more,
});
const folder = () => mkdtempSync(join(tmpdir(), "meter-"));
const purse = (model: Model, dir: string, more: object = {}) =>
  meter(model, {
    dir,
    skills: dir,
    budgetUsd: 1,
    maxTokens: 1e6,
    minutes: 1,
    resume: true,
    ...more,
  });
/** Notes what it was asked and allows as long as allow says so. */
function books(
  allow: () => { ok: boolean; reason?: string } = () => ({ ok: true }),
) {
  const log: { what: string; call: Record<string, unknown> }[] = [];
  const bank: Bank = {
    open: async (call) => (log.push({ what: "open", call }), allow()),
    close: async (call) => void log.push({ what: "close", call }),
  };
  return { bank, log };
}

test("every kind of token is billed once, in whole millionths", () => {
  const use = { input: 0, write: 0, writeHour: 0, read: 0, output: 0 };
  assert.deepEqual(
    billOf(prices, { ...use, input: 10, write: 100, read: 1000, output: 7 }),
    { micro: 40 + 500 + 200 + 140, uncachedMicro: 1110 * 4 + 140 },
  );
  // A fraction of a millionth is rounded up, never away.
  assert.equal(billOf(prices, { ...use, read: 1 }).micro, 1);
  assert.equal(billOf(prices, { ...use, read: 5 }).micro, 1);
  const hour = { ...prices, writeHour: 8 };
  assert.equal(billOf(hour, { ...use, writeHour: 10 }).micro, 80);
  assert.equal(billOf(hour, { ...use, write: 10 }).micro, 50);
  // Ten dollars for a thousand searches, a tenth more inside one region.
  assert.equal(billOf(prices, { ...use, searches: 3 }).micro, 30_000);
  assert.equal(billOf(prices, { ...use, input: 10, region: true }).micro, 44);
  // The whole request costs more once its prompt is long, also what was cached.
  const long = { over: 100, input: 8, output: 40, write: 10, read: 1 };
  const two = { ...prices, long };
  assert.equal(billOf(two, { ...use, read: 100, output: 1 }).micro, 40);
  assert.equal(billOf(two, { ...use, read: 101, output: 1 }).micro, 141);
});

test("no request leaves without permission, and each one is closed", async () => {
  const dir = folder();
  let sent = 0;
  let open = true;
  const { bank, log } = books(() =>
    open ? { ok: true } : { ok: false, reason: "global_limit" },
  );
  const m = purse(
    fake(async () => {
      // The permission was there first.
      assert.equal(log.filter((l) => l.what === "open").length, ++sent);
      return answer({ cacheRead: 40, cacheWrite: 30, uncachedUsd: 0.2 });
    }),
    dir,
    { bank },
  );
  await m.send("developer", "{}");
  const [asked, closed] = log;
  assert.deepEqual(
    [asked.call.role, asked.call.phase, asked.call.max, asked.call.simulated],
    ["developer", "build", 500_000, false],
  );
  assert.equal(closed.call.call, asked.call.call);
  assert.deepEqual(closed.call.usage, {
    cost_micro: 100_000,
    uncached_micro: 200_000,
    result: "end_turn",
    input: 30,
    cache_write: 30,
    cache_read: 40,
    output: 10,
    cache_miss: undefined,
    ms: (closed.call.usage as { ms: number }).ms,
  });
  open = false;
  await assert.rejects(
    m.send("developer", "{}"),
    /not allowed \(global_limit\)/,
  );
  assert.equal(sent, 1);
  // Refused means nothing was spent, so the room is still there.
  assert.equal(m.cost.usd + m.cost.unconfirmedUsd, 0.1);
});
test("whoever keeps the books does not answer: nothing is sent", async () => {
  let sent = 0;
  const m = purse(
    fake(async () => (sent++, answer())),
    folder(),
    {
      bank: {
        open: () => Promise.reject(Error("down")),
        close: async () => {},
      },
    },
  );
  await assert.rejects(m.send("critic", "{}"), /nobody answered/);
  assert.equal(sent, 0);
});
test("several at once wait for the money the others only set aside", async () => {
  let at = 0,
    most = 0;
  const slowly = fake(async () => {
    most = Math.max(most, ++at);
    await new Promise((r) => setTimeout(r, 5));
    at--;
    return answer();
  });
  // Room for two at half a dollar each, although one only uses a cent or so.
  const m = purse(slowly, folder());
  await Promise.all([1, 2, 3, 4, 5].map((n) => m.send("muse", `{"n":${n}}`)));
  assert.equal(m.dry(), undefined);
  assert.ok(most <= 2 && most > 0, String(most));

  // The website counts as well, and gives back a little later.
  const { bank, log } = books();
  let held = 0;
  const strict: Bank = {
    async open(call) {
      if (held) return { ok: false, reason: "job_limit" };
      held++;
      return bank.open(call);
    },
    async close(call) {
      await new Promise((r) => setTimeout(r, 5));
      held--;
      await bank.close(call);
    },
  };
  const n = purse(slowly, folder(), { bank: strict });
  await Promise.all([1, 2, 3].map((k) => n.send("muse", `{"n":${k}}`)));
  assert.equal(n.dry(), undefined);
  assert.equal(log.length, 6);
  // With nobody left to wait for, a no is a no.
  held = 1;
  await assert.rejects(n.send("muse", "{}"), /not allowed/);
  assert.equal(n.dry(), "money");
});
test("a busy service costs nothing, an answer that got lost costs the most", async () => {
  const { bank, log } = books();
  const errors = [new Rejected(529, 0), Error("socket hang up")];
  const dir = folder();
  const m = purse(
    fake(async () => {
      throw errors.shift()!;
    }),
    dir,
    { bank },
  );
  await assert.rejects(m.send("critic", "{}"), Rejected);
  assert.equal(m.cost.unconfirmedUsd, 0);
  await assert.rejects(m.send("critic", "{}"), /No confirmed model usage/);
  assert.equal(m.cost.unconfirmedUsd, 0.5);
  assert.deepEqual(
    log.filter((l) => l.what === "close").map((l) => l.call.status),
    ["rejected", "unresolved"],
  );
  // The same again does not fit any more, so it is not even asked for.
  await assert.rejects(
    purse(fake(), dir, { budgetUsd: 0.9 }).send("critic", "{}"),
    /exhausted/,
  );
});
test("an empty account at the service ends the build at our cost, not at theirs", async () => {
  const { bank, log } = books();
  const m = purse(
    fake(async () => {
      throw new Rejected(402, 0, false, "You have reached your limits");
    }),
    folder(),
    { bank },
  );
  await assert.rejects(m.send("critic", "{}"), /no money left/);
  assert.equal(m.dry(), "stopped");
  assert.equal(m.cost.usd + m.cost.unconfirmedUsd, 0);
  assert.equal(log.at(-1)!.call.status, "rejected");
});
test("a request that was on its way when the machine died counts in full", async () => {
  const dir = folder();
  void purse(
    fake(() => new Promise(() => {})),
    dir,
  ).send("developer", "{}");
  // Nobody wrote anything down afterwards. The next process finds only this.
  const book = JSON.parse(readFileSync(join(dir, "cost.json"), "utf8"));
  assert.equal(Object.keys(book.open).length, 1);
  const next = purse(fake(), dir);
  assert.equal(next.cost.unconfirmedUsd, 0.5);
  await next.send("developer", "{}");
  await assert.rejects(next.send("developer", "{}"), /exhausted/);
  // And once is enough: the third process does not count it again.
  assert.equal(purse(fake(), dir).cost.unconfirmedUsd, 0.5);
});
test("a bill of an older version of this file is still read", () => {
  const dir = folder();
  writeFileSync(
    join(dir, "cost.json"),
    JSON.stringify({
      usd: 0.3,
      input: 5,
      output: 5,
      calls: 1,
      unconfirmedUsd: 0,
      cached: 0,
      by: {},
    }),
  );
  const m = purse(fake(), dir);
  assert.equal(m.cost.usd, 0.3);
  assert.equal(spent(m.cost).cache.hit, 0);
});

test("the bill says what the cache saved and why it did not help", async () => {
  const turns = [
    answer({ input: 1000, cacheWrite: 1000, usd: 0.005, uncachedUsd: 0.004 }),
    // The service had forgotten everything after a long pause.
    answer({ input: 1100, cacheWrite: 1100, usd: 0.0055, uncachedUsd: 0.0044 }),
    // Something at the beginning had been changed.
    answer({ input: 1200, cacheWrite: 1200, usd: 0.006, uncachedUsd: 0.0048 }),
    answer({
      input: 1300,
      cacheRead: 1200,
      cacheWrite: 100,
      usd: 0.00074,
      uncachedUsd: 0.0052,
    }),
  ];
  const m = purse(
    fake(async () => turns.shift()!, {
      reserve: () => ({ usd: 0.5, tokens: 5000 }),
    }),
    folder(),
    { budgetUsd: 9 },
  );
  const known = (tokens: number, ago: number) => ({
    bytes: 0,
    tokens,
    cached: 0,
    at: Date.now() - ago,
  });
  await m.send("developer", "{}");
  await m.send("developer", "{}", 0, known(1000, 400_000));
  await m.send("developer", "{}", 0, known(1100, 1000));
  await m.send("developer", "{}", 0, known(1200, 1000));
  const { cache } = spent(m.cost);
  assert.equal(cache.hit, Math.round((100 * 1200) / 4600));
  assert.deepEqual(cache.expired, { times: 1, usd: 0.0048 });
  assert.deepEqual(cache.changed, { times: 1, usd: 0.00528 });
  // 3400 tokens for an hour would have been 0.0102 dearer, one pause cost 0.0048.
  assert.equal(cache.hourPays, false);
  assert.ok(Math.abs(cache.savedUsd - (0.0184 - 0.01724)) < 1e-6);
});

test("searches, pictures, an hour in the store and repeats are counted on their own", async () => {
  const closed: Record<string, unknown>[] = [];
  const turns = [
    answer({ usd: 0.01 }),
    answer({
      input: 500,
      cacheWrite: 400,
      cacheWriteHour: 300,
      searches: 2,
      toolsUsd: 0.02,
      usd: 0.03,
      stop: "end_turn",
    }),
  ];
  const m = purse(
    fake(async () => turns.shift()!, {
      reserve: () => ({ usd: 0.5, tokens: 5000 }),
    }),
    folder(),
    {
      budgetUsd: 9,
      bank: {
        open: async () => ({ ok: true }),
        close: async (c: { usage?: Record<string, unknown> }) =>
          closed.push(c.usage ?? {}),
      },
    },
  );
  await m.send("developer", "{}");
  await m.send("developer", "{}", 1);
  assert.deepEqual(spent(m.cost).kinds, {
    hourWritten: 300,
    searches: 2,
    toolsUsd: 0.02,
    pictures: 0,
    again: { times: 1, usd: 0.03 },
  });
  const { cost_micro, cache_write, cache_write_hour, tools_micro } = closed[1];
  assert.deepEqual(
    { cost_micro, cache_write, cache_write_hour, tools_micro },
    {
      cost_micro: 30_000,
      cache_write: 400,
      cache_write_hour: 300,
      tools_micro: 20_000,
    },
  );
  assert.deepEqual([closed[1].tries, closed[1].result], [1, "end_turn"]);
});

test("the main model takes over when another one does not manage", async () => {
  const asked: string[] = [];
  const strong = fake(async () => (asked.push("strong"), answer()));
  let good = false;
  const weak = fake(
    async () => (
      asked.push("weak"),
      good ? answer() : answer({ content: [], text: "", stop: "refusal" })
    ),
    { strong: (agent) => (agent === "walker" ? strong : undefined) },
  );
  const m = purse(weak, folder(), { budgetUsd: 9 });
  assert.deepEqual(await m.ask("walker", {}), {});
  assert.deepEqual(asked.splice(0), ["weak", "strong"]);
  assert.equal(m.cost.escalated, 1);
  // Its answer has the right form, but whoever reads it refuses it twice.
  good = true;
  await refusals.run(1, () => m.ask("walker", {}));
  await refusals.run(2, () => m.ask("walker", {}));
  assert.deepEqual(asked.splice(0), ["weak", "strong"]);
  // It failed as often as it was asked. From here on it is the dearer one.
  await m.ask("walker", {});
  assert.deepEqual(asked.splice(0), ["strong"]);
  // Nobody takes over for a role that has the main model already.
  good = false;
  await assert.rejects(m.ask("critic", {}), /refused/);
  assert.deepEqual(asked, ["weak"]);
});
test("an empty purse is no reason to ask a dearer model", async () => {
  const asked: string[] = [];
  const strong = fake(async () => (asked.push("strong"), answer()));
  const weak = fake(undefined, { strong: () => strong });
  const m = purse(weak, folder(), { budgetUsd: 0.4 });
  await assert.rejects(m.ask("walker", {}), /exhausted/);
  assert.deepEqual(asked, []);
});
