import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import type { Answers } from "./interview.ts";
import { prepare } from "./prepare.ts";
import { fixture } from "./fixture.ts";
import { generate, example, estimate } from "./pipeline.ts";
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
    "test-model": { type: "boolean" },
    estimate: { type: "boolean" },
    paid: { type: "boolean" },
    loop: { type: "boolean" },
    route: { type: "boolean" },
    world: { type: "boolean" },
    visual: { type: "string" },
    ask: { type: "boolean" },
    answers: { type: "string" },
    offline: { type: "boolean" },
  },
});
if (positionals.length !== 1) throw Error('npm run engine -- "<prompt>"');
if (v["test-model"] && (v.paid || v.trend))
  throw Error("Test model only supports offline reference prompts");
if (v.visual !== undefined && v.visual !== "quick" && v.visual !== "full")
  throw Error("--visual quick or --visual full");
const reference = v["test-model"] ? example(positionals[0]) : undefined;
if (v["test-model"] && !reference) throw Error("Unknown fixture");
const request = {
  prompt: positionals[0],
  trend: v.trend === undefined ? undefined : Number(v.trend),
  twist: v.twist,
  budgetUsd: Number(v["budget-usd"] ?? 0),
  maxHours: Number(v["max-hours"] ?? 4),
  maxTokens: Number(v["max-tokens"] ?? 200000),
  repairs: Number(v.repairs ?? 2),
};
// Looks at real games first. Fixed offline formats describe themselves.
const looks = !v.offline && !reference && !v.loop && !v.route;
let answers: Answers | undefined = v.answers
  ? (JSON.parse(readFileSync(v.answers, "utf8")) as Answers)
  : undefined;
if (v.ask && looks && !v.estimate) {
  const io = createInterface({ input: process.stdin, output: process.stdout });
  answers = { ...answers };
  const skip = new Set(Object.keys(answers));
  for (;;) {
    // An answer can open the next question.
    const { questions } = await prepare(request.prompt, {
      answers,
      dir: fileURLToPath(new URL("../skills/studies/", import.meta.url)),
    });
    const q = questions.find((x) => !skip.has(x.id));
    if (!q) break;
    skip.add(q.id);
    const line = await io.question(
      `\n${q.ask}\n  ${q.why}\n${q.options.map((o, i) => `  ${i + 1}  ${o.label}${o.hits ? ` (${o.hits})` : ""}`).join("\n")}\n  ${q.own}\n> `,
    );
    const picks = line
      .split(/[\s,]+/)
      .flatMap((n) => (/^\d+$/.test(n) ? (q.options[+n - 1]?.id ?? []) : []));
    if (picks.length) answers[q.id] = { picks: q.many ? picks : [picks[0]] };
    else if (line.trim()) answers[q.id] = { own: line };
  }
  io.close();
}
if (v.estimate) {
  console.log(
    JSON.stringify(
      estimate(request, {
        loop: v.loop,
        route: v.route,
        world: v.world,
        paid: v.paid,
        fixture: v["test-model"],
      }),
      null,
      2,
    ),
  );
} else {
  const { dir, report } = await generate(request, {
    loop: v.loop,
    route: v.route,
    world: v.world,
    specialists: true,
    visual: v.visual,
    ...(looks ? { look: { answers } } : {}),
    model: v.paid ? anthropic() : reference ? fixture(reference) : undefined,
  });
  console.log(
    report.mode,
    report.status,
    report.studio,
    dir,
    report.cost.usd,
    "USD",
  );
  if (report.world)
    console.log(
      "World",
      report.world.status,
      report.world.attempts.filter((a) => a.accepted).length,
      "changes kept,",
      report.world.open.length,
      "findings open",
    );
  if (report.status !== "local-pass") {
    console.error(report.issues[0]?.text);
    process.exitCode = 1;
  }
}
