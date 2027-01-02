import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import type { Design, Studio } from "./blueprint.ts";
import { direct } from "./direct.ts";
import type { GameSpec } from "./spec.ts";

const read = (name: string) =>
  JSON.parse(
    readFileSync(
      new URL(
        `../concepts/pilot/spiele/keep-it-flying-kern/${name}`,
        import.meta.url,
      ),
      "utf8",
    ),
  );
const spec = read("spec.json") as GameSpec;
const at = ["world", "rooms", "Airfield", "area", "color"];
const paint = (color: string) => ({
  do: "edit",
  edits: [{ at, what: "Boden " + color, set: color }],
});
const look = {
  do: "look",
  name: "gate",
  from: "Hall/Door",
  at: "Hall/Door",
};
const turn = (steps: unknown[], done = false) => ({
  saw: "The ground is pale and nothing stands out from it.",
  because: "A darker ground makes the plane the first thing one sees.",
  steps,
  done,
});
async function run(
  turns: unknown[],
  check: (s: GameSpec) => string[],
  mended?: (d: Design) => GameSpec,
) {
  const dir = mkdtempSync(join(tmpdir(), "direct-"));
  const asked: Record<string, unknown>[] = [];
  const file = join(dir, "gate.png");
  await sharp({
    create: { width: 90, height: 50, channels: 3, background: "#808080" },
  })
    .png()
    .toFile(file);
  const studio = {
    dir,
    said: ["a small plane"],
    concept: read("concept.json"),
    ask: async (_: string, data: unknown) => {
      asked.push(data as Record<string, unknown>);
      return turns[asked.length - 1];
    },
    local: (_: string, act: () => unknown) => act(),
    save() {},
  } as unknown as Studio;
  try {
    const result = await direct(
      studio,
      { spec } as Design,
      {
        check: async (s: GameSpec) => ({ findings: check(s) }),
        ...(mended
          ? {
              mended: async (_o: unknown, d: Design) => ({
                design: { ...d, spec: mended(d) },
                open: [],
              }),
            }
          : {}),
        hands: {
          build: async () => ({
            findings: [],
            place: "game.rbxlx",
            things: {
              Hall: {
                low: [-9, 0, -9],
                high: [9, 0, 9],
                things: [],
                spots: { Door: [0, 3, 0] },
              },
            },
          }),
          shoot: async (
            _p: string,
            _s: GameSpec,
            moments: { name: string; shows: string }[],
          ) =>
            moments.map((m) => ({
              name: m.name,
              shows: m.shows,
              file,
              light: 50,
            })),
        },
      } as unknown as Parameters<typeof direct>[2],
    );
    return { ...result, asked };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const colour = (d: Design) => d.spec.world!.rooms[0].area!.color;

test("what the director changed becomes part of the game when all checks pass", async () => {
  const r = await run(
    [turn([look, paint("4a3a2a")]), turn([], true)],
    () => [],
  );
  assert.equal(colour(r.design), "4a3a2a");
  assert.equal(r.design.polish!.length, 1);
  assert.deepEqual(r.open, []);
  assert.equal(r.diary.length, 2);
});
test("a change that breaks the game is taken back and tried another way", async () => {
  const r = await run(
    [
      turn([look, paint("111111")]),
      turn([], true),
      turn([look, paint("222222")]),
      turn([], true),
    ],
    (s) =>
      s.world!.rooms[0].area!.color === "111111"
        ? ["Nobody finds the way any more"]
        : [],
  );
  assert.match(
    (r.asked[2].wanted as string[]).join(),
    /broke this.*Nobody finds the way/,
  );
  assert.equal(colour(r.design), "222222");
  assert.equal(r.design.polish!.length, 1);
});
test("when it stays broken the game from before is handed over and it is said", async () => {
  const r = await run(
    [
      turn([look, paint("111111")]),
      turn([], true),
      turn([look, paint("222222")]),
      turn([], true),
    ],
    () => ["Nobody finds the way any more"],
  );
  assert.equal(r.design.spec, spec);
  assert.match(r.open.join(), /taken back: Nobody finds the way/);
});
test("a part that was given back keeps the changes made before and after it", async () => {
  const back = {
    do: "return",
    to: "screen",
    seen: "The task covers the plane.",
    why: "The plane is the main thing on the first look.",
    change: "A smaller task at the edge of the screen.",
  };
  const r = await run(
    [
      turn([look, paint("333333")]),
      turn([back]),
      turn([paint("444444")]),
      turn([], true),
    ],
    () => [],
    (d) => {
      const next = structuredClone(d.spec);
      next.meta.title = "Mended";
      return next;
    },
  );
  assert.equal(r.design.spec.meta.title, "Mended");
  assert.equal(colour(r.design), "444444");
  assert.deepEqual(
    r.design.polish!.map((p) => p[0].what),
    ["Boden 333333", "Boden 444444"],
  );
});
