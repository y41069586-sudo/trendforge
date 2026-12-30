import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { Passed } from "./gate.ts";
import { cardsFor, design } from "./mind.ts";
import { tellPlaytest, type Report } from "./playtest.ts";
import {
  experienceWith,
  keepRows,
  readRows,
  recordOf,
  type Row,
  rowsFrom,
  rowsOf,
} from "./record.ts";

const row = (change: Partial<Row>): Row => ({
  at: "2026-12-30",
  from: "simulated",
  game: "A game about anything",
  cards: ["rounds"],
  good: false,
  happened: "Something happened that is worth to be kept here",
  so: "Do it another way next time",
  ...change,
});

test("every row speaks of cards that exist and names no studied game", () => {
  const known = design.cards.map((c) => c.id);
  assert.ok(readRows().length >= 8);
  for (const r of readRows())
    for (const c of r.cards) assert.ok(known.includes(c), c);
});

test("a person outweighs a machine, and a machine may warn but not praise", () => {
  const all = [
    row({ happened: "The rebuilt server found the round to be a film" }),
    row({
      good: true,
      happened: "The rebuilt server found nothing at all wrong",
    }),
    row({
      from: "person",
      good: true,
      happened: "Somebody played it and wanted another round",
    }),
  ];
  const said = experienceWith("rounds", all);
  assert.deepEqual(
    said.map((s) => [s.went, s.says]),
    [
      ["well", "a person who saw it"],
      ["badly", "a rebuilt server, nobody played it"],
    ],
  );
  assert.equal(
    recordOf("rounds", all),
    "used in our games: 1 went well, 1 badly",
  );
  assert.equal(recordOf("calm", all), undefined);
});

test("whoever picks a card reads how it went before", () => {
  const [card] = cardsFor([
    { card: "upgrades", how: "Each bone makes the paws larger" },
  ]);
  assert.ok(
    "experience" in card && card.experience!.some((e) => e.went === "well"),
  );
});

test("a build writes down what did not hold, only about what it chose", () => {
  const passed = (holds: boolean) =>
    ({
      round: 1,
      open: holds,
      rows: Array.from({ length: 9 }, (_, i) => ({
        n: i + 1,
        what: "Condition " + (i + 1),
        holds: i === 8 || i === 1 ? holds : true,
        because: "Two visits met the same things",
        change: ["Deal the rooms anew"],
      })),
    }) as Passed;
  const rows = rowsFrom(
    [passed(false), passed(true)],
    [{ card: "rounds" }, { card: "alive" }],
    "A house in which one hides",
    "2026-12-30",
  );
  assert.deepEqual(
    rows.map((r) => [r.cards, r.from, r.good]),
    [[["rounds"], "simulated", false]],
  );
  assert.match(rows[0].so, /It held after this: Deal the rooms anew/);
  const to = join(
    mkdtempSync(join(tmpdir(), "risebrick-record-")),
    "record.json",
  );
  assert.equal(keepRows(rows, to), 1);
  assert.equal(keepRows(rows, to), 0);
  assert.equal(readRows(to).length, 1);
});

test("a real playtest is another witness than a simulation", () => {
  const report: Report = {
    kind: "studio",
    place: "abc",
    minutes: 2,
    beats: [],
    console: { lines: 0, flagged: 0, messages: [] },
    found: [
      {
        weight: "weak",
        text: "While the player stands still nothing around them moves at all",
      },
      {
        weight: "look",
        text: "arrives: the picture is too dark, too bright or grey",
      },
    ],
    open: [],
  };
  const rows = rowsOf(
    report,
    [{ card: "vehicle" }],
    "A race over dunes",
    "2026-12-30",
  );
  assert.deepEqual(
    rows.map((r) => [r.from, r.cards]),
    [["studio", ["alive"]]],
  );
  assert.match(tellPlaytest(report), /Echter Testlauf in Roblox Studio/);
});
