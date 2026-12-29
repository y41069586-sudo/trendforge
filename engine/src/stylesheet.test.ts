import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import sharp from "sharp";
import {
  alike,
  faceOf,
  faces,
  keepFace,
  ofIdea,
  tooAlike,
  twins,
} from "./alike.ts";
import { stiff } from "./arranged.ts";
import type { Concept } from "./concept.ts";
import type { GameSpec } from "./spec.ts";
import {
  configs,
  measureSheet,
  offSheet,
  standsOut,
  unnoticed,
  reviewSheet,
  reviewWorn,
  writeSheet,
  type StyleSheet,
} from "./stylesheet.ts";

const names = ["park", "pilot", "restaurant", "ameise"] as const;
const json = (path: string) =>
  JSON.parse(readFileSync(new URL("../" + path, import.meta.url), "utf8"));
const sheets = Object.fromEntries(
  names.map((n) => [n, json(`concepts/beweis/${n}/stylesheet.json`)]),
) as Record<(typeof names)[number], StyleSheet>;
const conceptOf = (n: (typeof names)[number]) =>
  json(`concepts/beweis/${n}/concepts.json`).concepts[0].concept as Concept;
const dressed = (s: StyleSheet) =>
  ({
    systems: Object.entries(configs(s)).map(([id, config]) => ({ id, config })),
  }) as unknown as GameSpec;
const park = (change: (s: StyleSheet) => void) => {
  const s = structuredClone(sheets.park);
  change(s);
  return reviewSheet(s, conceptOf("park")).findings.join("\n");
};

test("four sentences give four pages, and none looks like another", () => {
  const seen = names.map((n) => ({
    name: n,
    of: n,
    face: faceOf(dressed(sheets[n])),
  }));
  for (const n of names) {
    const others = seen.filter((f) => f.name !== n);
    assert.deepEqual(
      reviewSheet(sheets[n], conceptOf(n), [], others).findings,
      [],
    );
  }
});

test("a page that decides nothing or contradicts the concept comes back", () => {
  assert.match(
    park((s) => (s.light.from = "Stimmungsvolle passende Lampen im Park")),
    /decide nothing: .*passende/,
  );
  assert.match(
    park((s) => (s.colours[0].hex = "#00ff00")),
    /take its three colours exactly/,
  );
  assert.match(
    park((s) => (s.screen.ink = "#c0a070")),
    /contrast of .* 7 is needed/,
  );
  assert.match(
    park((s) => (s.screen.presence = "loud")),
    /takes the fear away/,
  );
  assert.match(
    park((s) => (s.light.brightness = 0.5)),
    /nobody finds the way/,
  );
  assert.match(
    park((s) => (s.traces[1].thing = s.traces[0].thing)),
    /a thing of its own/,
  );
  assert.match(
    reviewSheet(sheets.park, conceptOf("park"), [
      "Horror im Park ohne Orgel",
    ]).findings.join(),
    /does not want "orgel"/,
  );
});

test("a sheet in the clothes of another game is asked for again", async () => {
  const other = [
    { name: "older", of: "x", face: faceOf(dressed(sheets.pilot)) },
  ];
  const copy = { ...sheets.park, screen: sheets.pilot.screen };
  const asked: { findings?: string[] }[] = [];
  const got = await writeSheet({
    concept: conceptOf("park"),
    said: [],
    others: other,
    ask: async (data) => {
      asked.push(data as { findings?: string[] });
      return asked.length === 1 ? copy : sheets.park;
    },
  });
  assert.equal(asked.length, 2);
  assert.match(asked[1].findings!.join(), /looks the same already/);
  assert.equal(got.screen.title, sheets.park.screen.title);
});

test("the page reaches letters, windows, light and the voice of buttons", () => {
  const c = configs(sheets.park);
  assert.equal(c["ui/style"].title, "Fondamento");
  assert.equal(c["ui/dock"].side, "left");
  assert.equal(c["world/atmosphere"].preset, "horror");
  assert.deepEqual(c["fx/feel"], { voice: "page" });
  // Nothing wobbles in a game that should frighten.
  assert.ok((c["ui/style"].motion as number) <= 0.2);
});

test("two finished games with the same hand strike, a changed one does not", () => {
  const all = faces();
  const at = (part: string) => all.find((f) => f.name.includes(part))!;
  const [sofa, core] = [at("sofa"), at("keep-it-flying-kern")];
  assert.ok(tooAlike(alike(sofa.face, core.face)));
  const found = twins(core.face, [sofa]);
  assert.equal(found.length, 1);
  assert.ok(found[0].what.some((w) => /letters/.test(w)));
  assert.equal(tooAlike(alike(at("measured").face, core.face)), false);
});

test("looks are remembered, a second try of the same idea is no twin", () => {
  const dir = mkdtempSync(join(tmpdir(), "looks-"));
  try {
    const shelf = join(dir, "looks.json");
    const face = faceOf(dressed(sheets.pilot));
    keepFace(shelf, "one", ofIdea("Pilot sein"), face);
    keepFace(shelf, "one", ofIdea("Pilot sein"), face);
    const kept = faces(shelf, dir);
    assert.equal(kept.length, 1);
    assert.equal(kept[0].of, ofIdea("Pilot sein"));
    assert.notEqual(ofIdea("Pilot sein"), ofIdea("Koch sein"));
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test("pictures are measured: black, foreign colours, no calm surface", async () => {
  const dir = mkdtempSync(join(tmpdir(), "sheet-"));
  try {
    const paint = async (name: string, body: string) => {
      const file = join(dir, name + ".png");
      await sharp(
        Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540">${body}</svg>`,
        ),
      )
        .png()
        .toFile(file);
      return measureSheet(sheets.park, file, name);
    };
    const all = (fill: string) =>
      `<rect width="960" height="540" fill="${fill}"/>`;
    const dark = await paint("dark", all("#020202"));
    assert.equal(dark.black, 1);
    const own = await paint(
      "own",
      all("#4b4a45") +
        '<rect width="300" height="200" fill="#ffb648"/><rect x="400" width="200" height="200" fill="#a63a2e"/><rect y="300" width="400" height="240" fill="#2b3a55"/>',
    );
    assert.deepEqual(offSheet(sheets.park, [own]), []);
    assert.ok(own.colours["Glühbirnengelb"] > 0.08);
    const pink = await paint("pink", all("#ff30c0"));
    const said = offSheet(sheets.park, [pink]).join("\n");
    assert.match(said, /pink: #ff33cc covers 100 %/);
    assert.match(said, /Glühbirnengelb .* is in no picture/);
    const busy = await paint(
      "busy",
      Array.from(
        { length: 54 * 96 },
        (_, i) =>
          `<rect x="${(i % 96) * 10}" y="${Math.floor(i / 96) * 10}" width="10" height="10" fill="${(i + Math.floor(i / 96)) % 2 ? "#ffb648" : "#1c1f22"}"/>`,
      ).join(""),
    );
    assert.match(offSheet(sheets.park, [busy]).join(), /hardly any calm/);
    // Wood, clay and warm light all over: everything is brown. One blue wall helps.
    const brown =
      all("#7a4a28") +
      '<rect width="500" height="300" fill="#b8763c"/><rect y="400" width="960" height="140" fill="#50301c"/>';
    assert.match(
      offSheet(sheets.park, [await paint("start", brown)]).join(),
      /start: \d+ % of it are shades of one tone/,
    );
    const wall =
      brown + '<rect x="480" width="480" height="300" fill="#4f7fa6"/>';
    assert.doesNotMatch(
      offSheet(sheets.park, [await paint("start", wall)]).join(),
      /one tone/,
    );
    // Two thirds black is no mood, a third is one.
    const night = (share: number) =>
      `<rect width="960" height="540" fill="#ffb648"/><rect width="960" height="${540 * share}" fill="#050505"/>`;
    assert.match(
      offSheet(sheets.park, [await paint("dark", night(0.66))]).join(),
      /dark: \d\d % is black/,
    );
    assert.doesNotMatch(
      offSheet(sheets.park, [await paint("dusk", night(0.33))]).join(),
      /is black/,
    );
  } finally {
    rmSync(dir, { recursive: true });
  }
});

const kinds = ["Cup", "Chair", "Bag", "Book"];
const room = (
  put: (i: number) => { at: [number, number]; turn: number },
  n = 12,
) =>
  ({
    world: {
      site: {
        models: Object.fromEntries(
          kinds.map((name) => [name, ["box|0,1,0|2,2,2|a03020|Wood"]]),
        ),
      },
      rooms: [
        {
          id: "Kitchen",
          area: {
            set: Array.from({ length: n }, (_, i) => ({
              model: kinds[i % 4],
              ...put(i),
            })),
          },
        },
      ],
    },
  }) as unknown as GameSpec;
test("things in rows and at right angles are named, used rooms are not", () => {
  const boxy = stiff(
    room((i) => ({ at: [(i * 7) % 40, (i * 13) % 37], turn: (i % 4) * 90 })),
  );
  assert.match(boxy.join(), /12 of 12 loose things stand exactly/);
  // What is screwed to the walls of a vehicle has to be straight.
  const aboard = room((i) => ({
    at: [(i * 7) % 40, (i * 13) % 37],
    turn: (i % 4) * 90,
    y: 2,
  }));
  Object.assign(aboard.world!.rooms[0].area!, { role: "deck" });
  assert.deepEqual(stiff(aboard), []);
  const rows = stiff(
    room((i) => ({ at: [i * 6, (i % 4) * 9], turn: i % 4 === 0 ? 0 : 23 }), 24),
  );
  assert.match(rows.join(), /in one line/);
  const lived = stiff(
    room((i) => ({
      at: [(i * i * 7) % 41, (i * 13) % 37],
      turn: (i * 47) % 360,
    })),
  );
  assert.deepEqual(lived, []);
});

test("a trace on the page has to stand in the world", () => {
  const spec = room((i) => ({ at: [i, i], turn: i }));
  assert.equal(reviewWorn(sheets.park, spec).length, 5);
  const s = structuredClone(sheets.park);
  s.traces.forEach((t, i) => (t.thing = kinds[i % 4]));
  assert.deepEqual(reviewWorn(s, spec), []);
});

test("a thing one could use is noticed at night, or named", async () => {
  const dir = mkdtempSync(join(tmpdir(), "rb-dark-"));
  try {
    const file = join(dir, "n.png");
    const box = (left: number, color: string) => ({
      input: {
        create: {
          width: 60,
          height: 60,
          channels: 3 as const,
          background: color,
        },
      },
      left,
      top: 240,
    });
    await sharp({
      create: { width: 960, height: 540, channels: 3, background: "#20242c" },
    })
      .composite([
        box(150, "#8a6a30"),
        box(450, "#242830"),
        box(750, "#050608"),
      ])
      .png()
      .toFile(file);
    const at = (name: string, x: number, far = 30) => ({
      name,
      x,
      y: 0.5,
      r: 0.05,
      far,
    });
    const seen = await standsOut(file, [
      at("Lit", 180 / 960),
      at("Grey", 480 / 960),
      at("Black", 780 / 960),
      at("FarAway", 780 / 960, 80),
    ]);
    const out = unnoticed("act", seen);
    assert.equal(out.length, 2);
    assert.match(out[0], /Grey.*30 studs/);
    assert.match(out[1], /Black.*of 100/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
