import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { intent } from "./intent.ts";
import { direction } from "./direction.ts";
import { fixture } from "./fixture.ts";
import { parseSpec } from "./spec.ts";
import { estimate, generate } from "./pipeline.ts";
import { catalog, holdout } from "./benchmark.ts";

const game = parseSpec(
  JSON.parse(
    readFileSync(new URL("../examples/hospital.json", import.meta.url), "utf8"),
  ),
);
const prompt = "Collect moon dust and sell it";
const route = (text: string) => direction(text, intent(text));
const modes = (text: string) =>
  Object.fromEntries(route(text).map((row) => [row.agent, row.mode]));

test("simple work stays on primary roles while complex requests keep specialists", () => {
  const simple = route(prompt);
  assert.equal(simple.length, 11);
  assert.ok(
    simple.some((r) => r.mode === "local" && r.agent === "model-artist"),
  );
  assert.ok(simple.filter((r) => r.mode === "specialist").length < 8);
  assert.equal(
    modes("Wir werfen Planeten und verändern die Schwerkraft")[
      "gameplay-programmer"
    ],
    "specialist",
  );
  assert.equal(
    modes("Eine Stadt mit Gebäuden und Straßen")["environment-artist"],
    "specialist",
  );
  assert.ok(game.meta.source.kind === "prompt");
  assert.ok(
    route(game.meta.source.prompt).every((r) => r.mode === "specialist"),
  );
});

test("narration, film and sound are independent, including exclusions", () => {
  const silent = modes("Solo horror without story, no cutscenes, no audio");
  for (const id of ["story-writer", "cinematic-director", "sound-designer"])
    assert.equal(silent[id], "omitted");
  assert.equal(silent["lighting-artist"], "specialist");
  assert.equal(
    modes("Ein Menü für das Spiel")["interface-designer"],
    "specialist",
  );
  assert.equal(
    modes("Multiplayer race without UI")["interface-designer"],
    "omitted",
  );
  const talk = modes("Geschichte ohne Kamerafahrt, kein Ton");
  assert.equal(talk["story-writer"], "specialist");
  assert.equal(talk["cinematic-director"], "omitted");
  assert.equal(talk["sound-designer"], "omitted");
  const music = route("Horror ohne Musik").find(
    (r) => r.agent === "sound-designer",
  )!;
  assert.equal(music.mode, "specialist");
  assert.match(music.task, /Exclude music/);
  assert.equal(modes("A delivery request")["story-writer"], "omitted");
});

test("preview and planning agree on roles across all planning cases", () => {
  for (const item of [...catalog(), ...holdout()]) {
    const rows = route(item.prompt);
    assert.equal(new Set(rows.map((r) => r.agent)).size, 11);
    const preview = estimate({ prompt: item.prompt }, { paid: true });
    const expected = rows
      .filter((r) => r.mode === "specialist")
      .map((r) => r.agent);
    assert.deepEqual(
      preview.first.work.slice(0, -5).map((r) => r.role),
      expected,
      item.id,
    );
    assert.equal(preview.first.requests, expected.length + 5);
  }
  assert.deepEqual(
    estimate({ prompt: "Archiv → Werkstatt → Apotheke" }, { route: true })
      .routing,
    [],
  );
});

test(
  "the Messages loop sends local tasks to owners without specialist calls",
  { skip: !process.env.RISEBRICK_TYPES },
  async (t) => {
    const base = mkdtempSync(join(tmpdir(), "adaptive-"));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const model = fixture(game);
    const send = model.complete;
    const calls: string[] = [];
    const text = "Stage an original horror story without cutscenes or sound";
    const preview = estimate({ prompt: text }, { paid: true, base });
    model.complete = async (payload, signal) => {
      const { agent, data } = JSON.parse(
        JSON.parse(payload).messages[0].content,
      );
      calls.push(agent);
      if (agent === "programmer")
        assert.ok(data.excludedFeatures.includes("Audio excluded"));
      if (agent === "level-builder")
        assert.ok(
          data.localChecklist.some((s: string) => s.includes("silhouettes")),
        );
      return send(payload, signal);
    };
    const { report, dir } = await generate(
      { prompt: text },
      { base, model, specialists: true },
    );
    assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
    assert.equal(report.cost.usd, 0);
    assert.equal(report.publishable, false);
    assert.equal(report.cost.forecast?.first.requests, calls.length);
    assert.deepEqual(report.cost.forecast?.routing, preview.routing);
    assert.deepEqual(
      JSON.parse(readFileSync(join(dir, "agents.json"), "utf8")),
      report.routing,
    );
    for (const row of report.routing) {
      const active = row.mode === "specialist";
      assert.equal(calls.filter((a) => a === row.agent).length, active ? 1 : 0);
      assert.equal(row.briefReceived, active);
      assert.equal(row.checklistPrepared, row.mode === "local");
    }
  },
);
