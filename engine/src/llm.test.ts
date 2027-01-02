import { execFileSync } from "node:child_process";
// The network is replaced everywhere in this file. Nothing here proves that the
// real service answers like this, only that we follow its documentation.
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { converse } from "./agents.ts";
import { meter, spent } from "./meter.ts";
import { anthropic, Rejected, type Completion, type Turn } from "./llm.ts";

type Sent = {
  messages: { role: string; content: unknown }[];
  [more: string]: unknown;
};
/** Answers one request after the other and keeps what was sent. */
function service(t: TestContext, answers: Response[]) {
  const old = process.env;
  process.env = {
    ...old,
    RISEBRICK_MODEL: "offline",
    RISEBRICK_PAID: "approved",
    ANTHROPIC_API_KEY: "fixture",
    RISEBRICK_INPUT_USD: "4",
    RISEBRICK_OUTPUT_USD: "20",
    RISEBRICK_CACHE: "1",
    RISEBRICK_CACHE_READ_USD: "0.2",
    RISEBRICK_CACHE_WRITE_USD: "5",
  };
  delete process.env.RISEBRICK_EFFORT;
  t.after(() => (process.env = old));
  const sent: Sent[] = [];
  t.mock.method(globalThis, "fetch", (_: string, o: RequestInit) => {
    sent.push(JSON.parse(String(o.body)));
    return Promise.resolve(answers.shift()!);
  });
  return sent;
}
const usage = { input_tokens: 10, output_tokens: 5 };
const say = (content: unknown[], stop_reason: string) =>
  Response.json({ stop_reason, content, usage });
const stream = (events: object[]) => {
  const text = events
    .map((e) => `event: x\ndata: ${JSON.stringify(e)}\n\n`)
    .join("");
  const bytes = new TextEncoder().encode(text);
  return new Response(
    new ReadableStream({
      start(c) {
        // Cut anywhere, also inside a letter.
        for (let i = 0; i < bytes.length; i += 7)
          c.enqueue(bytes.slice(i, i + 7));
        c.close();
      },
    }),
    { headers: { "content-type": "text/event-stream; charset=utf-8" } },
  );
};
const soon = () => AbortSignal.timeout(5000);
const ask = (agent: string): Turn => ({
  system: "rules",
  tools: [],
  messages: [{ role: "user", content: JSON.stringify({ agent, data: {} }) }],
});
const thinking = { type: "thinking", thinking: "", signature: "abc==" };

test("what a model thought goes back exactly as it came", async (t) => {
  const call = {
    type: "tool_use",
    id: "a",
    name: "search_docs",
    input: { query: "x" },
    caller: { type: "direct" },
  };
  const sent = service(t, [
    say([thinking, call], "tool_use"),
    say(
      [thinking, { type: "text", text: 'Here: ```json\n{"a":1}\n```' }],
      "end_turn",
    ),
  ]);
  const model = anthropic();
  const answer = await converse(
    "critic",
    {},
    model,
    () => "found",
    (text) => model.complete(text, soon()),
    soon,
  );
  assert.deepEqual(answer, { a: 1 });
  const [first, second] = sent;
  assert.deepEqual(second.messages[1].content, [thinking, call]);
  // History only grows, a changed beginning would be refused.
  assert.deepEqual(second.messages.slice(0, 1), first.messages);
  assert.equal(first.stream, true);
  assert.ok(!("temperature" in first) && !("tool_choice" in first));
});
test("a streamed answer is put together again", async (t) => {
  service(t, [
    stream([
      {
        type: "message_start",
        message: {
          id: "m",
          usage: {
            input_tokens: 100,
            output_tokens: 1,
            cache_read_input_tokens: 50,
          },
        },
      },
      {
        type: "content_block_start",
        index: 0,
        content_block: { type: "thinking", thinking: "", signature: "" },
      },
      {
        type: "content_block_delta",
        index: 0,
        delta: { type: "signature_delta", signature: "sig" },
      },
      { type: "content_block_stop", index: 0 },
      { type: "ping" },
      {
        type: "content_block_start",
        index: 1,
        content_block: { type: "text", text: "" },
      },
      {
        type: "content_block_delta",
        index: 1,
        delta: { type: "text_delta", text: "Für " },
      },
      {
        type: "content_block_delta",
        index: 1,
        delta: { type: "text_delta", text: "dich" },
      },
      { type: "content_block_stop", index: 1 },
      {
        type: "content_block_start",
        index: 2,
        content_block: { type: "tool_use", id: "b", name: "go", input: {} },
      },
      {
        type: "content_block_delta",
        index: 2,
        delta: { type: "input_json_delta", partial_json: '{"way":' },
      },
      {
        type: "content_block_delta",
        index: 2,
        delta: { type: "input_json_delta", partial_json: '"ä"}' },
      },
      { type: "content_block_stop", index: 2 },
      {
        type: "message_delta",
        delta: { stop_reason: "tool_use" },
        usage: { output_tokens: 40 },
      },
      { type: "message_stop" },
    ]),
  ]);
  const got: Completion = await anthropic().complete(
    JSON.stringify(ask("developer")),
    soon(),
  );
  assert.equal(got.text, "Für dich");
  assert.equal(got.stop, "tool_use");
  assert.deepEqual(got.content?.[0], {
    type: "thinking",
    thinking: "",
    signature: "sig",
  });
  assert.deepEqual(got.content?.[2], {
    type: "tool_use",
    id: "b",
    name: "go",
    input: { way: "ä" },
  });
  assert.equal(got.input, 150);
  assert.ok(Math.abs(got.usd - (100 * 4 + 50 * 0.2 + 40 * 20) / 1e6) < 1e-12);
});
test("a stream that breaks off is no answer", async (t) => {
  service(t, [
    stream([{ type: "message_start", message: { usage } }]),
    stream([
      { type: "message_start", message: { usage } },
      { type: "error", error: { type: "overloaded_error" } },
    ]),
  ]);
  for (let i = 0; i < 2; i++)
    await assert.rejects(
      anthropic().complete(JSON.stringify(ask("critic")), soon()),
      /broke off/,
    );
});
test("what the service will never take is free and not sent twice", async (t) => {
  const error = { type: "invalid_request_error", message: "tools.3 is wrong" };
  service(t, [
    Response.json({ type: "error", error }, { status: 400 }),
    new Response("<html>", { status: 400 }),
  ]);
  const ask1 = () =>
    anthropic().complete(JSON.stringify(ask("critic")), soon());
  await assert.rejects(ask1(), (e: Rejected) => {
    assert.deepEqual([e instanceof Rejected, e.again], [true, false]);
    return /invalid_request_error, tools.3 is wrong/.test(e.message);
  });
  // Somebody in between said this, so nobody knows what became of the request.
  await assert.rejects(ask1(), (e) => !(e instanceof Rejected));
});
test("our own limit at the service is no fault of the request, whatever number it comes with", async (t) => {
  const no = (status: number, error: object) =>
    Response.json({ type: "error", error }, { status });
  service(t, [
    no(400, {
      type: "invalid_request_error",
      message:
        "You have reached your specified workspace API usage limits. You will regain access on 2027-02-01 at 00:00 UTC.",
    }),
    no(429, {
      type: "rate_limit_error",
      message: "You have reached your API usage limits: your organization …",
      details: { error_code: "enforced_spend_limit_reached" },
    }),
    no(402, { type: "billing_error", message: "Your credit is too low" }),
    no(429, { type: "rate_limit_error", message: "Slow down" }),
  ]);
  const seen: unknown[] = [];
  for (let i = 0; i < 4; i++)
    await anthropic()
      .complete(JSON.stringify(ask("critic")), soon())
      .catch((e: Rejected) => seen.push([e.status, e.again]));
  assert.deepEqual(seen, [
    [402, false],
    [402, false],
    [402, false],
    [429, true],
  ]);
});
test("a server that is down is asked again, a refusal is told as one", async (t) => {
  service(t, [new Response("", { status: 503 }), say([], "refusal")]);
  const model = anthropic();
  await assert.rejects(
    model.complete(JSON.stringify(ask("critic")), soon()),
    Rejected,
  );
  await assert.rejects(
    converse(
      "critic",
      {},
      model,
      () => "",
      (text) => model.complete(text, soon()),
      soon,
    ),
    /refused/,
  );
});
test("pictures of a tool result travel as pictures, effort follows the role", async (t) => {
  const sent = service(t, [
    say([thinking], "end_turn"),
    say([thinking], "end_turn"),
  ]);
  const file = join(mkdtempSync(join(tmpdir(), "llm-")), "a.png");
  writeFileSync(file, "png");
  const turn = ask("developer");
  turn.messages.push(
    {
      role: "assistant",
      content: [{ type: "tool_use", id: "a", name: "play", input: {} }],
    },
    {
      role: "user",
      content: [
        {
          type: "tool_result",
          tool_use_id: "a",
          is_error: false,
          content: [
            { type: "text", text: "seen" },
            { type: "picture", name: "x", file },
          ],
        },
      ],
    },
  );
  const model = anthropic();
  const text = JSON.stringify(turn);
  await model.complete(text, soon());
  await model.complete(JSON.stringify(ask("asset-curator")), soon());
  const result = (sent[0].messages[2].content as { content: unknown[] }[])[0];
  assert.deepEqual(result.content[1], {
    type: "image",
    source: {
      type: "base64",
      media_type: "image/png",
      data: Buffer.from("png").toString("base64"),
    },
  });
  assert.deepEqual(
    sent.map((s) => s.output_config),
    [{ effort: "high" }, { effort: "medium" }],
  );
  // Room for the answer stays behind the thinking.
  assert.equal(sent[0].max_tokens, 48000);
  // What was billed before is known, only the rest is guessed.
  const all = model.reserve(text);
  const grown = model.reserve(text, {
    bytes: Buffer.byteLength(text) - 10,
    tokens: 30,
  });
  assert.ok(grown.tokens < all.tokens);
  assert.equal(grown.tokens, 4096 + 1200 + 30 + 10 + 48000);
});
test("a role may have its own model, and the bill says who cost what", async (t) => {
  const text = (value: string) =>
    say([{ type: "text", text: value }], "end_turn");
  const sent = service(t, [text("{}"), text("{}"), text("{}")]);
  const dir = mkdtempSync(join(tmpdir(), "routes-"));
  const purse = (budgetUsd: number) =>
    meter(anthropic(), {
      dir,
      skills: dir,
      budgetUsd,
      maxTokens: 1e6,
      minutes: 1,
    });
  const turn = (agent: string) => JSON.stringify(ask(agent));
  // Without the switch everybody has the same model.
  await purse(9).send("walker", turn("walker"));
  assert.equal(sent[0].model, "offline");
  process.env.RISEBRICK_MODELS = JSON.stringify({
    "walker, listener": {
      model: "small",
      input: 1,
      output: 2,
      write: 1,
      read: 0.1,
    },
  });
  const both = purse(9);
  await both.send("walker", turn("walker"));
  await both.send("developer", turn("developer"));
  assert.deepEqual(
    sent.slice(1).map((s) => s.model),
    ["small", "offline"],
  );
  const { phases, roles } = spent(both.cost);
  assert.deepEqual(Object.keys(roles), ["developer", "walker"]);
  assert.ok(Math.abs(roles.developer.usd - (10 * 4 + 5 * 20) / 1e6) < 1e-12);
  assert.ok(Math.abs(roles.walker.usd - (10 * 1 + 5 * 2) / 1e6) < 1e-12);
  assert.equal(phases.build.calls, 1);
  assert.equal(phases.judge.calls, 1);
  // A price nobody gave is no price of zero.
  process.env.RISEBRICK_MODELS = '{"walker":{"model":"small"}}';
  assert.throws(() => anthropic());
  // The limit holds for whoever it is.
  delete process.env.RISEBRICK_MODELS;
  await assert.rejects(
    purse(0.0001).send("developer", turn("developer")),
    /exhausted/,
  );
});

test("nothing the engine starts inherits the key", (t) => {
  service(t, []);
  process.env.RISEBRICK_API_KEY = "not-a-real-one";
  anthropic();
  const child = execFileSync(process.execPath, [
    "-p",
    "JSON.stringify(process.env)",
  ]).toString();
  assert.doesNotMatch(child, /not-a-real-one|_API_KEY":"fixture/);
  // The engine itself goes on working, without permission it does not.
  anthropic();
  delete process.env.RISEBRICK_PAID;
  assert.throws(() => anthropic(), /Paid model disabled/);
});

test("close to the end an answer becomes shorter before nothing is asked at all", async (t) => {
  const sent = service(t, [say([{ type: "text", text: "{}" }], "end_turn")]);
  const model = anthropic();
  const text = JSON.stringify({
    system: "Rules",
    messages: [
      {
        role: "user",
        content: JSON.stringify({ agent: "developer", data: {} }),
      },
    ],
    tools: [],
  } satisfies Turn);
  const full = model.reserve(text);
  const tight = model.reserve(text, undefined, full.usd / 2);
  assert.ok(tight.usd <= full.usd / 2 && tight.output! < full.output!);
  await model.complete(text, soon(), tight.output);
  assert.equal(sent[0].max_tokens, tight.output);
  // Too little for a useful one: the whole price is named, and the meter says no.
  assert.equal(model.reserve(text, undefined, 0.01).usd, full.usd);
});

test("shared material is written by the first and waited for by the others", async (t) => {
  service(t, []);
  const order: string[] = [];
  const open: (() => void)[] = [];
  t.mock.method(globalThis, "fetch", async (_: string, o: RequestInit) => {
    const { messages } = JSON.parse(String(o.body)) as Sent;
    const you = JSON.stringify(messages[0].content).match(/seat \d/)![0];
    order.push(you);
    await new Promise<void>((r) => open.push(r));
    return say([{ type: "text", text: "{}" }], "end_turn");
  });
  const model = anthropic();
  const ask = (n: number) =>
    model.complete(
      JSON.stringify({
        system: "Rules",
        messages: [
          {
            role: "user",
            content: JSON.stringify({
              agent: "specialist",
              data: { game: "g".repeat(5000), you: `seat ${n}` },
            }),
          },
        ],
        tools: [],
        shared: 1,
      } satisfies Turn),
      soon(),
    );
  const all = [1, 2, 3].map(ask);
  await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual(order, ["seat 1"]);
  open[0]();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(order.length, 3);
  for (const o of open.slice(1)) o();
  await Promise.all(all);
});

test("compact effort changes planning only and respects explicit overrides", async (t) => {
  const prior = process.env;
  process.env = { ...prior, RISEBRICK_COMPACT_PLAN: "1" };
  t.after(() => { process.env = prior; });
  delete process.env.RISEBRICK_EFFORT;
  const { effortOf } = await import("./llm.ts");
  assert.equal(effortOf(ask("researcher")), "low");
  assert.equal(effortOf(ask("listener")), "medium");
  assert.equal(effortOf(ask("developer")), "high");
  assert.equal(effortOf(ask("reviewer")), "high");
  process.env.RISEBRICK_EFFORT = "off";
  assert.equal(effortOf(ask("listener")), undefined);
});
