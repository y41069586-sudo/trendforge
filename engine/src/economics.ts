import { readFileSync } from "node:fs";
import { z } from "zod";
import type { Prices } from "./forecast.ts";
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

/*
 * What is left of one month of a plan. Whole millionths of a euro all the way,
 * cost is rounded up and income down. It only calculates: who may spend what is
 * decided by the books in the database, and there is no second set of them here.
 */
const whole = z.int().nonnegative();
const Tariff = z.strictObject({
  id: z.string().regex(/^[a-z][a-z0-9-]+$/),
  version: z.int().positive(),
  from: z.iso.date(),
  /** What the customer pays. */
  price: z.int().positive(),
  /** Tax inside that price we hand on, in millionths. */
  salesTax: whole,
  feeShare: whole,
  feeFixed: whole,
  variable: whole,
  /** Tax on what we buy that nobody gives back. */
  purchaseTax: whole,
  credits: z.int().positive(),
  perCredit: z.int().positive(),
  /** What failures, repeats and unclear bills may cost us on top. */
  reserve: whole,
  firstBuild: z.int().positive(),
  /** What should be left. */
  keep: whole,
  usd: z.strictObject({ eurPer: z.int().positive(), buffer: whole }),
  assumed: z.array(z.string()).min(1),
});
export type Tariff = z.infer<typeof Tariff>;
export const tariffs = (): Tariff[] =>
  z
    .object({ tariffs: z.array(Tariff) })
    .parse(
      JSON.parse(
        readFileSync(
          new URL("../research/tariffs.json", import.meta.url),
          "utf8",
        ),
      ),
    ).tariffs;
const million = 1_000_000n;
const share = (n: number, ppm: number, up: boolean) =>
  Number((BigInt(n) * BigInt(ppm) + (up ? million - 1n : 0n)) / million);

/** spent: what the suppliers of the models took in this month, without tax, in
 * millionths of a euro. All of it, also for what the customer got back. */
export function month(t: Tariff, spent = t.credits * t.perCredit + t.reserve) {
  const income = Number(
    (BigInt(t.price) * million) / (million + BigInt(t.salesTax)),
  );
  const fees = share(t.price, t.feeShare, true) + t.feeFixed;
  const tax = share(spent, t.purchaseTax, true);
  const left = income - fees - t.variable - spent - tax;
  const free = BigInt(income - fees - t.variable - t.keep);
  return {
    income,
    fees,
    variable: t.variable,
    spent,
    tax,
    left,
    ok: left >= t.keep,
    /** The most the models may take, both pots together, so that enough is left. */
    most:
      free > 0n
        ? Number((free * million) / (million + BigInt(t.purchaseTax)))
        : 0,
  };
}
/** What a bill in millionths of a dollar costs in euros, with the buffer. */
export const inEuro = (microUsd: number, t: Tariff) => {
  const whole = million * million;
  const rate = BigInt(t.usd.eurPer) * BigInt(1_000_000 + t.usd.buffer);
  // Rounded once, or a millionth is added each time.
  return Number((BigInt(microUsd) * rate + whole - 1n) / whole);
};
/** The other way round: how many dollars a pot holds. */
export const inDollar = (microEur: number, t: Tariff) =>
  Number(
    (BigInt(microEur) * million * million) /
      (BigInt(t.usd.eurPer) * BigInt(1_000_000 + t.usd.buffer)),
  );

/**
 * How many turns of one long conversation a pot pays for. A calculation with a
 * shape that is assumed, no measurement: what a turn adds and answers has to come
 * from real bills (calls.jsonl) before anybody believes it.
 */
export function turns(
  microUsd: number,
  prices: Pick<Prices, "input" | "output" | "write" | "read">,
  shape: { start: number; adds: number; answers: number },
) {
  let left = microUsd - shape.start * prices.write;
  let n = 0;
  for (let before = shape.start; left > 0; before += shape.adds) {
    left -=
      before * prices.read +
      shape.adds * prices.write +
      shape.answers * prices.output;
    if (left >= 0) n++;
  }
  return n;
}

/**
 * Whether a first build fits its plan. Only real builds can say so: everything
 * that was spent, failures too, for each one that was accepted. Without enough of
 * them the answer is that nobody knows, and never yes.
 */
export function fits(
  t: Tariff,
  builds: { usd: number; accepted: boolean }[],
  least = 10,
) {
  const accepted = builds.filter((b) => b.accepted).length;
  const pot = t.firstBuild * t.perCredit;
  const all = builds.reduce((n, b) => n + Math.ceil(b.usd * 1e6), 0);
  if (builds.length < least)
    return { verdict: "unknown" as const, builds: builds.length, accepted };
  const each = accepted ? inEuro(Math.ceil(all / accepted), t) : undefined;
  return {
    verdict:
      each !== undefined && each <= pot
        ? ("fits" as const)
        : ("unsuitable" as const),
    builds: builds.length,
    accepted,
    each,
    pot,
  };
}
