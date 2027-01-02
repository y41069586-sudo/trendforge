import { z } from "zod";
import type { Intent } from "./intent.ts";
import { direction, type Assignment } from "./direction.ts";
import { tools } from "./tools.ts";

const rate = z.coerce.number().positive();
// USD per million. Both billing and previews read this one rate card.
export function rates(env: NodeJS.ProcessEnv = process.env) {
  const input = rate.parse(env.RISEBRICK_INPUT_USD);
  const output = rate.parse(env.RISEBRICK_OUTPUT_USD);
  const cache = env.RISEBRICK_CACHE === "1";
  const write = cache ? rate.parse(env.RISEBRICK_CACHE_WRITE_USD) : input;
  const read = cache ? rate.parse(env.RISEBRICK_CACHE_READ_USD) : input;
  // Kept for an hour instead of five minutes. Dearer to write, so it only pays
  // when the bill shows how much the pauses cost (spent in meter.ts).
  const hour = cache && env.RISEBRICK_CACHE_TTL === "1h";
  return {
    input,
    output,
    write,
    read,
    cache,
    hour,
    ...(hour
      ? { writeHour: rate.parse(env.RISEBRICK_CACHE_WRITE_HOUR_USD) }
      : {}),
  } as Prices;
}
export type Prices = {
  input: number;
  output: number;
  write: number;
  read: number;
  cache: boolean;
  hour?: boolean;
  writeHour?: number;
  /** Some models cost more for the whole request once the prompt is long. */
  long?: {
    over: number;
    input: number;
    output: number;
    write: number;
    read: number;
  };
};
export function specialists(prompt: string, plan: Intent) {
  return direction(prompt, plan).filter((e) => e.mode === "specialist");
}

type Limits = {
  budgetUsd: number;
  maxTokens: number;
  repairs: number;
  maxHours: number;
};
type Route =
  | "local-route"
  | "local-world"
  | "local-delivery"
  | "example"
  | "skill-replay"
  | "test-model"
  | "model";
type Pricing = Prices;
export const maxOutput = 8192;

export function forecast(
  req: Limits,
  route: Route,
  plan: Intent,
  assignments: Assignment[],
  model: string | undefined,
  prices: Pricing | undefined,
  memoryHits: number,
  bytes: number,
) {
  const paid = route === "model";
  const fixture = route === "test-model";
  const routing = (paid || fixture ? assignments : []).map(
    ({ agent, owner, mode, reason }) => ({ agent, owner, mode, reason }),
  );
  const roles = routing
    .filter((r) => r.mode === "specialist")
    .map((r) => r.agent);
  const primary = [
    "designer",
    "architect",
    "level-builder",
    "programmer",
    "asset-curator",
  ];
  const perInput = prices
    ? Math.max(prices.input, prices.write, prices.read)
    : null;
  const toolSchema = Math.ceil(Buffer.byteLength(JSON.stringify(tools)) / 3);
  const context =
    toolSchema + Math.ceil(bytes / 3) + Math.min(memoryHits, 2) * 100;
  const extra = Math.min(8, plan.mechanics.filter((m) => m.custom).length);
  const usd = (input: number, output: number) =>
    !paid
      ? 0
      : prices && perInput !== null
        ? Math.ceil(input * perInput + output * prices.output) / 1e6
        : null;
  // Planning scenarios only. Provider usage and the adapter's reservation are
  // authoritative. A skill match alone cannot discount a paid generation.
  function scenario(followUps: boolean, repairs: number) {
    const work: {
      role: string;
      requests: number;
      input: number;
      output: number;
    }[] = [];
    function add(
      role: string,
      count: number,
      body: number,
      output: number,
      toolsUsed: boolean,
    ) {
      if (!count) return;
      const turns = 1 + Number(followUps && toolsUsed);
      work.push({
        role,
        requests: count * turns,
        input: count * (turns * (context + body) + (turns - 1) * 1500),
        output: count * (output + (turns - 1) * 250),
      });
    }
    if (paid || fixture) {
      for (const role of roles) add(role, 1, 700, 300, false);
      for (const role of primary)
        add(
          role,
          1,
          2000 + plan.mechanics.length * 150,
          role === "programmer" ? 3000 : 1000,
          true,
        );
      if (!fixture) {
        add("mechanic", followUps ? extra : 0, 1500, 1200, true);
        add("repair", repairs, 6000, 2000, true);
      }
    }
    if (fixture)
      for (const item of work) {
        item.requests = primary.includes(item.role) ? 2 : 1;
        item.input = 40 * item.requests;
        item.output = 20 * item.requests;
      }
    // Primary requests include their short local checklists on each turn.
    if (paid)
      for (const item of work) {
        const tasks = assignments.filter(
          (a) => a.owner === item.role && a.mode === "local",
        );
        if (tasks.length)
          item.input +=
            item.requests *
            Math.ceil(
              Buffer.byteLength(JSON.stringify(tasks.map((a) => a.task))) / 3,
            );
      }
    const total = (key: "requests" | "input" | "output") =>
      work.reduce((sum, w) => sum + w[key], 0);
    const input = total("input"),
      output = total("output"),
      cost = usd(input, output);
    return {
      requests: total("requests"),
      input,
      output,
      tokens: input + output,
      usd: cost,
      estimatedSpendFits:
        input + output > req.maxTokens || (paid && req.budgetUsd === 0)
          ? false
          : cost === null
            ? null
            : cost <= req.budgetUsd,
      work,
    };
  }
  const first = scenario(false, 0),
    expanded = scenario(true, req.repairs);
  const floorUsd = usd(4096, maxOutput);
  const headroom = paid
    ? {
        minimumTokens: 4096 + maxOutput,
        minimumUsd: floorUsd,
        impossible:
          req.maxTokens < 4096 + maxOutput ||
          req.budgetUsd === 0 ||
          (floorUsd !== null && req.budgetUsd < floorUsd),
      }
    : null;
  return {
    basis: paid
      ? "uncalibrated-scenarios"
      : fixture
        ? "synthetic-fixture"
        : "local",
    route,
    routing,
    model: paid ? (model ?? null) : fixture ? "offline-fixture" : null,
    ratesUsdPerMillion: paid ? (prices ?? null) : null,
    memoryHits,
    limits: {
      budgetUsd: req.budgetUsd,
      maxTokens: req.maxTokens,
      maxHours: req.maxHours,
      repairs: req.repairs,
    },
    first,
    expanded,
    headroom,
    ...(paid
      ? {
          assumptions: {
            tokens:
              "Approximate input from byte length plus role allowances. No cache discount.",
            expanded:
              "One tool follow-up per main role, new mechanic and repair. Real builds may exceed either scenario.",
            possibleMechanics: extra,
            pricing: prices ? "configured" : "missing or invalid rates",
            reservation:
              "Per-call headroom is required separately for the serialized request, input buffer and maximum output.",
          },
        }
      : {}),
    grantsApproval: false,
  };
}
