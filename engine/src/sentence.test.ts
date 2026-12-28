import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import type { Concept } from "./concept.ts";
import type { Core } from "./core.ts";
import { grow, strongest } from "./sentence.ts";
import { load, type Session } from "./session.ts";

const stored = load(
  fileURLToPath(new URL("../concepts/wurf", import.meta.url)),
);
const points = (verdict: "strong" | "ok" | "weak") =>
  [1, 2, 3].map(() => ({ point: "fun", verdict, because: "Said by a critic" }));
const judged = (by: Record<number, "strong" | "ok" | "weak">): Session =>
  ({
    ...stored,
    concepts: stored.concepts.slice(0, 3).map((c, i) => ({ ...c, n: i + 1 })),
    critiques: [
      {
        points: Object.fromEntries(
          Object.entries(by).map(([n, v]) => [n, points(v)]),
        ),
        because: "",
        replaced: true,
      },
    ],
  }) as unknown as Session;

test("one sentence is enough: the concept the critic liked most is built", () => {
  assert.equal(strongest(judged({ 1: "ok", 2: "strong", 3: "weak" })), 2);
  // An unjudged replacement beats weak ones and loses to a strong one.
  assert.equal(strongest(judged({ 1: "weak", 2: "weak" })), 3);
  assert.equal(strongest(judged({ 1: "strong", 2: "weak" })), 1);
});

/** Builds nothing, remembers what was asked for. gates: open or shut, in order. */
function yard(gates: boolean[]) {
  const asked: string[] = [];
  const left: number[] = [];
  const build: Parameters<typeof grow>[1] = async (concept, extra, used) => {
    const core = extra.stage === "core";
    asked.push(
      `${concept.title}: ${core ? "core" : extra.core ? "rest" : "all at once"}`,
    );
    left.push(used.tokens);
    return {
      dir: concept.title,
      report: {
        status: "local-pass",
        ready: true,
        pending: [],
        ...(core ? { gate: { open: gates.shift()!, rounds: 1 } } : {}),
        cost: {
          usd: 0,
          unconfirmedUsd: 0,
          inputTokens: 100,
          outputTokens: 10,
        },
      },
    } as unknown as Awaited<ReturnType<typeof build>>;
  };
  return { asked, left, build };
}
const two = ["Lamp", "Well"].map((title) => ({ title }) as Concept);
const coreFrom = (() => ({})) as unknown as () => Core;

test("the rest is only built around a core that passed the gate", async () => {
  const good = yard([true]);
  const made = await grow(two, good.build, { whole: true, coreFrom });
  assert.deepEqual(good.asked, ["Lamp: core", "Lamp: rest"]);
  assert.equal(made.report.ready, true);
  // One order, one bill: the second part knows what the first one took.
  assert.deepEqual(good.left, [0, 110]);
  assert.equal(made.report.cost.inputTokens, 200);

  const second = yard([false, true]);
  await grow(two, second.build, { whole: true, coreFrom });
  assert.deepEqual(second.asked, ["Lamp: core", "Well: core", "Well: rest"]);
});
test("when no idea carries, the customer gets a draft that says so", async () => {
  const bad = yard([false, false]);
  const made = await grow(two, bad.build, { whole: true, coreFrom });
  assert.deepEqual(bad.asked, ["Lamp: core", "Well: core"]);
  assert.equal(made.report.ready, false);
  assert.match(made.report.pending[0], /no idea passed the gate/);
  assert.equal(made.report.cost.inputTokens, 200);
  // Without pictures nobody can stand at the gate, then it is built in one go.
  const dark = yard([]);
  await grow(two, dark.build, { whole: false });
  assert.deepEqual(dark.asked, ["Lamp: all at once"]);
});
