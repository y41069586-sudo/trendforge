import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { castGame, figuresRequest, reviewFigures, roughOf } from "./cast.ts";
import { lacks, roughNames, roughThings, starsOf, vaulted } from "./detail.ts";
import { thingsOf } from "./fitting.ts";
import type { GameSpec } from "./spec.ts";

const pilot: GameSpec = JSON.parse(
  readFileSync(
    new URL(
      "../concepts/pilot/spiele/keep-it-flying/spec.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
/** The same game with one thing drawn as its stand-in of plain parts. */
const draft = (...names: string[]) => {
  const out = structuredClone(pilot);
  for (const n of names) delete out.world!.site!.figures![n];
  return out;
};
const idea = { said: ["You are the pilot"], idea: {} };

test("finds what players sit in, steer, carry and stand at, in any system", () => {
  const stars = new Map(starsOf(pilot).map((s) => [s.name, s]));
  assert.equal(stars.get("OwnCar")?.close, "inside");
  assert.equal(stars.get("CarWheel")?.close, "hands");
  assert.equal(stars.get("Extinguisher")?.close, "used");
  // Placed by the map where a step of the story happens, named by nobody.
  assert.match(stars.get("FlatNight")?.used ?? "", /alarm/);
  // What passes far below is scenery.
  assert.ok(!stars.has("PineGroup") && !stars.has("SedanBlue"));
});

test("what a mechanic of its own names is looked at, first of all what one drives", () => {
  const own = structuredClone(pilot);
  const wide = Object.entries(own.world!.site!.models!).find(([, lines]) =>
    lines.some((l) => Number(l.split("|")[2]?.split(",")[0]) > 30),
  )![0];
  own.custom = [
    {
      name: "Rolling",
      purpose: "A pile leans",
      config: {
        vehicle: "SedanBlue",
        pieces: ["ParasolCoral"],
        houses: [wide],
      },
    },
  ] as unknown as GameSpec["custom"];
  const stars = new Map(starsOf(own).map((s) => [s.name, s]));
  assert.equal(stars.get("SedanBlue")?.close, "inside");
  assert.match(
    stars.get("ParasolCoral")?.used ?? "",
    /Rolling uses it as pieces/,
  );
  // A house along the way belongs to the place.
  assert.ok(!/Rolling/.test(stars.get(wide)?.used ?? ""));
});

test("a finished game passes, a car of blocks is a prototype", () => {
  assert.deepEqual(roughThings(pilot), []);
  const found = roughThings(draft("OwnCar", "CarWheel", "CoffeeCup"));
  assert.equal(found.length, 3);
  assert.match(found[0], /OwnCar .*plain blocks/);
  assert.match(found[2], /CoffeeCup .*4 details, at least 9/);
});

test("a car with nothing before the seat is noticed however good it looks outside", () => {
  const bare = structuredClone(pilot);
  const car = bare.world!.site!.figures!.OwnCar;
  car.pieces = car.pieces.filter((p) => {
    if (p.kind === "hull") return true;
    const at = "at" in p ? p.at : undefined;
    return !!at && (at[2] < -3.5 || at[2] > -1.4);
  });
  const star = starsOf(bare).find((s) => s.name === "OwnCar")!;
  assert.match(lacks(bare, star).join(), /details in front/);
});

test("a cockpit without its screens and levers is noticed", () => {
  const bare = structuredClone(pilot);
  const deck = bare.systems.find((s) => s.id === "vehicle/deck")!.config!;
  const area = bare.world!.rooms.find((r) => r.id === deck.deck)!.area!;
  deck.screens = [];
  area.set = area.set!.slice(0, 1);
  assert.match(roughThings(bare).join(), /cockpit around/);
});

test("a cockpit needs buttons that work, soft shapes and no glass of a fighter", () => {
  const spec = structuredClone(pilot);
  const deck = spec.systems.find((s) => s.id === "vehicle/deck")!.config!;
  assert.deepEqual(roughThings(spec), []);
  (deck.screens as object[]).push({ show: "glass", at: [0, 5, -57] });
  deck.buttons = [];
  for (const name of ["SeatRow", "CabinLining", "Galley", "PilotSeat"])
    delete spec.world!.site!.figures![name];
  const found = roughThings(spec).join("\n");
  assert.match(found, /0 buttons in the cockpit/);
  assert.match(found, /fighter jet/);
  assert.match(found, /plain blocks: .*SeatRow/);
  spec.meta.pitch = "Fly a fighter through the canyon";
  assert.doesNotMatch(roughThings(spec).join(), /green glass/);
});

test("parts somebody saw from close and found ready are no plain blocks", () => {
  const names = ["SeatRow", "CabinLining", "Galley", "PilotSeat"];
  const spec = draft(...names);
  assert.match(roughThings(spec).join(), /plain blocks/);
  // Praise for something else does not help them.
  assert.match(roughThings(spec, ["Fan"]).join(), /plain blocks/);
  assert.doesNotMatch(roughThings(spec, names).join(), /plain blocks/);
});

test("what is rough goes by its name to whoever can sculpt it", () => {
  assert.deepEqual(roughNames(pilot), []);
  const names = ["SeatRow", "CabinLining", "Galley", "PilotSeat"];
  const spec = draft(...names);
  const found = roughNames(spec).map((r) => r.name);
  for (const name of names) assert.ok(found.includes(name), name);
  // And all of it is tried on before anybody compares the whole game.
  const tried = thingsOf(spec).map((t) => t.name);
  for (const name of names) assert.ok(tried.includes(name), name);
  assert.deepEqual(roughNames(spec, found), []);
});

test("a hull bent out of leaning plates is round, a box of plates is not", () => {
  const plate = (roll: number, thick = 0.3) =>
    `box|0,4,0|2.2,${thick},8|c9c2ae|Metal|0,0,${roll}`;
  const around = Array.from({ length: 24 }, (_, i) => plate(i * 15));
  assert.ok(vaulted(around));
  assert.ok(!vaulted(around.map((_, i) => plate((i % 4) * 90))));
  assert.ok(!vaulted(around.map((_, i) => plate(i * 15, 2))));
});

test("an old plane has needles, no flat screens", () => {
  const spec = structuredClone(pilot);
  const deck = spec.systems.find((s) => s.id === "vehicle/deck")!.config!;
  assert.doesNotMatch(roughThings(spec).join(), /round instruments/);
  spec.meta.theme = "An old yellow propeller plane in a storm";
  assert.match(roughThings(spec).join(), /round instruments with needles/);
  deck.screens = (deck.screens as { show: string }[]).map((s) =>
    /flight|map|engines|mode|computer|side/.test(s.show)
      ? { ...s, show: "dial", of: "speed" }
      : s,
  );
  assert.doesNotMatch(roughThings(spec).join(), /round instruments/);
});

test("drafts are handed to the sculptor and only worked out things come back", async () => {
  const spec = draft("CoffeeCup", "CarWheel");
  const asked = roughOf(spec);
  assert.deepEqual(asked.map((a) => a.name).sort(), ["CarWheel", "CoffeeCup"]);
  const request = figuresRequest(idea, asked, {});
  assert.match(JSON.stringify(request), /Is a prototype now/);
  assert.ok("detail" in request);
  const { CarWheel, CoffeeCup } = pilot.world!.site!.figures!;
  const poor = { ...CoffeeCup, pieces: CoffeeCup.pieces.slice(0, 2) };
  const because = "Round things a pilot knows";
  assert.match(
    reviewFigures(
      { figures: { CarWheel, CoffeeCup: poor }, because },
      asked,
      spec,
    ).findings.join(),
    /CoffeeCup: it has 2 details/,
  );
  assert.match(
    reviewFigures(
      { figures: { CarWheel }, because },
      asked,
      spec,
    ).findings.join(),
    /CoffeeCup is still a prototype/,
  );
  const roles: string[] = [];
  const cast = await castGame({
    idea,
    spec,
    planned: false,
    ask: async (role, data) => {
      roles.push(role);
      if (role === "animator")
        return {
          scenes: spec.systems.find((s) => s.id === "fx/scenes")!.config!
            .scenes,
          because: "The scenes of the game stay as they are.",
        };
      const names = (data as { figures: { name: string }[] }).figures;
      return names.some((f) => f.name === "CoffeeCup")
        ? { figures: { CarWheel, CoffeeCup }, because }
        : { figures: {}, because };
    },
    until: async (ask, check) => {
      const result = check(await ask());
      return { ...result, findings: [] };
    },
  });
  assert.ok(roles.filter((r) => r === "sculptor").length >= 1);
  assert.ok(cast.figures.CoffeeCup && cast.figures.CarWheel);
});
