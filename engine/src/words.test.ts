import assert from "node:assert/strict";
import test from "node:test";
import { headingOf, facingOf } from "./site.ts";
import { sample } from "./story-sample.ts";
import { looseWords, makerWords } from "./words.ts";
import { workspaceFor, World } from "./world.ts";

const board = (at: number[]) => ({ text: "Open all night", at, size: [6, 1] });
const withThing = (boards: object[]) => {
  const world = structuredClone(sample().world!) as any;
  const model = Object.keys(world.site.models)[0];
  const r = world.rooms.find((x: any) => x.id === world.spawn);
  r.area.set = [{ model, at: [10, 10], turn: 0 }];
  r.area.boards = boards;
  return World.parse(world);
};
test("words need something that carries them", () => {
  assert.deepEqual(looseWords(withThing([board([10, 1, 10])])), []);
  const [found, ...more] = looseWords(withThing([board([10, 30, 10])]));
  assert.match(found, /Open all night.*hang in the air/);
  assert.equal(more.length, 0);
});
test("who arrives in a place without a way out looks into it", () => {
  const w = withThing([]);
  const turn = w.rooms.find((r) => r.id === w.spawn)!.area!.turn;
  assert.equal(w.site!.routes.length, 0);
  assert.deepEqual(
    headingOf(facingOf(w)).map((v) => v + 0),
    headingOf(turn).map((v) => 0 - v),
  );
  assert.equal(facingOf({ ...w, facing: 1 }), 1);
  assert.equal(facingOf({ ...w, rooms: [w.rooms[0]] }), w.rooms[0].area!.turn);
});
test("a sculpted figure is shown even when its simple parts are only blocks", () => {
  const w = withThing([]);
  const model = Object.keys(w.site!.models!)[0];
  // Pure light is nothing for the joiner (craft.ts), it stays a plain block.
  const glow = structuredClone(w);
  glow.site!.models![model] = ["box|0,1,0|2,2,2|ffe9b0|Neon"];
  const marked = (world: World) =>
    JSON.stringify(workspaceFor(world, [], undefined, true)).includes(
      `"Skin":"${model}"`,
    );
  assert.equal(marked(glow), false);
  // Everything of wood, metal or stone is made by the joiner, without a figure too.
  assert.equal(marked(w), true);
  const figure = {
    stiff: true,
    bones: { Body: { at: [0, 1, 0] } },
    pieces: [
      {
        bone: "Body",
        kind: "soft",
        shapes: [
          { form: "ball", at: [0, 2, 0], size: [2, 2, 2], color: "eadcc0" },
        ],
      },
    ],
  };
  const site = { ...glow.site!, figures: { [model]: figure } };
  assert.equal(marked(World.parse({ ...glow, site })), true);
});

test("players never read words of the workshop", () => {
  const spec = (text: string, source = "") =>
    ({
      systems: [{ id: "ui/notify", config: { say: [text] } }],
      custom: [{ name: "Own", side: "client", source }],
    }) as unknown as Parameters<typeof makerWords>[0];
  assert.match(
    makerWords(spec("He hears you from %d studs"))[0],
    /word of the workshop/,
  );
  assert.equal(
    makerWords(spec("", "label.Text = `{far} studs to go`")).length,
    1,
  );
  // A keyboard has studs, and what a check says nobody reads.
  assert.deepEqual(
    makerWords(
      spec(
        "Stick the studs into the wall",
        'assert(ok, "too far, 12 studs away")\n-- 4 studs above',
      ),
    ),
    [],
  );
});
