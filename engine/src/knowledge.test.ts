import { test } from "node:test";
import assert from "node:assert/strict";
import { knowledge, corpus } from "./knowledge.ts";
test("multilingual heuristics retrieve relevant topics", () => {
  for (const [q, topic] of [
    ["Flugzeug", "physics"],
    ["Krankenhaus", "composition"],
    ["sprint", "movement"],
    ["Koop", "network"],
  ])
    assert.equal(knowledge(q)[0]?.topic, topic);
});
test("corpus rejects customer fields and never mixes one family across splits", () => {
  const record = {
    origin: "owner-original",
    reviewed: true,
    rights: true,
    family: "flight",
    systems: ["vehicle/aircraft"],
    scores: [90],
  };
  assert.throws(() => corpus([{ ...record, email: "x" }]));
  assert.throws(() => corpus([{ ...record, reviewed: false }]));
  const { train, holdout } = corpus([record, { ...record, scores: [77] }]);
  assert.ok(train.length === 2 || holdout.length === 2);
});
