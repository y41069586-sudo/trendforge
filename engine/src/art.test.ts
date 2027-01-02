import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  type Art,
  artHow,
  artLight,
  artRequest,
  directArt,
  landWanted,
  looksNear,
  looksWished,
  measureArt,
  offArt,
  reviewArt,
} from "./art.ts";
import type { Concept } from "./concept.ts";
import { reviewSheet, sheetRequest, StyleSheet } from "./stylesheet.ts";

const json = (path: string) =>
  JSON.parse(readFileSync(new URL("../" + path, import.meta.url), "utf8"));
const concept = json("concepts/beweis/park/concepts.json").concepts[0]
  .concept as Concept;
const base: Art = {
  asked: null,
  family: "polished-stylised",
  own: "Machines are worked out like on an airfield in summer, the land behind them is broad and calm like a painted backdrop.",
  why: "Who wants to be a pilot wants to climb into something that could really take off. In a thick toy the wish turns into a joke within the first look.",
  against: [
    {
      family: "classic-studs",
      because: "A machine of studs is a toy set, nobody masters a toy.",
    },
    {
      family: "lifelike",
      because: "A whole island cannot be kept at that level on a phone.",
    },
  ],
  dials: {
    fidelity: 0.65,
    detail: 0.75,
    curves: 0.75,
    texture: 0.5,
    saturation: 0.45,
  },
  proportions: "true",
  budget: {
    near: "Aircraft, their cockpits and the hangar one starts in, because one walks around them.",
    middle: "Clean buildings with real windows, few props.",
    far: "Ridges behind each other in haze, light on the water.",
  },
  light:
    "Late morning sun from the left, warm on metal, blue shadows, a bank of dark cloud far out.",
  readable:
    "Aircraft carry one clean colour with markings, land is muted, danger flashes white and moves.",
  cheap:
    "Short barrels with thick wings. Bodies are hulls after real measures.",
};
const but = (change: Partial<Art>): Art => ({ ...base, ...change });

test("what the customer says about looks is heard, also what they refuse", () => {
  const says = (...said: string[]) => looksWished(said).map((w) => w.says);
  assert.deepEqual(
    says("Ich will Pilot sein und durch ein Gewitter fliegen."),
    [],
  );
  assert.deepEqual(says("A slightly realistic harbour"), [
    "slightly realistic",
  ]);
  assert.deepEqual(says("Bitte nicht so klotzig und nicht kindlich"), [
    "not klotzig",
    "not kindlich",
  ]);
  assert.deepEqual(says("Avoid the current miniature toy-like look"), [
    "not toy-like",
  ]);
  // A block of houses and a studio are no style.
  assert.deepEqual(says("Run a studio in a city block"), []);
});

test("a wish about looks binds the direction, everything else is free", () => {
  assert.deepEqual(reviewArt(base, ["Let me be a pilot"]).findings, []);
  const said = ["Let me be a pilot. Please low poly."];
  const { findings } = reviewArt(base, said);
  assert.match(findings.join("\n"), /asked: the customer spoke about looks/);
  assert.match(findings.join("\n"), /low poly.*wished for/);
  assert.match(
    reviewArt(but({ asked: "make it shiny" }), [
      "Let me be a pilot",
    ]).findings.join(),
    /never said this/,
  );
  const blocks = but({
    asked: "mit Noppen",
    family: "classic-studs",
    against: base.against.slice(1).concat({
      family: "low-poly",
      because: "It has no bricks to stack and take apart.",
    }),
    dials: {
      fidelity: 0.1,
      detail: 0.3,
      curves: 0.1,
      texture: 0.1,
      saturation: 0.8,
    },
    proportions: "exaggerated",
  });
  assert.deepEqual(reviewArt(blocks, ["Ein Turm mit Noppen"]).findings, []);
});

test("a direction does not contradict itself", () => {
  const said = ["Let me be a pilot"];
  const toy = reviewArt(but({ proportions: "exaggerated" }), said).findings;
  assert.match(toy.join(), /is a toy/);
  const name = reviewArt(but({ family: "voxel" }), said).findings.join("\n");
  assert.match(name, /is no voxel any more/);
});

test("the request keeps play and look apart and shows many looks", () => {
  const r = artRequest(concept, ["Let me be a pilot"]);
  assert.equal(r.families.length, 11);
  assert.ok(Object.keys(r.seen.all).length >= 10);
  assert.ok(r.seen.examples.length >= 2);
  // Studied games teach their look, their names stay here.
  assert.doesNotMatch(
    JSON.stringify(looksNear("fly a plane")),
    /roblox\.com|title/,
  );
});

test("studs are told only to whoever chose them", () => {
  const of = (a: Art) => artHow(a).join("\n");
  assert.match(of(base), /No studs/);
  assert.match(of(base), /hull for bodies/);
  assert.match(of(base), /Proportions are true/);
  const studs = of(
    but({
      family: "classic-studs",
      dials: {
        fidelity: 0.1,
        detail: 0.2,
        curves: 0.1,
        texture: 0,
        saturation: 0.9,
      },
    }),
  );
  assert.match(studs, /shows studs/);
  assert.doesNotMatch(studs, /No studs|hull for bodies/);
  assert.equal(artLight(base).style, "realistic");
});

test("the look is chosen for the idea and measured, blocks are no default", () => {
  const box = (name: string, color = "20c020", material = "Plastic") =>
    [
      name,
      Array.from(
        { length: 8 },
        (_, i) => `box|0,${i},0|4,1,4|${color}|${material}`,
      ),
    ] as const;
  const toy = Object.fromEntries(["A", "B", "C", "D", "E"].map((n) => box(n)));
  const seen = offArt(base, toy).join("\n");
  assert.match(seen, /made of Plastic/);
  assert.match(seen, /have a curve/);
  assert.match(seen, /saturated/);
  assert.equal(measureArt(toy).curved, 0);
  const fine = {
    ...Object.fromEntries(
      ["Shed", "Quay", "Crate"].map((n) => box(n, "9aa3a0", "Concrete")),
    ),
    Plane: { figure: { pieces: [] } },
    Boat: { figure: { pieces: [] } },
  };
  assert.deepEqual(offArt(base, fine), []);
  // The same boxes are right where blocks are the choice.
  assert.deepEqual(
    offArt(
      but({
        family: "classic-studs",
        dials: {
          fidelity: 0.1,
          detail: 0.2,
          curves: 0.1,
          texture: 0,
          saturation: 0.95,
        },
      }),
      toy,
    ),
    [],
  );
});

test("the page of a game follows the direction, old pages stay valid", () => {
  const old = json("concepts/beweis/park/stylesheet.json");
  assert.ok(StyleSheet.safeParse(old).success);
  const r = sheetRequest(concept, [], { art: base });
  assert.match(JSON.stringify(r.rules), /art wins/);
  assert.doesNotMatch(JSON.stringify(r.rules), /exaggerate one thing/);
  assert.ok(!("art" in (r.schema.properties as object)));
  const got = reviewSheet(
    {
      ...old,
      materials: [{ ...old.materials[0], roblox: "Plastic" }, old.materials[1]],
    },
    concept,
    [],
    [],
    base,
  );
  assert.match(got.findings.join("\n"), /Plastic shows studs/);
  assert.equal(got.sheet?.art?.family, "polished-stylised");
});

test("a direction is asked for again until it holds", async () => {
  const asked: unknown[] = [];
  const got = await directArt({
    concept,
    said: ["Let me be a pilot"],
    ask: async (data) => {
      asked.push(data);
      return asked.length === 1 ? but({ proportions: "exaggerated" }) : base;
    },
  });
  assert.equal(asked.length, 2);
  assert.equal(got.proportions, "true");
});

test("outside a natural look asks for grown land, blocks keep their plate", () => {
  const sea = { surround: "sea" };
  assert.match(landWanted(base, sea).join(), /site\.land is missing/);
  assert.deepEqual(landWanted(base, { ...sea, land: {} }), []);
  assert.deepEqual(landWanted(base, { surround: "walls" }), []);
  assert.deepEqual(landWanted(but({ family: "classic-studs" }), sea), []);
});
