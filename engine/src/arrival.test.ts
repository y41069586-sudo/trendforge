import assert from "node:assert/strict";
import { test } from "node:test";
import {
  arrivalOf,
  letters,
  reviewArrival,
  sameShape,
  shapeOf,
  usual,
  welcome,
  welcomed,
} from "./arrival.ts";
import type { GameSpec } from "./spec.ts";

const spec = {
  meta: { title: "Kesselhaus", pitch: "Heize den Kessel" },
  world: { site: { models: { Boiler: [] } } },
  systems: [{ id: "ui/loading", config: { seconds: 5 } }],
} as unknown as GameSpec;
const plate = (id: string, more: object = {}) => ({
  kind: "plate",
  id,
  x: 0.5,
  y: 0.5,
  w: 0.2,
  h: 0.2,
  color: "#202020",
  ...more,
});
const words = (id: string, say: string, y: number, more: object = {}) => ({
  kind: "text",
  id,
  x: 0.5,
  y,
  w: 0.6,
  h: 0.16,
  color: "#ffffff",
  say,
  ...more,
});
const good = () => ({
  title: "Boiler Room",
  line: "Keep the old boiler hot until the ship is home.",
  loading: {
    because: "A thermometer climbs while the boiler gets hot.",
    back: "#101010",
    tips: [
      "Coal first, then air.",
      "Listen for the whistle.",
      "Two can shovel faster.",
    ],
    scene: [
      plate("glass", { x: 0.9, w: 0.06, h: 0.8, color: "#e0e0e0" }),
      plate("mercury", {
        x: 0.9,
        y: 0.9,
        ay: 1,
        h: 0.1,
        w: 0.03,
        color: "#c02020",
      }),
      words("name", "{title}", 0.3, { role: "title" }),
      words("what", "{text}", 0.5),
    ] as object[],
    moves: [
      { who: "mercury", what: "h", from: 0.05, to: 0.75 },
      { who: "name", what: "letters", to: 1, till: 0.3 },
    ] as object[],
  },
  front: {
    because: "The brass plate of the boiler hangs over the room.",
    scene: [
      plate("brass", { x: 0.3, y: 0.4, w: 0.5, h: 0.5 }),
      words("name", "{title}", 0.3, { x: 0.3, w: 0.44, role: "title" }),
      words("what", "{text}", 0.5, { x: 0.3, w: 0.44 }),
      {
        kind: "play",
        id: "go",
        x: 0.3,
        y: 0.8,
        w: 0.24,
        h: 0.12,
        say: "Light it",
      },
    ] as object[],
    moves: [
      { who: "brass", what: "y", from: -1, to: 0, till: 0.5 },
      { who: "go", what: "y", from: 0.4, to: 0, at: 0.5 },
    ] as object[],
  },
});
const says = (a: unknown, what: RegExp, others = []) =>
  assert.match(reviewArrival(a, spec, others).findings.join("\n"), what);

test("two pictures of its own go into the game and keep what was set", () => {
  const { findings, arrival } = reviewArrival(good(), spec);
  assert.deepEqual(findings, []);
  const out = welcomed(spec, arrival!);
  const loading = out.systems.find((s) => s.id === "ui/loading")!.config;
  assert.equal(loading.seconds, 5);
  assert.equal(loading.name, "Boiler Room");
  assert.equal(out.meta.title, "Boiler Room");
  assert.equal(usual(out).length, 0);
  assert.equal(usual(spec).length, 2);
  assert.ok(arrivalOf(out).front.length > 3);
});
test("what nobody can read or press comes back", () => {
  const small = good();
  small.loading.scene[3] = words("what", "{text}", 0.5, { w: 0.12, h: 0.04 });
  says(small, /13 is the least/);
  const pale = good();
  pale.front.scene[2] = words("what", "{text}", 0.5, {
    x: 0.3,
    w: 0.44,
    color: "#303030",
  });
  says(pale, /cannot be read/);
  // A pale spot below the first letters only, the middle stands on dark ground.
  const spot = good();
  const at = spot.loading.scene.length - 1;
  const line = words("what", "{text}", 0.5, {
    w: 0.9,
    side: "Left",
    color: "#fff2d8",
  });
  spot.loading.scene[at] = line;
  spot.loading.scene.splice(
    at,
    0,
    plate("glow", { x: 0.1, y: 0.5, w: 0.2, h: 0.9, color: "#ffd070" }),
  );
  says(spot, /glow, below a part of them/);
  const tiny = good();
  (tiny.front.scene[3] as { w: number }).w = 0.05;
  says(tiny, /too small for a thumb/);
  const cut = good();
  (cut.front.scene[3] as { x: number }).x = 0.02;
  says(cut, /cut off/);
  const none = good();
  none.front.scene.pop();
  none.front.moves[1] = { who: "brass", what: "turn", from: 2, to: 0 };
  none.front.scene.push(plate("more", { w: 0.02, x: 0.95 }));
  says(none, /0 buttons/);
});
test("a loading picture has to follow the loading", () => {
  const still = good();
  still.loading.moves = [
    { who: "mercury", what: "turn", from: -3, to: 3, again: 2 },
    { who: "name", what: "letters", to: 1, till: 0.3 },
  ];
  says(still, /nothing shows how far/);
});
test("the world stays visible behind the first picture", () => {
  const wall = good();
  wall.front.scene.unshift(plate("wall", { w: 2, h: 2 }));
  says(wall, /cover 100 % of the world/);
});
test("no game begins like another one, also not in other colours", () => {
  const { arrival } = reviewArrival(good(), spec);
  const shape = {
    name: "ship",
    loading: shapeOf(arrival!.loading.scene, arrival!.loading.moves),
    front: shapeOf(arrival!.front.scene, arrival!.front.moves),
  };
  const twin = JSON.parse(
    JSON.stringify(good()).replaceAll("#202020", "#0a3050"),
  );
  says(twin, /built like the one of "ship"/, [shape] as never);
  assert.ok(sameShape(["a", "b"], ["c"]) === 0);
});
test("long words get smaller letters", () => {
  assert.ok(
    letters("a b c", 0.5, 0.1) > letters("a b c ".repeat(20), 0.5, 0.1),
  );
});
test("whoever draws gets the findings back, and the usual stays named", async () => {
  const bad = good();
  bad.front.scene.pop();
  bad.front.moves.pop();
  const asked: { findings?: string[] }[] = [];
  const answers = [bad, good()];
  const done = await welcome(spec, {}, async (data) => {
    asked.push(data as { findings?: string[] });
    return answers[asked.length - 1];
  });
  assert.equal(asked.length, 2);
  assert.ok(asked[1].findings!.length);
  assert.ok(done.arrival);
  const never = await welcome(spec, {}, async () => bad);
  assert.ok(never.usual!.length);
});
