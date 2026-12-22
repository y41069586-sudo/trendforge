import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { World, validateWorld } from "./world.ts";
import { arrange } from "./layout.ts";
import { loadPlaces, placeFor, Place } from "./places.ts";
import { checkPlace, trial } from "./place-check.ts";
import { planRooms, unknownPlaces } from "./room-plan.ts";
import { compileRoute } from "./route.ts";
import { audit } from "./quality.ts";
import { parseSpec } from "./spec.ts";
import { fixture } from "./fixture.ts";
import { generate } from "./pipeline.ts";
import { pose, turnForm } from "./shapes.ts";
import { Scene, type Part } from "./scene.ts";
import { readScene } from "./measure.ts";

const forge = () =>
  JSON.parse(
    readFileSync(new URL("./fixtures/forge.json", import.meta.url), "utf8"),
  ) as { id: string; models: { key: string; parts: string[] }[] } & Record<
    string,
    unknown
  >;

test("round and sloped parts are hit where they are, not at their bounds", () => {
  const scene = (form: Parameters<typeof pose>[0]) => {
    const { shape, size, rotation } = pose(form, [4, 4, 4]);
    return new Scene({
      parts: [
        {
          room: "",
          name: "Item_X",
          size: size as Part["size"],
          cframe: [0, 2, 0, ...rotation],
          color: [1, 1, 1],
          material: "Metal",
          collide: true,
          shape: shape as Part["shape"],
        },
      ],
    });
  };
  // Straight down next to the corner of the bounding box.
  const down = (form: Parameters<typeof pose>[0], x: number, z: number) =>
    scene(form).cast([x, 10, z], [0, -1, 0], 20)?.distance;
  assert.equal(down(undefined, 1.8, 1.8), 6);
  assert.equal(down("round", 1.8, 1.8), undefined);
  assert.equal(down("ball", 1.8, 1.8), undefined);
  assert.ok(Math.abs(down("ball", 0, 0)! - 6) < 1e-6);
  assert.ok(Math.abs(down("round", 0, 0)! - 6) < 1e-6);
  // The four slopes rise in four different directions.
  const heights = ([0, 1, 2, 3] as const).map((i) =>
    [
      [0, -1.5],
      [1.5, 0],
      [0, 1.5],
      [-1.5, 0],
    ].map(([x, z]) => 10 - down(`slope${i}`, x, z)!),
  );
  assert.equal(
    new Set(heights.map((row) => row.indexOf(Math.max(...row)))).size,
    4,
  );
  for (const i of [0, 1, 2, 3] as const)
    assert.equal(turnForm(turnForm(`slope${i}`, 1), 3), `slope${i}`);
});

test("every design on the shelf passes its own check and is found by its words", () => {
  const places = loadPlaces();
  assert.ok(places.length >= 10);
  assert.equal(
    new Set(places.flatMap((p) => p.models.map((m) => m.key))).size,
    places.flatMap((p) => p.models).length,
  );
  for (const place of places) {
    const result = checkPlace(place);
    assert.deepEqual(result.findings, [], place.id);
    for (const word of place.words)
      assert.equal(placeFor(word, places)?.id, place.id, word);
  }
  assert.equal(placeFor("Old Pirate Ship Deck", places)?.id, "PirateCabin");
  assert.equal(placeFor("Barrier", places), undefined);
});

test("the check names loose, hidden, oversized and misplaced parts", () => {
  const broken = (change: (p: ReturnType<typeof forge>) => void) => {
    const p = forge();
    change(p);
    return checkPlace(p).findings.join("\n");
  };
  assert.equal(
    broken(() => {}),
    "",
  );
  assert.match(
    broken((p) => p.models[1].parts.push("0 9 0 1 1 1 ffffff")),
    /AnvilStump: part 5 touches no other part/,
  );
  assert.match(
    broken((p) => p.models[1].parts.push("0 1 0 30 2 1 ffffff")),
    /AnvilStump: .* too large for a floor object/,
  );
  assert.match(
    broken((p) => (p.models[1].key = "Crate")),
    /Crate: name is taken by the library/,
  );
  assert.match(
    broken((p) => ((p.zones as string[])[1] += "; Unicorn 3 3 0")),
    /Unknown model Unicorn/,
  );
  assert.match(
    broken(
      (p) =>
        ((p.zones as string[])[0] =
          "ForgeHearth 6 2.4 0; ForgeHearth 6 3 0; AnvilStump 6 3 0; QuenchBarrel 6 3 0"),
    ),
    /Zone 1: no room for/,
  );
  assert.match(
    broken((p) => (p.words = ["room"])),
    /too general/,
  );
  assert.match(
    broken((p) => delete p.zones),
    /zones/,
  );
});

test("unknown rooms take a design, known ones keep their function", () => {
  const w = World.parse({
    seed: 3,
    spawn: "A",
    rooms: ["Bank Vault", "Library", "Crystal Observatory", "Marktplatz"].map(
      (sign, i) => ({
        id: "ABCD"[i],
        sign,
        kind: "room",
        x: i,
        z: 0,
        light: 2,
      }),
    ),
    links: ["AB", "BC", "CD"].map((s) => ({ from: s[0], to: s[1] })),
  });
  const { world, changes } = planRooms(w);
  assert.deepEqual(
    changes.map((c) => c.group),
    ["Vault", "study", "MarketSquare"],
  );
  assert.deepEqual(
    world.places?.map((p) => p.id),
    ["Vault", "MarketSquare"],
  );
  assert.equal(world.rooms[3].kind, "yard");
  assert.deepEqual(
    unknownPlaces(w).map((u) => [u.label, u.rooms]),
    [["Crystal Observatory", ["C"]]],
  );
  // A stored world builds without the shelf, and planning again changes nothing.
  validateWorld(world, []);
  assert.deepEqual(planRooms(world, []).changes, []);
  // Rooms that only name a design get it attached.
  const named = structuredClone(world);
  delete named.places;
  assert.deepEqual(planRooms(named).world.places, world.places);
});

test("designs stay clear of doors and the middle in every rotation", () => {
  for (const place of loadPlaces())
    for (let seed = 0; seed < 4; seed++) {
      const w = trial(place, seed, [seed, (seed + 1) % 4]);
      const spec = parseSpec({
        version: 3,
        meta: {
          title: "Trial",
          pitch: "x",
          genres: ["x"],
          theme: "x",
          source: { kind: "prompt", prompt: "x" },
        },
        design: { coreLoop: "x", sessionMinutes: 5 },
        systems: [{ id: "world/atmosphere" }],
        world: w,
      });
      assert.deepEqual(
        audit(spec).findings.filter((f) => f.includes("Main")),
        [],
        place.id,
      );
    }
});

const local = { skip: !process.env.RISEBRICK_TYPES };
test(
  "a new kind of place is designed, corrected and reused",
  local,
  async () => {
    const base = mkdtempSync(join(tmpdir(), "place-"));
    const route = compileRoute("Library → Pirate Cabin → Library");
    route.world.rooms[2].sign = "Blacksmith";
    route.tests = [{ metric: "rooms", op: "eq", value: 3 }];
    const spec = parseSpec(route);
    const requests: { findings?: string[]; example?: { id: string } }[] = [];
    const recorded = () => {
      const m = fixture(spec),
        send = m.complete;
      m.complete = async (text, signal) => {
        const { agent, data } = JSON.parse(
          JSON.parse(text).messages[0].content,
        );
        if (agent === "level-builder")
          assert.equal(
            "places" in data.schema.properties.world.properties,
            false,
          );
        if (agent !== "place-designer") return send(text, signal);
        requests.push(data);
        const answer = forge();
        // The first recorded answer contains a floating hammer.
        if (!data.findings) answer.models[1].parts.push("0 9 0 1 1 1 ffffff");
        return {
          text: JSON.stringify(answer),
          stop: "end_turn",
          input: 40,
          output: 20,
          usd: 0,
        };
      };
      return m;
    };
    const prompt = "An evening walk from the library to a pirate smithy";
    const first = await generate({ prompt }, { model: recorded(), base });
    assert.equal(
      first.report.status,
      "local-pass",
      JSON.stringify(first.report.issues),
    );
    assert.equal(requests.length, 2);
    assert.ok(requests[0].example);
    assert.match(requests[1].findings!.join(), /AnvilStump: part 5/);
    const stored = readdirSync(join(base, "skills/places"));
    assert.deepEqual(stored.sort(), ["Forge.json", "origins.jsonl"]);
    const built = JSON.parse(
      readFileSync(join(first.dir, "spec.json"), "utf8"),
    );
    assert.deepEqual(built.world.places.map((p: Place) => p.id).sort(), [
      "Forge",
      "PirateCabin",
    ]);
    const second = await generate(
      { prompt: "Another walk to a smithy" },
      { model: recorded(), base },
    );
    assert.equal(
      second.report.status,
      "local-pass",
      JSON.stringify(second.report.issues),
    );
    assert.equal(requests.length, 2);
  },
);
