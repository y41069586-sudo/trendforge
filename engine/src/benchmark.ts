import { changes, comparable, gaps, weekly } from "./evaluation.ts";
import { fixture } from "./fixture.ts";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  readdirSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { cpus } from "node:os";
import { readBrief } from "./world-plan.ts";
import { z } from "zod";
import { anthropic } from "./llm.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { buildable, generate, example } from "./pipeline.ts";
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
type Run = Awaited<ReturnType<typeof generate>>;
function usage(run: Run) {
  const { cost, status, mode } = run.report;
  return {
    mode,
    status,
    build: run.report.id,
    input: cost.inputTokens,
    output: cost.outputTokens,
    requests: cost.calls.filter((c) => c.requestBytes !== undefined).length,
    requestBytes: cost.calls.reduce((sum, c) => sum + (c.requestBytes ?? 0), 0),
    repairs: cost.repairs,
    ms: cost.durationMs,
    usd: cost.usd,
  };
}
export function compare(first: Run, second: Run) {
  const a = usage(first),
    b = usage(second);
  const sameSpec =
    a.status === "local-pass" &&
    b.status === "local-pass" &&
    readFileSync(join(first.dir, "spec.json"), "utf8") ===
      readFileSync(join(second.dir, "spec.json"), "utf8");
  const sameEvidence =
    JSON.stringify(first.report.simulation) ===
    JSON.stringify(second.report.simulation);
  return {
    first: a,
    second: b,
    sameSpec,
    sameEvidence,
    proven:
      sameSpec &&
      sameEvidence &&
      b.mode === "skill-replay" &&
      b.requests === 0 &&
      a.requests > 0 &&
      a.input + a.output > b.input + b.output,
  };
}

export function holdout() {
  const cases = [
    [
      "arena",
      "player/combat",
      "roundsCompleted",
      "Duel on an ice floe that fractures each round. Win by redirecting momentum.",
    ],
    [
      "flight",
      "vehicle/aircraft",
      "safeLandings",
      "Land a floating observatory on a tidal shelf while balancing telescope weight.",
    ],
    [
      "horror",
      "npc/agent",
      "chapters",
      "Escape a flooded telephone exchange in three chapters. A listener follows ringing cables.",
    ],
    [
      "mixed",
      "story/objectives",
      "chapters",
      "Rebuild a mechanical orchard over three chapters by alternating deliveries and rhythm puzzles.",
    ],
    [
      "obby",
      "world/movers",
      "checkpointRespawns",
      "Ride folding paper bridges. Crossing a checkpoint changes the direction of gravity.",
    ],
    [
      "puzzle",
      "world/doors",
      "locksOpened",
      "Open an observatory using reflected constellations on rotating panes.",
    ],
    [
      "racing",
      "vehicle/car",
      "lapsCompleted",
      "Race cargo trikes on a spiral ferry ramp. Tilt changes every lap.",
    ],
    [
      "roleplay",
      "npc/dialogue",
      "branchesCompleted",
      "Mediate rival weather stations and negotiate one shared forecast.",
    ],
    [
      "simulator",
      "economy/currency",
      "firstRewardSeconds",
      "Harvest echoes from a canyon. Give a first reward in under a minute.",
    ],
    [
      "sports",
      "core/party",
      "teamScores",
      "Play team handball with a magnetic goal that changes polarity.",
    ],
    [
      "survival",
      "player/health",
      "survivalSeconds",
      "Keep an oxygen garden alive through a one minute meteor shower.",
    ],
    [
      "tycoon",
      "economy/tycoon",
      "firstUpgradeSeconds",
      "Grow a night train bakery with a first oven upgrade within one minute.",
    ],
  ];
  return cases.map(([tag, system, metric, prompt]) =>
    Case.parse({
      id: "holdout-" + tag,
      tags: [tag],
      prompt,
      criteria: [
        { metric: "system", op: "includes", value: system },
        {
          metric,
          op: metric.startsWith("first") ? "lte" : "gte",
          value: metric.endsWith("Seconds")
            ? 60
            : metric === "chapters"
              ? 3
              : 1,
        },
      ],
    }),
  );
}
type Row = {
  id: string;
  genre: string;
  local: string;
  missing: string[];
  checks: { metric: string; result: string }[];
  usd: number;
  tokens: number;
  repairs: number;
};
type Test = ReturnType<typeof catalog>[number];
function judge(test: Test, run: Run | undefined, source?: GameSpec): Row {
  const report = run?.report;
  if (run?.report.status === "local-pass")
    source = parseSpec(
      JSON.parse(readFileSync(join(run.dir, "spec.json"), "utf8")),
    );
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
  const brief = readBrief(test.prompt);
  return {
    id: test.id,
    genre: test.tags[0],
    local: report?.status ?? "needs-model",
    missing: report
      ? []
      : brief.open.length
        ? brief.open
        : ["no known activity"],
    checks,
    usd: report?.cost.usd ?? 0,
    tokens: (report?.cost.inputTokens ?? 0) + (report?.cost.outputTokens ?? 0),
    repairs: report?.cost.repairs ?? 0,
  };
}
const every = () => [...catalog(), ...holdout()];
/** Builds one task without a model. Each runs in its own process. */
async function single(id: string) {
  const test = every().find((t) => t.id === id);
  if (!test) throw Error("Unknown task " + id);
  const req = { prompt: test.prompt, budgetUsd: 0, maxTokens: 0 };
  const known = example(test.prompt) || buildable({}, test.prompt);
  const run = known ? await generate(req) : undefined;
  console.log("RISEBRICK_ROW " + JSON.stringify(judge(test, run)));
}
async function offline(tests: Test[]) {
  const rows = new Map<string, Row>();
  const queue = [...tests];
  const self = fileURLToPath(import.meta.url);
  const work = async () => {
    for (let test = queue.shift(); test; test = queue.shift()) {
      const text = await new Promise<string>((done, fail) =>
        execFile(
          process.execPath,
          [self, "--case", test!.id],
          { timeout: 600000, maxBuffer: 1 << 26 },
          (error, stdout) => (error ? fail(error) : done(stdout)),
        ),
      );
      const line = text.split("\n").find((l) => l.startsWith("RISEBRICK_ROW "));
      if (!line) throw Error("No result for " + test.id);
      rows.set(test.id, JSON.parse(line.slice(14)));
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(4, cpus().length) }, () => work()),
  );
  return tests.map((t) => rows.get(t.id)!);
}
async function run() {
  const fresh = process.argv.includes("--holdout");
  if (fresh && process.argv.includes("--compare-reuse"))
    throw Error("Holdout must not reuse builds");
  const paid = process.argv.includes("--paid");
  const repeat = process.argv.includes("--compare-reuse");
  const localModel = repeat && !paid;
  const out = join(folder, "../out");
  mkdirSync(out, { recursive: true });
  const base =
    repeat || fresh ? mkdtempSync(join(out, "benchmark-")) : undefined;
  const comparisons: Record<string, ReturnType<typeof compare>> = {};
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
  const tests = fresh ? holdout() : catalog();
  const rows: Row[] = paid || repeat ? [] : await offline(tests);
  for (const test of paid || repeat ? tests : []) {
    const source = example(test.prompt);
    const eligible =
      paid && unconfirmed === 0 && spent < budget && used < tokens;
    const run =
      source || eligible
        ? await generate(
            {
              prompt: test.prompt,
              budgetUsd: eligible ? Math.min(perBuild, budget - spent) : 0,
              maxTokens: eligible
                ? Math.min(200000, tokens - used)
                : localModel
                  ? 200000
                  : 0,
            },
            {
              base,
              model: eligible
                ? model
                : localModel && source
                  ? fixture(source)
                  : undefined,
            },
          )
        : undefined;
    if (run) {
      if (
        repeat &&
        run.report.status === "local-pass" &&
        run.report.mode !== "offline"
      ) {
        const replay = await generate(
          { prompt: test.prompt, maxTokens: 0, budgetUsd: 0 },
          { base, replayOnly: true },
        );
        comparisons[test.id] = compare(run, replay);
      }
      const cost = run.report.cost;
      spent += cost.usd;
      used += cost.inputTokens + cost.outputTokens;
      unconfirmed += cost.unconfirmedUsd;
    }
    rows.push(judge(test, run, source));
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
  const mode =
    (fresh ? "holdout-" : "") +
    (paid ? "budgeted" : localModel ? "test-model" : "offline");
  const history = weekly(results, { mode, date, rows });
  const last = comparable(results, { mode, date, rows }).at(-1);
  const since = last && { date: last.date, ...changes(last.rows, rows) };
  const next = gaps(rows);
  writeFileSync(
    join(results, date.replaceAll(":", "-") + ".json"),
    JSON.stringify(
      {
        date,
        mode,
        weekly: history,
        evidence:
          "Emulated server and client without physics, collision or rendering. Not Roblox Studio.",
        since,
        gaps: next,
        budgetUsd: budget,
        tokenUsage: localModel ? "synthetic" : "reported",
        comparisons: repeat ? comparisons : undefined,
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
  console.table(byMetric);
  console.table(
    next.slice(0, 10).map((g) => ({
      missing: g.skill,
      tasks: g.blocks.length,
      onlyThis: g.alone.length,
    })),
  );
  if (since)
    console.log(
      "Since " + since.date,
      "better:",
      since.better.join(" ") || "none",
      "worse:",
      since.worse.join(" ") || "none",
    );
  if (repeat) {
    const pairs = Object.values(comparisons);
    console.log(
      "Reuse proven",
      pairs.filter((p) => p.proven).length,
      "of",
      pairs.length,
    );
    if (!pairs.length || pairs.some((p) => !p.proven)) process.exitCode = 1;
  }
  if (
    rows.some(
      (r) => r.local === "failed" || r.checks.some((c) => c.result === "fail"),
    )
  )
    process.exitCode = 1;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf("--case");
  await (at > 0 ? single(process.argv[at + 1]) : run());
}
