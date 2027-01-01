import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import make from "../fixtures/developer/model.ts";
import { readLearned } from "./learned.ts";
import {
  blindfold,
  compare,
  inArm,
  summary,
  trials,
  tryOut,
  type TrialResult,
} from "./trial.ts";
import { system } from "./developer.ts";

test("an arm changes one thing, puts it back, and says when it is no other way", async () => {
  const before = { ...process.env };
  delete process.env.RISEBRICK_MODELS;
  const { REPEAT, LIBRARY } = await inArm("D", async () => ({
    REPEAT: process.env.RISEBRICK_REPEAT,
    LIBRARY: system().includes("THE LIBRARY"),
  }));
  assert.deepEqual([REPEAT, LIBRARY], ["on", false]);
  assert.ok(system().includes("THE LIBRARY"));
  // The list in the rules against what the search finds. Nothing else changes.
  const all = await inArm("L", async () => system());
  const picked = await inArm("P", async () => system());
  assert.ok(
    all.length > picked.length + 5000,
    `${all.length} ${picked.length}`,
  );
  assert.ok(picked.includes("THE LIBRARY"));
  assert.equal(process.env.RISEBRICK_SHELF, before.RISEBRICK_SHELF);
  assert.equal(process.env.RISEBRICK_REPEAT, before.RISEBRICK_REPEAT);
  await assert.rejects(
    inArm("C", async () => {}),
    /needs RISEBRICK_MODELS/,
  );
  await assert.rejects(
    inArm("B", async () => {
      throw Error("broke");
    }),
    /broke/,
  );
  assert.equal(process.env.RISEBRICK_REPEAT, before.RISEBRICK_REPEAT);
});

test("a comparison counts drafts, needs the same tasks and names no winner from few", () => {
  const one = (id: string, arm: "A" | "E", usd: number, ready = true) =>
    ({
      id,
      arm,
      usd,
      ready,
      scripted: false,
      human: null,
      wishes: { proven: 1, all: 2 },
    }) as unknown as TrialResult;
  const all = [
    one("bees", "A", 10),
    one("bees", "E", 4),
    one("metal", "A", 10),
    one("metal", "E", 6, false),
    one("kites", "E", 1),
  ];
  const c = compare([...all, { ...all[0], scripted: true, usd: 0 }]);
  assert.deepEqual(
    c.rows.map((r) => [r.arm, r.tasks, r.finished, r.usdPerFinished]),
    [
      ["A", 2, 2, 10],
      ["E", 3, 2, 5.5],
    ],
  );
  assert.equal(c.shared, 2);
  assert.deepEqual(c.cheaperThanA, { E: 2 });
  assert.match(c.says, /Too few/);

  const base = mkdtempSync(join(tmpdir(), "trial-"));
  mkdirSync(join(base, "A/bees"), { recursive: true });
  writeFileSync(join(base, "A/bees/game.rbxlx"), "A");
  const names = blindfold(base, all.slice(0, 2));
  assert.deepEqual(names.sort(), ["bees-1", "bees-2"]);
  const key = JSON.parse(readFileSync(join(base, "blind-key.json"), "utf8"));
  assert.deepEqual(Object.values(key).sort(), ["A", "E"]);
  assert.deepEqual(readdirSync(join(base, "blind")).sort(), names);
});

test("the tasks kept back are nowhere else in the engine", () => {
  const all = trials();
  assert.equal(all.length, 24);
  assert.equal(new Set(all.map((t) => t.id)).size, 24);
  const back = all.filter((t) => t.holdout);
  assert.equal(back.length, 10);
  const root = fileURLToPath(new URL("..", import.meta.url));
  for (const { prompt } of back) {
    let found = "";
    try {
      found = execFileSync(
        "git",
        ["grep", "-lF", prompt, "--", "src", "library", "research", "fixtures"],
        { cwd: root, encoding: "utf8" },
      );
    } catch {
      // git grep ends with 1 when there is nothing.
    }
    assert.ok(["", "research/trials.json"].includes(found.trim()), found);
  }
});

test(
  "a task runs the way of a customer, a script is never counted as a measurement",
  { skip: !process.env.RISEBRICK_TYPES && "types of Roblox missing" },
  async () => {
    const base = mkdtempSync(join(tmpdir(), "trial-"));
    const metal = trials().find((t) => t.id === "metal")!;
    const go = () => tryOut(metal, { model: make(), base, usd: 1 });
    const r = await go();
    assert.equal(r.state, "finished");
    assert.equal(r.scripted, true);
    // What the customer wrote is a wish by itself, next to the one the model noted.
    assert.deepEqual(r.wishes, { proven: 2, all: 2 });
    assert.equal(r.built.modules, 3);
    assert.ok(r.built.library > 0);
    assert.ok(r.built.lines > 80);
    assert.equal(r.human, null);
    assert.deepEqual(
      JSON.parse(readFileSync(join(base, "metal/trial.json"), "utf8")),
      JSON.parse(JSON.stringify(r)),
    );
    // What went wrong on the way was asked about once, and lies there as a proposal.
    assert.equal(r.learned, 1);
    assert.equal(r.spent.phases.learn.calls, 1);
    const { rows } = JSON.parse(
      readFileSync(join(base, "metal/project/learned.json"), "utf8"),
    );
    assert.equal(rows[0].cause, "noticing");
    assert.deepEqual(readLearned(), []);
    // Going on with an old folder would look better than it is.
    await assert.rejects(go(), /there already/);

    const none = summary([r]);
    assert.equal(none.measured, false);
    assert.equal(none.open.finished, 0);
    const real = { ...r, scripted: false, ready: true, usd: 3 };
    const seen = summary([r, real, { ...real, ready: false, holdout: true }]);
    assert.deepEqual(
      [seen.open.finished, seen.holdout.finished, seen.holdout.drafts],
      [1, 0, 1],
    );
    assert.equal(seen.open.rating, null);
  },
);
