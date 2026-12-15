import { mkdirSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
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
    const source = example(test.prompt);
    const report = source
      ? (await generate({ prompt: test.prompt })).report
      : undefined;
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
  const date = new Date().toISOString();
  writeFileSync(
    join(results, date.replaceAll(":", "-") + ".json"),
    JSON.stringify({ date, mode: "offline", table, rows }, null, 2),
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
