import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rubric, decision, audit } from "./quality.ts";
import { parseSpec } from "./spec.ts";
const example = (name: string) =>
  parseSpec(
    JSON.parse(
      readFileSync(
        new URL("../examples/" + name + ".json", import.meta.url),
        "utf8",
      ),
    ),
  );
test("gameplay and visuals cannot substitute for missing Studio and beta evidence", () => {
  const profile = rubric(example("hospital"));
  const ratings = Object.fromEntries(
    Object.keys(profile).map((k) => [
      k,
      { percent: 100, evidence: "review-1" },
    ]),
  );
  const r = {
    build: "x",
    ratings,
    server: "server-1",
    studio: "session-1",
    human: "reviewer-1",
  };
  const run = (opts = {}, blockers: string[] = []) =>
    decision("x", profile, true, blockers, { ...r, ...opts });
  assert.equal(run().ready, true);
  for (const key of ["server", "studio", "human"])
    assert.equal(run({ [key]: undefined }).score, null);
  assert.equal(run({}, ["assets pending"]).ready, false);
  assert.throws(() => run({ build: "old" }));
  ratings.sound.percent = 69;
  assert.equal(run().ready, false);
  ratings.sound.percent = 70;
  assert.equal(run().ready, true);
  for (const entry of Object.values(ratings)) entry.percent = 89;
  assert.equal(run().ready, false);
  delete ratings.gameplay;
  assert.equal(run().score, null);
});
test("quality profiles normalize and flag rooms with a single repeated asset", () => {
  const h = example("hospital");
  assert.equal(rubric(h).story, 10);
  for (const game of [h, example("tycoon"), example("flight")]) {
    assert.ok(
      Math.abs(Object.values(rubric(game)).reduce((a, b) => a + b, 0) - 100) <
        1e-8,
    );
    assert.ok(audit(game).parts > 30);
  }
  h.world!.rooms[0].dressing!.groups = [];
  assert.match(audit(h).findings.join(" "), /Sparse room Lobby/);
});
test("hospital flowers stay beside the bed, supported and clear of the chair", () => {
  const room = audit(example("hospital")).rooms.find(
    (r) => r.id === "Recovery",
  )!;
  const at = (key: string) => room.positions.find((p) => p.id === key)!.box;
  assert.ok(at("Flowers").x > 4 && at("Flowers").z < -8);
  assert.equal(at("Flowers").y, at("Nightstand").h);
});
test(
  "extended test-model runs specialists with no fabricated review",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const { generate } = await import("./pipeline.ts");
    const { fixture } = await import("./fixture.ts");
    const { mkdtempSync } = await import("node:fs");
    const game = example("hospital");
    const { report } = await generate(
      { prompt: "Stage an original horror story" },
      {
        base: mkdtempSync(join(tmpdir(), "brief-")),
        model: fixture(game),
        specialists: true,
      },
    );
    assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
    assert.ok(report.cost.calls.some((c) => c.agent === "lighting-artist"));
    assert.equal(report.quality?.score, null);
    assert.equal(report.quality?.ready, false);
  },
);
