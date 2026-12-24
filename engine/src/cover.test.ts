import assert from "node:assert/strict";
import { test } from "node:test";
import {
  aim,
  inTheWay,
  lettering,
  measure,
  reviewCover,
  thingsIn,
} from "./cover.ts";
import type { GameSpec } from "./spec.ts";

const flat = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const spec = {
  world: {
    rooms: [
      { id: "Start", area: { set: [{ model: "Hut" }, { model: "Tower" }] } },
    ],
  },
} as unknown as GameSpec;
const scene = {
  ahead: [0, -1],
  view: [1280, 720],
  camera: { at: [], fov: 70 },
  parts: [
    {
      room: "Start",
      name: "Ground",
      size: [90, 1, 90],
      cframe: [0, 0, 0, ...flat],
    },
    {
      room: "Start",
      name: "Set1_P0",
      size: [6, 20, 6],
      cframe: [10, 10, -40, ...flat],
    },
    {
      room: "Start",
      name: "Set1_P1",
      size: [10, 4, 10],
      cframe: [10, 22, -40, ...flat],
    },
    {
      room: "",
      thing: "Rocket",
      name: "Tip",
      size: [4, 4, 4],
      cframe: [0, 2, 0, ...flat],
    },
    {
      room: "",
      thing: "Trigger",
      name: "Zone",
      clear: 1,
      size: [4, 4, 4],
      cframe: [0, 2, 0, ...flat],
    },
  ],
} as unknown as Parameters<typeof thingsIn>[0];
const things = thingsIn(scene, spec);
const shot = {
  moment: "start",
  focus: "Start/Tower#1",
  turn: 20,
  lift: 10,
  fill: 0.9,
  aside: 0,
};
const cover = {
  why: "A tower stands there and one wants to climb it.",
  icon: shot,
  thumbnail: {
    ...shot,
    title: {
      lines: ["Tower", "Up!"],
      at: "top",
      colours: ["ffffff", "ffcc00"],
    },
  },
};
const check = (change: object) =>
  reviewCover({ ...cover, ...change }, "Tower Up", new Map([["start", things]]))
    .findings;

test("a cover may show placed things and moving models, never the ground", () => {
  assert.deepEqual([...things.keys()], ["Start/Tower#1", "Rocket"]);
  assert.deepEqual(things.get("Start/Tower#1"), {
    from: [5, 0, -45],
    to: [15, 24, -35],
  });
});

test("a cover promises nothing that is not in the game", () => {
  assert.deepEqual(check({}), []);
  const thumbnail = (o: object) => ({
    thumbnail: { ...cover.thumbnail, ...o },
  });
  assert.match(
    check({ icon: { ...shot, focus: "Dragon" } })[0],
    /Dragon is not there/,
  );
  assert.match(check(thumbnail({ moment: "boss" }))[0], /no picture boss/);
  // No other word than the title.
  for (const lines of [["Tower Up", "NEW"], ["x100 Luck"], ["Tower"]])
    assert.match(
      check(thumbnail({ title: { ...cover.thumbnail.title, lines } }))[0],
      /only words are the title/,
    );
});

test("the camera looks at the thing from where the artist asked", () => {
  const box = things.get("Start/Tower#1")!;
  const middle = [10, 12, -40];
  const { camera } = aim(box, { ...shot, turn: 0, lift: 0 }, [0, -1], 1);
  // Players look to -z, so the camera stands on the +z side of the tower.
  assert.ok(camera.at[2] > -35 && Math.abs(camera.at[0] - 10) < 0.01);
  assert.ok(Math.abs(camera.at[1] - middle[1]) < 0.01);
  const far = (fill: number) =>
    aim(box, { ...shot, turn: 0, lift: 0, fill }, [0, -1], 1).camera.at[2];
  assert.ok(far(0.5) > far(1));
  const { figures, camera: c } = aim(
    box,
    {
      ...shot,
      turn: 0,
      lift: 0,
      figure: { side: "left", waves: true, tall: 0.6 },
    },
    [0, -1],
    1,
  );
  // Left of the thing and between it and the camera.
  assert.ok(
    figures[0].at[0] < 10 &&
      figures[0].at[2] < c.at[2] &&
      figures[0].at[2] > -40,
  );
});

test("the title cannot break the picture", () => {
  const svg = lettering(
    { lines: ["<b>&"], at: "left", colours: ["ffffff", "ffcc00"] },
    "LuckiestGuy",
    [1280, 720],
  );
  assert.ok(svg.includes("&lt;B>&amp;") && !svg.includes("<B>"));
});

test("title, thing and figure do not lie on each other", () => {
  const title = {
    lines: ["PRISM WORKS"],
    at: "top" as const,
    colours: ["ffffff", "ffcc00"] as [string, string],
  };
  // Without a font file the letters are wider, the title still fits.
  for (const [font, width] of [
    ["LuckiestGuy", 0.62],
    ["GothamBlack", 0.78],
  ] as const) {
    const { size } = measure(title, font, [1280, 720]);
    assert.ok(11 * width * size + 0.3 * size < 1240, font);
  }
  const { taken } = measure(title, "LuckiestGuy", [1280, 720]);
  assert.ok(taken[0] > 0.1 && taken[1] === 0);
  const box = things.get("Start/Tower#1")!;
  const view = { ...shot, turn: 0, lift: 0, fill: 1 };
  const { camera, figures } = aim(
    box,
    { ...view, figure: { side: "left", waves: true, tall: 1 } },
    [0, -1],
    16 / 9,
    taken,
  );
  // How far below the upper edge the top of the tower appears, 0 to 1.
  const lens = Math.tan((camera.fov * Math.PI) / 360);
  const far = camera.at[2] - box.to[2];
  const up = (box.to[1] - camera.at[1]) / (far * lens);
  assert.ok((1 - up) / 2 > taken[0] - 0.06, String((1 - up) / 2));
  // 5.4 studs times its size stay below the title as well.
  assert.ok(figures[0].big > 0);
  const near = camera.at[2] - figures[0].at[2];
  assert.ok((5.4 * figures[0].big) / (2 * lens * near) <= 1 - taken[0] + 0.01);
});

test("something between the camera and the thing sends the artist to another side", () => {
  const box = things.get("Start/Tower#1")!;
  const view = { ...shot, turn: 0, lift: 0, fill: 1, focus: "Tower" };
  const { camera } = aim(box, view, [0, -1], 1);
  const z = (camera.at[2] + box.to[2]) / 2;
  const wall = {
    from: [2, 0, z - 2] as [number, number, number],
    to: [18, 24, z + 2] as [number, number, number],
  };
  const all = new Map([
    ["Tower", box],
    ["Wall#3", wall],
  ]);
  assert.equal(inTheWay(all, view, [0, -1], 1), "Wall#3");
  assert.equal(inTheWay(all, { ...view, turn: 180 }, [0, -1], 1), undefined);
  // The tower alone hides nothing of itself.
  assert.equal(
    inTheWay(new Map([["Tower", box]]), view, [0, -1], 1),
    undefined,
  );
});
