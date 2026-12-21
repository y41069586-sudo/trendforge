import { Contract } from "./spec.ts";

type Term = { code: string; values: number[] };
const operators = ["+", "-", "*", "min", "max"] as const;
const limit = 120000;
const bound = 1000000;

// Enumerate by expression size. Equal vectors are interchangeable only because
// the contract covers every integer tuple in the declared input rectangle.
export function synthesizeFormula(raw: Contract) {
  const task = Contract.parse(raw);
  if (task.strategy !== "formula") return;
  const rows = task.checks;
  const { method, args } = rows[0];
  const arity = args.length;
  const integer = (n: unknown): n is number =>
    typeof n === "number" && Number.isSafeInteger(n) && Math.abs(n) <= bound;
  if (
    arity < 1 ||
    arity > 2 ||
    method === "Start" ||
    method === "Init" ||
    method.length > 64 ||
    rows.some(
      (r) =>
        r.method !== method ||
        r.args.length !== arity ||
        !r.args.every(integer) ||
        !integer(r.expected),
    )
  )
    throw Error(
      "Formula requires one pure method over one or two bounded integer inputs",
    );
  const vars = ["x", "y"].slice(0, arity);
  const domains = vars.map((v, i) => {
    const values = rows.map((r) => Number(r.args[i]));
    return { v, lo: Math.min(...values), hi: Math.max(...values), values };
  });
  if (
    domains.some((d) => d.lo === d.hi) ||
    domains.reduce((n, d) => n * (d.hi - d.lo + 1), 1) !== rows.length ||
    new Set(rows.map((r) => r.args.join(","))).size !== rows.length
  )
    throw Error("Formula checks must cover each integer tuple exactly once");
  const seen = new Set<string>();
  const layers: Term[][] = [[]];
  const constraints = new Set([0]);
  const counterexamples: {
    candidate: string;
    input: unknown[];
    expected: unknown;
    actual: number;
  }[] = [];
  let tried = 0;
  function consider(term: Term, depth: number) {
    const key = term.values.join(",");
    if (seen.has(key) || !term.values.every(integer)) return;
    seen.add(key);
    layers[depth].push(term);
    for (const i of constraints)
      if (term.values[i] !== rows[i].expected) return;
    const miss = rows.findIndex((r, i) => term.values[i] !== r.expected);
    if (miss >= 0) {
      constraints.add(miss);
      counterexamples.push({
        candidate: term.code,
        input: rows[miss].args,
        expected: rows[miss].expected,
        actual: term.values[miss],
      });
      return;
    }
    const guard = domains
      .map(
        ({ v, lo, hi }) => `${v} % 1 == 0 and ${v} >= ${lo} and ${v} <= ${hi}`,
      )
      .join(" and ");
    const source = `--!strict
return {
	["${method}"] = function(${vars.map((v) => v + ": number").join(", ")}): number
		assert(${guard}, "input outside checked domain")
		return ${term.code}
	end,
}
`;
    return {
      source,
      proof: {
        expression: term.code,
        operations: depth,
        checked: rows.length,
        candidates: seen.size,
        counterexamples,
      },
    };
  }
  for (const term of [
    ...domains.map((d) => ({ code: d.v, values: d.values })),
    ...Array.from({ length: 11 }, (_, i) => ({
      code: String(i),
      values: rows.map(() => i),
    })),
  ]) {
    const solved = consider(term, 0);
    if (solved) return solved;
  }
  for (let depth = 1; depth <= 4; depth++) {
    layers.push([]);
    for (let size = 0; size < depth; size++) {
      for (const a of layers[size])
        for (const b of layers[depth - size - 1])
          for (const op of operators) {
            if (
              op !== "-" &&
              (size > depth - size - 1 ||
                (size === depth - size - 1 && a.code > b.code))
            )
              continue;
            if (++tried > limit) return;
            const values = a.values.map((x, i) => {
              const y = b.values[i];
              switch (op) {
                case "+":
                  return x + y;
                case "-":
                  return x - y;
                case "*":
                  return x * y;
                case "min":
                  return Math.min(x, y);
                case "max":
                  return Math.max(x, y);
              }
            });
            const code =
              op.length === 1
                ? `(${a.code} ${op} ${b.code})`
                : `math.${op}(${a.code}, ${b.code})`;
            const solved = consider({ code, values }, depth);
            if (solved) return solved;
          }
    }
  }
}

export function cargoRule(rewards: number[]) {
  const task = Contract.parse({
    name: "CargoValue",
    purpose: "Score a validated team batch before unloading",
    strategy: "formula",
    checks: rewards.map((expected, i) => ({
      kind: "call",
      method: "value",
      args: [i + 1],
      expected,
    })),
  });
  const solved = synthesizeFormula(task);
  if (!solved) throw Error("No scoring formula found within synthesis limits");
  return { task, ...solved };
}
