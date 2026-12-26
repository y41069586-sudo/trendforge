import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { describe } from "node:test";
import { writeProject } from "./build.ts";
import { clientGate, rojoGate, runGates, siteGate } from "./gates.ts";
import { readHomage } from "./homage.ts";
import { readLaunch, rehearse } from "./launch.ts";
import { buildable, generate } from "./pipeline.ts";
import { siteProblems } from "./site.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { compileWorld, readBrief } from "./world-plan.ts";

function project<T>(spec: GameSpec, run: (dir: string) => T): T {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-launch-"));
  try {
    return run(join(dir, "project"));
  } finally {
    rmSync(dir, { recursive: true });
  }
}

describe("launches", { concurrency: true }, () => {
  test("verb, object, way and finds come from the words", () => {
    const read = (s: string) => {
      const b = readLaunch(s);
      return b && [b.action, b.noun, b.set, b.find].join(" ");
    };
    for (const [brief, expected] of [
      ["Throw an egg into space", "Throw egg sky critter"],
      ["Kick a pumpkin across the ocean", "Kick pumpkin sea critter"],
      ["Wirf ein Ei ins Weltall, Haustiere schlüpfen", "Throw egg sky pet"],
      ["Angel auswerfen und Fische sammeln", "Cast lure deep fish"],
      ["Drop a crate into the core of the earth", "Drop crate core critter"],
      ["Throw a snowball over the mountains", "Throw snowball land critter"],
    ])
      assert.equal(read(brief), expected, brief);
    // Other games with the same verbs.
    for (const other of [
      "Throw balls at other players",
      "Basketball with a throw meter in space",
      "Kick the ball into the goal across the field",
      "A quiet town with a shop",
    ])
      assert.equal(readLaunch(other), undefined, other);
    assert.deepEqual(
      new Set(readLaunch("Throw a rock over a canyon, find penguins")?.bodies),
      new Set(["bird"]),
    );
    // What has no model is said, not hidden.
    const shoe = readLaunch("Throw a shoe as far as you can, catch wombats")!;
    assert.equal(shoe.noun, "shoe");
    assert.match(shoe.notes.join(), /shoe has no model.*wombats/);
  });

  test("a named game lends its mechanic and nothing else", () => {
    const egg = readHomage("recreate Throw an Egg")!;
    assert.equal(egg.known, true);
    assert.ok(egg.sources.length && egg.open.length && egg.unknown.length);
    const own = readBrief(
      "recreate Throw an Egg but with pumpkins over the hills",
    );
    assert.deepEqual([own.launch?.noun, own.launch?.set], ["pumpkin", "land"]);
    const { meta } = compileWorld("recreate Throw an Egg");
    assert.doesNotMatch(JSON.stringify(meta), /throw an egg into space/i);
    // Unknown names are reported, not invented.
    const lost = readHomage("recreate Zombie Karaoke Extreme")!;
    assert.deepEqual([lost.known, lost.built, lost.sources], [false, [], []]);
    assert.equal(buildable({}, "recreate Zombie Karaoke Extreme"), false);
    for (const plain of [
      "A car that handles like a boat, 3 laps",
      "Build a racing game with 3 laps",
      "Bau ein Rennspiel mit 3 Runden",
    ])
      assert.equal(readHomage(plain), undefined, plain);
  });

  test("a patient player reaches every zone, not at once", () => {
    // Minutes.
    const reached = rehearse();
    assert.equal(reached.length, 8);
    assert.ok(reached[1] < 3, "The second zone takes too long");
    assert.ok(reached[7] > 30 && reached[7] < 300);
    for (let i = 1; i < 8; i++) assert.ok(reached[i] > reached[i - 1]);
  });

  test("unseen briefs give different valid worlds", () => {
    const seen = new Set<string>();
    for (const brief of [
      "Hurl a lantern into the sky and catch fireflies",
      "Launch a rocket to the moon, bring home robots",
      "Lass eine Kiste in die Tiefe fallen und finde Monster",
      "Schleudere Melonen über das Meer, sammle Krabben",
      "Toss a rock over the desert, hatch dragons, without a shop",
      "Cast your line, the deeper the rarer the fish",
      "Kick a present as far as possible and collect dinos",
      "Yeet a teapot across the islands, catch slimes",
    ]) {
      const spec = compileWorld(brief);
      parseSpec(spec);
      assert.deepEqual(siteProblems(spec.world!), [], brief);
      const { site, rooms } = spec.world!;
      assert.equal(new Set(site!.zones!.map((z) => z.name)).size, 8);
      const pads = rooms.some((r) => r.area?.role === "gear");
      assert.equal(pads, !brief.includes("without a shop"));
      seen.add(JSON.stringify(site!.models));
    }
    assert.equal(seen.size, 8);
  });

  for (const brief of [
    "Fling an apple over the mountains with a catapult and collect birds",
    "Drop an anvil into the core of the earth and find crystal beasts",
  ])
    test("every gate plays: " + brief, () =>
      project(parseSpec(compileWorld(brief)), (dir) => {
        const gates = runGates(
          writeProject(parseSpec(compileWorld(brief)), dir),
        );
        for (const g of gates)
          assert.ok(g.ok, g.gate + ": " + g.findings.join().slice(0, 600));
        const played = gates.find((g) => g.gate === "site")!.evidence!;
        assert.ok(Number(played.zonesReached) >= 4);
        assert.ok(Number(played.secondsToFirstFind) <= 60);
      }),
    );

  test("broken launches are caught", () => {
    const brief = "Throw an egg into space and hatch pets";
    const change = (file: string, from: string, to: string) =>
      project(parseSpec(compileWorld(brief)), (dir) => {
        const build = writeProject(parseSpec(compileWorld(brief)), dir);
        const path = join(build.projectDir, file);
        const code = readFileSync(path, "utf8");
        assert.ok(code.includes(from), file + " no longer contains " + from);
        writeFileSync(path, code.replace(from, to));
        assert.ok(rojoGate(build).ok);
        return [siteGate(build), clientGate(build)];
      });
    const server = "src/server/Systems/";
    // Finds that earn nothing.
    const [poor] = change(
      server + "economy/collection.luau",
      "S.rules.rate(S.cfg.kinds,",
      "0 * S.rules.rate(S.cfg.kinds,",
    );
    assert.match(poor.findings.join(), /earns nothing|Income/);
    // A flight that breaks halfway.
    const [, flight] = change(
      "src/client/Systems/player/launch.luau",
      "S.rules.ease(t)",
      "S.rules.easing(t)",
    );
    assert.match(flight.findings.join(), /flight ended early/);
  });

  test("a generated launch reports where its mechanic comes from", async () => {
    const base = mkdtempSync(join(tmpdir(), "risebrick-homage-"));
    try {
      const { report, dir } = await generate(
        { prompt: "recreate Throw an Egg but with rockets" },
        { base },
      );
      assert.equal(report.status, "local-pass", report.issues[0]?.text);
      const note = JSON.parse(
        readFileSync(join(dir, "reference.json"), "utf8"),
      );
      assert.equal(note.title, "Throw An Egg Into Space");
      assert.match(note.changed, /are new/);
    } finally {
      rmSync(base, { recursive: true });
    }
  });
});
