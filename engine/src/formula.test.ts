import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { cargoRule, synthesizeFormula } from "./formula.ts";
import { compileDelivery } from "./delivery.ts";
import { generate } from "./pipeline.ts";
import { deliveryGate, rojoGate } from "./gates.ts";
import { writeProject } from "./build.ts";

const prompt =
  "Sammle 36 Punkte für Batterien von der Werkstatt optional über Labor und Flughafen an die Klinik mit Upgrade im Café; Wertung 1,3,5,6";
const rule = cargoRule([1, 3, 5, 6]);

test("formula search refutes partial fits and covers rectangular two-input contracts", () => {
  assert.deepEqual(
    rule.proof.counterexamples.map((c) => c.input),
    [[2], [4]],
  );
  assert.deepEqual(synthesizeFormula(rule.task)?.proof, rule.proof);
  const checks = [1, 2, 3].flatMap((x) =>
    [1, 2, 3].map((y) => ({
      ...rule.task.checks[0],
      args: [x, y],
      expected: Math.min(6, x * y + 1),
    })),
  );
  const result = synthesizeFormula({ ...rule.task, checks });
  assert.equal(result?.proof.checked, 9);
  assert.match(result!.source, /math.min/);
  assert.throws(() => cargoRule([1, 2, 999999, -999999]), /limits/);
});

test("reject incomplete, duplicated, fractional or lifecycle calls and stale scoring code", () => {
  const [a, b, c] = rule.task.checks;
  for (const checks of [
    [a, c],
    [a, a],
    [a, b, { ...b, expected: 6 }],
    [a, { ...b, expected: 1.5 }],
    [a, b].map((r) => ({ ...r, method: "Init" })),
  ])
    assert.throws(() => synthesizeFormula({ ...rule.task, checks }));
  assert.throws(() => compileDelivery(prompt.slice(0, -2)), /each batch/);
  const spec = compileDelivery(prompt);
  assert.deepEqual(
    spec.systems,
    compileDelivery(
      "Earn 36 points for batteries from workshop optionally via research and airport to clinic with upgrade at cafe; rewards 1,3,5,6",
    ).systems,
  );
  const module = spec.custom.find((m) => m.name === "CargoValue")!;
  module.source += "-- changed";
  assert.throws(() => writeProject(spec, "unused"), /Scoring module/);
  module.source = rule.source;
  module.checks!.pop();
  assert.throws(() => writeProject(spec, "unused"), /Scoring module/);
});

test(
  "generated payouts run in exported server logic and changed module fails before replay",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const base = mkdtempSync(join(tmpdir(), "formula-"));
    try {
      const { dir, report } = await generate(
        { prompt, maxTokens: 0, repairs: 0 },
        { base },
      );
      assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
      assert.equal(report.cost.usd, 0);
      const ev = report.gates.find((g) => g.gate === "delivery")!.evidence!;
      assert.deepEqual(
        [ev.rewardCases, ev.baseTrips, ev.processedTrips, ev.upgradedTrips],
        [4, 36, 8, 7],
      );
      const projectDir = join(dir, "project");
      const build = {
        projectDir,
        placeFile: join(projectDir, "game.rbxlx"),
        order: [],
        rewardSource: rule.source,
      };
      appendFileSync(
        join(projectDir, "src/server/Systems/custom/CargoValue.luau"),
        "\n-- changed\n",
      );
      assert.ok(rojoGate(build).ok);
      assert.match(
        deliveryGate(build).findings.join(),
        /Unverified scoring module/,
      );
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  },
);
