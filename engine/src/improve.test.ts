import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { goTo, openGame, specOf, type Game } from "./changes.ts";
import { type Critique, taught } from "./eyes.ts";
import { type Eyes, ideaIn, improveGame, wishOf } from "./improve.ts";
import { tryGame, type Trial } from "./invent.ts";
import type { GameSpec } from "./spec.ts";

const castle = fileURLToPath(
  new URL("../concepts/tastatur/spiele/keyboard-castle", import.meta.url),
);
const must = {
  picture: "start",
  seen: "The music notes above the door are far too loud to look at",
  why: "Nobody sees the castle behind them",
  change: "Turn the music down so that the keys are heard",
  weight: "must",
} as const;
const quieter = (set: number) => ({
  kind: "change",
  title: "Leiser",
  say: "Die Musik ist jetzt leiser, damit man die Tasten hört.",
  edits: [
    { at: ["systems", "fx/feel", "config", "music"], what: "Musik", set },
  ],
  picture: "start",
});
function room() {
  const folder = mkdtempSync(join(tmpdir(), "improve-"));
  cpSync(castle, folder, { recursive: true });
  return folder;
}
/** Every rule people taught us, answered. */
const rules = taught.map((rule) => ({
  rule,
  holds: "yes",
  picture: "start",
  seen: "It can be seen in the middle of the picture",
}));
function tools(critiques: Critique[], changes: unknown[]) {
  const seen: { role: string; data: Record<string, unknown> }[] = [];
  const shot: string[] = [];
  const it: Eyes = {
    ask: async (role: string, data: unknown) => {
      seen.push({ role, data: data as Record<string, unknown> });
      return structuredClone(
        role === "critic" ? { rules, ...critiques.shift() } : changes.shift(),
      );
    },
    build: (): Trial =>
      ({ findings: [], gates: ["all"], evidence: {} }) as unknown as Trial,
    shoot: async (_: GameSpec, name: string) => {
      shot.push(name);
      return [{ name: "start", shows: "The start", file: name + ".png" }];
    },
  } as unknown as Eyes;
  return { it, seen, shot };
}

test("what a critic must have changed becomes a version of its own", async () => {
  const folder = room();
  const start = openGame(folder);
  const { it, seen, shot } = tools(
    [{ findings: [must] }, { better: "now", findings: [] }],
    [quieter(0.05)],
  );
  const saved: Game[] = [];
  const done = await improveGame(folder, start, it, (g) => saved.push(g));
  assert.deepEqual(
    seen.map((s) => s.role),
    ["critic", "changer", "critic"],
  );
  assert.match(JSON.stringify(seen[1].data), /far too loud to look at/);
  // The second look gets the pictures from before next to the new ones.
  assert.match(JSON.stringify(seen[2].data.before), /v1\.png/);
  assert.equal(shot.length, 2);
  const now = done.game.versions.find((v) => v.n === done.game.current)!;
  assert.equal(now.wish, "Selbst angeschaut");
  assert.deepEqual(now.looked, [must]);
  assert.equal(saved.at(-1), done.game);
  assert.deepEqual(done.open, []);
  // Everything before is still there.
  assert.deepEqual(
    specOf(folder, goTo(folder, done.game, start.current).game),
    specOf(folder, start),
  );
});

test("a version that looks worse is left again", async () => {
  const folder = room();
  const start = openGame(folder);
  const { it } = tools(
    [{ findings: [must] }, { better: "before", findings: [must] }],
    [quieter(0.05)],
  );
  const done = await improveGame(folder, start, it);
  assert.deepEqual(specOf(folder, done.game), specOf(folder, start));
  assert.equal(done.rounds.length, 2);
  assert.match(done.open[0], /far too loud/);
});

test("looking ends after a fixed number of rounds", async () => {
  const folder = room();
  const again = { better: "now", findings: [must] } as const;
  const { it, seen } = tools(
    [{ findings: [must] }, ...Array(9).fill(again)],
    Array.from({ length: 9 }, (_, i) => quieter(0.05 + i / 100)),
  );
  const done = await improveGame(folder, openGame(folder), it);
  const looks = seen.filter((s) => s.role === "critic").length;
  assert.ok(looks > 2 && looks <= 4, `${looks} looks`);
  assert.equal(done.open.length, 1);
});

test("the idea comes from the concept, otherwise from the game itself", () => {
  const spec = specOf(castle, openGame(castle));
  const own = ideaIn(mkdtempSync(join(tmpdir(), "improve-")), spec);
  assert.deepEqual(own, { title: spec.meta.title, pitch: spec.meta.pitch });
  assert.match(wishOf([must]), /1\. Picture start: .*Change: Turn the music/);
});

test("something large behind the arriving player stops the build", () => {
  const spec = JSON.parse(
    readFileSync(
      fileURLToPath(
        new URL("../concepts/wurf/spiele/sofa/spec.json", import.meta.url),
      ),
      "utf8",
    ),
  );
  const trial = (blocked: boolean) => {
    const next = structuredClone(spec);
    if (blocked) {
      next.world.site.models.Crate = ["box|0,9,0|14,18,8|8a5a36|WoodPlanks"];
      const home = next.world.rooms.find(
        (r: { id: string }) => r.id === "Start",
      );
      // Two huge crates right beside the player hide what lies ahead.
      for (const x of [-13, 13])
        home.area.set.push({
          model: "Crate",
          at: [x, -34],
          y: 0,
          turn: 0,
          scale: 1,
        });
    }
    return tryGame(() => next, mkdtempSync(join(tmpdir(), "first-")));
  };
  assert.deepEqual(trial(false).findings, []);
  assert.match(
    trial(true).findings.join("\n"),
    /right in front of the camera.*Crate in Start/,
  );
});
