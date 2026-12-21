import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Contract, parseSpec } from "./spec.ts";
import { synthesizeLedger } from "./ledger.ts";
import { fixture } from "./fixture.ts";
import { generate } from "./pipeline.ts";

function call(method: string, key: string, amount: number, expected: number) {
  return { kind: "call" as const, method, args: [key, amount], expected };
}
const task = Contract.parse({
  name: "TeamPower",
  strategy: "ledger",
  purpose:
    "Charge a team battery, install a booster once and spend power on the lift",
  checks: [
    call("install", "a", 2, -1),
    call("charge", "a", 5, 5),
    call("ride", "a", 1, -1),
    call("install", "a", 6, -1),
    call("install", "a", 2, 3),
    call("install", "a", 2, -1),
    call("ride", "a", 4, -1),
    call("ride", "a", 3, 0),
    call("charge", "a", 4, 8),
    call("charge", "b", 4, 4),
    call("ride", "b", 1, -1),
    call("ride", "a", 2, 6),
  ],
});
test("infers interacting effects from results independently of method names", () => {
  const rule = synthesizeLedger(task)!;
  assert.deepEqual(rule.proof.rules, {
    install: "unlock",
    charge: "boost",
    ride: "gatedSpend",
  });
  assert.equal(rule.proof.denied, 6);
  const renamed = task.checks.map((c) => ({ ...c, method: "do_" + c.method }));
  assert.equal(
    synthesizeLedger({ ...task, checks: renamed })!.proof.rules.do_charge,
    "boost",
  );
  const other = task.checks
    .slice(0, 8)
    .concat(
      call("charge", "a", 4, 4),
      call("bonus", "a", 2, 6),
      call("bonus", "b", 2, -1),
    );
  assert.equal(
    synthesizeLedger({ ...task, checks: other })!.proof.rules.bonus,
    "gatedEarn",
  );
});
test("rejects ambiguous, invalid, contradictory and never-successful actions", () => {
  const run = (checks: Contract["checks"]) =>
    synthesizeLedger({ ...task, checks });
  assert.throws(
    () => run(task.checks.slice(0, 8)),
    /Ambiguous.*Fresh account: charge\(1\) -> install\(1\) -> charge\(1\) returns 1 or 2/,
  );
  assert.throws(
    () => run([...task.checks, call("charge", "b", 2, 9)]),
    /No ledger/,
  );
  assert.throws(
    () => run([...task.checks, call("ride", "b", 0, -1)]),
    /positive integer/,
  );
  assert.throws(
    () => run([...task.checks, call("Init", "b", 2, 2)]),
    /lifecycle/,
  );
  assert.throws(
    () => run([...task.checks, call("extra", "b", 50, -1)]),
    /success/,
  );
});

test(
  "offline agent binds generated ledger, exercises unseen states and reuses verified code",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const base = mkdtempSync(join(tmpdir(), "ledger-"));
    try {
      const actions = [
        call("charge", "red", 10, 10),
        call("install", "red", 11, -1),
        call("ride", "red", 1, -1),
        call("install", "red", 7, 3),
        call("install", "red", 1, -1),
        call("ride", "red", 3, 0),
        call("charge", "blue", 10, 10),
        call("ride", "blue", 2, -1),
        call("charge", "red", 500000, 1000000),
        call("charge", "red", 1, -1),
        call("ride", "red", 0, -1),
        call("ride", "red", 1.5, -1),
        call("ride", "red", 1000000, 0),
        call("charge", "red", 3, 6),
        call("install", "blue", 10, 0),
        call("charge", "blue", 6, 12),
      ];
      const spec = parseSpec({
        version: 3,
        meta: {
          title: "Power lift",
          pitch: task.purpose,
          genres: ["co-op"],
          theme: "harbor",
          source: { kind: "prompt", prompt: task.purpose },
        },
        design: { coreLoop: task.purpose, sessionMinutes: 4 },
        systems: [{ id: "core/party", config: {} }],
        tests: [{ metric: "systems", op: "gte", value: 1 }],
        custom: [
          {
            name: "Lift",
            side: "server",
            purpose: "Run validated team actions",
            source: `--!strict
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	S.rule = ctx.systems["custom/TeamPower"]
end
function S.apply(method: string, key: string, amount: number): number
	return S.rule[method](key, amount)
end
return S`,
            checks: actions.map((c) => ({
              ...c,
              method: "apply",
              args: [c.method, ...c.args],
            })),
          },
        ],
      });
      async function run() {
        const m = fixture(spec),
          send = m.complete;
        m.complete = async (text, signal) => {
          const reply = await send(text, signal);
          if (
            JSON.parse(JSON.parse(text).messages[0].content).agent ===
              "architect" &&
            reply.stop === "end_turn"
          )
            return {
              ...reply,
              text: JSON.stringify({
                ...JSON.parse(reply.text),
                mechanics: [task],
              }),
            };
          return reply;
        };
        const result = await generate(
          { prompt: task.purpose, repairs: 0 },
          { model: m, base },
        );
        const { report } = result;
        assert.equal(
          report.status,
          "local-pass",
          JSON.stringify(report.issues),
        );
        assert.equal(report.cost.usd, 0);
        assert.ok(!report.cost.calls.some((c) => c.agent === "mechanic"));
        const evidence = report.gates.find(
          (g) => g.gate === "custom",
        )!.evidence!;
        assert.equal(evidence.mechanicBindings, 1);
        assert.equal(evidence.mechanicChecks, task.checks.length);
        return result;
      }
      const first = await run();
      assert.equal(first.report.mechanics[0].origin, "synthesized");
      assert.deepEqual(
        JSON.parse(
          readFileSync(join(first.dir, "synthesis-TeamPower.json"), "utf8"),
        ),
        synthesizeLedger(task)!.proof,
      );
      assert.equal((await run()).report.mechanics[0].origin, first.report.id);
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  },
);
