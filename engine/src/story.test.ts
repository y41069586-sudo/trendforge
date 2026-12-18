import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { writeProject } from "./build.ts";
import { customGate } from "./gates.ts";
import { parseSpec } from "./spec.ts";

const spec = parseSpec(
  JSON.parse(readFileSync(new URL("../examples/hospital.json", import.meta.url), "utf8")),
);
const local = { skip: !process.env.RISEBRICK_TYPES };
function check(game: typeof spec) {
  const dir = mkdtempSync(join(tmpdir(), "story-"));
  try {
    return customGate(writeProject(game, dir), true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("the exported server completes story events with fresh parties", local, () => {
  const gate = check(spec);
  assert.ok(gate.ok, gate.findings.join("\n"));
  assert.deepEqual(gate.evidence?.storyPartySizes, [1, 2, 4]);
  assert.equal(gate.evidence?.storyStepsPerRun, 3);
  assert.equal(gate.evidence?.storyScenesPerRun, 1);
  assert.equal(gate.evidence?.playersTested, undefined);
});

test("broken event wiring fails even if the same modules start successfully", local, () => {
  for (const [before, after, issue] of [
    ['goals:Record("Card")', 'goals:Record("Wrong")', /Card/],
    ['doors:Give(other, r.pickup)', 'doors:Give(other, "Wrong")', /Unlock/],
    ['id == "Lift"', 'id == "Lobby"', /Escape/],
    ['PlayFor("all", "Finale")', 'PlayFor(p, "Finale")', /Finale/],
    ['PlayFor("all", "Finale")', 'PlayFor("all", "Typo")', /Typo/],
  ] as const) {
    const game = structuredClone(spec);
    const server = game.custom.find((m) => m.side === "server")!;
    assert.ok(server.source.includes(before));
    server.source = server.source.replace(before, after);
    const gate = check(game);
    assert.equal(gate.ok, false, before);
    assert.match(gate.findings.join(" "), issue);
  }
});

test("the programmer repairs a disconnected exit with the real local gates", local, async () => {
  const { fixture } = await import("./fixture.ts");
  const { generate } = await import("./pipeline.ts");
  const model = fixture(spec);
  const original = model.complete;
  let injected = false;
  model.complete = async (...args) => {
    const response = await original(...args);
    if (!injected && response.text.includes("Wardserver")) {
      const answer = JSON.parse(response.text);
      const server = answer.custom.find((mod: { side: string }) => mod.side === "server");
      server.source = server.source.replace('id == "Lift"', 'id == "Lobby"');
      response.text = JSON.stringify(answer);
      injected = true;
    }
    return response;
  };
  const base = mkdtempSync(join(tmpdir(), "story-fix-"));
  try {
    const { report } = await generate(
      { prompt: "Escape through the lift as a team", repairs: 1 },
      { model, base },
    );
    assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
    assert.equal(report.cost.usd, 0);
    assert.equal(report.cost.repairs, 1);
    assert.match(report.history[0][0].text, /Escape in Lift/);
    assert.deepEqual(
      report.cost.calls.filter((c) => c.round && c.result === "end_turn").map((c) => c.agent),
      ["programmer"],
    );
    assert.equal(report.simulation?.metrics.storyStepsPerRun, 3);
    assert.ok(report.pending.includes("playersTested"));
    assert.equal(report.studio, "ungesehen");
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("the helper must be nearby and the server must release the locker", local, () => {
  const valid = check(spec);
  assert.ok(valid.ok, valid.findings.join("\n"));
  assert.deepEqual(valid.evidence?.storyRevivePartySizes, [2, 4]);
  const game = structuredClone(spec);
  const server = game.custom.find((m) => m.side === "server")!;
  server.source = server.source.replace("if r.hide then", "if false then");
  const broken = check(game);
  assert.equal(broken.ok, false);
  assert.match(broken.findings.join(" "), /no enabled prompt in Records/);
});
