/**
 * One sentence, one finished game. The customer types an idea and gets the
 * whole way: real games are looked at, three concepts invented and criticised,
 * the strongest one is built, looked at and mended. Whoever wants to choose the
 * concept uses `npm run concepts`, nobody has to.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { z } from "zod";
import { openEyes } from "./eyes.ts";
import type { Model } from "./llm.ts";
import { meter } from "./meter.ts";
import { generate, Request } from "./pipeline.ts";
import { prepare, type Looking } from "./prepare.ts";
import { conceptFacts, round, store, type Session } from "./session.ts";

type Options = Parameters<typeof generate>[1] & object;
type Costs = Parameters<NonNullable<Options["onCost"]>>[0];
const worth = { strong: 2, ok: 0, weak: -2 };
/** The number of the concept the critic thinks most of. */
export function strongest(s: Session): number {
  const last = s.critiques.at(-1);
  const recent = s.concepts.slice(-3);
  const scored = recent.map(({ n }) => ({
    n,
    // Nobody judged a replacement, it was made to be better than a weak one.
    score: last?.points[n]?.reduce((sum, p) => sum + worth[p.verdict], 0) ?? 0,
  }));
  return scored.sort((a, b) => b.score - a.score || a.n - b.n)[0].n;
}

/** An idea in one sentence becomes a chosen concept. */
export async function conceive(
  idea: string,
  ask: Parameters<typeof round>[1],
  look: Looking & { dir?: string },
): Promise<Session> {
  const prepared = await prepare(idea, look);
  const session = await round(
    {
      idea,
      ...(look.answers ? { answers: look.answers } : {}),
      wish: {
        said: [prepared.asked || idea],
        ...(prepared.reference ? { named: prepared.reference.title } : {}),
      },
      facts: conceptFacts(prepared),
      concepts: [],
      critiques: [],
      refused: [],
    },
    ask,
  );
  return { ...session, chosen: strongest(session) };
}

/** Builds a game from a sentence. Without a model it is what `generate` does. */
export async function buildSentence(
  input: z.input<typeof Request>,
  options: Options & { model?: Model } = {},
) {
  const asked = Request.parse(input);
  const { model } = options;
  if (model?.protocol && !model.fixture) await openEyes();
  if (
    !model?.protocol ||
    model.fixture ||
    options.concept ||
    asked.trend ||
    asked.twist ||
    options.loop ||
    options.route ||
    options.world ||
    options.replayOnly
  )
    return generate(input, options);
  const start = Date.now();
  const base =
    options.base ?? fileURLToPath(new URL("../out", import.meta.url));
  const skills = options.base
    ? join(options.base, "skills")
    : fileURLToPath(new URL("../skills", import.meta.url));
  const dir = join(base, "concepts", String(start));
  mkdirSync(dir, { recursive: true });
  options.onStage?.("concept-designer");
  const talk = meter(model, {
    dir,
    skills,
    budgetUsd: asked.budgetUsd,
    maxTokens: asked.maxTokens,
    minutes: asked.maxHours * 60,
    onAsk: options.onStage,
  });
  // What was spent before the build belongs to it, also when it breaks here.
  const whole = <T extends Costs>(cost: T): T => ({
    ...cost,
    usd: cost.usd + talk.cost.usd,
    unconfirmedUsd: cost.unconfirmedUsd + talk.cost.unconfirmedUsd,
    inputTokens: cost.inputTokens + talk.cost.input,
    outputTokens: cost.outputTokens + talk.cost.output,
  });
  let session: Session;
  try {
    session = await conceive(
      asked.prompt,
      (agent, data) => talk.ask(agent, data),
      {
        ...(options.look ?? {
          get: () => Promise.reject(Error("switched off")),
        }),
        dir: join(skills, "studies"),
      },
    );
  } finally {
    options.onCost?.(
      whole({
        usd: 0,
        unconfirmedUsd: 0,
        inputTokens: 0,
        outputTokens: 0,
      } as Costs),
    );
  }
  store(dir, session);
  const { concept } = session.concepts.find((c) => c.n === session.chosen)!;
  const spent = talk.cost;
  const made = await generate(
    {
      ...asked,
      prompt: session.wish.said.join("\n").slice(0, 4000),
      budgetUsd: Math.max(
        0,
        asked.budgetUsd - spent.usd - spent.unconfirmedUsd,
      ),
      maxTokens: Math.max(0, asked.maxTokens - spent.input - spent.output),
      maxHours: Math.max(
        0.01,
        asked.maxHours - (Date.now() - start) / 3_600_000,
      ),
    },
    {
      ...options,
      look: undefined,
      specialists: true,
      concept,
      ...(options.onCost
        ? { onCost: (cost: Costs) => options.onCost!(whole(cost)) }
        : {}),
    },
  );
  return {
    ...made,
    report: { ...made.report, cost: whole(made.report.cost) },
  };
}
