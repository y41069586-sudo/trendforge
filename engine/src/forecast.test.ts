import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { estimate, generate } from "./pipeline.ts";
import { parseSpec } from "./spec.ts";
import { remember } from "./skills.ts";
import { anthropic } from "./llm.ts";
const game = parseSpec(
  JSON.parse(
    readFileSync(new URL("../examples/hospital.json", import.meta.url), "utf8"),
  ),
);
const prompt = "An original co-op mystery with story and puzzles";

test("dry preview has no provider, key or write dependency and never bills a local route", (t) => {
  const old = process.env;
  process.env = {};
  t.after(() => {
    process.env = old;
  });
  const base = mkdtempSync(join(tmpdir(), "estimate-"));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const send = t.mock.method(globalThis, "fetch", async () => {
    throw Error("unexpected network");
  });
  const quote = estimate({ prompt, budgetUsd: 8 }, { paid: true, base });
  assert.equal(quote.first.usd, null);
  assert.equal(quote.first.estimatedSpendFits, null);
  assert.equal(quote.grantsApproval, false);
  assert.equal(estimate({ prompt }, { base }).headroom?.impossible, true);
  const path = estimate(
    { prompt: "Archiv → Werkstatt → Apotheke → Funkraum" },
    { route: true, base },
  );
  assert.equal(path.first.usd, 0);
  assert.equal(path.expanded.requests, 0);
  assert.equal(
    estimate(
      {
        prompt:
          "Deliver 12 batteries from workshop optionally via research to clinic with upgrade at cafe; rounds 300s",
      },
      { base },
    ).route,
    "local-delivery",
  );
  assert.throws(() => estimate({ prompt }, { route: true, base }));
  assert.equal(send.mock.callCount(), 0);
  assert.deepEqual(readdirSync(base), []);
  remember(join(base, "skills"), "fixture", prompt, game, []);
  assert.equal(estimate({ prompt }, { base }).route, "skill-replay");
  assert.equal(
    estimate({ prompt: prompt + " on ice" }, { base }).route,
    "model",
  );
  assert.equal(estimate({ prompt }, { base, paid: true }).route, "model");
});

test("uncalibrated scenarios use the highest cache price and separate repair work", (t) => {
  const old = process.env;
  process.env = {
    RISEBRICK_INPUT_USD: "2",
    RISEBRICK_OUTPUT_USD: "9",
    RISEBRICK_CACHE: "1",
    RISEBRICK_CACHE_READ_USD: "1",
    RISEBRICK_CACHE_WRITE_USD: "4",
    RISEBRICK_MODEL: "offline",
  };
  t.after(() => {
    process.env = old;
  });
  const q = estimate({ prompt, budgetUsd: 8 });
  assert.equal(q.first.usd, (4 * q.first.input + 9 * q.first.output) / 1e6);
  assert.ok(q.expanded.tokens > q.first.tokens);
  assert.equal(q.expanded.work.find((w) => w.role === "repair")?.requests, 4);
  const noRepair = estimate({ prompt, budgetUsd: 8, repairs: 0 });
  assert.equal(noRepair.first.usd, q.first.usd);
  assert.ok(noRepair.expanded.tokens < q.expanded.tokens);
  assert.equal(
    estimate({ prompt, maxTokens: 20, budgetUsd: 8 }).headroom?.impossible,
    true,
  );
  const quiet = estimate({ prompt: "Horror without story, no cutscenes" });
  assert.ok(
    !quiet.first.work.some((w) =>
      ["story-writer", "cinematic-director"].includes(w.role),
    ),
  );
  const fixture = estimate(
    {
      prompt: game.meta.source.kind === "prompt" ? game.meta.source.prompt : "",
    },
    { fixture: true },
  );
  assert.equal(fixture.first.usd, 0);
  assert.equal(fixture.first.tokens, 60 * fixture.first.requests);
});

test("a denied reservation records the blocker without sending even one request", async (t) => {
  const old = process.env;
  process.env = {
    RISEBRICK_INPUT_USD: "2",
    RISEBRICK_OUTPUT_USD: "9",
    RISEBRICK_MODEL: "offline",
    RISEBRICK_PAID: "approved",
    ANTHROPIC_API_KEY: "fixture",
  };
  t.after(() => {
    process.env = old;
  });
  const base = mkdtempSync(join(tmpdir(), "estimate-"));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const send = t.mock.method(globalThis, "fetch", async () => {
    throw Error("no provider");
  });
  const request = { prompt, budgetUsd: 0.001 };
  const { report, dir } = await generate(request, { base, model: anthropic() });
  assert.equal(send.mock.callCount(), 0);
  assert.equal(report.status, "failed");
  assert.ok(report.cost.denied!.usd > request.budgetUsd);
  assert.equal(report.cost.remainingUsd, request.budgetUsd);
  assert.deepEqual(
    JSON.parse(readFileSync(join(dir, "estimate.json"), "utf8")),
    estimate(request, { base, paid: true }),
  );
});

test("unknown usage keeps token and money reservations out of available funds", async (t) => {
  const base = mkdtempSync(join(tmpdir(), "estimate-"));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const { report } = await generate(
    { prompt, budgetUsd: 1, maxTokens: 1000 },
    {
      base,
      model: {
        name: "unknown-usage",
        reserve: () => ({ tokens: 120, usd: 0.25 }),
        complete: async () => {
          throw Error("no reply");
        },
      },
    },
  );
  assert.equal(report.status, "failed");
  assert.equal(report.cost.remainingTokens, 880);
  assert.equal(report.cost.remainingUsd, 0.75);
  assert.equal(report.cost.unconfirmedTokens, 120);
  assert.equal(report.cost.unconfirmedUsd, 0.25);
  assert.equal(report.cost.denied, null);
});
