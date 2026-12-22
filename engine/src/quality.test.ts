import { reviewExperience } from "./experience-review.ts";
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
  const plain = parseSpec({
    ...example("hospital"),
    world: JSON.parse(
      readFileSync(
        new URL("./fixtures/plain-hospital-world.json", import.meta.url),
        "utf8",
      ),
    ),
  });
  const room = audit(plain).rooms.find(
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

test("unfinished required copy routes to its owner without matching ordinary sentences", () => {
  const game = example("hospital");
  game.meta.title = "[TBD]";
  game.story[0].text = "  ";
  game.story[0].hint = "";
  game.story[1].dialogue = ["Look for the placeholder key.", "TODO"];
  game.world!.rooms[0].sign = "Platzhalter";
  const review = reviewExperience(game, audit(game));
  assert.deepEqual(
    review.notes
      .filter((n) => n.severity === "block")
      .map((n) => [n.path, n.owner]),
    [
      ["meta.title", "designer"],
      ["world.rooms[0].sign", "level-builder"],
      ["story[0].text", "architect"],
      ["story[1].dialogue[1]", "architect"],
    ],
  );
});

test("rhythm and model repetition require playtesting, with intentional space exempt", () => {
  const game = example("hospital");
  const lobby = game.world!.rooms[0];
  const duplicate = { ...structuredClone(lobby), id: "Mirror" };
  const layout = audit(game);
  game.world!.rooms.push(duplicate);
  layout.rooms.push({ ...layout.rooms[0], id: duplicate.id });
  for (const step of game.story) step.trigger = "enter";
  game.design.progression = ["Sell", " sell "];
  const review = reviewExperience(game, layout);
  assert.equal(review.longestRun, 3);
  assert.ok(review.notes.every((n) => n.severity === "review"));
  assert.ok(
    review.notes.some(
      (n) => n.rule === "repeated-layout" && n.evidence.includes("Mirror"),
    ),
  );
  assert.ok(review.notes.some((n) => n.rule === "repeated-trigger"));
  assert.ok(review.notes.some((n) => n.rule === "flat-progression"));
  duplicate.dressing!.emptyReason = "Leave room for the evacuation";
  assert.ok(
    !reviewExperience(game, layout).notes.some((n) =>
      n.evidence.includes("Mirror"),
    ),
  );
});

test("non-story builds can flag flat progression without requiring rooms", () => {
  const game = example("flight");
  delete game.world;
  game.design.progression = ["Fly", "Fly"];
  const review = reviewExperience(game, audit(game));
  assert.equal(review.longestRun, 0);
  assert.deepEqual(
    review.notes.map((n) => n.rule),
    ["flat-progression"],
  );
});

test(
  "offline architect repairs only marked copy and reruns the hospital gates",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const { generate } = await import("./pipeline.ts");
    const { fixture } = await import("./fixture.ts");
    const { mkdtempSync } = await import("node:fs");
    const game = example("hospital");
    game.story[0].text = "TODO";
    const model = fixture(game);
    const original = model.complete;
    const patches: string[] = [];
    model.complete = async (text, signal) => {
      const { agent, data } = JSON.parse(JSON.parse(text).messages[0].content);
      if (!Array.isArray(data.fields)) return original(text, signal);
      patches.push(agent);
      return {
        text: JSON.stringify({
          "story[0].text": "Collect the card in Records",
        }),
        stop: "end_turn",
        input: 40,
        output: 20,
        usd: 0,
      };
    };
    const { report, dir } = await generate(
      { prompt: "Stage an original horror story", repairs: 1 },
      { base: mkdtempSync(join(tmpdir(), "copy-")), model },
    );
    assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
    assert.deepEqual(patches, ["architect"]);
    assert.deepEqual(
      report.reviews.map(
        (r) => r.notes.filter((n) => n.severity === "block").length,
      ),
      [1, 0],
    );
    const revision = (i: number) =>
      JSON.parse(readFileSync(join(dir, "revision-" + i + ".json"), "utf8"));
    const expected = revision(0);
    expected.story[0].text = "Collect the card in Records";
    assert.deepEqual(revision(1), expected);
    assert.equal(report.quality?.score, null);
    assert.equal(report.cost.usd, 0);
  },
);

test(
  "repair cannot smuggle a test deletion into a title replacement",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const { generate } = await import("./pipeline.ts");
    const { fixture } = await import("./fixture.ts");
    const { mkdtempSync } = await import("node:fs");
    const game = example("flight");
    game.meta.title = "TBD";
    const model = fixture(game);
    const original = model.complete;
    let attempted = false;
    model.complete = async (text, signal) => {
      const { data } = JSON.parse(JSON.parse(text).messages[0].content);
      if (!Array.isArray(data.fields)) return original(text, signal);
      attempted = true;
      return {
        text: JSON.stringify({ "meta.title": "Pilot", tests: [] }),
        stop: "end_turn",
        input: 40,
        output: 20,
        usd: 0,
      };
    };
    const { report } = await generate(
      { prompt: "Fly over the islands", repairs: 1 },
      { base: mkdtempSync(join(tmpdir(), "reject-copy-")), model },
    );
    assert.ok(attempted);
    assert.equal(report.status, "failed");
    assert.match(JSON.stringify(report.issues), /Unrecognized key/);
    assert.equal(report.quality?.ready, false);
  },
);
