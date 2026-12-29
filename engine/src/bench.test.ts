import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import {
  crowded,
  find,
  free,
  instead,
  measure,
  workbench,
  type Hands,
  type Things,
  type Turn,
} from "./bench.ts";
import type { GameSpec } from "./spec.ts";

const spec = JSON.parse(
  readFileSync(
    new URL(
      "../concepts/pilot/spiele/keep-it-flying-kern/spec.json",
      import.meta.url,
    ),
    "utf8",
  ),
) as GameSpec;
const thing = (i: number, name: string, x: number, z: number, w = 2) => ({
  i,
  name,
  low: [x - w / 2, 0, z - w / 2],
  high: [x + w / 2, 3, z + w / 2],
});
const hall = (...things: ReturnType<typeof thing>[]): Things => ({
  Hall: {
    low: [-20, -1, -20],
    high: [20, 0, 20],
    things,
    spots: { Door: [0, 3, -18] },
  },
});
const all = hall(thing(0, "Desk", 0, 0, 4), thing(1, "Chair", 10, 0));

test("places are found by name, and a wrong name gets the closest ones", () => {
  assert.deepEqual(find("Hall/Desk", all).at, [0, 1.5, 0]);
  assert.deepEqual(find("Chair", all).at, [10, 1.5, 0]);
  assert.deepEqual(find("Hall/Door", all).at, [0, 3, -18]);
  assert.throws(() => find("Hall/Desc", all), /It has Desk/);
  assert.throws(() => find("Hall/Desk#3", all), /only 1 of Desk/);
  assert.throws(() => find("Kitchen", all), /there is no Kitchen/);
});
test("measures say how large, how far and how it stands", () => {
  const [desk, chair] = [find("Hall/Desk", all), find("Hall/Chair", all)];
  assert.match(measure(desk, chair, all), /10 studs.*7 of air between/);
  assert.match(
    measure(desk, undefined, all),
    /4 wide, 3 high.*stands on the ground.*Chair, 7 away/,
  );
});
test("something put into another thing is told with a free place", () => {
  const now = hall(thing(0, "Desk", 0, 0, 4), thing(1, "Chair", 1, 0));
  const [say] = crowded(now, all);
  assert.match(say, /Chair stands .* inside Desk\. Free would be about at/);
  const way = free(now.Hall.things[1], now.Hall)!;
  assert.ok(Math.hypot(...way) >= 2);
  // What stood like this before is not told again.
  assert.deepEqual(crowded(now, now), []);
});
test("an address that leads nowhere is told with what is there", () => {
  assert.match(
    instead(spec, ["world", "rooms", "Bety", "area"])!,
    /world › rooms has no Bety, but Betty/,
  );
  assert.equal(instead(spec, ["world", "rooms", "Betty"]), undefined);
});

const at = ["world", "rooms", "Airfield", "area", "color"];
const turn = (t: Partial<Turn>): Turn => ({
  saw: "The ground is pale and the plane hardly stands out from it.",
  because: "A darker ground makes the plane the first thing one sees.",
  steps: [],
  done: false,
  ...t,
});
const look = {
  do: "look",
  name: "gate",
  from: "Hall/Door",
  at: "Hall/Desk",
  phone: false,
} as const;
async function work(turns: Turn[], more: Partial<Hands> = {}) {
  const dir = mkdtempSync(join(tmpdir(), "bench-"));
  const asked: Record<string, unknown>[] = [];
  const shots: string[][] = [];
  let light = 60;
  const hands: Hands = {
    build: async (s) => ({
      findings:
        s.world?.rooms[0].area?.color === "ff0000"
          ? ["This red cannot be built"]
          : [],
      place: "game.rbxlx",
      things: all,
    }),
    shoot: async (_place, _spec, moments, round) => {
      shots.push(moments.map((m) => m.moment));
      light -= 10;
      return Promise.all(
        moments.map(async (m) => {
          const file = join(dir, `${round}-${m.name}.png`);
          await sharp({
            create: {
              width: 90,
              height: 50,
              channels: 3,
              background: { r: light, g: light, b: light },
            },
          })
            .png()
            .toFile(file);
          return { name: m.name, shows: m.shows, file, light };
        }),
      );
    },
    ...more,
  };
  try {
    const result = await workbench(
      {
        hands,
        dir,
        said: ["a small plane"],
        idea: "a plane",
        ask: async (data) => {
          asked.push(data as Record<string, unknown>);
          return turns[asked.length - 1];
        },
      },
      spec,
    );
    return {
      ...result,
      asked,
      shots,
      text: readFileSync(join(dir, "diary.md"), "utf8"),
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("look, change, look again: the engine answers with pictures and numbers", async () => {
  const r = await work([
    turn({ steps: [look, { do: "measure", a: "Hall/Desk" }] }),
    turn({
      steps: [
        {
          do: "edit",
          edits: [{ at, what: "Boden dunkler", set: "4a3a2a" }],
        },
      ],
    }),
    turn({ steps: [{ do: "compare", look: "gate", round: 1 }] }),
    turn({ done: true }),
  ]);
  assert.equal(r.done, true);
  assert.equal(r.spec.world!.rooms[0].area!.color, "4a3a2a");
  assert.equal(r.edits.length, 1);
  // The look from round 1 was taken again on its own after the change.
  assert.deepEqual(r.shots[0], r.shots[1]);
  const second = r.asked[2] as {
    facts: string[];
    pictures: { name: string }[];
  };
  assert.match(second.facts.join(), /gate is darker than before/);
  assert.equal(
    (r.asked[3] as { pictures: { name: string }[] }).pictures[0].name,
    "compare-gate",
  );
  assert.match(
    r.text,
    /Runde 2[^]*Gesehen:[^]*Deshalb:[^]*Geändert:\*\* Boden dunkler/,
  );
});
test("a refusal says why and what works instead, and changes nothing", async () => {
  const r = await work([
    turn({
      steps: [
        look,
        {
          do: "edit",
          edits: [
            {
              at: ["world", "rooms", "Airfeld", "area", "color"],
              what: "Boden",
              set: "000000",
            },
          ],
        },
        { do: "edit", edits: [{ at, what: "Boden rot", set: "ff0000" }] },
        { do: "play", what: "Dor" },
      ],
    }),
    turn({ done: true }),
  ]);
  const { refused } = r.asked[1] as { refused: string[] };
  assert.match(refused[0], /has no Airfeld, but Airfield/);
  assert.match(refused[1], /This red cannot be built/);
  assert.match(refused[2], /nothing to play called Dor.*Door/);
  assert.deepEqual(r.spec, spec);
  assert.equal(r.edits.length, 0);
});
test("undo brings back the game from before, and done needs a look", async () => {
  const r = await work([
    turn({ done: true }),
    turn({
      steps: [
        look,
        { do: "edit", edits: [{ at, what: "Boden", set: "111111" }] },
      ],
    }),
    turn({ steps: [{ do: "undo" }] }),
    turn({ done: true }),
  ]);
  assert.match(
    (r.asked[1] as { findings: string[] }).findings.join(),
    /Nobody has looked/,
  );
  assert.deepEqual(r.spec, spec);
  assert.equal(r.edits.length, 0);
});
test("what does not belong goes back to whoever made it", async () => {
  const sent: unknown[] = [];
  const back = {
    do: "return",
    to: "thing",
    seen: "The plane looks like a crate with wings.",
    why: "It is the main thing and has to look loved.",
    change: "A round nose, curved wings and a real cockpit window.",
  } as const;
  const model = Object.keys(spec.world!.site!.models!)[0];
  const r = await work(
    [
      turn({ steps: [look, { ...back, thing: "Plan" }] }),
      turn({ steps: [{ ...back, thing: model }] }),
      turn({ done: true }),
    ],
    {
      mend: async (s, findings) => {
        sent.push(...findings);
        return { spec: structuredClone(s), open: [] };
      },
    },
  );
  assert.match(
    (r.asked[1] as { refused: string[] }).refused[0],
    /needs the name of a model/,
  );
  assert.equal((sent[0] as { thing: string }).thing, model);
  assert.match(r.text, /Zurückgegeben:\*\* /);
});

test("what belongs to an approved core is refused with its reason before anything is built", async () => {
  const r = await work(
    [
      turn({
        steps: [
          look,
          { do: "edit", edits: [{ at, what: "Boden", set: "101010" }] },
        ],
      }),
      turn({ done: true }),
    ],
    {
      held: (next) =>
        next.world?.rooms[0].area?.color === "101010"
          ? ["The approved core changed at Airfield"]
          : [],
    },
  );
  const { refused } = r.asked[1] as { refused: string[] };
  assert.match(refused[0], /approved core changed at Airfield/);
  assert.deepEqual(r.spec, spec);
  assert.equal(r.edits.length, 0);
});
