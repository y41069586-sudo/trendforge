import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generate } from "./pipeline.ts";
import { parseSpec } from "./spec.ts";
import { writeProject } from "./build.ts";
import { entryGate, rojoGate } from "./gates.ts";
import { draftPlan } from "./studio.ts";

const hospital = () =>
  parseSpec(
    JSON.parse(
      readFileSync(
        new URL("../examples/hospital.json", import.meta.url),
        "utf8",
      ),
    ),
  );
const local = { skip: !process.env.RISEBRICK_TYPES };

test("ready roster cannot contradict party capacity", () => {
  const spec = hospital();
  spec.entry = "party";
  spec.multiplayer!.max = 3;
  assert.throws(() => writeProject(spec, "unused"), /roster/);
});

test("studio plan opts in to one ready interaction per client", () => {
  const tools = [
    "user_keyboard_input",
    "user_mouse_input",
    "character_navigation",
    "screen_capture",
    "get_console_output",
  ].map((name) => ({ name, inputSchema: { required: [] } }));
  for (const count of [1, 2, 4]) {
    const draft = draftPlan(count, tools, true);
    const ready = draft.steps.filter((s) => s.goal.includes("Use Ready"));
    assert.equal(ready.length, count);
    assert.ok(ready.at(-1)!.waitMs > 3000);
    assert.equal(
      draft.steps.length,
      draftPlan(count, tools).steps.length + count,
    );
  }
});

test(
  "compiled ready scripts enforce two-player minimum, departure, cancellation and refuse edits",
  local,
  () => {
    const base = mkdtempSync(join(tmpdir(), "entry-"));
    try {
      const spec = hospital();
      spec.entry = "party";
      spec.multiplayer!.min = 2;
      const build = writeProject(spec, join(base, "project"));
      assert.ok(rojoGate(build).ok);
      const gate = entryGate(build);
      assert.equal(gate.ok, true, gate.findings.join());
      assert.deepEqual(gate.evidence?.rosters, [2, 4]);
      assert.equal(gate.evidence?.lateJoins, 2);
      appendFileSync(
        join(build.projectDir, "src/server/Boot.server.luau"),
        "\n-- changed\n",
      );
      assert.ok(rojoGate(build).ok);
      assert.match(entryGate(build).findings.join(), /wrapper mismatch/);
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  },
);

test(
  "same offline delivery compiles a ready lobby or a direct start and preserves gameplay",
  local,
  async () => {
    const base = mkdtempSync(join(tmpdir(), "entry-flow-"));
    try {
      for (const [prefix, expected] of [
        ["Lobby", 1],
        ["Ohne Lobby", 0],
      ] as const) {
        const prompt =
          prefix +
          ": Liefere 12 Batterien von der Werkstatt optional über Labor an die Klinik mit Upgrade im Café";
        const { dir, report } = await generate(
          { prompt, maxTokens: 0, repairs: 0 },
          { base },
        );
        assert.equal(
          report.status,
          "local-pass",
          JSON.stringify(report.issues),
        );
        const entry = JSON.parse(readFileSync(join(dir, "entry.json"), "utf8"));
        assert.equal(entry.status, "local-pass");
        assert.equal(entry.evidence.ready, expected);
        assert.equal(
          report.gates.find((g) => g.gate === "delivery")?.evidence
            ?.processedTrips,
          6,
        );
        assert.equal(report.cost.usd, 0);
        assert.equal(report.publishable, false);
      }
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  },
);
