import type { Contract } from "./spec.ts";

// Finite hypothesis space: each command admits one relation to the current
// holder and either transfers, clears or preserves that resource. No test
// identifiers or specific players are embedded in emitted code.
const guards = ["free", "owner", "other"] as const;
const effects = ["take", "clear", "keep"] as const;
const choices = guards.flatMap((guard) =>
  effects.map((effect) => ({ guard, effect })),
);
type Choice = (typeof choices)[number];
export function synthesize(task: Contract) {
  if (task.strategy !== "ownership") return;
  const methods = [...new Set(task.checks.map((c) => c.method))];
  if (
    methods.length > 4 ||
    methods.some((m) => m === "Start" || m === "Init" || m.length > 64)
  )
    return;
  const steps = task.checks.map((c) => {
    const [key, actor] = c.args;
    if (
      c.args.length !== 2 ||
      typeof key !== "string" ||
      typeof actor !== "number" ||
      !Number.isSafeInteger(actor) ||
      typeof c.expected !== "boolean"
    )
      throw Error("Invalid ownership contract");
    return {
      key,
      actor,
      method: methods.indexOf(c.method),
      expected: c.expected,
    };
  });
  let solution: Choice[] | undefined;
  for (let code = 0; code < choices.length ** methods.length; code++) {
    const rules = methods.map(
      (_, i) =>
        choices[Math.floor(code / choices.length ** i) % choices.length],
    );
    const owners = new Map<string, number>();
    const matches = steps.every(({ key, actor, method, expected }) => {
      const owner = owners.get(key);
      const relation =
        owner === undefined ? "free" : owner === actor ? "owner" : "other";
      const rule = rules[method];
      if (rule.guard !== relation) return !expected;
      if (!expected) return false;
      if (rule.effect === "clear") owners.delete(key);
      if (rule.effect === "take") owners.set(key, actor);
      return true;
    });
    if (!matches) continue;
    // Only synthesize if all observable state transitions are determined.
    // Clearing an empty slot and re-taking one's own slot are no-ops.
    const normalized = rules.map(
      ({ guard, effect }): Choice => ({
        guard,
        effect:
          (guard === "free" && effect === "clear") ||
          (guard === "owner" && effect === "take")
            ? "keep"
            : effect,
      }),
    );
    if (solution && JSON.stringify(solution) !== JSON.stringify(normalized))
      return;
    solution = normalized;
  }
  if (!solution) return;
  const functions = solution.map(({ guard, effect }, i) => {
    const condition = {
      free: "owners[key] == nil",
      owner: "owners[key] == actor",
      other: "owners[key] ~= nil and owners[key] ~= actor",
    }[guard];
    const update = {
      keep: "",
      take: "\n\t\towners[key] = actor",
      clear: "\n\t\towners[key] = nil",
    }[effect];
    const param = guard === "free" && effect === "keep" ? "_actor" : "actor";
    return `\t["${methods[i]}"] = function(key: string, ${param}: number): boolean
		if not (${condition}) then
			return false
		end${update}
		return true
	end,`;
  });
  return {
    source:
      "--!strict\nlocal owners: { [string]: number } = {}\nreturn {\n" +
      functions.join("\n") +
      "\n}\n",
  };
}
