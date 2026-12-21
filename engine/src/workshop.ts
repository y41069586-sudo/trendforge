import { cargoRule } from "./formula.ts";
import { synthesizeLedger } from "./ledger.ts";
import { Contract } from "./spec.ts";

const materials = new Map([
  ["metall", "metal"],
  ["metal", "metal"],
  ["kabeln", "wire"],
  ["wire", "wire"],
  ["glas", "glass"],
  ["glass", "glass"],
  ["holz", "wood"],
  ["wood", "wood"],
  ["stoff", "cloth"],
  ["cloth", "cloth"],
  ["kunststoff", "plastic"],
  ["plastic", "plastic"],
]);

export function productionMatch(text: string) {
  return /^(?:verdiene|earn) (\d{1,2}) (?:münzen mit|coins with) (\p{L}+) (?:aus|from) (\p{L}+) (?:und|and) (\p{L}+);\s*(?:preise|prices) (\d{1,2},\s*\d{1,2},\s*\d{1,2});\s*upgrade (\d{1,2})$/u.exec(
    text,
  );
}

export function productionPlan(match: RegExpExecArray) {
  const [, goal, good, a, b, prices, upgrade] = match;
  const inputs = [a, b].map((m) => {
    const material = materials.get(m);
    if (!material) throw Error("Unsupported production input: " + m);
    return material;
  });
  return {
    goal: Number(goal),
    good,
    materials: inputs,
    rewards: prices.split(",").map(Number),
    upgradeCost: Number(upgrade),
  };
}

export function productionRules(
  inputs: unknown[],
  rewards: number[],
  cost: number,
  goal: number,
  timed = false,
) {
  if (inputs.length !== 2 || inputs[0] === inputs[1])
    throw Error("Production requires two distinct inputs");
  if (
    rewards.length !== 3 ||
    rewards.some(
      (n, i) =>
        !Number.isInteger(n) ||
        n < 1 ||
        n > 60 ||
        (i > 0 && n <= rewards[i - 1]),
    )
  )
    throw Error("Supply three increasing sale prices from 1 to 60");
  // Buying after the first full batch must be possible before the run ends.
  if (
    !Number.isInteger(cost) ||
    cost < 1 ||
    cost > rewards[2] ||
    rewards[2] >= goal
  )
    throw Error("Require 1 <= upgrade cost <= full batch price < goal");
  const sale = cargoRule(rewards);
  const full = rewards[2];
  const task = Contract.parse({
    name: "TradeAccount",
    strategy: "ledger",
    purpose:
      "Credit sales to a shared session account and double future revenue after one upgrade",
    checks: [
      ["invest", cost, -1],
      ["sell", full, full],
      ["invest", cost, full - cost],
      ["sell", full, 3 * full - cost],
      ["invest", cost, -1],
      ["sell", 1, 3 * full - cost + 2],
    ].map(([method, n, expected]) => ({
      kind: "call",
      method,
      args: ["team", n],
      expected,
    })),
  });
  const ledger = synthesizeLedger(task)!;
  // A factory avoids both retained upgrade flags and unbounded per-round keys.
  if (timed) {
    const body = ledger.source
      .replace(/^--!strict\n/, "")
      .trimEnd()
      .split("\n")
      .map((line) => "\t" + line)
      .join("\n");
    ledger.source = `--!strict
local function fresh()
${body}
end
local account = fresh()
return {sell = account.sell, invest = account.invest, fresh = fresh}
`;
  }
  return [sale, { task, ...ledger }] as const;
}
