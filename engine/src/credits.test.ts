import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { worker, type Job } from "./worker.ts";
import { Credits } from "./credits.ts";
import { Request } from "./pipeline.ts";
const policy = {
  accounts: ["one", "two"].map((id) => ({
    id,
    token: randomUUID(),
    monthly: 100,
  })),
  baseCredits: 10,
  creditsPerUsd: 100,
};
const temp = () => mkdtempSync(join(tmpdir(), "credits-"));
function job(budgetUsd = 0.5): Job {
  return {
    id: randomUUID(),
    status: "queued",
    stage: "queued",
    request: Request.parse({ prompt: "A new game", budgetUsd }),
    created: new Date().toISOString(),
    logs: [],
    screenshots: [],
    progress: 0,
    cost: { usd: 0 },
    studio: "ungesehen",
  };
}

test("hold, partial release and settlement retain original rates across UTC month boundaries", (t) => {
  const dir = temp(),
    file = join(dir, "book.sqlite");
  let now = new Date("2026-12-31T23:59:59Z");
  const first = new Credits(file, policy, () => now);
  const item = first.reserve("one", "original", 60, job()).job;
  assert.equal(first.balance("one").available, 40);
  assert.equal(first.balance("two").available, 100);
  assert.throws(
    () => first.reserve("one", "too-much", 60, job()),
    /Insufficient/,
  );
  first.close();
  now = new Date("2027-01-01T00:00:00Z");
  const next = new Credits(file, { ...policy, creditsPerUsd: 200 }, () => now);
  t.after(() => {
    next.close();
    rmSync(dir, { recursive: true, force: true });
  });
  assert.equal(next.balance("one").available, 100);
  assert.equal(next.reserve("one", "original", 60, job()).job.id, item.id);
  const paid = next.persist({
    ...item,
    status: "local-pass",
    cost: { usd: 0.07, unconfirmedUsd: 0 },
  });
  assert.equal(paid.credits?.charged, 17);
  assert.equal(paid.credits?.released, 43);
  assert.equal(next.balance("one", "2026-12").available, 83);
  assert.equal(next.balance("one").available, 100);
  assert.deepEqual(
    next.persist({ ...item, status: "cancelled" }).credits,
    paid.credits,
  );
  assert.throws(
    () => next.reserve("one", "original", 60, job(0)),
    /different request/,
  );
});

test("credits return once for technical failures, cancellation, timeout and unknown usage", (t) => {
  const book = new Credits(":memory:", policy);
  t.after(() => book.close());
  for (const status of [
    "failed",
    "cancelled",
    "timeout",
    "interrupted",
    "local-pass",
  ]) {
    const item = book.reserve("one", status, 60, job()).job;
    const closed = book.persist({
      ...item,
      status,
      cost: { usd: 0.2, unconfirmedUsd: 0.1 },
    });
    assert.equal(closed.credits?.released, 60);
    assert.equal(
      book.persist({
        ...item,
        status: "local-pass",
        cost: { usd: 0, unconfirmedUsd: 0 },
      }).credits?.charged,
      0,
    );
    assert.equal(book.balance("one").available, 100);
  }
  assert.throws(() => book.reserve("one", "small", 59, job()), /limit/);
  assert.equal(book.balance("one").held, 0);
});

test("an interrupted job is refunded on restart and cannot be requeued by retry", async (t) => {
  const dir = temp();
  const book = new Credits(join(dir, "credits.sqlite"), policy);
  const item = book.reserve("one", "restart", 60, job()).job;
  book.persist({ ...item, status: "running" });
  book.close();
  const app = worker(dir, "", 0, policy);
  t.after(() => {
    app.close();
  });
  const check = new Credits(join(dir, "credits.sqlite"), policy);
  assert.equal(check.balance("one").available, 100);
  assert.equal(
    check.reserve("one", "restart", 60, job()).job.status,
    "interrupted",
  );
  check.close();
});

test(
  "worker isolates accounts, reserves atomically and charges a local build exactly once",
  { skip: !process.env.RISEBRICK_TYPES, timeout: 60000 },
  async (t) => {
    const dir = temp(),
      app = worker(dir, "", 0, { ...policy, baseCredits: 60 });
    app.server.listen(0, "127.0.0.1");
    await once(app.server, "listening");
    t.after(async () => {
      const closed = once(app.server, "close");
      app.close();
      await closed;
      rmSync(dir, { recursive: true, force: true });
    });
    const address = app.server.address();
    assert.ok(address && typeof address === "object");
    const prompt = JSON.parse(
      readFileSync(new URL("../examples/flight.json", import.meta.url), "utf8"),
    ).meta.source.prompt;
    const api = (
      path: string,
      user = 0,
      method = "GET",
      key = "request",
      limit = 60,
      p = prompt,
    ) =>
      fetch("http://127.0.0.1:" + address.port + path, {
        method,
        headers: {
          authorization: "Bearer " + policy.accounts[user].token,
          "Idempotency-Key": key,
          "X-Max-Credits": String(limit),
        },
        body: method === "POST" ? JSON.stringify({ prompt: p }) : undefined,
      });
    const quote = await (await api("/jobs/quote", 0, "POST")).json();
    assert.equal(quote.maximum, 60);
    assert.equal(quote.route, "example");
    assert.equal(quote.first.credits, 60);
    assert.equal((await (await api("/credits")).json()).held, 0);
    assert.equal((await api("/jobs", 0, "POST", "low", 59)).status, 409);
    const replies = await Promise.all(
      [1, 2].map(() => api("/jobs", 0, "POST")),
    );
    assert.deepEqual(replies.map((r) => r.status).sort(), [200, 202]);
    const [one, two] = await Promise.all(replies.map((r) => r.json()));
    assert.equal(one.id, two.id);
    assert.equal((await api("/jobs", 0, "POST", "other")).status, 402);
    assert.equal((await api("/jobs/" + one.id, 1)).status, 404);
    assert.equal((await api("/jobs/" + one.id, 1, "DELETE")).status, 404);
    const competing = await Promise.all(
      ["request", "different"].map((k) => api("/jobs", 1, "POST", k)),
    );
    assert.deepEqual(competing.map((r) => r.status).sort(), [202, 402]);
    const other = await competing.find((r) => r.status === 202)!.json();
    assert.equal((await (await api("/credits", 1)).json()).held, 60);
    assert.notEqual(other.id, one.id);
    assert.equal(
      (await (await api("/jobs/" + other.id, 1, "DELETE")).json()).credits
        .status,
      "refunded",
    );
    assert.equal((await (await api("/credits", 1)).json()).available, 100);
    for (let i = 0; i < 200; i++) {
      const result = await (await api("/jobs/" + one.id)).json();
      if (["running", "queued"].includes(result.status)) {
        await delay(200);
        continue;
      }
      assert.equal(result.status, "local-pass");
      assert.equal(result.credits.charged, 60);
      assert.equal((await (await api("/jobs", 0, "POST")).json()).id, one.id);
      assert.equal((await (await api("/credits")).json()).available, 40);
      return;
    }
    assert.fail("Worker timed out");
  },
);
