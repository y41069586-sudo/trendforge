import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test } from "node:test";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import { rojoBuild, writeProject } from "./build.ts";
import { exampleGame, hasPlay } from "./examples.ts";
import { ENGINE_DIR } from "./gates.ts";
import { loadLibrary } from "./library.ts";

// Every block that brings a play.luau is played in an exported game, always
// several in the same one: what cannot live beside others is of no use.
const ids = [...loadLibrary().keys()].filter(hasPlay).sort();
const games = 4;
const run = promisify(execFile);
describe("blocks in exported games", { concurrency: 2 }, () => {
  for (let g = 0; g < games; g++) {
    const mine = ids.filter((_, i) => i % games === g);
    test(mine.join(", "), async () => {
      const dir = mkdtempSync(join(tmpdir(), "risebrick-play-"));
      try {
        const built = writeProject(exampleGame(mine), dir);
        rojoBuild(built);
        const { stdout } = await run(
          "lune",
          ["run", "scripts/check-play.luau", built.placeFile, "library"],
          { cwd: ENGINE_DIR, timeout: 300_000 },
        );
        const line = stdout.split("\n").find((l) => l.startsWith("RISEBRICK_PLAY"));
        assert.ok(line, stdout.slice(0, 800));
        const found = JSON.parse(line.slice(15)) as Record<string, unknown>;
        for (const id of mine) assert.ok(id in found, `${id} was not played`);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });
  }
});
