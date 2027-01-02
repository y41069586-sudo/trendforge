import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { writeProject } from "./build.ts";
import { rojoGate } from "./gates.ts";
import {
  answering,
  dead,
  enliven,
  handlesEdits,
  kindOf,
  reviewAnswers,
  usables,
} from "./inside.ts";
import { applyEdits } from "./edits.ts";
import { parseSpec, type GameSpec } from "./spec.ts";

const horror = () =>
  parseSpec(
    JSON.parse(
      readFileSync(
        new URL(
          "../concepts/schneider/spiele/dont-get-measured/spec.json",
          import.meta.url,
        ),
        "utf8",
      ),
    ),
  );
const box = [
  "box|0,2,0|3,4,3|8a5a3a|Wood",
  "box|0,4.2,0|3.2,.3,3.2|c0a070|Wood",
];
/** The horror game with one more thing in its yard. */
const withThing = (name: string) => {
  const s = horror();
  s.world!.site!.models![name] = box;
  s.world!.rooms[0].area!.set!.push({ model: name, at: [30, 20] } as never);
  return s;
};

test("the last word of a name says what a thing is", () => {
  assert.equal(kindOf("OldPhone2"), "call");
  assert.equal(kindOf("DoorLamp"), undefined);
  assert.equal(kindOf("ParkBench"), "seat");
  assert.equal(kindOf("WorkBench"), "store");
  assert.equal(kindOf("FarHouse"), undefined);
  assert.equal(kindOf("BrokenCar"), undefined);
  assert.equal(kindOf("SedanRed"), "vehicle");
  assert.equal(kindOf("FuseBox"), undefined);
  assert.equal(kindOf("WallSwitch"), "switch");
});

test("what stands above the eyes on a shelf is decoration", () => {
  const radio = (y: number) => {
    const s = withThing("OldRadio");
    (s.world!.rooms[0].area!.set!.at(-1) as { y?: number }).y = y;
    return usables(s).filter((u) => u.model === "OldRadio").length;
  };
  assert.deepEqual([radio(3), radio(5.6)], [1, 0]);
});

test("an arch is a way through, a gate with wings has to answer", () => {
  const posts = [
    "box|-6,6,0|2,12,2|5d452d|Wood",
    "box|6,6,0|2,12,2|5d452d|Wood",
  ];
  const beam = "box|0,13,0|14,2,1|a63a2e|Wood";
  const wing = "box|-2.5,5,0|5,10,.4|5d452d|Wood";
  const doors = (lines: string[]) => {
    const s = withThing("YardGate");
    s.world!.site!.models!.YardGate = lines;
    return usables(s).filter((u) => u.model === "YardGate").length;
  };
  assert.equal(doors([...posts, beam]), 0);
  assert.equal(doors([...posts, beam, wing]), 1);
});

test("dead switch, empty house and a plane without a cockpit are named one by one", () => {
  const s = withThing("WallSwitch");
  const b = s.world!.rooms.find((r) => r.area?.building)!;
  b.area!.set = [];
  b.area!.building!.hides = [];
  s.systems.push({ id: "vehicle/aircraft", config: {} });
  s.systems = s.systems.filter((x) => !/^vehicle\/(?!aircraft)/.test(x.id));
  const said = dead(s);
  assert.ok(said.some((d) => /^WallSwitch in Yard .*nothing happens/.test(d)));
  assert.ok(said.some((d) => /has 0 things .* An empty room/.test(d)));
  assert.ok(said.some((d) => /steered without a cockpit/.test(d)));
});

const reply = (s: GameSpec) => ({
  things: usables(s)
    .filter((u) => !u.use)
    .map((u, i) => ({
      model: u.model,
      act: u.kind === "seat" ? "sit" : "locked",
      verb: u.kind === "seat" ? "Sit" : "Open",
      says: u.kind === "seat" ? [] : [`Locked from inside, scratch ${i}`],
    })),
});
test("answers that leave out, repeat or promise too much come back", () => {
  const s = withThing("WallSwitch");
  const good = reply(s);
  assert.deepEqual(reviewAnswers(good, s).findings, []);
  const less = { things: good.things.slice(1) };
  assert.match(reviewAnswers(less, s).findings.join(), /no answer/);
  const mute = structuredClone(good);
  mute.things.find((t) => t.says.length)!.says = [];
  assert.match(reviewAnswers(mute, s).findings.join(), /says nothing/);
  const twice = structuredClone(good);
  const spoken = twice.things.filter((t) => t.says.length);
  spoken[1].says = [...spoken[0].says];
  assert.match(reviewAnswers(twice, s).findings.join(), /is said twice/);
});

test("what nobody wired is asked for once and stays answered", async () => {
  const s = withThing("WallSwitch");
  let asked = 0;
  const ask = async () => (asked++, reply(s));
  const first = await enliven(s, {}, ask);
  assert.equal(asked, 1);
  assert.deepEqual(
    usables(first.spec).filter((u) => !u.use),
    [],
  );
  await enliven(s, {}, ask, first.answers);
  assert.equal(asked, 1);
  assert.equal(
    usables(answering(s, first.answers)).some((u) => !u.use),
    false,
  );
});

test(
  "in the running game the switch turns its lamp off, the chair is a seat and the door says why",
  { timeout: 110_000 },
  () => {
    const s = withThing("WallSwitch");
    s.world!.site!.models!.WallSwitch = [...box, "box|0,5,0|1,1,1|ffe0a0|Neon"];
    const game = parseSpec(
      answering(s, {
        things: [
          {
            model: "WallSwitch",
            act: "switch",
            verb: "Flip",
            says: ["The yard goes dark"],
          },
          { model: "Bench", act: "sit", verb: "Sit", says: [] },
          {
            model: "YardGate",
            act: "locked",
            verb: "Open",
            says: ["Chained since 1974", "Somebody oiled the lock"],
          },
        ],
      }),
    );
    const dir = mkdtempSync(join(tmpdir(), "inside-"));
    try {
      const built = writeProject(game, dir);
      const gate = rojoGate(built);
      assert.ok(gate.ok, gate.findings.join());
      const out = execFileSync(
        "lune",
        ["run", "scripts/check-handles.luau", join(dir, "game.rbxlx")],
        {
          cwd: new URL("..", import.meta.url),
          encoding: "utf8",
          timeout: 100_000,
        },
      );
      assert.match(out, /switch off, on/);
      assert.match(out, /sits/);
      assert.match(out, /Chained since 1974 \| Somebody oiled the lock/);
    } finally {
      rmSync(dir, { recursive: true });
    }
  },
);
