import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { newerThan, pricesFrom, seats, settingsFor } from "./routing.ts";
import { routes } from "./llm.ts";

const page = `# Prices
| Model | Base Input Tokens | 5m Cache Writes | 1h Cache Writes | Cache Hits & Refreshes | Output Tokens |
|---|---|---|---|---|---|
| Made Big 5.6 | $4 / MTok | $5 / MTok | $8 / MTok | $0.20 / MTok<sup>1</sup> | $20 / MTok |
| Made Big 5.5 ([old](https://x.y)) | $4 / MTok | $5 / MTok | $8 / MTok | $0.20 / MTok | $20 / MTok |
| Made Mid 5.6 | $2 / MTok | $2.50 / MTok | $4 / MTok | $0.10 / MTok | $10 / MTok |
| Made Small 5.5 (for prompts up to 100,000 tokens) | $0.10 / MTok | $0.125 / MTok | $0.20 / MTok | $0.01 / MTok | $0.50 / MTok |
| Made Small 5.5 (for prompts over 100,000 tokens) | $0.50 / MTok | $0.625 / MTok | $1 / MTok | $0.05 / MTok | $2.50 / MTok |

| Another table | $1 |
`;
const offered = [
  "made-big-5-6",
  "made-big-5-5",
  "made-mid-5-6",
  "made-small-5-5",
];

test("prices come from the page, and another page is an error and no guess", () => {
  const prices = pricesFrom(page);
  assert.deepEqual([...prices.keys()], offered);
  assert.deepEqual(prices.get("made-small-5-5")!.long, {
    over: 100_000,
    input: 0.5,
    write: 0.625,
    read: 0.05,
    output: 2.5,
  });
  assert.throws(() => pricesFrom("| Model | Price |"), /different/);
  assert.throws(() => pricesFrom(page.replace("$20 / MTok", "ask us")));
});

test("only what the key can use, is the latest and has a price gets into the settings", (t) => {
  const prices = pricesFrom(page);
  assert.deepEqual(newerThan("made-big-5-5", offered), ["made-big-5-6"]);
  assert.deepEqual(newerThan("made-big-5", offered).length, 2);
  // A date behind the name is no version.
  assert.deepEqual(newerThan("made-big-5-6", ["made-big-20260101"]), []);
  const all = (strong: string, solid: string, has = offered) =>
    settingsFor({ strong, solid }, has, prices);
  assert.throws(() => all("made-big-5-5", "made-mid-5-6"), /not the latest/);
  assert.throws(() => all("made-huge-6", "made-mid-5-6"), /cannot use/);
  assert.throws(
    () => all("new-big-6", "made-mid-5-6", [...offered, "new-big-6"]),
    /does not name/,
  );
  assert.throws(() => all("made-small-5-5", "made-mid-5-6"), /two prices/);
  const set = all("made-big-5-6", "made-mid-5-6");
  const old = process.env.RISEBRICK_MODELS;
  t.after(() => {
    if (old === undefined) delete process.env.RISEBRICK_MODELS;
    else process.env.RISEBRICK_MODELS = old;
  });
  // The engine itself reads what was written.
  process.env.RISEBRICK_MODELS = set.RISEBRICK_MODELS;
  const read = routes();
  assert.equal(read.get("walker")?.model, "made-mid-5-6");
  for (const [role, { tier }] of Object.entries(seats))
    assert.equal(read.has(role), tier === "solid", role);
  assert.ok(!all("made-big-5-6", "made-big-5-6").RISEBRICK_MODELS);
});

test("everybody who works on an order has a seat, and deciding stays with the strong one", () => {
  // Every role that is asked in the files a customer's order goes through.
  const asked = [
    "vision",
    "imagine",
    "journey",
    "overlooked",
    "developer",
    "deliver",
    "learned",
  ].flatMap((f) =>
    [
      ...readFileSync(new URL(`./${f}.ts`, import.meta.url), "utf8").matchAll(
        /ask\(\s*"([a-z-]+)"/g,
      ),
    ].map((m) => m[1]),
  );
  assert.ok(asked.length > 10);
  for (const role of asked) assert.ok(seats[role], role);
  for (const role of [
    "developer",
    "creative-director",
    "muse",
    "skeptic",
    "listener",
    "journey-designer",
    "reviewer",
    "part-critic",
  ])
    assert.equal(seats[role].tier, "strong", role);
  assert.ok(readdirSync(new URL(".", import.meta.url)).includes("routing.ts"));
});
