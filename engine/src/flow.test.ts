import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { intent } from "./intent.ts";
import { references } from "./flow.ts";
import { generate } from "./pipeline.ts";
import { fixture } from "./fixture.ts";
import { parseSpec } from "./spec.ts";

test("each study group has distinct linked public observations and an original playtest hypothesis", () => {
  const { games, evidence } = references();
  assert.equal(evidence, "public-description");
  assert.ok(games.length >= 80);
  assert.equal(new Set(games.map((g) => g.placeId)).size, games.length);
  const groups = new Set(games.map((g) => g.genre));
  assert.equal(groups.size, 12);
  for (const genre of groups) {
    const rows = games.filter((g) => g.genre === genre);
    assert.ok(rows.length >= 4);
    for (const g of rows) {
      const url = new URL(g.source);
      if (url.hostname === "www.roblox.com")
        assert.equal(url.pathname.split("/")[2], String(g.placeId));
      else assert.ok(url.searchParams.get("universeIds"));
    }
    const flow = intent(genre).flow!;
    assert.equal(flow.status, "design-hypothesis");
    assert.equal(flow.options[0].genre, genre);
    assert.ok(flow.options[0].test);
    assert.ok(!JSON.stringify(flow).includes("roblox.com"));
  }
});
test("session advice follows player intent without installing genre packages", () => {
  for (const [text, mode] of [
    ["Koop-Horror mit Story", "party"],
    ["Koop-Rennen", "vote"],
    ["Team obby", "pair"],
    ["Arena", "match"],
    ["Tycoon", "direct"],
    ["Racing with a lobby", "lobby"],
    ["Arena ohne Lobby", "direct"],
    ["Solo horror", "direct"],
  ]) {
    assert.equal(intent(text).flow?.mode, mode, text);
  }
  const solo = intent("Solo horror without story, no lobby").flow!;
  assert.ok(!solo.story && solo.solo);
  assert.doesNotMatch(
    JSON.stringify(solo),
    /\b(group|party|team|lobby|clue)\b/i,
  );
  assert.ok(intent("Story with chapters").flow?.story);
  assert.ok(!intent("A watercolor postcard").flow);
  const mix = intent("Fly a plane and run a factory").flow!;
  assert.ok(mix.bridge);
  assert.deepEqual(mix.options.map((o) => o.genre).sort(), [
    "flight",
    "tycoon",
  ]);
  assert.ok(
    !intent("Racing without combat").flow!.options.some(
      (o) => o.genre === "arena",
    ),
  );
});
test(
  "agent inputs get original flow suggestions while reference metadata stays local",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const base = mkdtempSync(join(tmpdir(), "research-"));
    try {
      const prompt = "Coop horror with story and a lobby";
      const model = fixture(
        parseSpec(
          JSON.parse(
            readFileSync(
              new URL("../examples/hospital.json", import.meta.url),
              "utf8",
            ),
          ),
        ),
      );
      const send = model.complete;
      const seen = new Set<string>();
      model.complete = async (text, signal) => {
        const { agent, data } = JSON.parse(
          JSON.parse(text).messages[0].content,
        );
        if (agent === "designer" || agent === "architect") {
          assert.equal(data.flow?.mode, "lobby");
          assert.ok(data.flow.story);
          assert.doesNotMatch(
            JSON.stringify(data.flow),
            /Dread Camp|roblox\.com|placeId|BedWars/,
          );
          seen.add(agent);
        }
        if (agent === "designer") {
          assert.equal(data.play.narrative, "requested");
          assert.match(data.play.controls, /touch/);
        }
        if (agent === "level-builder") {
          assert.match(data.entry, /ready state/);
          assert.match(data.spawn, /sightline/);
        }
        return send(text, signal);
      };
      const { dir, report } = await generate(
        { prompt, repairs: 0 },
        { model, base },
      );
      assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
      assert.equal(seen.size, 2);
      const refs = JSON.parse(
        readFileSync(join(dir, "flow-sources.json"), "utf8"),
      );
      assert.ok(
        refs.games.some((r: { placeId: number }) => r.placeId === 15120017937),
      );
      assert.equal(report.cost.usd, 0);
      assert.equal(report.publishable, false);
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  },
);
