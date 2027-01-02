import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { verdictsFor } from "./bar.ts";
import { studied } from "./brain.ts";
import { essence, essenceFor, foreignIn } from "./essence.ts";
import type { GameSpec } from "./spec.ts";
import { craftFor } from "./techniques.ts";

const game = (path: string) =>
  JSON.parse(
    readFileSync(
      new URL(`../concepts/${path}/spec.json`, import.meta.url),
      "utf8",
    ),
  ) as GameSpec;

test("every role hears first what a Roblox game is, without real names", () => {
  for (const part of ["concept", "lead", "map", "things", "critic"] as const) {
    const said = craftFor(part, ["Build a farm"]);
    assert.equal(Object.keys(said)[0], "roblox", part);
    assert.ok(said.roblox.laws.length >= 5, part);
  }
  assert.equal(essenceFor("concept").roblox.shapes?.length, 10);
  assert.equal(
    new Set(essence.laws.map((l) => l.id)).size,
    essence.laws.length,
  );
  const text = JSON.stringify(essence).toLowerCase();
  for (const { title } of studied()) {
    const name = title
      .replace(/\[.*?\]|[^\p{L}\p{N} ]/gu, " ")
      .trim()
      .toLowerCase();
    if (name.split(/\s+/).length > 1 && name.length > 8)
      assert.ok(!text.includes(name), name);
  }
});
test("no rule from a single game forbids what makes a Roblox game", () => {
  const rules = [
    ...Object.values(verdictsFor("concept")),
    ...Object.values(verdictsFor("critic")),
  ].map(String);
  assert.ok(rules.length > 50);
  for (const r of rules)
    assert.doesNotMatch(r, /nobody sees an avatar|sits inside it and sees out/);
});
test("a film with walking in it is told from a game one starts again", () => {
  const film = foreignIn(game("beweis/park/spiel")).join();
  assert.match(film, /Nothing is dealt anew/);
  assert.match(film, /over once it was played/);
  assert.deepEqual(foreignIn(game("wurf-ei/spiele/egg-up")), []);
  assert.deepEqual(foreignIn(game("tastatur/spiele/keyboard-castle")), []);
});
