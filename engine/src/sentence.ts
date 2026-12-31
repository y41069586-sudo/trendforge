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
import type { Concept } from "./concept.ts";
import { passCore } from "./core.ts";
import { canSee, openEyes } from "./eyes.ts";
import type { Model } from "./llm.ts";
import { meter } from "./meter.ts";
import { generate, Request } from "./pipeline.ts";
import { prepare, type Looking, type Prepared } from "./prepare.ts";
import { languageOf } from "./interview.ts";
import { readingOf, research, type AskResearch } from "./research.ts";
import type { Fetch } from "./study.ts";
import {
  askingFor,
  groundFor,
  outlineFor,
  said,
  storeTalk,
  type Talk,
} from "./talk.ts";
import { conceptFacts, round, store, type Session } from "./session.ts";
import { makeSense, playedAlike, type Sense } from "./mind.ts";
import { lessonsFor } from "./brain.ts";

type Options = Parameters<typeof generate>[1] & object;
type Costs = Parameters<NonNullable<Options["onCost"]>>[0];
const worth = { strong: 2, ok: 0, weak: -2 };
/** The number of the concept the critic thinks most of. */
export const strongest = (s: Session): number => ranked(s)[0];
/** All concepts, the one the critic thinks most of first. */
export function ranked(s: Session): number[] {
  const last = s.critiques.at(-1);
  const recent = s.concepts.slice(-3);
  const scored = recent.map(({ n }) => ({
    n,
    // Nobody judged a replacement, it was made to be better than a weak one.
    score: last?.points[n]?.reduce((sum, p) => sum + worth[p.verdict], 0) ?? 0,
  }));
  return scored.sort((a, b) => b.score - a.score || a.n - b.n).map((x) => x.n);
}

/** Shows a talk and brings back what the customer answered. */
export type Reply = (talk: Talk) => Promise<Talk>;
/**
 * Steps one and two: read real games of this kind, ask what only this idea
 * raises, tell the customer what it becomes. Nobody has to answer. When the
 * outside does not answer, what earlier readings taught still helps.
 */
export async function understand(
  idea: string,
  ask: AskResearch,
  dir: string,
  o: {
    get?: Fetch;
    reply?: Reply;
    /** Asks, but does not wait for the answers. */
    asks?: boolean;
    note?: (text: string) => void;
  } = {},
): Promise<Talk> {
  const language = languageOf(idea);
  let talk: Talk = { idea, language, answers: {} };
  try {
    talk.findings = await research([idea], ask, join(dir, "recherche"), o);
  } catch (error) {
    // Money and time are over for everything, not only for this.
    if (/budget|token|time|limit/i.test((error as Error).message)) throw error;
    o.note?.(
      "Recherche nicht vollständig: " + (error as Error).message.slice(0, 200),
    );
  }
  const ground = groundFor(talk);
  if (ground && (o.reply || o.asks)) {
    talk.asking = await askingFor(idea, ground, ask);
    storeTalk(dir, talk);
    if (!o.reply) return talk;
    talk = await o.reply(talk);
    // Who reads the five sentences may see that an answer was meant otherwise.
    for (let again = 0; ; again++) {
      delete talk.turned;
      delete talk.outline;
      storeTalk(dir, talk);
      const answered = JSON.stringify(said(talk));
      talk.outline = await outlineFor(talk, ground, ask);
      storeTalk(dir, talk);
      talk = await o.reply(talk);
      if (JSON.stringify(said({ ...talk, turned: {} })) === answered) break;
      if (again === 2) {
        // The sentences no longer fit, the answers do.
        delete talk.outline;
        break;
      }
    }
  }
  storeTalk(dir, talk);
  return talk;
}
/**
 * Real games to learn from: the one that was named, then those that are played
 * like this wish. A game that only shares a word with it teaches the wrong thing.
 */
export function likeThis(
  prepared: Pick<Prepared, "relatives" | "reference">,
  sense: Sense,
) {
  const named = prepared.reference ? prepared.relatives.slice(0, 1) : [];
  const near = prepared.relatives.filter(
    (r) => !named.includes(r) && r.game.record.acts.includes(sense.acts[0]),
  );
  const alike = playedAlike(sense);
  const all = [...named, ...near.slice(0, 2), ...alike];
  return lessonsFor(
    all.filter((r, i) => all.findIndex((x) => x.game === r.game) === i),
  );
}
/** An idea in one sentence becomes a chosen concept. */
export async function conceive(
  idea: string,
  ask: Parameters<typeof round>[1],
  look: Looking & { dir?: string },
  talk?: Talk,
  /** Without it the customer picks one of the three. */
  choose = true,
): Promise<Session> {
  const prepared = await prepare(idea, look);
  const { findings } = talk ?? {};
  const wish = {
    // Answers to a talk are sentences of the customer like the first one.
    said: [prepared.asked || idea, ...(talk ? said(talk).slice(1) : [])],
    ...(prepared.reference ? { named: prepared.reference.title } : {}),
  };
  const found = findings && readingOf(findings);
  const { sense, refused } = await makeSense(
    wish,
    (data) => ask("thinker", data),
    found,
  );
  const facts = {
    ...conceptFacts(prepared),
    // Words say what a game is about, the meaning says how it is played.
    ...(sense ? { studied: likeThis(prepared, sense) } : {}),
  };
  const session = await round(
    {
      idea,
      ...(look.answers ? { answers: look.answers } : {}),
      wish,
      facts: found ? { ...facts, found } : facts,
      ...(findings ? { found: findings } : {}),
      ...(sense ? { sense } : {}),
      concepts: [],
      critiques: [],
      refused,
    },
    ask,
  );
  return choose ? { ...session, chosen: strongest(session) } : session;
}

/** Builds a game from a sentence. Without a model it is what `generate` does. */
export async function buildSentence(
  input: z.input<typeof Request>,
  options: Options & {
    model?: Model;
    /** Asks the customer. Without it nobody is asked. */
    reply?: Reply;
    talk?: Talk;
    /**
     * The concepts of a build that was interrupted. The charts have moved on
     * since then, asking again would invent another game.
     */
    session?: Session;
    note?: (text: string) => void;
  } = {},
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
  let session = options.session;
  const ask = (agent: string, data: unknown) => talk.ask(agent, data);
  if (!session)
    try {
      const heard =
        options.talk ??
        // Whoever may not look outside reads nothing.
        (options.look
          ? await understand(asked.prompt, ask, dir, {
              get: options.look.get,
              reply: options.reply,
              note: options.note,
            })
          : undefined);
      session = await conceive(
        asked.prompt,
        ask,
        {
          ...(options.look ?? {
            get: () => Promise.reject(Error("switched off")),
          }),
          dir: join(skills, "studies"),
        },
        heard,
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
  const { concepts, wish, found, sense, chosen } = session;
  const order = ranked(session);
  const conceptOf = (n: number) => concepts.find((c) => c.n === n)!.concept;
  const spent = talk.cost;
  const build = (
    concept: Concept,
    extra: Pick<Options, "stage" | "core">,
    used: Used,
  ) =>
    generate(
      {
        ...asked,
        prompt: wish.said.join("\n").slice(0, 4000),
        budgetUsd: Math.max(
          0,
          asked.budgetUsd - spent.usd - spent.unconfirmedUsd - used.usd,
        ),
        maxTokens: Math.max(
          0,
          asked.maxTokens - spent.input - spent.output - used.tokens,
        ),
        maxHours: Math.max(
          0.01,
          asked.maxHours - (Date.now() - start) / 3_600_000,
        ),
      },
      {
        ...options,
        look: undefined,
        found,
        sense,
        specialists: true,
        concept,
        ...extra,
        ...(options.onCost
          ? { onCost: (cost: Costs) => options.onCost!(whole(used.on(cost))) }
          : {}),
      },
    );
  const made = await grow(
    // Another idea only gets its chance when the first one does not carry.
    [chosen!, ...order.filter((n) => n !== chosen)].slice(0, 2).map(conceptOf),
    build,
    {
      // Somebody who builds a core or around one said so themselves.
      whole: canSee() && !options.stage && !options.core,
      note: (text) => options.onStage?.(text),
    },
  );
  return {
    ...made,
    report: { ...made.report, cost: whole(made.report.cost) },
  };
}

/** What earlier parts of the same order took already. */
type Spent = Pick<
  Costs,
  "usd" | "unconfirmedUsd" | "inputTokens" | "outputTokens"
>;
type Used = { usd: number; tokens: number; on: <T extends Spent>(c: T) => T };
export const usedBy = (costs: Spent[]): Used => {
  const sum = (k: keyof Spent) => costs.reduce((n, c) => n + c[k], 0);
  return {
    usd: sum("usd") + sum("unconfirmedUsd"),
    tokens: sum("inputTokens") + sum("outputTokens"),
    on: (cost) => ({
      ...cost,
      usd: cost.usd + sum("usd"),
      unconfirmedUsd: cost.unconfirmedUsd + sum("unconfirmedUsd"),
      inputTokens: cost.inputTokens + sum("inputTokens"),
      outputTokens: cost.outputTokens + sum("outputTokens"),
    }),
  };
};
type Made = Awaited<ReturnType<typeof generate>>;
/**
 * First the core, until it passes the gate. Only then the rest is built around
 * it. When six rounds are not enough the core idea changes once. If the second
 * one does not carry either, its core comes back as a draft and says why: a big
 * game around something that is no fun helps nobody.
 */
export async function grow(
  concepts: Concept[],
  build: (
    concept: Concept,
    extra: Pick<Options, "stage" | "core">,
    used: Used,
  ) => Promise<Made>,
  o: {
    whole: boolean;
    note?: (text: string) => void;
    coreFrom?: typeof passCore;
  },
): Promise<Made> {
  if (!o.whole) return build(concepts[0], {}, usedBy([]));
  const costs: Spent[] = [];
  const add = (made: Made): Made => ({
    ...made,
    report: { ...made.report, cost: usedBy(costs).on(made.report.cost) },
  });
  let last: Made | undefined;
  for (const [i, concept] of concepts.entries()) {
    if (i) o.note?.("another core idea: " + concept.title);
    const core = await build(concept, { stage: "core" }, usedBy(costs));
    last = add(core);
    costs.push(core.report.cost);
    if (core.report.status !== "local-pass" || !core.report.gate?.open)
      continue;
    o.note?.("the core passed the gate, now the rest around it");
    const made = await build(
      concept,
      { core: (o.coreFrom ?? passCore)(core.dir) },
      usedBy(costs),
    );
    return add(made);
  }
  return {
    ...last!,
    report: {
      ...last!.report,
      ready: false,
      pending: [
        "Only the core was built: no idea passed the gate, see gate.md",
        ...last!.report.pending,
      ],
    },
  };
}
