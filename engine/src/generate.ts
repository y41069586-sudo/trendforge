import { parseArgs } from "node:util";
import { generate } from "./pipeline.ts";
import { anthropic } from "./llm.ts";
const { values: v, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    trend: { type: "string" },
    twist: { type: "string" },
    "budget-usd": { type: "string" },
    "max-hours": { type: "string" },
    "max-tokens": { type: "string" },
    repairs: { type: "string" },
    paid: { type: "boolean" },
  },
});
if (positionals.length !== 1) throw Error('npm run engine -- "<prompt>"');
const { dir, report } = await generate(
  {
    prompt: positionals[0],
    trend: v.trend === undefined ? undefined : Number(v.trend),
    twist: v.twist,
    budgetUsd: Number(v["budget-usd"] ?? 0),
    maxHours: Number(v["max-hours"] ?? 4),
    maxTokens: Number(v["max-tokens"] ?? 200000),
    repairs: Number(v.repairs ?? 2),
  },
  { model: v.paid ? anthropic() : undefined },
);
console.log(report.status, report.studio, dir, report.cost.usd, "USD");
if (report.status !== "local-pass") {
  console.error(report.issues[0]?.text);
  process.exitCode = 1;
}
