import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { compileDelivery } from "./delivery.ts";
import { generate } from "./pipeline.ts";
import { deliveryGate, rojoGate } from "./gates.ts";
import { writeProject } from "./build.ts";

const prompt =
  "Liefere 12 Batterien von der Werkstatt optional über Labor an die Klinik mit Upgrade im Café";
const mandatory =
  "Deliver 10 parcels from airport via workshop and research to clinic";

test("delivery compiler binds bilingual stops, constraints and capacity investment", () => {
  const a = compileDelivery(prompt),
    b = compileDelivery(
      "Deliver 12 batteries from workshop optionally via research to clinic with upgrade at cafe",
    );
  assert.deepEqual(a.world, b.world);
  assert.deepEqual(a.systems, b.systems);
  assert.deepEqual(a.systems[1].config, {
    cargo: "batteries",
    goal: 12,
    required: false,
    upgrade: true,
  });
  assert.deepEqual(compileDelivery(mandatory).systems[1].config, {
    cargo: "parcels",
    goal: 10,
    required: true,
    upgrade: false,
  });
  for (const bad of [
    prompt.replace("12", "61"),
    prompt.replace("Labor", "Klinik"),
    prompt.replace("Labor", "Atlantis"),
    "deliver packages",
    prompt.replace("Batterien", "Robux"),
  ])
    assert.throws(() => compileDelivery(bad));
});

test("delivery and story HUDs cannot overwrite one another", () => {
  const spec = compileDelivery(prompt);
  spec.systems.push({ id: "story/objectives", config: {} });
  assert.throws(() => writeProject(spec, "unused"), /exclusive HUD/);
});

test(
  "exported optional and required circuits complete with simulated handoffs and reject changed code",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const base = mkdtempSync(join(tmpdir(), "delivery-"));
    try {
      for (const text of [prompt, mandatory]) {
        const { dir, report } = await generate(
          { prompt: text, maxTokens: 0, repairs: 0 },
          { base, loop: text === mandatory ? true : undefined },
        );
        assert.equal(report.mode, "local-delivery");
        assert.equal(
          report.status,
          "local-pass",
          JSON.stringify(report.issues),
        );
        assert.equal(report.cost.usd, 0);
        const ev = report.gates.find((g) => g.gate === "delivery")!.evidence!;
        assert.equal(ev.baseTrips, text === prompt ? 12 : 4);
        assert.equal(ev.processedTrips, text === prompt ? 6 : 4);
        assert.equal(ev.upgradedTrips, text === prompt ? 5 : undefined);
        if (text === mandatory) {
          const projectDir = join(dir, "project");
          const file = join(
            projectDir,
            "src/server/Systems/economy/logistics.luau",
          );
          const build = {
            projectDir,
            placeFile: join(projectDir, "game.rbxlx"),
            order: [],
          };
          writeFileSync(
            file,
            readFileSync(file, "utf8") + "\n-- changed export\n",
          );
          assert.ok(rojoGate(build).ok);
          const failed = deliveryGate(build);
          assert.ok(!failed.ok);
          assert.match(failed.findings.join(), /source mismatch/);
        }
      }
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  },
);
