import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { writeProject } from "./build.ts";
import { reviewScenes } from "./cast.ts";
import { runGates, storyGate } from "./gates.ts";
import { sample } from "./story-sample.ts";
import { storyMap, storyModels, storyProblems, storyScenes } from "./story.ts";

test("a story that fits its map has no findings", () => {
  assert.deepEqual(storyProblems(sample()), []);
});
test("what cannot be played is found before anybody builds it", () => {
  const says = (pattern: RegExp, change: Parameters<typeof sample>[0]) =>
    assert.match(storyProblems(sample(change)).join("\n"), pattern);
  says(/custom\/Clock has no signal Rang/, (s) => {
    s.chapters[0].steps[7].signal = "Rang";
  });
  says(/there is no system custom\/Mill/, (s) => {
    s.chapters[0].steps[7].system = "custom/Mill";
  });
  says(/no spot Nowhere/, (s) => (s.chapters[0].steps[7].spots = ["Nowhere"]));
  says(/unknown door Four/, (s) => (s.chapters[0].steps[3].opens = ["Four"]));
  says(/needs a speaker/, (s) => (s.chapters[0].steps[0].say = ["Hello"]));
  says(/needs a speaker/, (s) => (s.chapters[0].steps[0].say = ["Eve: Hello"]));
  says(/shows its digit/, (s) => (s.chapters[0].steps[2].notes[0] = "First"));
  says(/no model Lamp/, (s) => (s.chapters[0].steps[1].model = "Lamp"));
  says(/lamps of the word Moon/, (s) => (s.chapters[0].on = ["Moon"]));
  says(/strikeText needs 5/, (s) => (s.strikes = 5));
  // Both ways into the store are shut, so nobody gets to the wheels.
  says(/nobody gets from .* to N3/, (s, a) => {
    a.building.doors[2].kind = "door";
    s.chapters[0].steps[3].opens = [];
    s.chapters[0].steps[3].shuts = ["Three"];
  });
});
test("author and map each hear only what they can put right", () => {
  const { world: _, ...told } = sample((s) => {
    s.chapters[0].steps[0].say = ["Hello"];
  });
  const text = storyProblems(told as never, true);
  assert.equal(text.length, 1);
  assert.match(text[0], /needs a speaker/);
  const wanted = storyMap(told.systems)!;
  assert.match(wanted.places.Pad, /keypad/);
  assert.match(wanted.places.Coach, /start area/);
  assert.deepEqual(wanted.chapters[0].openedLater, ["Two"]);
  assert.deepEqual(wanted.chapters[0].lamps, ["Hall", "Back"]);
  assert.deepEqual(Object.keys(storyModels(told.systems)).sort(), [
    "Chest",
    "Keeper",
    "Key",
    "Sheet",
  ]);
});
test("the animator hears which scenes a story wants and each is written", () => {
  const spec = sample((s) => {
    s.chapters[0].steps[0].scene = "Arrival";
    s.chapters[0].steps[0].stage = "In";
    s.caughtScene = "Taken";
  });
  assert.deepEqual(Object.keys(storyScenes(spec)), ["Arrival", "Taken"]);
  const scene = (name: string, text: string) => ({
    name,
    seconds: 12,
    cast: [],
    cues: [
      { at: 0, long: 0, what: "see", act: "cut", size: 12 },
      { at: 1, what: "say", text },
    ],
  });
  const because = "Both moments belong to this story.";
  const good = reviewScenes(
    {
      scenes: [
        scene("Arrival", "Guide: Here we are."),
        scene("Taken", "Guide: No!"),
      ],
      because,
    },
    spec,
  );
  assert.deepEqual(good.findings, []);
  const bad = reviewScenes(
    { scenes: [scene("Arrival", "Here we are.")], because },
    spec,
  );
  assert.match(bad.findings.join("\n"), /Taken is missing/);
  assert.match(bad.findings.join("\n"), /Speaker: line/);
});
test("a story is played from the lobby to the end, alone and in two", () => {
  const dir = mkdtempSync(join(tmpdir(), "rb-story-"));
  try {
    const build = writeProject(sample(), dir);
    const gates = runGates(build);
    assert.deepEqual(
      gates.filter((g) => !g.ok).map((g) => [g.gate, ...g.findings]),
      [],
    );
    const told = gates.find((g) => g.gate === "story")!.evidence!;
    assert.equal(told.storyChapters, 1);
    // The story waited for the clock and somebody wound it.
    assert.ok(Number(told.storyLabour) >= 3);
    assert.ok(Number(told.storyFreed) >= 1 && Number(told.storyLost) >= 1);
    assert.ok(storyGate(build, true).ok);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
