// What the service can find again, checked on the requests of a whole order.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  apart,
  requestOf,
  type Completion,
  type Message,
  type Model,
  type Turn,
} from "./llm.ts";
import { deliver } from "./deliver.ts";
import { meter } from "./meter.ts";
import { follow, replay, spotsOf } from "./prefix.ts";

const cache = { cache: true };
const long = (letter: string, n = 6000) => letter.repeat(n);
const turn = (messages: Message[], more: Partial<Turn> = {}): string =>
  JSON.stringify({
    system: long("s"),
    messages,
    tools: [{ name: "a" }],
    ...more,
  });
const body = (text: string) => requestOf(text, "test-model", cache);
const first: Message = {
  role: "user",
  content: JSON.stringify({ agent: "developer", data: { x: long("d") } }),
};
const call = (id: string): Message => ({
  role: "assistant",
  content: [{ type: "tool_use", id, name: "a", input: {} }],
});
const back = (id: string, content = "fine"): Message => ({
  role: "user",
  content: [{ type: "tool_result", tool_use_id: id, content, is_error: false }],
});

test("whatever changes in front is named, and what only grows is not", () => {
  const one = turn([first]);
  const two = turn([first, call("1"), back("1")]);
  assert.deepEqual(follow(one, two), { same: true });
  assert.deepEqual(follow(two, turn([first, call("1"), back("1", "other")])), {
    same: false,
    where: "message 2",
  });
  assert.deepEqual(follow(two, one), { same: false, where: "message 1" });
  assert.deepEqual(follow(one, turn([first], { tools: [{ name: "b" }] })), {
    same: false,
    where: "tools",
  });
  assert.deepEqual(follow(one, turn([first], { system: "other" })), {
    same: false,
    where: "rules",
  });
});

test("a conversation is read again until it pauses, changes or runs too far ahead", () => {
  const at = (minute: number, text: string) => ({
    body: body(text),
    at: minute * 60_000,
    began: minute * 60_000 + 1000,
  });
  const two = turn([first, call("1"), back("1")]);
  const three = turn([first, call("1"), back("1"), call("2"), back("2")]);
  const [a, b, late, side] = replay([
    at(0, turn([first])),
    at(1, two),
    at(9, three),
    // Sent before the answer to the one above began.
    { ...at(9, three), at: 9 * 60_000 },
  ]);
  assert.equal(a.read, 0);
  assert.ok(a.written > 3000);
  assert.ok(b.read >= a.written - 1 && b.written < 100, JSON.stringify(b));
  assert.equal(late.read, 0, "after five minutes nothing is left");
  assert.equal(side.read, 0, "side by side nobody reads from the other");
  // Twenty places are looked at. Many calls of one turn are one place.
  const many = Array.from({ length: 12 }, (_, i) => [
    call(`m${i}`),
    back(`m${i}`),
  ]).flat();
  const [, far] = replay([at(0, turn([first])), at(1, turn([first, ...many]))]);
  assert.equal(far.far, true);
  const wide: Message[] = [
    {
      role: "assistant",
      content: Array.from({ length: 30 }, (_, i) => ({
        type: "tool_use" as const,
        id: `w${i}`,
        name: "a",
        input: {},
      })),
    },
    {
      role: "user",
      content: Array.from({ length: 30 }, (_, i) => ({
        type: "tool_result" as const,
        tool_use_id: `w${i}`,
        content: "fine",
        is_error: false,
      })),
    },
  ];
  const [, near] = replay([
    at(0, turn([first])),
    at(1, turn([first, ...wide])),
  ]);
  assert.equal(near.far, undefined);
});

test("who is asked once pays nothing for keeping, and shared material is kept once", () => {
  const thinkers = "Short rules.";
  const alone = requestOf(
    JSON.stringify({ system: thinkers, messages: [first], tools: [] }),
    "test-model",
    cache,
  );
  assert.ok(!JSON.stringify(alone).includes("cache_control"));
  const seat = (you: string) => {
    const data = apart({ game: long("g") }, { you });
    return requestOf(
      JSON.stringify({
        system: thinkers,
        messages: [
          {
            role: "user",
            content: JSON.stringify({ agent: "specialist", data }),
          },
        ],
        tools: [],
        shared: 1,
      }),
      "test-model",
      cache,
    );
  };
  const [a, b] = [seat("one"), seat("two")];
  const parts = (x: typeof a) =>
    (x.messages[0] as { content: { text: string }[] }).content;
  assert.deepEqual(parts(a)[0], parts(b)[0]);
  assert.deepEqual(JSON.parse(parts(a)[1].text), {
    agent: "specialist",
    data: { you: "one" },
  });
  const [, second] = replay([
    { body: a, at: 0, began: 1000 },
    { body: b, at: 1000, began: 2000 },
  ]);
  assert.ok(second.read > 1900 && second.written === 0, JSON.stringify(second));
  assert.ok(!("shared" in a));
});

test("the bill says whether the request changed or the service had forgotten it", async () => {
  const dir = mkdtempSync(join(tmpdir(), "prefix-"));
  const answer = (cacheRead: number): Completion => ({
    text: "",
    input: 10_000,
    output: 1,
    usd: 0.01,
    cacheRead,
  });
  const read = [0, 0, 0, 9_990];
  const model: Model = {
    name: "test-model",
    prices: { input: 1, output: 1, write: 1.25, read: 0.1, cache: true },
    reserve: () => ({ tokens: 20_000, usd: 0.02 }),
    complete: async () => answer(read.shift()!),
  };
  const purse = meter(model, {
    dir,
    skills: dir,
    budgetUsd: 1,
    maxTokens: 1e6,
    minutes: 1,
  });
  const sent = [
    turn([first]),
    turn([first, call("1"), back("1")]),
    turn([first, call("1"), back("1", "other")]),
    turn([first, call("1"), back("1", "other"), call("2"), back("2")]),
  ];
  let known: Parameters<typeof purse.send>[3];
  for (const text of sent) {
    const at = Date.now();
    const got = await purse.send("developer", text, 0, known);
    known = {
      bytes: Buffer.byteLength(text),
      tokens: got.input,
      cached: got.cacheRead,
      at,
      text,
    };
  }
  const { lost, changed, expired } = purse.cost.cache;
  assert.deepEqual([lost?.times, changed.times, expired.times], [1, 1, 0]);
  const calls = readFileSync(join(dir, "calls.jsonl"), "utf8")
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l) as { missed?: string; broke?: string });
  assert.deepEqual(
    calls.map((c) => [c.missed, c.broke]),
    [
      [undefined, undefined],
      ["lost", undefined],
      ["changed", "message 2"],
      [undefined, undefined],
    ],
  );
});

test(
  "in a whole order every conversation only grows, and nothing in front of it moves",
  { skip: !process.env.RISEBRICK_TYPES && "types of Roblox missing" },
  async (t) => {
    const eyes = process.env.RISEBRICK_EYES;
    process.env.RISEBRICK_EYES = "0";
    t.after(() => {
      if (eyes === undefined) delete process.env.RISEBRICK_EYES;
      else process.env.RISEBRICK_EYES = eyes;
    });
    const { default: script } = await import("../fixtures/developer/model.ts");
    const inner = script();
    const sent: { agent: string; text: string; at: number; began: number }[] =
      [];
    const base = mkdtempSync(join(tmpdir(), "prefix-"));
    const { report } = await deliver(
      {
        prompt: "A blind creature hunts by feeling steps on metal",
        budgetUsd: 50,
        maxTokens: 50_000_000,
        maxHours: 1,
      },
      {
        base,
        model: {
          ...inner,
          complete: async (text, signal) => {
            const { messages } = JSON.parse(text) as Turn;
            const one = {
              agent: JSON.parse(String(messages[0].content)).agent as string,
              text,
              at: Date.now(),
              began: Infinity,
            };
            sent.push(one);
            const answer = await inner.complete(text, signal);
            one.began = Date.now();
            return answer;
          },
        },
      },
    );
    assert.equal(report.state, "finished");
    const mine = sent.filter((s) => s.agent === "developer");
    assert.ok(mine.length >= 5);
    for (const [i, s] of mine.entries())
      if (i) assert.deepEqual(follow(mine[i - 1].text, s.text), { same: true });
    // Nothing that is another one in every order may stand in tools or rules.
    const front = JSON.stringify([
      JSON.parse(mine[0].text).system,
      JSON.parse(mine[0].text).tools,
    ]);
    assert.ok(!front.includes(base) && !/\d{4}-\d\d-\d\dT/.test(front));
    const played = replay(
      sent.map((s) => ({ ...s, body: body(s.text) })),
      // The script answers at once, a real one within minutes.
      { ttl: 300_000 },
    );
    const later = played.filter((_, i) => sent[i].agent === "developer");
    for (const [i, p] of later.entries()) {
      if (!i) continue;
      const before = later[i - 1];
      // Everything of the last turn is found again, only what is new is paid.
      assert.ok(
        Math.abs(p.read - before.read - before.written) <= 2,
        JSON.stringify([before, p]),
      );
      assert.equal(p.plain, 0);
      assert.equal(p.far, undefined);
    }
    assert.ok(spotsOf(body(mine[0].text)).filter((s) => s.mark).length <= 4);
  },
);
