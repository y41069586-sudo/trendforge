import { tmpdir } from "node:os";
import { synthesize } from "./ownership.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseSpec, Contract } from "./spec.ts";
import { fixture } from "./fixture.ts";
import { generate } from "./pipeline.ts";
import { reusableMechanic } from "./skills.ts";
import { customGate } from "./gates.ts";
import { writeProject } from "./build.ts";

const contract = Contract.parse({
  name: "ExclusiveClaim",
  purpose: "One claimant per resource until the current owner releases it",
  checks: [
    ["claim", "A", 1, true],
    ["claim", "A", 2, false],
    ["release", "A", 2, false],
    ["claim", "B", 2, true],
    ["release", "A", 1, true],
    ["claim", "A", 2, true],
  ].map(([method, key, actor, expected]) => ({
    kind: "call",
    method,
    args: [key, actor],
    expected,
  })),
});
const fixed = `--!strict
local owners: { [string]: number } = {}
local M = {}
function M.claim(key: string, actor: number): boolean
	if owners[key] ~= nil then
		return false
	end
	owners[key] = actor
	return true
end
function M.release(key: string, actor: number): boolean
	if owners[key] ~= actor then
		return false
	end
	owners[key] = nil
	return true
end
return M`;
const broken = fixed.replace("owners[key] ~= nil", "owners[key] == actor");
const adapter = {
  name: "Pickup",
  side: "server",
  purpose: "Apply server validated pickup claims",
  source: `--!strict
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	S.rule = ctx.systems["custom/ExclusiveClaim"]
end
function S.take(key: string, actor: number): boolean
	return S.rule.claim(key, actor)
end
return S`,
  checks: [
    { kind: "call", method: "take", args: ["C", 3], expected: true },
    { kind: "call", method: "take", args: ["C", 4], expected: false },
  ],
};
const spec = parseSpec({
  version: 3,
  meta: {
    title: "Supply run",
    pitch: "Share a limited supply",
    genres: ["co-op"],
    theme: "harbor",
    source: { kind: "prompt", prompt: "share supplies" },
  },
  design: { coreLoop: "Claim supplies before delivery", sessionMinutes: 4 },
  systems: [{ id: "core/party", config: {} }],
  tests: [{ metric: "systems", op: "gte", value: 1 }],
  custom: [adapter],
});
const full = {
  ...contract,
  isolated: true,
  source: fixed,
  side: "server" as const,
};
const local = { skip: !process.env.RISEBRICK_TYPES };
const temp = () => mkdtempSync(join(tmpdir(), "claim-"));
function model(weaken = false, task: Contract = contract) {
  const m = fixture(spec),
    send = m.complete;
  m.complete = async (text, signal) => {
    const { agent, data } = JSON.parse(JSON.parse(text).messages[0].content);
    const reply = (value: unknown) => ({
      text: JSON.stringify(value),
      stop: "end_turn",
      input: 40,
      output: 20,
      usd: 0,
    });
    if (agent === "mechanic") {
      assert.deepEqual(data.contract, contract);
      return reply({ source: broken });
    }
    if (agent === "programmer" && data.issues) {
      assert.match(
        data.issues[0].text,
        /ExclusiveClaim.luau:1: check failed for claim step 2/,
      );
      return reply({
        systems: spec.systems,
        custom: [
          weaken ? { ...full, checks: full.checks.slice(0, 2) } : full,
          adapter,
        ],
      });
    }
    const answer = await send(text, signal);
    if (agent === "architect" && answer.stop === "end_turn")
      return reply({ ...JSON.parse(answer.text), mechanics: [task] });
    return answer;
  };
  return m;
}
test(
  "a missing rule fails on contention, repairs once and transfers between different prompts",
  local,
  async () => {
    const base = temp();
    const first = await generate(
      { prompt: "Claim fish for a crew", repairs: 1 },
      { model: model(), base },
    );
    assert.equal(
      first.report.status,
      "local-pass",
      JSON.stringify(first.report.issues),
    );
    assert.equal(first.report.cost.repairs, 1);
    assert.equal(first.report.mechanics[0].origin, "generated");
    const second = await generate(
      { prompt: "Reserve a parcel for one courier", repairs: 0 },
      { model: model(), base },
    );
    assert.equal(
      second.report.status,
      "local-pass",
      JSON.stringify(second.report.issues),
    );
    assert.equal(second.report.mechanics[0].origin, first.report.id);
    assert.ok(!second.report.cost.calls.some((c) => c.agent === "mechanic"));
    for (const { report } of [first, second]) {
      const proof = report.gates.find((g) => g.gate === "custom")!.evidence!;
      assert.equal(proof.mechanicChecks, 6);
      assert.equal(proof.mechanicBindings, 1);
      assert.equal(report.cost.usd, 0);
      assert.equal(report.publishable, false);
    }
    const dir = join(base, "skills");
    assert.equal(
      reusableMechanic(dir, {
        ...contract,
        checks: contract.checks.slice(0, 2),
      }),
      undefined,
    );
    for (const entry of (await import("node:fs")).readdirSync(dir)) {
      const path = join(dir, entry, "spec.json");
      writeFileSync(path, readFileSync(path, "utf8") + " ");
    }
    assert.throws(() => reusableMechanic(dir, contract), /Changed skill/);
  },
);
test("repair cannot drop independent expectations", local, async () => {
  const { report } = await generate(
    { prompt: "Contest one pickup", repairs: 1 },
    { model: model(true), base: temp() },
  );
  assert.equal(report.status, "failed");
  assert.match(JSON.stringify(report.issues), /Changed custom checks/);
});
test("unbound rule fails even if the contract passes alone", local, () => {
  const result = customGate(
    writeProject({ ...spec, custom: [full] }, join(temp(), "project")),
  );
  assert.equal(result.ok, false);
  assert.match(result.findings.join(" "), /never exercised/);
});
test("local synthesis refuses ambiguous, contradictory or incompatible behavior", () => {
  const task = Contract.parse({ ...contract, strategy: "ownership" });
  assert.equal(synthesize(contract), undefined);
  assert.equal(
    synthesize({ ...task, checks: [task.checks[0], task.checks[3]] }),
    undefined,
  );
  assert.equal(
    synthesize({
      ...task,
      checks: [
        task.checks[0],
        { ...task.checks[0], expected: true },
        task.checks[1],
      ],
    }),
    undefined,
  );
  assert.throws(
    () => synthesize({ ...task, checks: [{ ...task.checks[0], args: ["A"] }] }),
    /Invalid ownership/,
  );
});
test(
  "local synthesis emits a new Luau module, tested again on unseen inputs",
  local,
  async () => {
    const task = Contract.parse({ ...contract, strategy: "ownership" });
    const { report, dir } = await generate(
      { prompt: "Assign cargo to one crew member", repairs: 0 },
      { model: model(false, task), base: temp() },
    );
    assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
    assert.equal(report.mechanics[0].origin, "synthesized");
    assert.ok(!report.cost.calls.some((c) => c.agent === "mechanic"));
    const game = parseSpec(
      JSON.parse(readFileSync(join(dir, "spec.json"), "utf8")),
    );
    game.custom[0].checks!.push(
      {
        kind: "call",
        method: "claim",
        args: ["Cargo-77", 301],
        expected: true,
      },
      {
        kind: "call",
        method: "claim",
        args: ["Cargo-77", 301],
        expected: false,
      },
      {
        kind: "call",
        method: "release",
        args: ["Cargo-77", 99],
        expected: false,
      },
      {
        kind: "call",
        method: "release",
        args: ["Cargo-77", 301],
        expected: true,
      },
      { kind: "call", method: "claim", args: ["Cargo-77", 99], expected: true },
    );
    const result = customGate(writeProject(game, join(temp(), "project")));
    assert.equal(result.ok, true, JSON.stringify(result.findings));
    assert.equal(result.evidence?.mechanicChecks, 11);
  },
);
