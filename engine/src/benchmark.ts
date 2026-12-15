import { mkdirSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { anthropic } from "./llm.ts";
import { parseSpec } from "./spec.ts";
import { generate, example } from "./pipeline.ts";
import { resolveOrder, loadLibrary } from "./library.ts";
const folder = fileURLToPath(new URL("../benchmark/", import.meta.url));
const Case = z.object({
  id: z.string(),
  prompt: z.string(),
  tags: z.array(z.string()).min(1),
  criteria: z
    .array(
      z.discriminatedUnion("metric", [
        z.object({
          metric: z.literal("system"),
          op: z.literal("includes"),
          value: z.string(),
        }),
        z.object({
          metric: z.enum([
            "firstUpgradeSeconds",
            "warningSeconds",
            "firstRewardSeconds",
            "checkpointRespawns",
            "lapsCompleted",
            "safeLandings",
            "roundsCompleted",
            "branchesCompleted",
            "locksOpened",
            "survivalSeconds",
            "teamScores",
            "chapters",
            "readableHUD",
          ]),
          op: z.enum(["lte", "gte", "eq"]),
          value: z.number(),
        }),
      ]),
    )
    .min(1),
});
export function catalog() {
  const rows = readdirSync(folder)
    .filter((f) => f.endsWith(".json"))
    .map((f) => Case.parse(JSON.parse(readFileSync(join(folder, f), "utf8"))));
  if (
    rows.length < 50 ||
    new Set(rows.map((r) => r.prompt)).size !== rows.length ||
    new Set(rows.map((r) => r.id)).size !== rows.length
  )
    throw Error("Invalid benchmark coverage");
  return rows;
}
async function run() {
  const paid = process.argv.includes("--paid");
  const model = paid ? anthropic() : undefined;
  const budget = paid
    ? z.coerce
        .number()
        .positive()
        .max(1000)
        .parse(process.env.RISEBRICK_BENCHMARK_USD)
    : 0;
  const perBuild = paid
    ? z.coerce
        .number()
        .positive()
        .max(1000)
        .parse(process.env.RISEBRICK_JOB_USD)
    : 0;
  const tokens = paid
    ? z.coerce
        .number()
        .int()
        .positive()
        .max(2000000)
        .parse(process.env.RISEBRICK_BENCHMARK_TOKENS)
    : 0;
  let spent = 0,
    used = 0,
    unconfirmed = 0;
  const results = join(folder, "results");
  mkdirSync(results, { recursive: true });
  const rows: {
    id: string;
    genre: string;
    local: string;
    checks: { metric: string; result: string }[];
    usd: number;
  }[] = [];
  for (const test of catalog()) {
    let source = example(test.prompt);
    const eligible =
      paid && unconfirmed === 0 && spent < budget && used < tokens;
    const run =
      source || eligible
        ? await generate(
            {
              prompt: test.prompt,
              budgetUsd: eligible ? Math.min(perBuild, budget - spent) : 0,
              maxTokens: eligible ? Math.min(200000, tokens - used) : 0,
            },
            { model: eligible ? model : undefined },
          )
        : undefined;
    const report = run?.report;
    if (run) {
      const cost = run.report.cost;
      spent += cost.usd;
      used += cost.inputTokens + cost.outputTokens;
      unconfirmed += cost.unconfirmedUsd;
      if (run.report.status === "local-pass")
        source = parseSpec(
          JSON.parse(readFileSync(join(run.dir, "spec.json"), "utf8")),
        );
    }
    const systems = source
      ? resolveOrder(
          source.systems.map((s) => s.id),
          loadLibrary(),
        )
      : [];
    const checks = test.criteria.map((c) => {
      let result = "pending";
      if (report?.status === "local-pass") {
        if (c.metric === "system")
          result = systems.includes(c.value) ? "pass" : "fail";
        else {
          const v = report.simulation?.metrics[c.metric];
          if (v !== undefined)
            result = (
              c.op === "lte"
                ? v <= c.value
                : c.op === "gte"
                  ? v >= c.value
                  : v === c.value
            )
              ? "pass"
              : "fail";
        }
      }
      return { metric: c.metric, result };
    });
    rows.push({
      id: test.id,
      genre: test.tags[0],
      local: report?.status ?? "needs-model",
      checks,
      usd: report?.cost.usd ?? 0,
    });
  }
  const table = [...new Set(rows.map((r) => r.genre))].map((genre) => {
    const group = rows.filter((r) => r.genre === genre),
      checks = group.flatMap((r) => r.checks);
    return {
      genre,
      prompts: group.length,
      built: group.filter((r) => r.local === "local-pass").length,
      passed: checks.filter((c) => c.result === "pass").length,
      failed: checks.filter((c) => c.result === "fail").length,
      pending: checks.filter((c) => c.result === "pending").length,
      usd: group.reduce((n, r) => n + r.usd, 0),
    };
  });
  const byMetric = Object.fromEntries(
    [...new Set(rows.flatMap((r) => r.checks.map((c) => c.metric)))].map(
      (metric) => {
        const checks = rows
          .flatMap((r) => r.checks)
          .filter((c) => c.metric === metric);
        const passed = checks.filter((c) => c.result === "pass").length,
          measured = checks.filter((c) => c.result !== "pending").length;
        return [
          metric,
          {
            passed,
            measured,
            total: checks.length,
            rate: measured ? passed / measured : null,
          },
        ];
      },
    ),
  );
  const date = new Date().toISOString();
  writeFileSync(
    join(results, date.replaceAll(":", "-") + ".json"),
    JSON.stringify(
      {
        date,
        mode: paid ? "budgeted" : "offline",
        spent,
        used,
        unconfirmed,
        byMetric,
        table,
        rows,
      },
      null,
      2,
    ),
  );
  console.table(table);
  if (
    rows.some(
      (r) => r.local === "failed" || r.checks.some((c) => c.result === "fail"),
    )
  )
    process.exitCode = 1;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await run();
