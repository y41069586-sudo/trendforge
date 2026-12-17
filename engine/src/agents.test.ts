import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generate } from "./pipeline.ts";
import { fixture } from "./fixture.ts";
import { parseSpec } from "./spec.ts";
import { workspace, tools } from "./tools.ts";
import { anthropic, Rejected } from "./llm.ts";
const spec = parseSpec(
  JSON.parse(
    readFileSync(new URL("../examples/hospital.json", import.meta.url), "utf8"),
  ),
);
const prompt =
  spec.meta.source.kind === "prompt" ? spec.meta.source.prompt : "";
const temp = () => mkdtempSync(join(tmpdir(), "agents-"));
test("scratch tools reject traversal, unknown names and invalid gates", () => {
  const base = temp(),
    run = workspace(base, base);
  for (const path of [
    "../spec.json",
    "/etc/passwd",
    "a/b.txt",
    ".env",
    "..\\src.txt",
  ]) {
    assert.throws(() => run("write_file", { path, content: "x" }));
    assert.throws(() => run("read_file", { path }));
  }
  assert.throws(() => run("__proto__", {}));
  assert.throws(() =>
    run("run_gates", { path: "draft.json", stages: ["shell"] }),
  );
  run("write_file", { path: "draft.json", content: JSON.stringify(spec) });
  assert.deepEqual(
    run("run_gates", { path: "draft.json", stages: ["validation"] }),
    { valid: true },
  );
});
test(
  "reference uses five roles, seven client tools and a bounded retry",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const model = fixture(spec),
      send = model.complete;
    let retry = true;
    model.complete = async (...args) => {
      if (retry) {
        retry = false;
        throw new Rejected(429, 0);
      }
      return send(...args);
    };
    const { report, dir } = await generate({ prompt }, { base: temp(), model });
    assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
    assert.equal(report.mode, "test-model");
    assert.equal(report.cost.usd, 0);
    assert.equal(report.cost.inputTokens, 400);
    const calls = report.cost.calls;
    assert.equal(calls.filter((c) => c.result === "HTTP 429").length, 1);
    assert.deepEqual(
      calls.filter((c) => c.result === "end_turn").map((c) => c.agent),
      ["designer", "architect", "level-builder", "programmer", "asset-curator"],
    );
    for (const t of tools)
      assert.ok(calls.some((c) => c.result === t.name + " ok"));
    assert.deepEqual(
      JSON.parse(readFileSync(join(dir, "cost.json"), "utf8")),
      report.cost,
    );
  },
);
test("abort and token limit stop the test model before sending", async () => {
  for (const cancelled of [false, true]) {
    const { report } = await generate(
      { prompt, maxTokens: cancelled ? 2000 : 1 },
      {
        base: temp(),
        model: fixture(spec),
        signal: cancelled ? AbortSignal.abort() : undefined,
      },
    );
    assert.equal(report.status, "failed");
    assert.equal(
      report.cost.calls.filter((c) => c.model === "offline-fixture").length,
      0,
    );
  }
});
test("Messages adapter sends history and bills prefix reads and writes offline", async (t) => {
  const env = {
    ...process.env,
    RISEBRICK_MODEL: "offline",
    RISEBRICK_PAID: "approved",
    ANTHROPIC_API_KEY: "fixture",
    RISEBRICK_INPUT_USD: "4",
    RISEBRICK_OUTPUT_USD: "10",
    RISEBRICK_CACHE: "1",
    RISEBRICK_CACHE_READ_USD: "1",
    RISEBRICK_CACHE_WRITE_USD: "5",
  };
  const old = process.env;
  process.env = env;
  t.after(() => {
    process.env = old;
  });
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      assert.equal(url, "https://api.anthropic.com/v1/messages");
      const body = JSON.parse(String(options.body));
      assert.equal(body.tools.length, 7);
      assert.equal(body.cache_control.type, "ephemeral");
      return Response.json({
        stop_reason: "tool_use",
        content: [
          {
            type: "tool_use",
            id: "a",
            name: "search_docs",
            input: { query: "assets" },
          },
        ],
        usage: {
          input_tokens: 10,
          output_tokens: 2,
          cache_read_input_tokens: 20,
          cache_creation_input_tokens: 4,
        },
      });
    },
  );
  const result = await anthropic().complete(
    JSON.stringify({ tools, messages: [{ role: "user", content: "test" }] }),
    AbortSignal.timeout(2000),
  );
  assert.equal(result.usd, 100 / 1e6);
  assert.equal(result.input, 34);
  assert.equal(result.stop, "tool_use");
});
