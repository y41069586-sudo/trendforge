import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { lay, missing, open, parse, say, told, type Tried } from "./blind.ts";
import { tariffs } from "./economics.ts";

const tariff = tariffs().find((t) => t.id === "starter-450")!;
function table(n: number, more: Partial<Tried> = {}) {
  const base = mkdtempSync(join(tmpdir(), "blind-"));
  const all = Array.from({ length: n }, (_, i): Tried => {
    const dir = join(base, `kunde-${i + 1}`);
    mkdirSync(join(dir, "album"), { recursive: true });
    writeFileSync(join(dir, "game.rbxlx"), "game " + i);
    writeFileSync(join(dir, "album", "a.png"), "picture " + i);
    writeFileSync(join(dir, "album", "notes.json"), "cost " + i);
    return {
      name: `kunde-${i + 1}`,
      dir,
      idea: `Idee ${i}`,
      delivered: true,
      usd: 2,
      unclear: 0,
      credits: { used: 200, left: 250 },
      pictures: join(dir, "album"),
      rehearsal: false,
      ...more,
    };
  });
  return { base, all };
}

test("who judges sees the game and its pictures, and nothing that gives it away", () => {
  const { base, all } = table(6);
  all[5].delivered = false;
  const names = lay(base, all);
  assert.equal(names.length, 5, "what was not delivered cannot be judged");
  for (const g of names)
    assert.deepEqual(readdirSync(join(base, "blind", g)).sort(), [
      "1.png",
      "game.rbxlx",
    ]);
  const sheet = readFileSync(join(base, "blind", "bogen.md"), "utf8");
  assert.doesNotMatch(sheet, /kunde-|Idee \d|\$/);
  assert.throws(() => lay(base, all), /already/, "not shuffled a second time");
});

test("the key opens when every game has a verdict, and then nobody is blind any more", () => {
  const { base, all } = table(3);
  lay(base, all);
  assert.throws(() => open(base, tariff), /spiel-1/);
  say(base, [parse("spiel-1 bilder 4 5 3 ja Die Idee ist neu.")]);
  assert.deepEqual(missing(base), ["spiel-2", "spiel-3"]);
  say(base, [
    parse("spiel-2 bilder 2 1 5 nein"),
    parse("Spiel-3 studio 3 3 3 JA"),
  ]);
  // As long as it is closed one may think again.
  say(base, [parse("spiel-2 bilder 1 1 5 nein Doch nicht.")]);
  const r = open(base, tariff);
  assert.deepEqual(
    [r.bilder.games, r.bilder.lust, r.bilder.nehmen],
    [2, 2.5, 1],
  );
  assert.deepEqual([r.studio.games, r.studio.lust], [1, 3], "never added up");
  assert.equal(r.bilder.tariff.verdict, "unknown");
  assert.throws(() => say(base, [parse("spiel-2 bilder 5 5 5 ja")]), /open/);
  say(base, [parse("spiel-2 studio 5 5 5 ja")]);
  const later = open(base, tariff);
  assert.deepEqual([later.studio.games, later.studio.notBlind], [2, 1]);
  assert.match(told(later, tariff), /davon 1 nicht mehr blind/);
});

test("only people and real bills say whether the credits are enough", () => {
  const { base, all } = table(12);
  // Two orders brought nothing and still cost us.
  all[0].delivered = all[1].delivered = false;
  for (const g of lay(base, all)) say(base, [parse(`${g} studio 4 4 4 ja`)]);
  const r = open(base, tariff);
  assert.equal(r.studio.tariff.verdict, "fits");
  assert.equal(r.studio.tariff.accepted, 10);
  assert.ok(Math.abs(r.studio.tariff.each! - 2.4e6 * 0.9975) < 10);
  assert.equal(r.bilder.tariff.verdict, "unknown");
  assert.match(told(r, tariff), /\*\*Bilder:\*\* niemand/);

  // A rehearsal goes the same way and is never a measurement.
  const play = table(12, { rehearsal: true });
  for (const g of lay(play.base, play.all))
    say(play.base, [parse(`${g} studio 5 5 5 ja`)]);
  const p = open(play.base, tariff);
  assert.equal(p.studio.tariff.verdict, "unknown");
  assert.match(told(p, tariff), /Achtung: 12 von 12/);
});

test("a verdict is complete or it is none", () => {
  for (const bad of [
    "spiel-1 bilder 4 5 ja",
    "spiel-1 gefilmt 4 5 3 ja",
    "spiel-1 bilder 4 6 3 ja",
    "spiel-1 bilder 0 5 3 ja",
    "",
  ])
    assert.throws(() => parse(bad), bad);
  const { base, all } = table(1);
  lay(base, all);
  assert.throws(
    () => say(base, [parse("spiel-9 bilder 1 1 1 ja")]),
    /no spiel-9/,
  );
});
