import {
  appendFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { converse } from "./agents.ts";
import { Rejected, type Completion, type Model } from "./llm.ts";
import { workspace } from "./tools.ts";

export type Bill = {
  usd: number;
  input: number;
  output: number;
  calls: number;
  unconfirmedUsd: number;
  /** Read again from the store of the service, part of input. */
  cached: number;
  /** Who it went to. Only what is measured can be made cheaper without loss. */
  by: Record<string, Share>;
};
export type Share = {
  usd: number;
  input: number;
  output: number;
  cached: number;
  calls: number;
  ms: number;
};
/** What part of the work a role belongs to, in the order things happen. */
const phases = {
  understand: /^(?:listener|producer|researcher)$/,
  invent:
    /^(?:muse|skeptic|creative-director|one-head|thinker|journey-designer|inventor)$/,
  build: /^(?:developer|sculptor|artist|animator|sounder|stylist)$/,
  judge:
    /^(?:reviewer|stranger|part-critic|walker|advocate|specialist|judge|critic)$/,
  learn: /^learner$/,
};
/** The bill by phase and by role, the most expensive first. */
export function spent(bill: Bill) {
  const all = Object.entries(bill.by).sort(([, a], [, b]) => b.usd - a.usd);
  const phase = (name: string) =>
    Object.entries(phases).find(([, r]) => r.test(name))?.[0] ?? "other";
  const sum: Record<string, { usd: number; calls: number; share: number }> = {};
  for (const [name, s] of all) {
    const p = (sum[phase(name)] ??= { usd: 0, calls: 0, share: 0 });
    p.usd += s.usd;
    p.calls += s.calls;
  }
  for (const p of Object.values(sum))
    p.share = bill.usd > 0 ? Math.round((100 * p.usd) / bill.usd) : 0;
  return { phases: sum, roles: Object.fromEntries(all) };
}
/** cached: how much of it the service still had, it is not new work. */
type Known = { bytes: number; tokens: number; cached?: number };
/**
 * Asks a model outside of a build with the same limits: nothing is sent that
 * could cost more than what is left, and an unknown bill stops everything.
 */
export function meter(
  model: Model,
  o: {
    dir: string;
    skills: string;
    budgetUsd: number;
    maxTokens: number;
    minutes: number;
    onAsk?: (agent: string) => void;
    /** Told after every bill what it all cost so far. */
    onCost?: (cost: Bill) => void;
    /** Goes on counting where an interrupted run of the same order stopped. */
    resume?: boolean;
  },
) {
  const end = Date.now() + o.minutes * 60_000;
  const book = join(o.dir, "cost.json");
  const cost: Bill = {
    usd: 0,
    input: 0,
    output: 0,
    calls: 0,
    unconfirmedUsd: 0,
    cached: 0,
    by: {},
    ...(o.resume && existsSync(book)
      ? JSON.parse(readFileSync(book, "utf8"))
      : {}),
  };
  /**
   * A long conversation is sent again with every turn. What the service still
   * has of it costs a twentieth, so only what is new counts as work. The money
   * is counted in full in any case.
   */
  const worked = () => cost.input - cost.cached + cost.output + unsure;
  let unsure = 0;
  /** Requests that are on their way. Several may be, and all of them cost. */
  const flying = { usd: 0, tokens: 0 };
  const execute = workspace(o.dir, o.skills);
  const signal = () => AbortSignal.timeout(Math.max(1, end - Date.now()));
  const note = (event: Record<string, unknown>) => {
    appendFileSync(join(o.dir, "calls.jsonl"), JSON.stringify(event) + "\n");
    writeFileSync(book, JSON.stringify(cost, null, 2));
    o.onCost?.(cost);
  };
  /** Sends one request. known: what this conversation was billed for the last time. */
  async function send(
    agent: string,
    text: string,
    attempt = 0,
    known?: Known,
  ): Promise<Completion> {
    const most = model.reserve(text, known);
    if (
      !(most.usd >= 0) ||
      !(most.tokens >= 0) ||
      cost.usd + cost.unconfirmedUsd + flying.usd + most.usd > o.budgetUsd ||
      worked() + flying.tokens + most.tokens - (known?.cached ?? 0) >
        o.maxTokens
    )
      throw Error("Cost or token budget exhausted");
    const then = Date.now();
    const event = { agent, model: model.name, attempt };
    const lose = (result: string) => {
      unsure += most.tokens;
      cost.unconfirmedUsd += most.usd;
      note({ ...event, ms: Date.now() - then, result });
      return Error("No confirmed model usage. Stopped to protect budget.");
    };
    let answer;
    try {
      flying.usd += most.usd;
      flying.tokens += most.tokens;
      answer = await model.complete(text, signal());
    } catch (error) {
      if (error instanceof Rejected) throw error;
      throw lose("usage unknown");
    } finally {
      flying.usd -= most.usd;
      flying.tokens -= most.tokens;
    }
    const { input, output, usd } = answer;
    if (!(input >= 0 && output >= 0 && usd >= 0)) throw lose("bad usage");
    cost.usd += usd;
    cost.input += input;
    cost.output += output;
    cost.cached += answer.cacheRead ?? 0;
    cost.calls++;
    const mine = (cost.by[agent] ??= {
      usd: 0,
      input: 0,
      output: 0,
      cached: 0,
      calls: 0,
      ms: 0,
    });
    mine.usd += usd;
    mine.input += input;
    mine.output += output;
    mine.cached += answer.cacheRead ?? 0;
    mine.calls++;
    mine.ms += Date.now() - then;
    note({
      ...event,
      ...(answer.model ? { model: answer.model } : {}),
      ms: Date.now() - then,
      input,
      output,
      usd,
      result: answer.stop ?? "received",
    });
    if (usd > most.usd || input + output > most.tokens)
      throw Error("Usage exceeded reservation");
    return answer;
  }
  async function ask(agent: string, data: unknown): Promise<unknown> {
    o.onAsk?.(agent);
    return converse(
      agent,
      data,
      model,
      (tool, input) => execute(tool, input),
      (text, attempt) => send(agent, text, attempt),
      signal,
    );
  }
  /** Share of the money, the tokens or the time that is left, whichever is less. */
  const left = () =>
    Math.max(
      0,
      Math.min(
        o.budgetUsd > 0
          ? 1 - (cost.usd + cost.unconfirmedUsd) / o.budgetUsd
          : 1,
        1 - worked() / o.maxTokens,
        (end - Date.now()) / (o.minutes * 60_000),
      ),
    );
  return { ask, send, left, signal, cost };
}
