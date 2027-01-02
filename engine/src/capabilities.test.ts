import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  find,
  heard,
  listed,
  planFor,
  shelfOf,
  tellPlan,
} from "./capabilities.ts";
import { loadLibrary, type LibrarySystem } from "./library.ts";
import { beginVision, type Item, type Vision } from "./vision.ts";

const shelf = shelfOf();
const wish = (force: Item["force"], ...what: string[]): Item[] =>
  what.map((w, i) => ({ id: `${force}-${i}`, what: w, force, from: "said" }));
const vision = (...items: Item[]): Vision => ({
  ...beginVision(items.map((i) => i.what).join(". ")),
  items,
});
type Row = { ask: string; want?: string[]; not?: string[]; none?: boolean };
const questions = JSON.parse(
  readFileSync(new URL("../research/questions.json", import.meta.url), "utf8"),
) as { tune: Row[]; test: Row[] };

test("what people ask for in German and English is found", () => {
  for (const rows of [questions.tune, questions.test]) {
    const asked = rows.filter((r) => r.want);
    const hit = asked.filter((r) =>
      find(shelf, r.ask)
        .hits.slice(0, 3)
        .some((h) => r.want!.includes(h.id)),
    );
    assert.ok(
      hit.length / asked.length >= 0.9,
      `${hit.length}/${asked.length}`,
    );
    for (const r of rows) {
      const { hits, sure } = find(shelf, r.ask);
      if (r.not)
        assert.deepEqual(
          hits.filter((h) => r.not!.includes(h.id)),
          [],
          r.ask,
        );
      // Something nobody built yet is never sold as ready.
      if (r.none) assert.notEqual(sure, "good", r.ask);
    }
  }
});
test("a no is heard to its end and not further", () => {
  assert.deepEqual(heard("Ohne Shop, aber mit Haustieren"), {
    wants: ", aber mit Haustieren",
    without: ["Shop"],
  });
  assert.deepEqual(heard("no pets and no trading, just racing").without, [
    "pets",
    "trading",
  ]);
  // Not only a shop is a shop.
  assert.deepEqual(heard("Nicht nur ein Shop").without, []);
  assert.deepEqual(heard("Mit einem Inventar").without, []);
});
test("an order without an inventory gets none, whoever would bring it", () => {
  const plan = planFor(
    shelf,
    vision(
      ...wish("must", "Spieler sammeln Beeren ein und verkaufen sie im Laden"),
      ...wish("never", "Kein Inventar"),
    ),
  );
  assert.deepEqual(plan.never[0].out.includes("player/inventory"), true);
  assert.ok(!plan.needs.some((n) => n.take.includes("player/inventory")));
  const told = JSON.stringify(tellPlan(shelf, plan).wishes);
  assert.doesNotMatch(told, /player\/inventory/);
});
test("a rare wish is not pushed out by loud ones", () => {
  const rare = "Gänge, in denen Lampen flackern";
  const loud =
    "Spieler kaufen im Shop mit Münzen Upgrades und Münzen und Shops";
  const plan = planFor(shelf, vision(...wish("must", loud, rare)));
  assert.ok(
    plan.needs[1].take.some((id) => /lamps|lighting|building/.test(id)),
    plan.needs[1].take.join(),
  );
  assert.ok(plan.needs[0].take.includes("economy/shop"));
});
test("what we assumed stays told apart from what they said", () => {
  const v = vision(...wish("must", "A shop"), {
    id: "ours",
    what: "A daily gift",
    force: "wish",
    from: "assumed",
  });
  const plan = planFor(shelf, v);
  assert.deepEqual(
    plan.needs.map((n) => n.from),
    ["said", "assumed"],
  );
});
test("a hit says what comes along, what is there already and what it cannot stand", () => {
  const trade = find(shelf, "economy/trade").hits[0];
  assert.ok(trade.brings?.includes("core/save"));
  const there = find(shelf, "economy/trade", { there: trade.brings });
  assert.equal(there.hits[0].brings, undefined);
  assert.ok(
    find(shelf, "world/triggers").hits[0].notWith?.includes("story/objectives"),
  );
});
test("own modules of the project are found, research candidates never", () => {
  const files = new Map([
    ["modules/server/EchoNet.luau", "--!strict\nlocal M = {}\nreturn M"],
    [
      "modules/server/EchoNet.json",
      JSON.stringify({
        purpose: "Players weave a net of light that catches tones",
      }),
    ],
  ]);
  const own = shelfOf({ files });
  assert.equal(
    find(own, "a net of light that catches tones").hits[0].id,
    "modules/server/EchoNet.luau",
  );
  const library = loadLibrary();
  for (const e of shelf.all)
    assert.ok(e.kind === "learned" || library.has(e.id), e.id);
});
test("with thousands of parts the rules stay small and the search stays quick", () => {
  const library = new Map<string, LibrarySystem>(loadLibrary());
  const real = [...library.values()];
  for (let i = 0; library.size < 3000; i++) {
    const s = real[i % real.length];
    const id = `${s.id.split("/")[0]}/x${i}`;
    library.set(id, {
      ...s,
      id,
      title: "Part " + i,
      dependsOn: [],
      summary: s.summary.replace(/\b[a-z]{6,}\b/g, (w) => w + (i % 97)),
    });
  }
  assert.ok(listed(library, "list").length > 300_000);
  assert.ok(listed(library, "both").length < 7_000);
  // As long as it is short, everything is in it as before.
  const few = new Map([...loadLibrary()].slice(0, 60));
  assert.equal(listed(few, "both"), listed(few, "list"));
  // A full library still says of every part what it does, in fewer words.
  const now = listed(loadLibrary(), "both").split("\n");
  assert.ok(now.join("\n").length <= 18_000);
  for (const id of loadLibrary().keys())
    assert.ok(
      now.find((l) => l.startsWith(`- ${id}: `))!.length > id.length + 15,
      id,
    );
  const big = shelfOf({ library });
  const at = performance.now();
  for (let i = 0; i < 20; i++) find(big, "Haustiere tauschen");
  assert.ok((performance.now() - at) / 20 < 100);
  assert.ok(
    find(big, "Haustiere tauschen")
      .hits.slice(0, 3)
      .some((h) => h.id === "economy/trade"),
  );
});
