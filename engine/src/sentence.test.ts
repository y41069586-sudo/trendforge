import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { strongest } from "./sentence.ts";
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
