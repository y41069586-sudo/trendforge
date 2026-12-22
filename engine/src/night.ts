import { nightly } from "./evaluation.ts";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { z } from "zod";
import { generate } from "./pipeline.ts";
import { ideas } from "./ideas.ts";
import { anthropic, type Model } from "./llm.ts";
const limits = z.object({
  usd: z.number().min(0).max(1000),
  tokens: z.int().min(0).max(2000000),
  perBuild: z.number().min(0).max(1000),
  count: z.int().min(1).max(20),
  /** Own ideas built by the local planner. They cost nothing but time. */
  local: z.int().min(0).max(200).default(0),
  minutes: z.number().min(1).max(600).default(60),
});
type Local = {
  prompt: string;
  build: string;
  status: string;
  issues: string[];
};
export async function night(
  dir: string,
  caps: z.input<typeof limits>,
  model?: Model,
  base?: string,
) {
  const cap = limits.parse(caps);
  mkdirSync(dir, { recursive: true });
  const day = new Date().toISOString().slice(0, 10);
  const previous = readdirSync(dir)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .sort()
    .at(-1);
  const before = previous
    ? JSON.parse(readFileSync(join(dir, previous), "utf8"))
    : {};
  const retry: number[] = before.retry ?? [];
  const items: { universe_id: number }[] = JSON.parse(
    readFileSync(
      new URL("../../lib/data/roblox-mechanics.json", import.meta.url),
      "utf8",
    ),
  ).items;
  const offset = Math.floor(Date.now() / 86400000) % Math.max(items.length, 1);
  items.push(...items.splice(0, offset));
  const ids = [...new Set([...retry, ...items.map((r) => r.universe_id)])]
    .filter((id) => items.some((i) => i.universe_id === id))
    .slice(0, cap.count);
  const report = {
    day,
    briefs: ids.map((trend, i) => ({ trend, twist: nightly(day, i) })),
    cap,
    usd: 0,
    reserved: 0,
    tokens: 0,
    retry: [...ids],
    runs: [] as {
      trend: number;
      build: string;
      status: string;
      repairs: number;
      issues: string[];
      pending: string[];
    }[],
    /** Failed local ideas come first in the next night. */
    retryIdeas: [] as string[],
    ideas: [] as Local[],
    failures: {} as Record<string, number>,
    finished: false,
  };
  const file = join(dir, day + ".json");
  const save = () => JSON.stringify(report, null, 2);
  writeFileSync(file, save(), { flag: "wx" });
  for (const trend of ids) {
    const budgetUsd = Math.min(
      cap.perBuild,
      cap.usd - report.usd - report.reserved,
    );
    if (budgetUsd <= 0 || cap.tokens <= report.tokens || !model) break;
    const { report: r } = await generate(
      {
        prompt:
          "Build a new cooperative experience from the supplied mechanic.",
        trend,
        twist: report.briefs[report.runs.length].twist,
        budgetUsd,
        maxTokens: cap.tokens - report.tokens,
      },
      { model },
    );
    report.runs.push({
      trend,
      build: r.id,
      status: r.status,
      repairs: r.cost.repairs,
      issues: r.issues.map((i) => i.rule),
      pending: r.pending,
    });
    report.usd += r.cost.usd;
    report.reserved += r.cost.unconfirmedUsd;
    report.tokens += r.cost.inputTokens + r.cost.outputTokens;
    if (r.status === "local-pass")
      report.retry = report.retry.filter((t) => t !== trend);
    writeFileSync(file, save());
    if (report.reserved > 0) break;
  }
  if (cap.local) {
    const end = Date.now() + cap.minutes * 60000;
    const open: string[] = before.retryIdeas ?? [];
    const fresh = ideas(cap.local, Math.floor(Date.parse(day) / 86400000));
    const prompts = [...new Set([...open, ...fresh.map((i) => i.prompt)])];
    report.retryIdeas = open;
    for (const prompt of prompts.slice(0, cap.local)) {
      if (Date.now() > end) break;
      const { report: r } = await generate(
        { prompt, budgetUsd: 0, maxTokens: 0 },
        { base },
      );
      const issues = [
        ...new Set([
          ...r.issues.map((i) => i.rule),
          ...r.gates.filter((g) => !g.ok).map((g) => g.gate),
        ]),
      ];
      report.ideas.push({ prompt, build: r.id, status: r.status, issues });
      report.retryIdeas = report.retryIdeas.filter((p) => p !== prompt);
      if (r.status !== "local-pass") {
        report.retryIdeas.push(prompt);
        for (const rule of issues)
          report.failures[rule] = (report.failures[rule] ?? 0) + 1;
      }
      writeFileSync(file, save());
    }
  }
  report.finished = true;
  writeFileSync(file, save());
  return report;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const paid = process.argv.includes("--paid");
  const at = process.argv.indexOf("--local");
  const run = await night(
    "out/nights",
    {
      usd: paid ? Number(process.env.RISEBRICK_NIGHT_USD) : 0,
      tokens: paid ? Number(process.env.RISEBRICK_NIGHT_TOKENS) : 0,
      perBuild: paid ? Number(process.env.RISEBRICK_JOB_USD) : 0,
      count: 5,
      local: at > 0 ? Number(process.argv[at + 1]) : 0,
      minutes: Number(process.env.RISEBRICK_NIGHT_MINUTES ?? 60),
    },
    paid ? anthropic() : undefined,
  );
  console.log(
    JSON.stringify({
      day: run.day,
      usd: run.usd,
      queued: run.retry.length,
      ideas: run.ideas.length,
      passed: run.ideas.filter((i) => i.status === "local-pass").length,
      failures: run.failures,
    }),
  );
}
