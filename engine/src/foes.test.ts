import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { writeProject } from "./build.ts";
import { drawFoe, drawWeapon, families, planFoes } from "./foes.ts";
import { foesGate, rojoGate } from "./gates.ts";
import { siteProblems } from "./site.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { compileWorld, readBrief } from "./world-plan.ts";

const tones = { main: "3fa7ff", second: "ff8a5c", glow: "ffd84a" };
const cast = (text: string, place = "Valley", fear = false) =>
  planFoes(text, place, ["3fa7ff", "ff8a5c"], { future: false, fear }, () => 0);

test("every enemy has limbs for all of its parts, in every strength", () => {
  for (const family of families)
    for (const rank of [0, 1, 2, 3] as const) {
      const { lines, limbs } = drawFoe(family, rank, tones);
      assert.ok(lines.length >= 12 && lines.length <= 90, `${family} ${rank}`);
      const covered = new Set<number>();
      for (const limb of limbs.split(";")) {
        const m =
          /^(?:Leg[LR]|Arm[LR]|Wing[LR]|Head|Tail|Body) (\d+)-(\d+) [-\d.,]+$/.exec(
            limb,
          );
        assert.ok(m, limb);
        for (let i = +m[1]; i <= +m[2]; i++) {
          assert.ok(!covered.has(i), `${family} moves a part twice`);
          covered.add(i);
        }
      }
      assert.equal(covered.size, lines.length, family);
      assert.ok(limbs.length <= 600, family);
    }
});

test("every weapon looks different from the one before", () => {
  for (const style of ["blade", "heavy", "ranged"] as const)
    for (const future of [false, true]) {
      const all = Array.from({ length: 8 }, (_, i) =>
        drawWeapon(style, i, future).join(),
      );
      assert.equal(new Set(all).size, 8, style);
    }
});

test("the sentence decides who is fought, the place decides the rest", () => {
  const names = (p: ReturnType<typeof cast>) => p.kinds.map((k) => k.name);
  assert.deepEqual(names(cast("Fight zombies and beat the boss")), [
    "Zombie",
    "Armored zombie",
    "Giant zombie",
    "Zombie king",
  ]);
  const mixed = names(
    cast("Besiege Roboter und Aliens und einen Drachen-Boss"),
  );
  assert.ok(mixed.includes("Robot") && mixed.includes("Alien"));
  assert.equal(mixed.at(-1), "Dragon king");
  assert.ok(!mixed.includes("Dragon"));
  // Only the boss is named: three others still guard the way to it.
  const alone = cast("a fight against a giant golem boss");
  assert.equal(new Set(names(alone)).size, 4);
  assert.ok(names(cast("fight monsters", "City", true)).includes("Zombie"));
  for (const place of ["Space", "Candy", "Snow", "Island", "Nowhere"])
    assert.equal(names(cast("fight monsters", place)).length, 4, place);
  for (const kind of alone.kinds) assert.ok(alone.models[kind.model]);
});

test("each step up the ladder can be earned in the area before it", () => {
  const { kinds, weapons } = cast("fight monsters");
  for (const [i, kind] of kinds.entries()) {
    if (i)
      assert.ok(
        kind.health > kinds[i - 1].health && kind.coins > kinds[i - 1].coins,
      );
    // With the weapon one can have by then a fight takes a few blows, no minute.
    const blows =
      kind.health / weapons[Math.min(i + 1, weapons.length - 1)].power;
    assert.ok(
      kind.boss ? blows > 60 : blows >= 2 && blows <= 12,
      `${kind.name} ${blows}`,
    );
  }
  for (let i = 1; i < weapons.length; i++)
    assert.ok(weapons[i].power > weapons[i - 1].power * 1.3);
});

test("fighting monsters is understood and is not a match between teams", () => {
  const acts = (t: string) => readBrief(t).activities.join("+");
  assert.equal(acts("Kämpfe gegen Zombies und besiege den Boss"), "battle");
  assert.equal(acts("Two teams fight for rings in an arena"), "contest");
  assert.equal(acts("Sammle Kristalle und besiege Monster"), "gather+battle");
  assert.equal(acts("Ein Obby ohne Gegner"), "climb");
  assert.ok(!acts("Ride a dragon and beat the clock").includes("battle"));
  assert.ok(
    readBrief("1v1 sword fight against other players").open.includes("combat"),
  );
});

test("fights fit onto a map with every other thing to do", () => {
  for (const [i, more] of [
    "",
    " Players collect crystals in a field and sell them.",
    " A factory tycoon with 4 plots.",
    " A parkour with checkpoints.",
    " Players explore a wild land and find its hidden secrets.",
    " A race track with 3 laps.",
  ].entries()) {
    const world = compileWorld(
      `Players fight monsters and defeat the boss.${more}`,
      i,
    ).world;
    assert.deepEqual(siteProblems(world!), []);
  }
});

test("the way from the first weapon to the boss can be played", () => {
  const dir = mkdtempSync(join(tmpdir(), "foes-"));
  try {
    const play = (change?: (s: GameSpec) => void) => {
      const spec = parseSpec(
        compileWorld("Players fight monsters and defeat the boss"),
      );
      change?.(spec);
      const build = writeProject(spec, dir);
      assert.equal(rojoGate(build).ok, true);
      return foesGate(build);
    };
    const good = play();
    assert.equal(good.ok, true, good.findings.join());
    assert.equal(good.evidence?.bossesBeaten, 1);
    assert.ok(Number(good.evidence?.dodged) > 0);
    assert.ok(Number(good.evidence?.minutesToBoss) < 12);
    // The check notices when nobody can get through.
    const hard = play((s) => {
      const kinds = s.systems.find((x) => x.id === "npc/foes")!.config!
        .kinds as { health: number }[];
      kinds[0].health = 900000;
    });
    assert.equal(hard.ok, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
