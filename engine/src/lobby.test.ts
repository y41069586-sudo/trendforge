import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { writeProject } from "./build.ts";
import { shotsOf } from "./eyes.ts";
import { lobbyGate, rojoGate, wiserGate } from "./gates.ts";
import { answering, dead, idle, usables } from "./inside.ts";
import { parseSpec } from "./spec.ts";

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

test("a lobby in which nobody can do anything while waiting is an issue", () => {
  const spec = horror();
  assert.match(idle(spec)[0], /VAN 1, VAN 2, VAN 3: put a thing/);
  assert.ok(dead(spec).some((d) => d.startsWith("Nobody has anything to do")));
  // The bench and the gate of the yard answer now, that is a pastime.
  const lived = answering(spec, {
    things: usables(spec)
      .filter((u) => !u.use && u.area === "Yard")
      .map((u) => ({
        model: u.model,
        act: "read" as const,
        verb: "Look",
        says: [`Somebody scratched a tally into ${u.model}`],
      })),
  });
  assert.deepEqual(idle(lived), []);
  // Without a lobby nobody waits.
  const alone = {
    ...spec,
    systems: spec.systems.filter((s) => s.id !== "core/departures"),
  };
  assert.deepEqual(idle(alone), []);
});

test("the critic sees loading, first picture, lobby, buttons and dark rooms, on a phone too", () => {
  const names = shotsOf(horror()).map((s) => s.name);
  for (const name of [
    "load",
    "phone-load",
    "front",
    "phone-front",
    "lobby",
    "touch-Fuse1",
    "phone-touch-Fuse1",
    "dark-Loft",
    "phone-dark-Loft",
  ])
    assert.ok(names.includes(name), name);
});

test("nobody waits alone, and the hunter remembers a hiding place", () => {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-lobby-"));
  try {
    const build = writeProject(horror(), join(dir, "game"));
    assert.ok(rojoGate(build).ok);
    const lobby = lobbyGate(build);
    assert.deepEqual(lobby.findings, []);
    // The clock of this game says 25 seconds, for groups.
    assert.ok(Number(lobby.evidence!.alone) < 6);
    const wiser = wiserGate(build);
    assert.deepEqual(wiser.findings, []);
    assert.equal(wiser.evidence!.found, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
