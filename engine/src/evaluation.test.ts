import { tmpdir } from "node:os";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { changes, gaps, nightly, weekly } from "./evaluation.ts";
test("nightly briefs rotate, pending criteria have no success rate", () => {
  const date = "2026-12-19";
  assert.equal(new Set([0, 1, 2, 3, 4].map((i) => nightly(date, i))).size, 5);
  const dir = mkdtempSync(join(tmpdir(), "week-"));
  const report = {
    date,
    mode: "offline",
    rows: [
      {
        id: "A",
        genre: "sport",
        local: "needs-model",
        checks: [{ metric: "points", result: "pending" }],
        usd: 0,
      },
    ],
  };
  writeFileSync(
    join(dir, "earlier.json"),
    JSON.stringify({ ...report, date: "2026-12-12" }),
  );
  writeFileSync(
    join(dir, "paid.json"),
    JSON.stringify({ ...report, date: "2026-12-01", mode: "budgeted" }),
  );
  const result = weekly(dir, report);
  assert.equal(Object.keys(result).length, 2);
  assert.equal(result["2026-12-14"].rate, null);
});
test("holdout prompts are disjoint from recorded examples and the main benchmark", async () => {
  const { holdout, catalog } = await import("./benchmark.ts");
  const { example } = await import("./pipeline.ts");
  const names = new Set(catalog().map((t) => t.prompt));
  assert.equal(holdout().length, 12);
  for (const row of holdout()) {
    assert.ok(!names.has(row.prompt));
    assert.equal(example(row.prompt), undefined);
  }
});

test("gaps rank what blocks most tasks alone, changes compare the same tasks", () => {
  const row = (id: string, missing: string[], result = "pending") => ({
    id,
    genre: "x",
    local: "needs-model",
    missing,
    checks: [{ metric: "m", result }],
    usd: 0,
  });
  const rows = [
    row("a", ["contest"]),
    row("b", ["contest", "rule: one"]),
    row("c", ["rule: two", "rule: three"]),
  ];
  const [first, second] = gaps(rows);
  assert.deepEqual(
    [first.skill, first.blocks.length, first.alone.length],
    ["contest", 2, 1],
  );
  assert.deepEqual([second.skill, second.alone], ["rule", ["c"]]);
  const delta = changes(
    [row("a", []), row("b", [], "pass"), row("gone", [], "pass")],
    [row("a", [], "pass"), row("b", [])],
  );
  assert.deepEqual(delta, { better: ["a"], worse: ["b"] });
});
