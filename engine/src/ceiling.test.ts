// The service behind the guard is a stand-in. Nothing here costs anything.
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { createServer, type ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { ceiling, costOf, usageIn } from "./ceiling.ts";
import { anthropic } from "./llm.ts";
import { meter } from "./meter.ts";
import type { Price } from "./routing.ts";

const price: Price = {
  input: 4,
  output: 20,
  write: 5,
  read: 0.2,
  writeHour: 8,
};
const prices = new Map([["offline", price]]);
const secret = "sk-real-key-of-somebody";
const folder = () => mkdtempSync(join(tmpdir(), "ceiling-"));
type Asked = { path: string; key: unknown; body: Record<string, unknown> };
async function upstream(
  t: TestContext,
  answer: (res: ServerResponse, n: number) => void,
  tokens: number | undefined = 1000,
) {
  const asked: Asked[] = [];
  let n = 0;
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    asked.push({
      path: req.url!,
      key: req.headers["x-api-key"],
      body: JSON.parse(Buffer.concat(chunks).toString()),
    });
    if (req.url!.endsWith("count_tokens"))
      return tokens
        ? res.end(JSON.stringify({ input_tokens: tokens }))
        : res.writeHead(500).end();
    answer(res, ++n);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  t.after(() => server.close());
  const { port } = server.address() as { port: number };
  return {
    asked,
    url: `http://127.0.0.1:${port}`,
    paid: () => asked.filter((a) => a.path === "/v1/messages"),
  };
}
const fine = (res: ServerResponse, usage: object = {}) =>
  res.writeHead(200, { "content-type": "application/json" }).end(
    JSON.stringify({
      stop_reason: "end_turn",
      content: [{ type: "text", text: "{}" }],
      usage: { input_tokens: 1000, output_tokens: 1000, ...usage },
    }),
  );
const ask = (
  g: { url: string; password: string },
  more: object = {},
  key = g.password,
) =>
  fetch(g.url + "/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key },
    body: JSON.stringify({
      model: "offline",
      max_tokens: 10_000,
      messages: [
        { role: "user", content: '{"agent":"muse","data":{"text":"hello"}}' },
      ],
      ...more,
    }),
  });

test("nothing leaves that could go over the limit, also after a restart", async (t) => {
  const up = await upstream(t, (res) => fine(res));
  const dir = folder();
  // 1,550 tokens at 5 and 10,000 at 20 dollars a million are 0.20775 at most.
  const open = () =>
    ceiling({ key: secret, dir, usd: 0.25, prices, upstream: up.url });
  const one = await open();
  await assert.rejects(open(), /using this limit/);
  assert.equal((await ask(one)).status, 200);
  // It really cost 0.004 + 0.02.
  assert.deepEqual(one.state(), {
    limit: 0.25,
    spent: 0.024,
    unclear: 0,
    left: 0.226,
  });
  // Two at once: the second does not fit beside what the first may cost.
  const both = await Promise.all([ask(one), ask(one)]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 402]);
  await one.close();
  const two = await open();
  t.after(() => two.close());
  assert.equal(two.state().spent, 0.048);
  assert.equal((await ask(two)).status, 402);
  assert.equal(up.paid().length, 2);
  // A smaller answer still fits.
  assert.equal((await ask(two, { max_tokens: 5000 })).status, 200);
});

test("the engine never has the key, and nobody else gets through", async (t) => {
  const up = await upstream(t, (res) => fine(res));
  const dir = folder();
  const g = await ceiling({
    key: secret,
    dir,
    usd: 1,
    prices,
    upstream: up.url,
  });
  t.after(() => g.close());
  assert.equal((await ask(g, {}, "guess")).status, 401);
  assert.equal((await ask(g, {}, secret)).status, 401);
  const other = await fetch(g.url + "/v1/messages/batches", {
    method: "POST",
    headers: { "x-api-key": g.password },
    body: "{}",
  });
  assert.equal(other.status, 404);
  for (const more of [
    { model: "another" },
    { max_tokens: undefined },
    { tools: [{ type: "web_search_20260318", name: "web_search" }] },
  ])
    assert.equal((await ask(g, more)).status, 400);
  assert.equal(up.asked.length, 0);
  await ask(g);
  assert.equal(up.paid()[0].key, secret);
  // Neither the book nor what was kept shows it.
  const [kept] = readdirSync(join(dir, "requests"));
  const all =
    readFileSync(join(dir, "ledger.jsonl"), "utf8") +
    gunzipSync(readFileSync(join(dir, "requests", kept))).toString();
  assert.ok(!all.includes(secret) && !all.includes(g.password));
  assert.match(all, /"role":"muse"/);
  await assert.rejects(
    ceiling({ key: secret, dir: folder(), usd: 11, prices }),
    /between 0 and 10/,
  );
});

test("an answer without a bill keeps the most it could have cost", async (t) => {
  const up = await upstream(t, (res, n) => {
    if (n === 1) return void res.writeHead(200).end('{"content":[');
    if (n === 2) return void res.destroy();
    if (n === 3)
      return void res
        .writeHead(529, { "retry-after": "1" })
        .end('{"type":"error","error":{"type":"overloaded_error"}}');
    res.writeHead(502).end("Bad gateway");
  });
  const g = await ceiling({
    key: secret,
    dir: folder(),
    usd: 5,
    prices,
    upstream: up.url,
  });
  t.after(() => g.close());
  await ask(g);
  assert.equal(g.state().unclear, 0.20775);
  await ask(g).then(
    (r) => r.text(),
    () => {},
  );
  assert.equal(g.state().unclear, 0.4155);
  // The service said no by itself, so there is nothing to pay.
  const busy = await ask(g);
  assert.deepEqual([busy.status, busy.headers.get("retry-after")], [529, "1"]);
  assert.equal(g.state().unclear, 0.4155);
  await ask(g);
  assert.equal(g.state().unclear, 0.62325);
  assert.equal(g.state().spent, 0);
});

test("without counting the bytes are the limit, and pictures weigh what they show", async (t) => {
  const up = await upstream(t, (res) => fine(res), 0);
  const g = await ceiling({
    key: secret,
    dir: folder(),
    usd: 1,
    prices,
    upstream: up.url,
  });
  t.after(() => g.close());
  const image = {
    type: "image",
    source: { type: "base64", data: "A".repeat(900_000) },
  };
  const r = await ask(g, { messages: [{ role: "user", content: [image] }] });
  assert.equal(r.status, 200);
  const [open] = g.lines();
  assert.ok(open.tokens! > 5000 && open.tokens! < 6000, String(open.tokens));
});

test("bills are read like the service writes them", () => {
  const usage = {
    input_tokens: 100,
    cache_creation_input_tokens: 2000,
    cache_read_input_tokens: 50_000,
    output_tokens: 1000,
  };
  // 0.0004 + 0.01 + 0.01 + 0.02
  assert.equal(costOf(price, usage), 0.0404);
  assert.equal(costOf(price, { ...usage, inference_geo: "us" }), 0.04444);
  assert.equal(
    costOf(price, {
      ...usage,
      cache_creation: { ephemeral_1h_input_tokens: 2000 },
    }),
    0.0464,
  );
  const long = { over: 50_000, input: 8, output: 40, write: 10, read: 0.4 };
  assert.equal(costOf({ ...price, long }, usage), 0.0808);
  const events = [
    {
      type: "message_start",
      message: { usage: { ...usage, output_tokens: 1 } },
    },
    { type: "message_delta", usage: { output_tokens: 1000 } },
    { type: "message_stop" },
  ].map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n`);
  assert.deepEqual(usageIn(events.join("\n"), "text/event-stream"), usage);
  assert.equal(
    usageIn(events.slice(0, 2).join("\n"), "text/event-stream"),
    undefined,
  );
});

test("the engine works through the guard and stops where it says stop", async (t) => {
  const up = await upstream(t, (res) => fine(res));
  const g = await ceiling({
    key: secret,
    dir: folder(),
    usd: 0.7,
    prices,
    upstream: up.url,
  });
  t.after(() => g.close());
  const old = process.env;
  process.env = {
    ...old,
    RISEBRICK_API: g.url,
    RISEBRICK_API_KEY: g.password,
    RISEBRICK_MODEL: "offline",
    RISEBRICK_PAID: "approved",
    RISEBRICK_INPUT_USD: "4",
    RISEBRICK_OUTPUT_USD: "20",
    RISEBRICK_CACHE: "0",
  };
  t.after(() => (process.env = old));
  const dir = folder();
  // The engine believes that it has far more.
  const purse = meter(anthropic(), {
    dir,
    skills: dir,
    budgetUsd: 100,
    maxTokens: 1e8,
    minutes: 1,
  });
  let done = 0;
  await assert.rejects(
    (async () => {
      for (; done < 100; done++) await purse.ask("muse", { n: done });
    })(),
    /the account at the service has no money left/,
  );
  assert.ok(done > 0 && done < 100);
  // The guard is our limit, not the one of the customer.
  assert.equal(purse.dry(), "stopped");
  assert.equal(purse.cost.unconfirmedUsd, 0);
  assert.ok(g.state().spent <= 0.7);
  // Both books say the same.
  assert.equal(purse.cost.usd, g.state().spent);
  process.env.RISEBRICK_API = "https://api.example.com";
  process.env.RISEBRICK_API_KEY = "x";
  await assert.rejects(purse.ask("muse", {}));
});
