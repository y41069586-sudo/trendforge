import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import type { Answers } from "./interview.ts";
import { askBack, replyHere } from "./terminal.ts";
import { fixture } from "./fixture.ts";
import { example, estimate } from "./pipeline.ts";
import { buildSentence } from "./sentence.ts";
import { anthropic } from "./llm.ts";
import { chosenOf } from "./session.ts";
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
    concept: { type: "string" },
  },
});
// --concept concepts/wurf:1 builds a chosen concept, the prompt is its idea.
const chosen = v.concept
  ? chosenOf(...(v.concept.split(/:(?=\d+$)/) as [string, string?]))
  : undefined;
if (chosen) positionals.push(chosen.prompt);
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
// A model finds its own questions while it reads, see src/talk.ts.
if (v.ask && looks && !v.estimate && !v.paid) {
  answers = await askBack(request.prompt, answers);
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
  const { dir, report } = await buildSentence(request, {
    loop: v.loop,
    route: v.route,
    world: v.world,
    specialists: true,
    concept: chosen?.concept,
    found: chosen?.found,
    sense: chosen?.sense,
    visual: v.visual,
    ...(looks ? { look: { answers } } : {}),
    ...(v.ask && v.paid ? { reply: replyHere } : {}),
    note: (text) => console.error(text),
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
  if (report.look)
    console.log(
      report.ready
        ? "Looked at and good"
        : "DRAFT, not finished (" + report.look + ")",
      ...(report.flaws ?? []).map((f) => "\n- " + f),
    );
  if (report.status !== "local-pass") {
    console.error(report.issues[0]?.text);
    process.exitCode = 1;
  }
}
