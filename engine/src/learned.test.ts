import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  carries,
  general,
  helps,
  keepLearned,
  learn,
  meet,
  readLearned,
  type Learned,
} from "./learned.ts";

const book = () => ({ versions: [{ n: 3 }] });
const secret = {
  texts: ["I want a lighthouse keeper who is afraid of the dark"],
  names: ["LanternWalk", "Humanoid", "Keep It (Lit) - 2"],
};
const answer = (more: object) => ({
  lessons: [
    {
      from: [1],
      cause: "knowledge",
      when: "A property is set that the class does not have in Roblox",
      did: "Look the class up before the first line that uses it",
      early: "The types say it as soon as they are checked once",
      ...more,
    },
  ],
});

test("the same mistake has the same sign in every game", () => {
  const a = general(
    `modules/server/Lamp.luau:12: TypeError: Key 'Brightnes' not found in class 'PointLight'`,
  );
  const b = general(
    `modules/client/Door.luau:407: TypeError: Key "Opennes" not found in class "PointLight"\nstack`,
  );
  assert.equal(a, b);
  // What belongs to Roblox stays, what belongs to the game goes.
  assert.match(
    a,
    process.env.RISEBRICK_TYPES ? /class PointLight/ : /not found in class/,
  );
  assert.doesNotMatch(a, /Lamp|Brightnes|12/);
  const mine = book() as Parameters<typeof meet>[0];
  meet(mine, "check", "types: 'a' is 1");
  assert.equal(meet(mine, "check", "types: 'b' is 22").n, 2);
  for (let i = 0; i < 200; i++)
    meet(mine, "tool", "x".repeat(i % 26) + String.fromCharCode(97 + (i % 26)));
  assert.ok(mine.met!.length <= 80);
  assert.ok(mine.met!.some((r) => r.n === 2 && r.kind === "check"));
});

test("a lesson says nothing about whose game it came from", async () => {
  assert.equal(carries("Look at LanternWalk first", secret), "LanternWalk");
  assert.equal(
    carries("What helped in keep it (lit) - 2 was light", secret),
    "Keep It (Lit) - 2",
  );
  assert.equal(carries("A Humanoid needs a body", secret), undefined);
  assert.match(
    carries("Somebody wants a lighthouse keeper who is alone", secret)!,
    /lighthouse/,
  );
  const mine = book() as Parameters<typeof meet>[0];
  meet(mine, "check", "types: Key 'Glow' not found in class 'PointLight'");
  meet(mine, "tool", "edit_file: happened once and never again");
  const asked: Record<string, unknown>[] = [];
  const said = [
    answer({ when: "In LanternWalk a property was set that does not exist" }),
    answer({}),
  ];
  const [lesson] = await learn(
    { met: mine.met!, versions: 4, private: secret, at: "2026-12-31" },
    async (agent, data) => {
      assert.equal(agent, "learner");
      asked.push(data as Record<string, unknown>);
      return said.shift();
    },
  );
  assert.equal(asked.length, 2, "the first one gave the game away");
  assert.match(JSON.stringify(asked[1].findings), /LanternWalk/);
  // A slip that happened once is not even shown.
  assert.equal((asked[0].happened as unknown[]).length, 1);
  assert.equal(lesson.signs.length, 1);
  assert.equal(lesson.told, 0);
});

test("whoever runs into it again is told once, and whether it helped is counted", () => {
  const sign = "types: Key … not found in class PointLight";
  const row: Learned = {
    id: "property-class",
    at: "2026-12-31",
    cause: "knowledge",
    when: "A property is set that the class does not have in Roblox",
    did: "Look the class up before the first line that uses it",
    early: "The types say it as soon as they are checked once",
    signs: [sign],
    builds: 1,
    told: 0,
    again: 0,
  };
  const mine: Parameters<typeof helps>[0] = {};
  assert.match(helps(mine, sign, [row]), /What helped: Look the class up/);
  assert.equal(helps(mine, sign, [row]), "");
  assert.deepEqual(mine.helped, { "property-class": { told: 1, again: 1 } });
  assert.equal(helps(mine, "something else entirely", [row]), "");

  const file = join(mkdtempSync(join(tmpdir(), "learned-")), "learned.json");
  assert.deepEqual(keepLearned([row], {}, file), {
    added: 1,
    known: 0,
    dropped: [],
  });
  assert.equal(keepLearned([row], mine.helped, file).known, 1);
  const [kept] = readLearned(file);
  assert.deepEqual([kept.builds, kept.told, kept.again], [2, 1, 1]);
  // What was told four times and hardly ever helped goes.
  for (let i = 0; i < 2; i++) keepLearned([], mine.helped, file);
  assert.deepEqual(keepLearned([], mine.helped, file).dropped, [
    "property-class",
  ]);
  assert.deepEqual(readLearned(file), []);
  assert.match(readFileSync(file, "utf8"), /never out of a private game/);
  // Left out on purpose, to measure what they are worth.
  keepLearned([row], {}, file);
  process.env.RISEBRICK_LEARNED = "off";
  assert.deepEqual(readLearned(file), []);
  delete process.env.RISEBRICK_LEARNED;
});
