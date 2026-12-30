import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { Played } from "./fun.ts";
import {
  keepLessons,
  type Lesson,
  lessonOf,
  lessonsFor,
  readLessons,
} from "./lessons.ts";

const played = (...weak: string[]): Played => ({
  party: { careful: [], follow: [], hasty: [] },
  felt: {
    far: { careful: 1, follow: 1, hasty: 1 },
    hits: { careful: 0, follow: 0, hasty: 1 },
    lead: 3,
    first: 4,
    options: 2,
    gains: 5,
    nags: 1,
    answers: 6,
    warned: 2,
  },
  weak: weak.map((what) => ({ what, weight: 4, text: what })),
});
const said = {
  when: "Two dangers ask for opposite answers at the same moment",
  did: "Let one danger wait while the other one is answered, it may still come nearer",
  why: "One order at a time can be followed, and the fear of the other one stays",
};
test("only what measurably helped becomes a lesson", () => {
  const l = lessonOf(said, played("deaf", "same"), played("same")) as Lesson;
  assert.deepEqual([l.before.badness, l.after.badness], [8, 4]);
  assert.match(l.before.numbers, /careful 1, in between 1/);
  assert.match(
    lessonOf(said, played("same"), played("same")) as string,
    /no lesson yet/,
  );
  const hit = played("same");
  hit.felt.hits.careful = 0.5;
  assert.equal(typeof lessonOf(said, hit, played("same")), "object");
  assert.equal(typeof lessonOf(said, played("same"), hit), "string");
});
test("lessons about the same weakness come first and each is kept once", () => {
  const file = join(mkdtempSync(join(tmpdir(), "lessons-")), "lessons.json");
  assert.deepEqual(readLessons(file), []);
  const one = lessonOf(said, played("deaf", "same"), played("same")) as Lesson;
  const better = lessonOf(said, played("deaf", "same"), played()) as Lesson;
  const other = lessonOf(
    { ...said, when: "There is only one thing to do for minutes on end" },
    played("single", "mute", "late"),
    played(),
  ) as Lesson;
  assert.equal(keepLessons([one, other], file), 2);
  assert.equal(keepLessons([better], file), 1);
  assert.equal(keepLessons([one], file), 0);
  const all = readLessons(file);
  assert.equal(all.length, 2);
  assert.equal(lessonsFor(["deaf"], all)[0].when, said.when);
  assert.equal(lessonsFor(["single"], all)[0].when, other.when);
  assert.match(lessonsFor(["deaf"], all)[0].helped, /deaf, same gone/);
});
test("what is in the library is general and measured", () => {
  for (const l of readLessons()) {
    assert.ok(l.after.badness <= l.before.badness, l.when);
    assert.doesNotMatch(l.when + l.did, /["„“]/, l.when);
  }
});
