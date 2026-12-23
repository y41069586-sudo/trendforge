import { appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { converse } from "./agents.ts";
import { Rejected, type Model } from "./llm.ts";
import { workspace } from "./tools.ts";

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
  },
) {
  const end = Date.now() + o.minutes * 60_000;
  const cost = { usd: 0, input: 0, output: 0, calls: 0, unconfirmedUsd: 0 };
  let unsure = 0;
  const execute = workspace(o.dir, o.skills);
  const signal = () => AbortSignal.timeout(Math.max(1, end - Date.now()));
  const note = (event: Record<string, unknown>) => {
    appendFileSync(join(o.dir, "calls.jsonl"), JSON.stringify(event) + "\n");
    writeFileSync(join(o.dir, "cost.json"), JSON.stringify(cost, null, 2));
  };
  async function ask(agent: string, data: unknown): Promise<unknown> {
    o.onAsk?.(agent);
    return converse(
      agent,
      data,
      model,
      (tool, input) => execute(tool, input),
      async (text, attempt) => {
        const most = model.reserve(text);
        const used = cost.input + cost.output + unsure;
        if (
          !(most.usd >= 0) ||
          !(most.tokens >= 0) ||
          cost.usd + cost.unconfirmedUsd + most.usd > o.budgetUsd ||
          used + most.tokens > o.maxTokens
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
          answer = await model.complete(text, signal());
        } catch (error) {
          if (error instanceof Rejected) throw error;
          throw lose("usage unknown");
        }
        const { input, output, usd } = answer;
        if (!(input >= 0 && output >= 0 && usd >= 0)) throw lose("bad usage");
        cost.usd += usd;
        cost.input += input;
        cost.output += output;
        cost.calls++;
        note({
          ...event,
          ms: Date.now() - then,
          input,
          output,
          usd,
          result: answer.stop ?? "received",
        });
        if (usd > most.usd || input + output > most.tokens)
          throw Error("Usage exceeded reservation");
        return answer;
      },
      signal,
    );
  }
  return { ask, cost };
}
