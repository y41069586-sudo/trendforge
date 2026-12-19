import { z } from "zod";
type Call = {
  agent: string;
  model: string;
  usd: number;
  round: number;
  input: number;
  output: number;
  requestBytes?: number;
};
export function breakdown(calls: Call[]) {
  const first = calls.filter((c) => c.round === 0);
  const repairs = calls.filter((c) => c.round > 0);
  const totals = (group: Call[]) => ({
    requests: group.filter((c) => c.requestBytes !== undefined).length,
    tokens: group.reduce((n, c) => n + c.input + c.output, 0),
    usd: group.reduce((n, c) => n + c.usd, 0),
  });
  return {
    first: totals(first),
    repairs: totals(repairs),
    byAgent: Object.fromEntries(
      [...new Set(calls.map((c) => c.agent))].map((a) => [
        a,
        totals(calls.filter((c) => c.agent === a)),
      ]),
    ),
  };
}
// Target contribution margin after VAT and all variable costs. Inputs in EUR.
// A failed attempt still consumes money. Include failed spend when estimating
// the fully loaded cost per delivered game.
const fraction = z.number().min(0).max(1);
export function allowance(input: unknown) {
  const x = z
    .object({
      gross: z.number().positive(),
      vat: fraction,
      margin: fraction,
      fees: z.number().nonnegative(),
      infra: z.number().nonnegative(),
      costPerDelivery: z.number().positive(),
    })
    .strict()
    .parse(input);
  const net = x.gross / (1 + x.vat);
  const cents = Math.max(
    0,
    Math.floor((net * (1 - x.margin) - x.fees - x.infra) * 100 + 1e-8),
  );
  return {
    net,
    buildBudget: cents / 100,
    deliveries: Math.floor(cents / Math.ceil(x.costPerDelivery * 100 - 1e-8)),
  };
}
