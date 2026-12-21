import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compileDelivery } from "./delivery.ts";
import { generate } from "./pipeline.ts";
import { writeProject } from "./build.ts";
import { deliveryGate, rojoGate } from "./gates.ts";

const prompt =
  "Verdiene 48 Münzen mit Batterien aus Metall und Kabeln; Preise 3,7,12; Upgrade 6";
test("workshop recipes bind two synthesized rules and reject invalid economies", () => {
  const spec = compileDelivery(prompt);
  const english = compileDelivery(
    "Earn 48 coins with batteries from metal and wire; prices 3,7,12; upgrade 6",
  );
  assert.deepEqual(spec.world, english.world);
  assert.deepEqual(spec.systems, english.systems);
  assert.deepEqual(
    spec.custom.map((c) => c.name),
    ["CargoValue", "TradeAccount"],
  );
  for (const invalid of [
    prompt.replace("Kabeln", "Metall"),
    prompt.replace("Kabeln", "Gold"),
    prompt.replace("3,7,12", "3,2,7"),
    prompt.replace("48", "12"),
    prompt.replace("Upgrade 6", "Upgrade 13"),
  ])
    assert.throws(() => compileDelivery(invalid));
  spec.custom[1].source += "-- changed";
  assert.throws(() => writeProject(spec, "unused"), /TradeAccount/);
});
test(
  "two economies run through exported station interactions and reject a swapped ledger",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const base = mkdtempSync(join(tmpdir(), "workshop-"));
    try {
      for (const [text, counts] of [
        [prompt, [16, 7, 4, 3]],
        [
          "Earn 40 coins with parts from glass and wood; prices 2,5,8; upgrade 8",
          [20, 8, 5, 4],
        ],
      ] as const) {
        const { dir, report } = await generate(
          { prompt: text, maxTokens: 0, repairs: 0 },
          { base },
        );
        assert.equal(
          report.status,
          "local-pass",
          JSON.stringify(report.issues),
        );
        assert.equal(report.cost.usd, 0);
        assert.equal(
          report.mechanics.filter((m) => m.origin === "synthesized").length,
          2,
        );
        const evidence = report.gates.find(
          (g) => g.gate === "delivery",
        )!.evidence!;
        assert.deepEqual(
          [
            evidence.singleSales,
            evidence.pairSales,
            evidence.fullSales,
            evidence.upgradedSales,
          ],
          counts,
        );
        assert.equal(
          JSON.parse(
            readFileSync(join(dir, "synthesis-TradeAccount.json"), "utf8"),
          ).rules.sell,
          "boost",
        );
        if (text === prompt) {
          const projectDir = join(dir, "project");
          const [price, ledger] = compileDelivery(text).custom;
          const build = {
            projectDir,
            placeFile: join(projectDir, "game.rbxlx"),
            order: [],
            rewardSource: price.source,
            accountSource: ledger.source,
          };
          appendFileSync(
            join(projectDir, "src/server/Systems/custom/TradeAccount.luau"),
            "\n-- changed\n",
          );
          assert.ok(rojoGate(build).ok);
          assert.match(
            deliveryGate(build).findings.join(),
            /Unverified trade account/,
          );
        }
      }
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  },
);
