import { Contract } from "./spec.ts";

// One balance and one permanent unlock per server-selected account. No
// examples, prices or player identifiers are copied into generated code.
const effects = [
  "earn",
  "boost",
  "spend",
  "unlock",
  "gatedSpend",
  "gatedEarn",
] as const;
type Effect = (typeof effects)[number];
const max = 1_000_000;
function delta(effect: Effect, amount: number, active: boolean) {
  switch (effect) {
    case "earn":
      return amount;
    case "boost":
      return active ? 2 * amount : amount;
    case "spend":
      return -amount;
    case "unlock":
      return active ? undefined : -amount;
    case "gatedSpend":
      return active ? -amount : undefined;
    case "gatedEarn":
      return active ? amount : undefined;
  }
}

// Compare two surviving programs from an empty account. While the outputs
// agree the balances must be identical, but the unlock flags can differ.
function witness(names: string[], left: Effect[], right: Effect[]) {
  const queue = [{ balance: 0, a: false, b: false, path: [] as string[] }];
  const seen = new Set<string>();
  for (const { balance, a, b, path } of queue) {
    const state = [balance, a, b].join("/");
    if (seen.has(state) || path.length >= 3) continue;
    seen.add(state);
    for (const [i, name] of names.entries()) {
      for (const amount of [1, 2]) {
        const outcome = (rule: Effect, active: boolean) => {
          const change = delta(rule, amount, active);
          return change === undefined ? -1 : Math.max(-1, balance + change);
        };
        const x = outcome(left[i], a),
          y = outcome(right[i], b);
        const steps = [...path, name + "(" + amount + ")"];
        if (x !== y)
          return (
            "Fresh account: " +
            steps.join(" -> ") +
            " returns " +
            x +
            " or " +
            y +
            "."
          );
        if (x >= 0)
          queue.push({
            balance: x,
            a: a || left[i] === "unlock",
            b: b || right[i] === "unlock",
            path: steps,
          });
      }
    }
  }
  return "Show its result before and after purchase.";
}

function emit(method: string, effect: Effect) {
  const change = {
    earn: "amount",
    boost: "if unlocked[key] then 2 * amount else amount",
    spend: "-amount",
    unlock: "-amount",
    gatedSpend: "-amount",
    gatedEarn: "amount",
  }[effect];
  const guard =
    effect === "unlock"
      ? " or unlocked[key]"
      : effect.startsWith("gated")
        ? " or not unlocked[key]"
        : "";
  const activate = effect === "unlock" ? "\n\t\tunlocked[key] = true" : "";
  return `	["${method}"] = function(key: string, amount: number): number
		if type(key) ~= "string" or #key == 0 or #key > 128 or type(amount) ~= "number" or amount % 1 ~= 0 or amount < 1 or amount > ${max}${guard} then
			return -1
		end
		local change = ${change}
		local nextBalance = (balances[key] or 0) + change
		if nextBalance < 0 or nextBalance > ${max} then
			return -1
		end
		balances[key] = nextBalance${activate}
		return nextBalance
	end,`;
}

export function synthesizeLedger(raw: Contract) {
  const task = Contract.parse(raw);
  if (task.strategy !== "ledger") return;
  const methods = [...new Set(task.checks.map((c) => c.method))];
  if (
    methods.length < 2 ||
    methods.length > 4 ||
    methods.some((m) => m === "Start" || m === "Init" || m.length > 64)
  )
    throw Error("Ledger needs 2–4 non-lifecycle commands");
  const steps = task.checks.map(({ method, args, expected }) => {
    const [key, amount] = args;
    if (
      args.length !== 2 ||
      typeof key !== "string" ||
      !key ||
      Buffer.byteLength(key) > 128 ||
      typeof amount !== "number" ||
      !Number.isInteger(amount) ||
      amount < 1 ||
      amount > max ||
      typeof expected !== "number" ||
      !Number.isInteger(expected) ||
      expected < -1 ||
      expected > max
    )
      throw Error(
        "Expected ledger (account, positive integer) returning balance or -1",
      );
    return { id: methods.indexOf(method), key, amount, expected };
  });
  let solution: Effect[] | undefined;
  let candidates = 0;
  for (let code = 0; code < effects.length ** methods.length; code++) {
    const rules = methods.map(
      (_, i) =>
        effects[Math.floor(code / effects.length ** i) % effects.length],
    );
    if (rules.filter((r) => r === "unlock").length !== 1) continue;
    candidates++;
    const balances = new Map<string, number>(),
      active = new Set<string>();
    const accepted = new Set<number>();
    const fits = steps.every(({ id, key, amount, expected }) => {
      const effect = rules[id];
      const change = delta(effect, amount, active.has(key));
      const next = (balances.get(key) ?? 0) + (change ?? 0);
      if (change === undefined || next < 0 || next > max)
        return expected === -1;
      if (next !== expected) return false;
      balances.set(key, next);
      if (effect === "unlock") active.add(key);
      accepted.add(id);
      return true;
    });
    if (!fits) continue;
    if (accepted.size !== methods.length)
      throw Error("Ledger requires a success for each command");
    if (solution) {
      const i = rules.findIndex((r, i) => r !== solution![i]);
      throw Error(
        `Ambiguous ledger command ${methods[i]} (${solution[i]} or ${rules[i]}). ${witness(methods, solution, rules)}`,
      );
    }
    solution = rules;
  }
  if (!solution) throw Error("No ledger matches the ordered checks");
  if (!steps.some((s) => s.expected === -1))
    throw Error("Ledger requires a denied action");
  const rules = solution;
  const source = `--!strict
local balances: { [string]: number } = {}
local unlocked: { [string]: boolean } = {}
return {
${methods.map((m, i) => emit(m, rules[i])).join("\n")}
}
`;
  return {
    source,
    proof: {
      candidates,
      checked: steps.length,
      denied: steps.filter((s) => s.expected === -1).length,
      rules: Object.fromEntries(methods.map((m, i) => [m, rules[i]])),
    },
  };
}
