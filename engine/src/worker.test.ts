import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { worker } from "./worker.ts";
import { night } from "./night.ts";
const temp = () => mkdtempSync(join(tmpdir(), "worker-"));
test("zero spend night keeps chart requests, enforces one report per date", async () => {
  const folder = temp();
  const caps = { count: 5, usd: 0, perBuild: 0, tokens: 0 };
  const report = await night(folder, caps);
  assert.equal(report.usd, 0);
  assert.equal(report.retry.length, 5);
  assert.equal(report.runs.length, 0);
  await assert.rejects(night(folder, caps), /EEXIST/);
});
test(
  "worker processes a real build, enforces ceiling and cancels queue",
  { skip: !process.env.RISEBRICK_TYPES, timeout: 60000 },
  async (t) => {
    const token = randomUUID();
    const w = worker(temp(), token);
    t.after(() => w.close());
    w.server.listen(0, "127.0.0.1");
    await once(w.server, "listening");
    const address = w.server.address();
    assert.ok(address && typeof address === "object");
    const url = "http://127.0.0.1:" + address.port + "/jobs";
    const headers = { authorization: "Bearer " + token };
    const prompt = JSON.parse(
      readFileSync(
        new URL("../examples/hospital.json", import.meta.url),
        "utf8",
      ),
    ).meta.source.prompt;
    const submit = (budgetUsd = 0) =>
      fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({ prompt, budgetUsd }),
      });
    assert.equal((await submit(1)).status, 400);
    const one = await (await submit()).json();
    const two = await (await submit()).json();
    const cancel = await fetch(url + "/" + two.id, {
      headers,
      method: "DELETE",
    });
    assert.equal((await cancel.json()).status, "cancelled");
    for (let i = 0; i < 180; i++) {
      const state = await (await fetch(url + "/" + one.id, { headers })).json();
      if (["running", "queued"].includes(state.status)) {
        await delay(200);
        continue;
      }
      assert.equal(state.status, "local-pass");
      assert.equal(state.progress, 100);
      assert.equal(state.studio, "ungesehen");
      assert.equal(state.cost.usd, 0);
      return;
    }
    assert.fail("Worker timed out");
  },
);
