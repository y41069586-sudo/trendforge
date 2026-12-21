import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generate } from "./pipeline.ts";
import { compileDelivery } from "./delivery.ts";
import { writeProject } from "./build.ts";
import { deliveryGate, rojoGate } from "./gates.ts";

const ordinary =
  "Deliver 12 batteries from workshop optionally via research to clinic with upgrade at cafe";
const production =
  "Verdiene 48 Münzen mit Batterien aus Metall und Kabeln; Preise 3,7,12; Upgrade 6";
const local = { skip: !process.env.RISEBRICK_TYPES };
test("timed plans honor overrides and keep ordinary contracts single-run", () => {
  const duration = (text: string) =>
    compileDelivery(text).systems.find((s) => s.id === "core/state")?.config
      .seriesSeconds;
  assert.equal(duration(ordinary), undefined);
  assert.equal(duration(ordinary + "; rounds"), 300);
  assert.equal(duration(ordinary + "; rounds 120s"), 120);
  assert.equal(duration(production + "; Runden 600 Sekunden"), 600);
  for (const value of [0, 29, 7201])
    assert.throws(
      () => duration(ordinary + "; rounds " + value + "s"),
      /duration/,
    );
  const spec = compileDelivery(ordinary + "; rounds");
  spec.systems.find((s) => s.id === "core/state")!.config.rounds = {
    enabled: true,
  };
  assert.throws(() => writeProject(spec, "unused"), /competing clock/);
});

test(
  "exported production and delivery recover after timeout then award once and restart",
  local,
  async () => {
    const base = mkdtempSync(join(tmpdir(), "series-"));
    try {
      for (const [prompt, count] of [
        ["Lobby: " + production + "; Runden 600 Sekunden", 4],
        [ordinary + "; rounds 300s", 3],
      ] as const) {
        const { report, dir } = await generate(
          { prompt, maxTokens: 0, repairs: 0 },
          { base },
        );
        assert.equal(
          report.status,
          "local-pass",
          JSON.stringify(report.issues),
        );
        const summary = JSON.parse(
          readFileSync(join(dir, "rounds.json"), "utf8"),
        );
        assert.equal(summary.entry, count === 4 ? "lobby" : "direct");
        assert.equal(summary.status, "local-pass");
        assert.equal(summary.travelTiming, "unmeasured");
        assert.equal(summary.proof.winsVerified, count);
        assert.equal(summary.proof.lossesVerified, count);
        assert.equal(summary.proof.resetsVerified, count * 2);
        assert.ok(
          report.pending.includes("Round timing and team rewards in Studio"),
        );
        assert.equal(report.cost.usd, 0);
        assert.equal(report.publishable, false);
        if (count === 3) {
          const projectDir = join(dir, "project");
          const build = {
            projectDir,
            placeFile: join(projectDir, "game.rbxlx"),
            order: [],
          };
          appendFileSync(
            join(projectDir, "src/server/Systems/core/state.luau"),
            "\n-- altered clock\n",
          );
          assert.ok(rojoGate(build).ok);
          assert.match(
            deliveryGate(build).findings.join(),
            /source mismatch: core\/state/,
          );
        }
      }
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  },
);
