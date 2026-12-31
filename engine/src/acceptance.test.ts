// Theirs, good and working are three questions. These tests hold that no answer
// stands for another, and that nothing is called proven that nobody saw.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chosen, way } from "../fixtures/developer/minds.ts";
import {
  advocate,
  evidenceOf,
  technically,
  type Advocate,
} from "./acceptance.ts";
import { Project } from "./project.ts";
import { beginVision } from "./vision.ts";
import { workbench } from "./workbench.ts";

const fresh = () =>
  Project.create(
    join(mkdtempSync(join(tmpdir(), "acceptance-")), "game"),
    "A creature that feels steps",
  );
const speaks = (o: Partial<Advocate> = {}): Advocate => ({
  sees: "A hall in which something finds me by my steps",
  items: [{ id: "feels", state: "there", because: "The test shows it" }],
  against: [],
  theirs: true,
  because: "It feels the metal and not the player",
  next: [],
  ...o,
});
const points = [
  { id: "feels", what: "It feels steps", from: "A creature that feels steps" },
];

test("whoever speaks for the customer answers every point, and is not told our plans", async () => {
  const turns: Record<string, unknown>[] = [];
  const script = [
    speaks({ items: [] }),
    speaks({ theirs: false }),
    speaks({
      theirs: false,
      next: [{ do: "Let it feel more", because: "They wrote it" }],
    }),
  ];
  const said = await advocate(
    {
      customer: { theyWrote: ["A creature that feels steps"] },
      items: points,
      visit: "One stood in a hall",
      proofs: [],
      pictures: [],
    },
    async (_, data) => {
      turns.push(data as Record<string, unknown>);
      return script.shift();
    },
  );
  assert.equal(turns.length, 3);
  assert.match(JSON.stringify(turns[1]), /nothing about feels/);
  assert.match(JSON.stringify(turns[2]), /say what would make it theirs/);
  // Without pictures it is told so, and may not guess in favour of the game.
  assert.match(String(turns[0].unseen), /How it looks is unknown/);
  assert.equal(said.theirs, false);
});

test("green checks alone are not enough for the technical answer either", () => {
  const project = fresh();
  const { book } = project;
  const why = () => technically(book, project.digest).why.join("\n");
  assert.match(why(), /did not pass all checks[\s\S]*when it goes wrong/);
  project.version("all of it passes", true, 3);
  assert.equal(technically(book, project.digest).ok, false);
  book.trouble = {
    digest: project.digest,
    found: [{ id: "dies-1", weight: "broken", what: "Ann lies there forever" }],
  };
  assert.match(why(), /lies there forever/);
  book.trouble.found = [];
  book.journey = way as never;
  assert.match(why(), /Never walked: The first step rings/);
  book.walked = Object.fromEntries(
    way.beats.map((b) => [
      b.id,
      { by: "play" as const, what: "walked", digest: project.digest },
    ]),
  );
  // That it is won or lost and begins again is not taken on anybody's word.
  assert.match(
    why(),
    /Never walked: It feels a step, It has got somebody, The way back out/,
  );
  for (const id of ["cross", "caught", "return"])
    book.walked[id] = { ...book.walked[id], by: "scenario" };
  assert.equal(technically(book, project.digest).ok, true);
  // Another version is another game.
  assert.equal(technically(book, "somethingelse").ok, false);
});

test("no report calls a script a model, or this a playtest", () => {
  assert.match(evidenceOf(true, false).decisions, /script/);
  assert.match(evidenceOf(false, true).decisions, /real model/);
  for (const e of [evidenceOf(true, true), evidenceOf(false, true)]) {
    assert.equal(e.studio, "never");
    assert.match(e.running, /not Roblox/);
    assert.match(e.looks, /not Roblox/);
  }
});

test("the way, what was overlooked and what breaks are answered, not waved away", async () => {
  const project = fresh();
  const { book } = project;
  book.customer = beginVision("A creature that feels steps");
  project.direct(chosen);
  const { use } = workbench(project, {
    gaps: async () => [
      {
        when: "plan",
        what: "Nobody says what one hears between two steps",
        moment: "The first time one stands still",
        without: "One thinks the game has stopped",
        do: "The hall hums",
        why: "unfinished",
        because: "Silence is half of it",
      } as never,
    ],
  });
  await use("journey", { set: way });
  await assert.rejects(use("journey", { set: { start: "cross" } }), /because/);
  await assert.rejects(
    use("journey", {
      set: {
        beats: [
          { ...way.beats[1], goes: [{ when: "one is still", to: "return" }] },
        ],
      },
      because: "Nobody is caught in this game any more",
    }),
    /holes/,
  );
  // Nobody played it, so nobody walked it.
  await assert.rejects(
    use("journey", {
      walked: [{ id: "arrive", by: "play", what: "I was there" }],
    }),
    /Nobody played/,
  );
  await assert.rejects(
    use("journey", {
      walked: [{ id: "arrive", by: "scenario", what: "not-there" }],
    }),
    /no scenarios\/not-there/,
  );
  await use("overlooked", { about: "What does one hear in this hall?" });
  assert.equal(book.overlooked!.length, 1);
  const { text } = await use("finish", {
    summary: "It feels steps through the metal",
  });
  assert.match(text, /Nobody walked arrive/);
  assert.match(text, /Overlooked and not answered: gap-1/);
  await use("overlooked", {
    answer: [
      { id: "gap-1", state: "left", because: "The plates ring on after it" },
    ],
  });
  assert.doesNotMatch(
    (await use("finish", { summary: "It feels steps through the metal" })).text,
    /gap-1/,
  );
  // Another way of one moment has to be walked again.
  book.walked = Object.fromEntries(
    way.beats.map((b) => [
      b.id,
      { by: "play" as const, what: "walked", digest: project.digest },
    ]),
  );
  await use("journey", {
    set: { beats: [{ ...way.beats[2], does: "One swings on a cable" }] },
    because: "Being caught was only waiting before",
  });
  assert.deepEqual(Object.keys(book.walked), ["arrive", "cross", "return"]);
});
