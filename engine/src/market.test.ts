import { test } from "node:test";
import assert from "node:assert/strict";
import { doings } from "./brain.ts";
import { kindsOf, market, marketFor } from "./market.ts";
import { craftFor } from "./techniques.ts";

test("an idea finds the kinds of game it stands next to", () => {
  const first = (said: string) => kindsOf([said])[0]?.name;
  assert.equal(first("Ein Freizeitpark, den man selbst baut"), "Tycoon");
  assert.equal(
    first("You are an ant and carry crumbs home"),
    "Living as an animal",
  );
  assert.equal(first("Horror im Möbelhaus"), "Escape and horror");
  assert.equal(first("A tower defense game with penguins"), "Tower defense");
  // Everything one can do in a game has a kind, so no idea stands without numbers.
  for (const act of doings) assert.ok(market.does[act], act);
});

test("each role gets the numbers for its own decision", () => {
  const said = ["+1 speed tycoon where you steal eggs"];
  const concept = marketFor("concept", said).market;
  assert.match(concept.around![0].crowd!, /half year/);
  assert.ok(concept.trends!.some((t) => /needs a reason of its own/.test(t)));
  assert.equal(concept.reach, undefined);
  const lead = marketFor("lead", said).market;
  assert.match(lead.around![0].room!, /servers hold/);
  assert.match(lead.around![0].shop!, /Robux/);
  assert.match(lead.reach!, /newcomers/);
  assert.equal(marketFor("critic", said).market.trends, undefined);
});

test("a game without a shop hears nothing about prices", () => {
  const lead = JSON.stringify(marketFor("lead", ["A tycoon without a shop"]));
  assert.doesNotMatch(lead, /Robux|buying/);
});

test("the numbers name no game and never claim to be a cause", () => {
  assert.match(market.note, /not causes/);
  assert.match(
    craftFor("concept", ["A tycoon"]).marketRule!,
    /not what is fun/,
  );
  const text = JSON.stringify(market).toLowerCase();
  for (const name of ["roblox.com", "blox fruits", "brainrot", "brookhaven"])
    assert.ok(!text.includes(name), name);
  // Whoever draws the map or a thing does not decide about the market.
  assert.ok(!("market" in craftFor("map", ["A tycoon"])));
});
