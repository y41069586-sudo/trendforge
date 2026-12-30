import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { gatherBar, measureLook, verdicts, verdictsFor } from "./bar.ts";
import { studied } from "./brain.ts";
import { reviewCritique, type Picture } from "./eyes.ts";
import { conceptRequest, critiqueRequest, type Wish } from "./concept.ts";
import { bodies } from "./creatures.ts";
import { drawKit } from "./kit.ts";
import { picturesOf, type Turn } from "./llm.ts";
import { titan } from "./titans.ts";

const folder = () => mkdtempSync(join(tmpdir(), "bar-"));
const paint = (r: number, g: number, b: number) =>
  sharp({
    create: { width: 80, height: 45, channels: 3, background: { r, g, b } },
  })
    .png()
    .toBuffer();

test("good games of the kind are seen before drawing, only ids go outside", async () => {
  const asked: string[] = [];
  const red = await paint(255, 0, 0);
  const idea = "My secret plan: train strength and throw an egg far away";
  const bar = await gatherBar(idea, folder(), {
    get: async (url) => {
      asked.push(url);
      if (!url.includes("multiget")) return red;
      const ids = /universeIds=([\d,]+)/.exec(url)![1].split(",");
      return new TextEncoder().encode(
        JSON.stringify({
          data: ids.map((id) => ({
            universeId: +id,
            thumbnails: [0, 1, 2].map((i) => ({
              imageUrl: `https://tr.rbxcdn.com/${id}/${i}`,
            })),
          })),
        }),
      );
    },
  });
  assert.equal(bar.hits.length, 6);
  assert.ok(bar.hits.every((h) => existsSync(h.file)));
  assert.deepEqual(bar.look, { bright: 1, colour: 1 });
  assert.ok(asked.every((u) => !/secret|plan|strength/i.test(u)));
  // No model reads which games these are.
  const names = studied().map((g) => g.title);
  assert.ok(
    bar.hits.every((h) => !names.some((n) => h.shows.includes(n.trim()))),
  );
});
test("a pale picture measures paler than a strong one", async () => {
  const dir = folder();
  const [pale, strong] = [join(dir, "a.png"), join(dir, "b.png")];
  writeFileSync(pale, await paint(200, 215, 205));
  writeFileSync(strong, await paint(40, 210, 50));
  assert.ok(
    (await measureLook([pale]))!.colour + 0.5 <
      (await measureLook([strong]))!.colour,
  );
});
test("where the hits look stronger the critic has to say what to change", () => {
  const pictures: Picture[] = [
    { name: "start", shows: "x", file: "x.png" },
    { name: "shop", shows: "x", file: "y.png" },
  ];
  const because = "The lawn is one flat pale green.";
  const beside = (stronger: string) =>
    pictures.map((p) => ({ picture: p.name, stronger, because }));
  const must = {
    picture: "start",
    seen: because,
    why: "Nobody would click on this.",
    change: "Start gets a darker checker lawn.",
    weight: "must",
  };
  const said = (answer: unknown) =>
    reviewCritique(answer, pictures, false, true).findings;
  assert.match(said({ findings: [] }).join(), /start was not laid next/);
  assert.match(said({ beside: beside("hits"), findings: [] }).join(), /must/);
  assert.deepEqual(said({ beside: beside("hits"), findings: [must] }), []);
  assert.deepEqual(said({ beside: beside("ours"), findings: [] }), []);
  // Without hits nothing has to be compared.
  assert.deepEqual(
    reviewCritique({ findings: [] }, pictures, false).findings,
    [],
  );
});
test("the level builder sees the hits and no other files", () => {
  const turn = (agent: string) =>
    ({
      messages: [
        {
          role: "user",
          content: JSON.stringify({
            agent,
            data: {
              hits: [{ name: "hit-1", file: "a.png" }],
              pictures: [{ name: "start", file: "b.png" }],
            },
          }),
        },
      ],
    }) as unknown as Turn;
  const names = (agent: string) => picturesOf(turn(agent)).map((p) => p.name);
  assert.deepEqual(names("level-builder"), ["hit-1"]);
  assert.deepEqual(names("critic"), ["hit-1", "start"]);
  assert.deepEqual(names("lead"), []);
});
test("every criticism is a rule for somebody and names no studied game", () => {
  assert.equal(new Set(verdicts.map((v) => v.id)).size, verdicts.length);
  for (const part of ["map", "things", "critic"] as const)
    assert.ok(verdictsFor(part).length >= 3);
  // Who invents the game hears it before anything is drawn.
  const wish = { said: ["Build a paper town that grows"] } as Wish;
  for (const request of [
    conceptRequest(wish, { size: 3 }),
    critiqueRequest(wish, []),
  ])
    assert.deepEqual(
      request.learned,
      verdictsFor("concept", wish.said.join(" ")),
    );
  // What holds for every game always comes along, what somebody said about a
  // dark house only where it is dark. Nothing is lost, only not in the way.
  const always = verdicts.filter((v) => v.for.includes("concept") && !v.when);
  const paper = conceptRequest(wish, { size: 3 }).learned;
  assert.ok(always.length >= 2);
  for (const v of always) assert.ok(paper.includes(v.rule), v.id);
  const fear = verdicts.filter(
    (v) => v.for.includes("concept") && v.when?.includes("fear"),
  );
  assert.ok(fear.length);
  const dark = conceptRequest(
    { said: ["A horror house at night"] },
    { size: 3 },
  ).learned;
  for (const v of fear) assert.ok(dark.includes(v.rule), v.id);
  assert.ok(verdictsFor("concept").length >= 2);
});

test("a rule that names its check has one", () => {
  const here = new URL(".", import.meta.url);
  // Tests of the engine and those of the building blocks, which run with Lune.
  const library = new URL("../library/", here);
  const files = [
    ...readdirSync(here)
      .filter((f) => f.endsWith(".test.ts"))
      .map((f) => new URL(f, here)),
    ...(readdirSync(library, { recursive: true }) as string[])
      .filter((f) => f.endsWith("test.luau"))
      .map((f) => new URL(f, library)),
  ];
  const all = files.map((f) => readFileSync(f, "utf8")).join("\n");
  const checked = verdicts.filter((v) => v.check);
  assert.ok(checked.length >= 12);
  for (const v of checked)
    assert.ok(all.includes(`"${v.check}"`), `${v.id}: ${v.check}`);
});

const spanOf = (lines: string[]) => {
  const high = lines.map((l) => {
    const [, at, size] = l.split("|").map((v) => v.split(",").map(Number));
    return at[1] + size[1] / 2;
  });
  return Math.max(...high);
};
test("rare creatures are giants of their own, not small ones in another colour", () => {
  const draw = (rarity: number, seed: number) =>
    drawKit({
      kind: "creature",
      body: bodies[0],
      main: "3aa0ff",
      second: "2b2f3a",
      glow: "ffd21f",
      rarity,
      seed,
    }) as string[];
  assert.ok(spanOf(draw(6, 1)) > spanOf(draw(1, 1)) * 1.8);
  for (const rarity of [4, 5, 6, 7])
    for (let seed = 0; seed < 12; seed++)
      assert.ok(draw(rarity, seed).length <= 90);
});
test("a giant glows and looks at the player", () => {
  for (const body of bodies)
    for (const roll of [0.1, 0.9]) {
      const lines = titan(body, ["3aa0ff", "2b2f3a", "ffd21f"], () => roll);
      assert.ok(
        lines.some((l) => String(l).includes("|Neon")),
        body,
      );
    }
});
