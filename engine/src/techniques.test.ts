import assert from "node:assert/strict";
import { test } from "node:test";
import { conceptRequest, critiqueRequest, type Wish } from "./concept.ts";
import { reviewNumbers, type Numbers } from "./pace.ts";
import { craftFor, techniques, videos } from "./techniques.ts";

test("every technique has a source and says how sure it is", () => {
  assert.equal(new Set(techniques.map((t) => t.id)).size, techniques.length);
  for (const t of techniques)
    if (t.evidence === "official-documentation")
      assert.ok(t.sources.some((s) => s.includes("create.roblox.com/docs")));
  // A video is only a source if it is in the list of what was looked at.
  const known = new Set(videos.map((v) => v.id));
  for (const s of techniques.flatMap((t) => t.sources))
    if (s.includes("youtube.com/watch"))
      assert.ok(known.has(new URL(s).searchParams.get("v")!), s);
  assert.ok(videos.length >= 20);
});
test("every role gets its rules and the wish of the customer beats them", () => {
  for (const part of ["concept", "lead", "map", "things", "critic"] as const)
    assert.ok(craftFor(part, ["Build a farm"]).craft.length >= 1, part);
  const wish = { said: ["Build a bakery that grows"] } as Wish;
  for (const request of [
    conceptRequest(wish, { size: 3 }),
    critiqueRequest(wish, []),
  ])
    assert.deepEqual(request.craft, craftFor("concept", wish.said).craft);
  const all = craftFor("lead", ["A quiet island"]).craft;
  const quiet = craftFor("lead", ["A quiet island without shop"]).craft;
  assert.ok(quiet.length < all.length);
  assert.ok(!quiet.some((r) => r.includes("Robux")));
});
test("upgrades that are only a higher number are refused", () => {
  const numbers = (gives: string[]): Numbers => ({
    unit: "rounds",
    repeat: 20,
    minutes: 30,
    slow: { progress: 1, coins: 50 },
    fast: { progress: 1, coins: 200 },
    why: "Counted by hand for this test",
    goals: [
      ...gives.map((g, i) => ({
        what: `Purchase ${i + 1}`,
        by: "coins" as const,
        values: [50 * 3 ** i, 100 * 3 ** i],
        again: true,
        gives: g,
        in: "core/x.prices",
      })),
    ],
  });
  const said = (gives: string[]) =>
    reviewNumbers(numbers(gives), 20).findings.filter((f) =>
      f.includes("only a higher number"),
    );
  assert.equal(
    said(["+10% coins", "2x speed", "more coins per second"]).length,
    1,
  );
  assert.equal(said(["A second oven", "Shelves full of bread"]).length, 0);
  // One plain boost among things to see is fine.
  assert.equal(
    said(["+10% coins", "A second oven", "A sign on the roof"]).length,
    0,
  );
});
