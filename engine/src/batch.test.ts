// A small stand-in for the batches of the service, made after its documentation.
// It proves what we do with it, not that the real one answers like this.
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { half, waiting } from "./batch.ts";
import { meter } from "./meter.ts";
import type { Prices } from "./forecast.ts";
import type { Model } from "./llm.ts";

const prices: Prices = {
  input: 4,
  output: 20,
  write: 5,
  read: 0.2,
  cache: true,
};
type Asked = { custom_id: string; params: Record<string, unknown> };
function service(
  t: TestContext,
  o: {
    looks?: number;
    on?: (n: number) => "lost" | "broken" | "refused" | undefined;
  } = {},
) {
  const batches = new Map<
    string,
    { asked: Asked[]; looks: number; created_at: string }
  >();
  const results = new Map<string, object>();
  let posts = 0;
  t.mock.method(globalThis, "fetch", async (url: string, i?: RequestInit) => {
    const path = new URL(url).pathname.replace("/v1/messages/batches", "");
    const state = (id: string) => {
      const b = batches.get(id)!;
      return {
        id,
        created_at: b.created_at,
        processing_status: b.looks-- > 0 ? "in_progress" : "ended",
      };
    };
    if (i?.method === "POST") {
      posts++;
      const how = o.on?.(posts);
      if (how === "refused")
        return Response.json({ error: {} }, { status: 400 });
      const id = `msgbatch_${posts}`;
      batches.set(id, {
        asked: JSON.parse(String(i.body)).requests,
        looks: o.looks ?? 1,
        created_at: new Date().toISOString(),
      });
      // It arrived, and the answer to that got lost.
      if (how === "lost") throw TypeError("fetch failed");
      if (how === "broken") return new Response("", { status: 502 });
      return Response.json(state(id));
    }
    if (!path) return Response.json({ data: [...batches.keys()].map(state) });
    const id = path.split("/")[1];
    if (!path.endsWith("/results")) return Response.json(state(id));
    return new Response(
      batches
        .get(id)!
        .asked.map((a) =>
          JSON.stringify({
            custom_id: a.custom_id,
            result: results.get(a.custom_id) ?? {
              type: "succeeded",
              message: {
                stop_reason: "end_turn",
                content: [{ type: "text", text: '{"fine":true}' }],
                usage: { input_tokens: 1000, output_tokens: 100 },
              },
            },
          }),
        )
        // They come back in any order.
        .reverse()
        .join("\n"),
    );
  });
  return { batches, results, posts: () => posts };
}
const folder = () => mkdtempSync(join(tmpdir(), "batch-"));
const at = (dir: string) =>
  waiting({ key: "k", name: "offline", prices, dir, quiet: 20, every: 5 });
const ask = (agent: string, n: number) =>
  JSON.stringify({
    system: "Rules",
    messages: [
      { role: "user", content: JSON.stringify({ agent, data: { n } }) },
    ],
    tools: [],
  });
const soon = () => AbortSignal.timeout(5000);

test("questions asked together leave as one batch and cost half", async (t) => {
  const { batches } = service(t, { looks: 3 });
  const model = at(folder());
  const got = await Promise.all(
    [1, 2, 2].map((n) => model.complete(ask("judge", n), soon())),
  );
  assert.equal(batches.size, 1);
  const [{ asked }] = batches.values();
  assert.equal(new Set(asked.map((a) => a.custom_id)).size, 3);
  for (const a of asked) {
    assert.match(a.custom_id, /^[a-zA-Z0-9_-]{1,64}$/);
    assert.ok(!("stream" in a.params));
    assert.ok(!JSON.stringify(a.params).includes("cache_control"));
  }
  // 1,000 in at 4 and 100 out at 20 dollars a million are 0.006, and half of it.
  assert.deepEqual(
    got.map((g) => g.usd),
    [0.003, 0.003, 0.003],
  );
  const { usd } = model.reserve(ask("judge", 1));
  const whole = 2 * usd;
  assert.ok(whole > 0.2 && usd < 0.2, String(usd));
  assert.equal(half(prices).cache, false);
});

test("whoever starts again gets what was paid for already", async (t) => {
  const { batches } = service(t);
  const dir = folder();
  await at(dir).complete(ask("judge", 1), soon());
  const again = at(dir);
  assert.equal((await again.complete(ask("judge", 1), soon())).usd, 0.003);
  assert.equal(batches.size, 1);
  // Asked once more on purpose it is a new question.
  await again.complete(ask("judge", 1), soon());
  assert.equal(batches.size, 2);
});

for (const how of ["lost", "broken"] as const)
  test(`what may have arrived is looked for and never sent twice (${how})`, async (t) => {
    const { batches, posts } = service(t, {
      on: (n) => (n === 1 ? how : undefined),
    });
    const dir = folder();
    const same = at(dir);
    await assert.rejects(same.complete(ask("judge", 1), soon()));
    const got = await at(dir).complete(ask("judge", 1), soon());
    assert.equal(got.text, '{"fine":true}');
    // Also whoever tries again at once does not send it a second time.
    await same.complete(ask("judge", 1), soon());
    assert.deepEqual([posts(), batches.size], [1, 1]);
    const book = readFileSync(join(dir, "batches.jsonl"), "utf8");
    assert.match(book, /"sending"[^]*"sent"[^]*msgbatch_1/);
    // Written down and never left, because the machine went down in between.
    const other = folder();
    const lost = at(other);
    const id = JSON.parse(book.split("\n")[0]).ids[0] as string;
    appendFileSync(
      join(other, "batches.jsonl"),
      JSON.stringify({
        at: new Date(Date.now() + 120_000).toISOString(),
        state: "sending",
        ids: [id],
      }) + "\n",
    );
    await lost.complete(ask("judge", 1), soon());
    assert.equal(posts(), 2);
  });

test("refused and expired questions are not billed", async (t) => {
  const { results, batches } = service(t, {
    on: (n) => (n === 1 ? "refused" : undefined),
  });
  const dir = folder();
  const model = at(dir);
  const purse = meter({ ...model, patient: () => model } as Model, {
    dir,
    skills: dir,
    budgetUsd: 1,
    maxTokens: 1e6,
    minutes: 120,
    patient: /^judge$/,
  });
  await assert.rejects(purse.ask("judge", { n: 1 }));
  assert.equal(purse.cost.usd, 0);
  // Expired at first, then answered: asked again by the usual way.
  const wait = purse.ask("judge", { n: 2 });
  await new Promise((r) => setTimeout(r, 5));
  const real = batches.set.bind(batches);
  batches.set = (id, b) => {
    if (batches.size === 0)
      results.set(b.asked[0].custom_id, { type: "expired" });
    return real(id, b);
  };
  assert.deepEqual(await wait, { fine: true });
  assert.equal(purse.cost.usd, 0.003);
  assert.equal(purse.cost.escalated, 0);
});
