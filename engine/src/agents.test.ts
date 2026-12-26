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
  "reference uses five roles, eight client tools and a bounded retry",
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
      assert.equal(body.tools.length, 8);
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
test(
  "a broken generated function fails in Lune and only the programmer repairs it",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const game = structuredClone(spec);
    game.custom.push({
      name: "Charge",
      side: "shared",
      purpose: "Clamp charge after draining a battery",
      source:
        "--!strict\nreturn { drain = function(n: number)\n\treturn math.max(0, n - 1)\nend }",
      checks: [
        { kind: "call", method: "drain", args: [0], expected: 0 },
        { kind: "call", method: "drain", args: [2], expected: 1 },
      ],
    });
    const model = fixture(game),
      send = model.complete;
    let inject = true;
    model.complete = async (...args) => {
      const response = await send(...args);
      if (inject && response.text.includes("math.max(0, n - 1)")) {
        inject = false;
        response.text = response.text.replace("math.max(0, n - 1)", "n - 1");
      }
      return response;
    };
    const memoryBase = temp();
    const { report } = await generate(
      { prompt, repairs: 1 },
      { model, base: memoryBase },
    );
    assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
    assert.equal(report.cost.repairs, 1);
    assert.ok(report.memory.stored);
    const { recall, guidance } = await import("./memory.ts");
    const { intent } = await import("./intent.ts");
    const { direct } = await import("./director.ts");
    const other = intent("Monster chase");
    const unrelated = recall(
      join(memoryBase, "skills", "memory"),
      other,
      direct("Monster chase", other),
    );
    assert.equal(unrelated.hits.length, 1);
    assert.deepEqual(guidance(unrelated, "programmer"), []);
    const received = new Set<string>();
    const next = fixture(game);
    const complete = next.complete;
    next.complete = async (text, signal) => {
      const { agent, data } = JSON.parse(JSON.parse(text).messages[0].content);
      if (data.priorLocalBuilds) {
        received.add(agent);
        assert.doesNotMatch(
          JSON.stringify(data.priorLocalBuilds),
          /Charge|n - 1|Ninth Pulse/,
        );
        if (agent === "programmer")
          assert.match(JSON.stringify(data.priorLocalBuilds), /lower bound/);
      }
      return complete(text, signal);
    };
    const again = await generate(
      {
        prompt:
          "Monster verfolgen Freunde mit Taschenlampen und Batterien, mit Story",
        repairs: 0,
      },
      { model: next, base: memoryBase },
    );
    assert.equal(
      again.report.status,
      "local-pass",
      JSON.stringify(again.report.issues),
    );
    assert.deepEqual([...received], ["architect", "programmer"]);
    assert.equal(again.report.memory.hits[0].build, report.id.slice(-36));
    assert.equal(again.report.cost.usd, 0);
    assert.ok(!again.report.publishable);
    assert.equal(report.history[0][0].rule, "custom");
    assert.match(report.history[0][0].text, /Charge.luau:1: check failed/);
    assert.deepEqual(
      report.cost.calls
        .filter((c) => c.round === 1 && c.result === "end_turn")
        .map((c) => c.agent),
      ["programmer"],
    );
    assert.equal(
      report.gates.find((g) => g.gate === "custom")?.evidence?.customChecks,
      5, // Includes the new client cutscene cue registration.
    );
  },
);
test(
  "no Lune capabilities available to generated scripts",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const { customGate } = await import("./gates.ts");
    const { writeProject } = await import("./build.ts");
    const game = structuredClone(spec);
    game.custom = [
      {
        side: "shared",
        name: "Isolated",
        purpose: "probe",
        source:
          "return {safe = function() return not (require or getfenv or setfenv or loadstring or _G or debug or process or print or game) end}",
        checks: [{ kind: "call", method: "safe", args: [], expected: true }],
      },
    ];
    assert.equal(customGate(writeProject(game, temp())).ok, true);
  },
);
test("no escape through the approaching monster and no chapter regression", async () => {
  const { simulate } = await import("./simulation.ts");
  const broken = structuredClone(spec);
  broken.world!.links = broken.world!.links.filter(
    (l) => l.to !== "West" || l.from === "Lobby",
  );
  broken.story[2].chapter = broken.story[0].chapter;
  const findings = simulate(broken).gate.findings.join(" ");
  assert.match(findings, /No escape/);
  assert.match(findings, /Chapter revisited/);
});
test("an empty replay directory cannot silently fall back to an example", async () => {
  const run = await generate({ prompt }, { base: temp(), replayOnly: true });
  assert.equal(run.report.status, "failed");
  assert.match(run.report.issues[0].text, /No matching verified skill/);
  assert.equal(run.report.cost.usd, 0);
});

test("library contracts distinguish server calls, client calls and signals", async () => {
  const { runtimeApi } = await import("./tools.ts");
  const { loadLibrary } = await import("./library.ts");
  const library = loadLibrary();
  const camera = runtimeApi(library.get("camera/sequence")!);
  assert.deepEqual(camera.server?.methods, [
    'PlayFor(target: Player | "all", name: string): boolean',
  ]);
  assert.ok(
    camera.client?.methods.includes("Shake(strength: number, seconds: number)"),
  );
  assert.deepEqual(
    runtimeApi(library.get("fx/jumpscare")!).client?.methods,
    [],
  );
  assert.ok(
    runtimeApi(library.get("core/net")!).client?.signals.includes("Message"),
  );
});
