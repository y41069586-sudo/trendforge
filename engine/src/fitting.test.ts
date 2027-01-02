import assert from "node:assert/strict";
import { asPlayed, plainModel } from "./plain-model.ts";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { type Cast, dress, reviewFigures } from "./cast.ts";
import {
  fitThings,
  furnitureOf,
  maxFurniture,
  gatherPhotos,
  maxFittings,
  maxThings,
  thingsOf,
} from "./fitting.ts";
import type { Recipe } from "./figures.ts";
import { picturesOf, type Turn } from "./llm.ts";
import { sizeOfModel } from "./models.ts";
import { lasting, valueAt } from "./edits.ts";
import { polished, unmet } from "./mend.ts";
import { type Photo, perThing, photosOf } from "./photos.ts";
import type { GameSpec } from "./spec.ts";

const spec = JSON.parse(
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
const things = thingsOf(spec);
const [first] = things;
const figures = spec.world!.site!.figures as Record<string, Recipe>;
const cast: Cast = { figures: {}, names: {}, scenes: [] };
const bad = {
  seen: "The glass in front of the nose looks like a gun sight",
  do: "Take the glass away and put four dark screens into a wide panel",
};
/** One thing goes through the room. `votes` are what the critic answers. */
async function room(
  votes: { ready: boolean; better?: "now" | "before"; beside?: string }[],
  photos?: Record<string, Photo[]>,
  /** The sculptor never gets it right. */
  stuck = false,
) {
  const roles: string[] = [];
  const asked: { role: string; data: any }[] = [];
  const refused: string[] = [];
  const name = first.name;
  let n = 0;
  const done = await fitThings(
    {
      idea: { said: ["Land a plane"], idea: {} },
      dir: mkdtempSync(join(tmpdir(), "fitting-")),
      photos,
      shoot: async (_, some) =>
        some.map((t) => ({
          name: t.name,
          shows: "Left from the seat",
          file: `v${++n}.png`,
        })),
      ask: async (role, data: any) => {
        roles.push(role);
        asked.push({ role, data });
        if (data.schema.properties.taken)
          return { taken: ["The cockpit of a fighter jet"] };
        if (role === "critic") {
          const vote = votes.shift()!;
          return {
            things: [{ name, ...vote, change: vote.ready ? [] : [bad] }],
          };
        }
        const recipe = structuredClone(figures[name]);
        recipe.tris = 5000 + n;
        return {
          figures: stuck ? {} : { [name]: recipe },
          because: "The panel is wide now and the glass is gone",
        };
      },
      until: async (ask, check) => {
        let last: { answer: unknown; findings: string[] } | undefined;
        for (let i = 0; i < 4; i++) {
          const answer = await ask(last);
          const result = check(answer);
          if (!result.findings.length) return result;
          refused.push(...result.findings);
          last = { answer, findings: result.findings };
        }
        throw Error("No usable answer: " + refused.join("\n"));
      },
    },
    spec,
    cast,
    { [name]: ["Seen from the seat it is a jet"] },
  );
  return { ...done, roles, asked, refused, name };
}

test("a thing nobody can mend stays as it was and is reported, the build goes on", async () => {
  const done = await room([{ ready: false }], undefined, true);
  assert.deepEqual(done.cast.figures, {});
  assert.deepEqual(done.fine, []);
  assert.match(done.open.join(), new RegExp(`^${done.name}: No usable answer`));
});

test("what players sit in is looked at before what they only pass", () => {
  assert.ok(first.eyes, first.name);
  assert.ok(things.length > 3 && things.length <= maxThings);
  assert.equal(new Set(things.map((t) => t.name)).size, things.length);
});

test("a vehicle is tried on from outside as well, with what really shows", () => {
  const outside = things.filter((t) => t.whole);
  const names = outside.map((t) => t.name);
  assert.ok(names.includes("PlaneHull") && names.includes("PlaneWings"));
  // Hidden behind the skin, nobody sees it from outside.
  assert.ok(!names.includes("CabinLining") && !names.includes("CabinFloor"));
  for (const t of outside) assert.ok(t.among!.length > 1 && !t.eyes);
});
test("somebody who knows nothing looks first and does not get the answer", async () => {
  const { asked, name, roles, cast, open } = await room([
    { ready: false },
    { ready: true, better: "now" },
  ]);
  assert.deepEqual(roles, ["critic", "critic", "sculptor", "critic", "critic"]);
  const blind = JSON.stringify(asked[0].data);
  assert.ok(!blind.includes(name) && !blind.includes("Land a plane"));
  assert.equal(asked[1].data.things[0].taken, "The cockpit of a fighter jet");
  // The sculptor sees their own thing and what to do about it.
  const work = asked[2].data;
  assert.match(JSON.stringify(work.figures), /gun sight.*Do: Take the glass/);
  assert.equal(work.pictures[0].file, "v1.png");
  assert.ok(work.answer.figures[name].pieces.length);
  assert.equal(asked[4].data.before.pictures[0].file, "v1.png");
  assert.equal(cast.figures[name].tris, 5001);
  assert.deepEqual(open, []);
});

test("a version that got worse is thrown away and named", async () => {
  const { cast, name, open } = await room([
    { ready: false },
    { ready: false, better: "before" },
  ]);
  assert.deepEqual(cast.figures[name], figures[name]);
  assert.match(open.join(), /gun sight/);
});

test("rounds end and what is still rough is said", async () => {
  const { open, roles } = await room([
    { ready: false },
    ...Array.from({ length: 9 }, () => ({
      ready: false,
      better: "now" as const,
    })),
  ]);
  assert.equal(roles.filter((r) => r === "sculptor").length, maxFittings);
  assert.equal(open.length, 1);
});

test("with photos the critic has to lay it beside them", async () => {
  const photo = { name: "a", shows: "Photo", file: "real.png" };
  const { refused, asked, name } = await room(
    [
      { ready: true },
      { ready: true, beside: "The real one has a wide panel, so does this" },
    ],
    { [first.name]: [photo] },
  );
  assert.match(refused.join(), /beside/);
  assert.deepEqual(asked[1].data.photos, [{ ...photo, of: name }]);
});

test("the sculptor gets pictures, the planner does not", () => {
  const turn = (agent: string): Turn => ({
    system: "",
    tools: [],
    messages: [
      {
        role: "user",
        content: JSON.stringify({
          agent,
          data: {
            photos: [{ of: "Deck", name: "real 1", file: "p.png" }],
            pictures: [{ name: "Deck", file: "d.png" }],
          },
        }),
      },
    ],
  });
  assert.deepEqual(
    picturesOf(turn("sculptor")).map((p) => p.file),
    ["p.png", "d.png"],
  );
  assert.deepEqual(picturesOf(turn("lead")), []);
});

test("only search words go out, photos stay on this machine", async () => {
  const png = await sharp({
    create: { width: 900, height: 600, channels: 3, background: "#345" },
  })
    .png()
    .toBuffer();
  const dir = mkdtempSync(join(tmpdir(), "photos-"));
  const urls: string[] = [];
  let busy = true;
  const get = async (url: string) => {
    urls.push(url);
    if (!url.includes("api.php")) return new Uint8Array(png);
    if (busy) {
      busy = false;
      throw Error("commons.wikimedia.org answered 429");
    }
    const page = (index: number, more: object) => ({
      index,
      imageinfo: [
        {
          thumburl: `https://upload.wikimedia.org/${index}.jpg`,
          width: 1200,
          height: 800,
          mime: "image/jpeg",
          ...more,
        },
      ],
    });
    return new TextEncoder().encode(
      JSON.stringify({
        query: {
          pages: {
            a: page(1, { mime: "image/svg+xml" }),
            b: page(2, { thumburl: "https://elsewhere.example/2.jpg" }),
            c: page(3, { width: 100 }),
            d: page(4, {}),
            e: page(5, {}),
            f: page(6, {}),
            g: page(7, {}),
          },
        },
      }),
    );
  };
  const found = await photosOf("Airliner cockpit!", { get, dir, pause: 1 });
  assert.equal(found.length, perThing);
  assert.match(urls[0], /airliner\+cockpit/);
  assert.ok(
    urls.every((u) => /^https:\/\/(commons|upload)\.wikimedia/.test(u)),
  );
  const before = urls.length;
  assert.deepEqual(await photosOf("airliner cockpit", { get, dir }), found);
  assert.equal(urls.length, before);
});

test("no photos stop no build, the gap is named", async () => {
  const o = {
    idea: { said: ["x"], idea: {} },
    ask: async () => ({ real: { Deck: "airliner cockpit", Foe: null } }),
    until: async (ask: any, check: any) => check(await ask()),
  };
  const both = [
    { name: "Deck", used: "seat" },
    { name: "Foe", used: "chases" },
  ];
  const { photos, missing } = await gatherPhotos(o, both, async () => {
    throw Error("too busy");
  });
  assert.deepEqual(photos, {});
  assert.equal(missing, "too busy");
});

test("small changes come back on top of a map that was drawn anew", () => {
  const music = (set: number) => [
    { at: ["systems", "fx/feel", "config", "music"], what: "Music", set },
  ];
  const { spec: out, lost } = polished(spec, [
    music(0.11),
    [{ at: ["systems", "no/such", "config", "x"], what: "Gone", set: 1 }],
    music(0.12),
  ] as any);
  const feel = out.systems.find((s) => s.id === "fx/feel")!;
  assert.equal(feel.config!.music, 0.12);
  assert.equal(lost.length, 1);
});

test("a change means its thing, also when the list was written anew", () => {
  const tree = (x: number) => ({ model: "LoneTree", at: [x, 20] });
  const map = (set: unknown[]) => ({ rooms: [{ id: "Yard", area: { set } }] });
  const at = (i: number) => ["rooms", "Yard", "area", "set", i];
  const bench = { model: "Bench", at: [0, 0] };
  const [first, second] = lasting(map([tree(74), bench, tree(30)]), [
    [{ at: at(0), what: "The tree in the way", remove: true }],
    [{ at: [...at(1), "at"], what: "The other tree", set: [32, 22] }],
  ] as any);
  assert.equal(first[0].at.at(-1), "LoneTree at 74, 20");
  // Numbered after the first was gone, it is the tree at 30.
  assert.equal(second[0].at.at(-2), "LoneTree at 30, 20");
  const anew = map([bench, tree(30), bench, tree(75)]);
  assert.deepEqual(valueAt(anew, first[0].at), tree(75));
  assert.deepEqual(valueAt(anew, second[0].at), [30, 20]);
  // Another tree far away is not the one that was meant.
  assert.equal(valueAt(map([tree(30)]), first[0].at), undefined);
});

test("a leaning part counts with the room it takes, not with its length", () => {
  const flat = sizeOfModel(["round|0,5,0|0.2,6,0.2|ffffff|Metal|0,0,90"]);
  assert.deepEqual([flat.wide, flat.high, flat.deep], [6, 0.2, 0.2]);
  assert.deepEqual(flat.middle, [0, 5, 0]);
  const side = sizeOfModel(["box|0,0,0|4,1,2|ffffff|Metal|0,90,0"]);
  assert.deepEqual([side.wide, side.high, side.deep], [2, 1, 4]);
});

test("a wish of the customer that got lost keeps a game a draft", () => {
  const point = (point: string, kept: string) => ({
    point,
    kept,
    because: "No lobby, people start beside the plane",
  });
  assert.deepEqual(
    unmet([point("wish13", "lost"), point("wish14", "changed")]),
    ["Asked for, but missing: No lobby, people start beside the plane"],
  );
  assert.deepEqual(unmet([point("week", "lost")]), []);
  // A core that passed its gate is no draft because the shop comes later.
  assert.deepEqual(unmet([point("wish13", "lost")], true), []);
  assert.deepEqual(unmet(), []);
});

const horror = JSON.parse(
  readFileSync(
    fileURLToPath(
      new URL(
        "../concepts/schneider/spiele/dont-get-measured/spec.json",
        import.meta.url,
      ),
    ),
    "utf8",
  ),
) as GameSpec;
test("what fills the rooms is worked out as well, lamps and floors are not", () => {
  const some = furnitureOf(horror);
  const names = some.map((t) => t.name);
  assert.ok(names.includes("Wardrobe") && some.length <= maxFurniture);
  for (const no of ["YardLamp", "Rug", "Puddle", "Barrier"])
    assert.ok(!names.includes(no), no);
  const all = thingsOf(horror).map((t) => t.name);
  assert.ok(names.every((n) => all.includes(n)));
  assert.equal(new Set(all).size, all.length);
});
test("sculpted furniture leaves a house its parts and stays light", () => {
  const site = horror.world!.site!;
  const recipe = (site.figures as Record<string, Recipe>).Wardrobe;
  const now = dress(horror, { figures: { Wardrobe: recipe }, scenes: [] });
  assert.deepEqual(now.world!.site!.models!.Wardrobe, site.models!.Wardrobe);
  assert.ok(now.world!.site!.figures!.Wardrobe);
  const asked = [
    { name: "Wardrobe", used: "", stock: false, most: 2500 },
  ] as unknown as Parameters<typeof reviewFigures>[1];
  const { findings } = reviewFigures(
    { figures: { Wardrobe: recipe }, names: {}, because: "It is a wardrobe." },
    asked,
    horror,
  );
  assert.ok(
    findings.some((f) => f.includes("2500")),
    findings.join(),
  );
});

test("things are judged the way they stand in the game, not as raw blocks", () => {
  const lines = [
    "box|0,2,0|3,4,2|7d5a3c|Wood",
    "box|0,4.2,0|1,.4,1|ffcc66|Neon",
  ];
  const faces = (m: { meshes: { material: string; faces: number[] }[] }) =>
    m.meshes.find((x) => x.material === "Wood")!.faces.length / 3;
  assert.equal(faces(plainModel(lines)), 12);
  const seen = asPlayed(lines);
  assert.ok(faces(seen) > 40);
  // Light stays the plain part it is in the game.
  assert.ok(seen.meshes.some((m) => m.material === "Neon"));
});
