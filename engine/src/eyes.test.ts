import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { sample } from "./story-sample.ts";
import { fileURLToPath } from "node:url";
import { type Design, lookAt, redraw, type Studio } from "./blueprint.ts";
import {
  type Critique,
  type Looked,
  afterLook,
  maxLooks,
  reviewCritique,
  shotsOf,
  taught,
  twice,
} from "./eyes.ts";
import { paint } from "./paint.ts";
import { runsOf } from "./moments.ts";
import { type Turn, picturesOf, showPictures } from "./llm.ts";
import { plainThings } from "./plain.ts";
import { chosenOf } from "./session.ts";
import type { GameSpec } from "./spec.ts";
import { World, validateWorld } from "./world.ts";

const egg = fileURLToPath(new URL("../concepts/wurf-ei", import.meta.url));
const stored = (file: string) =>
  JSON.parse(readFileSync(join(egg, "spiele/egg-up", file), "utf8"));
const spec = stored("spec.json") as GameSpec;
const must = (picture: string, weight: "must" | "nice" = "must") => ({
  picture,
  seen: "On the left there is a bare box without a door",
  why: "Nobody understands what it is there for",
  change: "Shop gets an awning, goods and a keeper",
  weight,
});
/** Every rule people taught us, answered. */
const held = () =>
  taught.map((rule) => ({
    rule,
    holds: "yes" as const,
    picture: "start",
    seen: "It can be seen in the middle of the picture",
  }));

test("a drawing that dies once is drawn again, only a second time it is lost", async () => {
  let n = 0;
  const drawn = await twice(async () => {
    if (++n === 1) throw Error("out of memory");
    return "picture";
  });
  assert.deepEqual([drawn, n], ["picture", 2]);
  await assert.rejects(twice(async () => Promise.reject(Error("broken"))));
});

test("the critic answers every rule by itself and a broken one becomes a must", () => {
  const pictures = [{ name: "start", shows: "The start", file: "a.png" }];
  const check = (answer: object) =>
    reviewCritique(answer, pictures, false, false, taught, ["Desk"]).findings;
  assert.ok(taught.includes("seat-of-who-steers"));
  assert.deepEqual(check({ findings: [], rules: held() }), []);
  assert.match(check({ findings: [] }).join(), /not answered: .*seat-of-who/);
  const broken = held().map((r, i) => (i ? r : { ...r, holds: "no" }));
  assert.match(check({ findings: [], rules: broken }).join(), /as a must/);
  assert.deepEqual(check({ findings: [must("start")], rules: broken }), []);
  const lie = held().map((r, i) => (i ? r : { ...r, picture: "moon" }));
  assert.match(check({ findings: [], rules: lie }).join(), /no picture moon/);
  const thing = (name?: string) => ({
    rules: held(),
    findings: [{ ...must("start"), part: "thing", thing: name }],
  });
  assert.match(check(thing("Chair")).join(), /name of the model/);
  assert.deepEqual(check(thing("Desk")), []);
});

test("eyes go where players go: into the seat and up to what a step asks for", () => {
  const plane = JSON.parse(
    readFileSync(
      fileURLToPath(
        new URL(
          "../concepts/pilot/spiele/keep-it-flying/spec.json",
          import.meta.url,
        ),
      ),
      "utf8",
    ),
  ) as GameSpec;
  const shots = shotsOf(plane);
  assert.match(shots.find((s) => s.name === "seat")!.moment, /^seat:\w+/);
  // Up to a thing with its button on it, or without one where nothing is pressed.
  const close = shots.filter((s) => /^(?:at|touch)-/.test(s.name));
  assert.ok(close.length >= 4, `${close.length} close`);
  for (const s of close.filter((s) => s.name.startsWith("at-")))
    assert.match(s.moment, /^at:\w+@-?\d+$/);
  // Nothing is looked at twice, and never from behind when its front is known.
  const spots = close.map((s) => s.name.replace(/^\w+-/, ""));
  assert.equal(new Set(spots).size, spots.length, spots.join());
  assert.ok(
    close.filter((s) => /@-?\d+$/.test(s.moment)).length >= 4,
    close.map((s) => s.moment).join(),
  );
  assert.equal(new Set(shots.map((s) => s.name)).size, shots.length);
});

test("the series shows the start, the areas, the shop and zones from low to high", () => {
  const names = shotsOf(spec).map((s) => s.name);
  assert.equal(names[0], "start");
  assert.ok(names.includes("shop") && names.includes("flight"));
  assert.ok(names.filter((n) => n.startsWith("area-")).length >= 3);
  const zones = names.filter((n) => n.startsWith("zone-"));
  assert.equal(zones[0], "zone-1");
  assert.equal(zones.at(-1), "zone-" + spec.world!.site!.zones!.length);
  assert.ok(names.includes("top") && names.includes("phone-shop"));
  // A game without launch, areas and shop is still looked at, on a phone too.
  assert.deepEqual(
    shotsOf({ ...spec, world: undefined, systems: [] }).map((s) => s.name),
    ["start", "phone"],
  );
  // Where nobody is launched, its own scenario shows what players do.
  const walk = shotsOf({
    ...spec,
    systems: spec.systems.filter((s) => s.id !== "player/launch"),
    scenarios: [
      {
        name: "Two keys are pressed",
        steps: [
          { do: "join", who: "Ann" },
          { do: "go", who: "Ann", at: "shop@1" },
          { do: "go", who: "Ann", at: "shop@1" },
        ],
      },
    ],
  } as GameSpec);
  assert.deepEqual(
    walk.filter((s) => s.name.startsWith("act-")).map((s) => s.moment),
    ["act:1@4", "act:1@18", "act:1@34"],
  );
});

test("whoever the game is about is seen in its own scenes, every floor as a place", () => {
  const story = sample();
  const scene = (name: string, model?: string) => ({
    name,
    seconds: 10,
    cast: model ? [{ model }] : [],
  });
  const shots = shotsOf({
    ...story,
    systems: [
      ...story.systems,
      {
        id: "fx/scenes",
        config: {
          scenes: [
            scene("Empty"),
            scene("Once", "Bird"),
            scene("First", "Tall"),
            scene("Second", "Tall"),
          ],
        },
      },
    ],
  } as unknown as GameSpec);
  assert.deepEqual(
    shots.filter((s) => s.name.startsWith("scene-")).map((s) => s.moment),
    ["scene:First@45", "scene:First@85", "scene:Second@45", "scene:Second@85"],
  );
  assert.ok(shots.some((s) => s.name.startsWith("area-")));
  assert.ok(!shots.some((s) => s.name === "top"));
});
test("a critic must point at a picture that exists and is asked again otherwise", async () => {
  const { concept, prompt } = chosenOf(egg, "1");
  const asked: { role: string; data: Record<string, unknown> }[] = [];
  const answers: unknown[] = [
    { findings: [must("moon")], rules: held() },
    { findings: [must("start")], rules: held() },
    { findings: [], rules: held() },
    { better: "now", findings: [], rules: held() },
  ];
  const studio = {
    concept,
    said: [prompt],
    ask: async (role: string, data: Record<string, unknown>) => {
      asked.push({ role, data });
      return answers.shift();
    },
  } as unknown as Studio;
  const pictures = [{ name: "start", shows: "The start", file: "start.png" }];
  const first = await lookAt(studio, {} as Design, spec, pictures);
  assert.equal(first.findings[0].picture, "start");
  assert.match(String(asked[1].data.findings), /no picture moon/);
  // The second look has to say which version is better.
  const again = await lookAt(studio, {} as Design, spec, pictures, {
    pictures,
    findings: first.findings,
  });
  assert.equal(again.better, "now");
  assert.match(String(asked[3].data.findings), /better/);
  assert.ok(asked.every((a) => a.role === "critic"));
});

test("musts are changed, the worse version is thrown away and rounds end", () => {
  const start: Looked<string> = { rounds: 0, done: false, open: [] };
  const see = (l: Looked<string>, now: string, c: Critique) =>
    afterLook(l, now, [], c);
  const one = see(start, "A", {
    findings: [must("start"), must("shop", "nice")],
  });
  assert.deepEqual(one.change, [must("start")]);
  assert.equal(one.looked.done, false);
  assert.equal(one.looked.open.length, 2);
  const worse = see({ ...one.looked, rounds: 1 }, "B", {
    better: "before",
    findings: [must("start")],
  });
  assert.equal(worse.design, "A");
  assert.equal(worse.looked.done, true);
  assert.deepEqual(worse.looked.open, one.looked.open);
  assert.deepEqual(worse.change, []);
  const last = see({ ...one.looked, rounds: maxLooks }, "C", {
    better: "now",
    findings: [must("start")],
  });
  assert.equal(last.looked.done, true);
  // What stays open is reported, not hidden.
  assert.equal(last.looked.open.length, 1);
  assert.ok(see(start, "A", { findings: [must("shop", "nice")] }).looked.done);
});

test("only the critic gets pictures and they stand behind their names", () => {
  const file = join(mkdtempSync(join(tmpdir(), "eyes-")), "start.png");
  writeFileSync(file, "picture");
  const data = {
    pictures: [{ name: "start", file }],
    before: { pictures: [{ name: "start", file }] },
  };
  const turn = (agent: string): Turn => ({
    system: "",
    tools: [],
    messages: [{ role: "user", content: JSON.stringify({ agent, data }) }],
  });
  assert.deepEqual(
    picturesOf(turn("critic")).map((p) => p.name),
    ["start", "before: start"],
  );
  const content = showPictures(turn("critic")).messages[0].content as {
    type: string;
    source?: { data: string };
  }[];
  assert.deepEqual(
    content.map((c) => c.type),
    ["text", "text", "image", "text", "image"],
  );
  assert.equal(
    content[2].source!.data,
    Buffer.from("picture").toString("base64"),
  );
  const other = turn("lead");
  assert.equal(showPictures(other), other);
});

test("what the critic saw reaches the level builder with the map as it was drawn", async () => {
  const { concept, prompt } = chosenOf(egg, "1");
  const drawn = { small: "map" };
  const asked: Record<string, unknown>[] = [];
  const studio = {
    concept,
    said: [prompt],
    folder: join(egg, "no-abilities"),
    dir: tmpdir(),
    build: "test",
    ask: async (_: string, data: Record<string, unknown>) => {
      asked.push(data);
      throw Error("stop here");
    },
  } as unknown as Studio;
  const design = {
    blueprint: stored("blueprint.json"),
    drawn,
    world: {},
    use: [],
    spec,
  } as unknown as Design;
  await assert.rejects(redraw(studio, design, [must("start")]), /stop here/);
  const text = JSON.stringify(asked[0]);
  assert.match(text, /Seen in the picture start: On the left/);
  assert.match(text, /awning, goods and a keeper/);
  assert.match(text, /"small":"map"/);
});

test("every zone of the stored launch is a place of its own to land in", () => {
  const zones = spec.world!.site!.zones!;
  assert.ok(zones.length >= 12);
  assert.ok(zones.every((z) => z.place && z.place.set.length >= 8));
  assert.ok(new Set(zones.map((z) => z.place!.color)).size >= 10);
  // The largest things differ, no place is the last one in other colours.
  const largest = zones.map(
    (z) =>
      z
        .place!.set.filter((s) => !s.model.startsWith("Pet"))
        .sort(
          (a, b) =>
            spec.world!.site!.models![b.model].length -
            spec.world!.site!.models![a.model].length,
        )[0].model,
  );
  assert.equal(new Set(largest).size, zones.length);
});

test("a place needs ground under its things, a free landing and known models", () => {
  const broken = (change: (p: Record<string, never>) => void) => {
    const world = structuredClone(spec.world!) as unknown as {
      site: { zones: { place: Record<string, never> }[] };
    };
    change(world.site.zones[0].place);
    return () => validateWorld(World.parse(world), []);
  };
  type Set = {
    model: string;
    at: [number, number];
    turn: number;
    scale: number;
    y: number;
  };
  const add = (extra: Partial<Set>) =>
    broken((p) =>
      (p.set as unknown as Set[]).unshift({
        model: "TreeHouse",
        at: [0, 30],
        turn: 0,
        scale: 1,
        y: 0,
        ...extra,
      }),
    );
  assert.doesNotThrow(add({}));
  assert.throws(add({ at: [74, 58] }), /stands beside the ground/);
  assert.throws(add({ at: [0, -36] }), /between the camera and the landing/);
  assert.throws(add({ model: "Nothing" }), /unknown model/);
  assert.throws(
    broken((p) => (p.land = [0, -58] as never)),
    /land needs 10 studs/,
  );
});

test("bare walls in a place are found from the side the camera sees", () => {
  const world = structuredClone(spec.world!);
  assert.deepEqual(plainThings(world), []);
  const site = world.site!;
  site.models!.Block = ["box|0,10,0|20,20,20|ffffff|Plastic"];
  site.zones![0].place!.set.push({
    ...site.zones![0].place!.set[0],
    model: "Block",
    at: [0, 40],
  });
  assert.match(plainThings(world).join("\n"), /Block: front shows/);
});
test("every scenario is shown in a game nobody has played yet", () => {
  const m = (moment: string) => ({ moment });
  assert.deepEqual(
    runsOf(
      [
        "play",
        "act:12@4",
        "act:9@4",
        "eye:1_2_3_4_5_6",
        "act:12@18",
        "film:1@5",
        "hands:1",
        "played:4",
        "played:12",
      ].map(m),
    ).map((g) => g.map((x) => x.moment)),
    [
      ["play", "eye:1_2_3_4_5_6"],
      ["act:12@4", "act:12@18"],
      ["act:9@4"],
      ["film:1@5"],
      ["hands:1"],
      ["played:4", "played:12"],
    ],
  );
});
test("a mechanic nobody knows is looked at while somebody plays it", () => {
  const names = (s: GameSpec) =>
    shotsOf(s)
      .map((x) => x.name)
      .filter((n) => n.startsWith("played-"));
  const plain = structuredClone(spec);
  plain.systems = plain.systems.filter((s) => s.id !== "player/launch");
  plain.world = { rooms: [] } as unknown as GameSpec["world"];
  plain.scenarios = [];
  plain.custom = [];
  assert.deepEqual(names(plain), []);
  plain.custom = [{ name: "Load" } as GameSpec["custom"][number]];
  assert.equal(names(plain).length, 5);
});

test("a late camera is asked again and never held against the game", async () => {
  let tries = 0;
  const late = async () => {
    if (++tries === 1) throw Error("Command failed: node scripts/frame.mjs");
  };
  await paint("a.json", "a.png", 900, 8, late);
  assert.equal(tries, 2);
  await assert.rejects(
    paint("a.json", "a.png", 900, 8, () => Promise.reject(Error("no"))),
  );
});
