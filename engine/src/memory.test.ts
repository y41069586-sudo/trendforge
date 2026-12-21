import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { intent } from "./intent.ts";
import { direct } from "./director.ts";
import { learn, recall, guidance } from "./memory.ts";
import { parseSpec } from "./spec.ts";
const game = parseSpec(
  JSON.parse(
    readFileSync(new URL("../examples/hospital.json", import.meta.url), "utf8"),
  ),
);
const gates = [
  "selene",
  "luau-lsp",
  "rojo",
  "place",
  "entry",
  "custom",
  "rules",
  "simulation",
  "luau-tests",
  "selene (Bibliothek)",
].map((gate) => ({ gate, ok: true, findings: [] }));
const plan = intent("Monster chase, contact private@example.org");
const d = direct("Monster chase", plan);
function lookup(dir: string, prompt: string) {
  const other = intent(prompt);
  return recall(dir, other, direct(prompt, other));
}
test("memory needs complete gates, shared action and installed systems, rejects corrupted records", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "memory-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const save = (checks = gates) =>
    learn(
      dir,
      "secret-name-" + randomUUID(),
      plan,
      d,
      game,
      checks,
      [],
      new Map(),
    );
  assert.equal(save(gates.slice(1)), undefined);
  assert.equal(save(gates.map((g, i) => ({ ...g, ok: i !== 1 }))), undefined);
  const id = save();
  assert.ok(id);
  const path = join(dir, id + ".json");
  const text = readFileSync(path, "utf8");
  assert.doesNotMatch(text, /private|secret-name|Charge|@|source|Ninth Pulse/i);
  const other = lookup(dir, "Verfolgung im Schnee");
  assert.equal(other.hits.length, 1);
  assert.deepEqual(other.hits[0].systems, ["npc/agent"]);
  assert.deepEqual(guidance(other, "architect"), [
    { actions: ["pursuit"], systems: ["npc/agent"] },
  ]);
  assert.equal(lookup(dir, "Multiplayer without monsters").hits.length, 0);
  assert.equal(lookup(dir, "Aircraft landing").hits.length, 0);
  assert.equal(lookup(dir, "Monster, no monster").hits.length, 0);
  save();
  assert.equal(lookup(dir, "Monster").hits.length, 1);
  writeFileSync(path, text + " ");
  assert.equal(lookup(dir, "Monster").ignored, 1);
  writeFileSync(path, "{");
  assert.equal(lookup(dir, "Monster").ignored, 1);
});
test("a missing or altered test cannot establish a repair", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "memory-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const before = structuredClone(game);
  const mod = before.custom[0];
  mod.source = "return {}";
  mod.checks = [];
  learn(
    dir,
    randomUUID(),
    plan,
    d,
    game,
    gates,
    [[{ rule: "custom", file: mod.name + ".luau" }]],
    new Map([[0, before]]),
  );
  assert.deepEqual(lookup(dir, "chase").hits[0].repairs, []);
});
