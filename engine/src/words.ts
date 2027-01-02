import { sceneOf } from "./opening.ts";
import { areaCenter } from "./site.ts";
import type { GameSpec } from "./spec.ts";
import type { World } from "./world.ts";

/** Studs a board may stand off the wall, van or post that carries it. */
const reach = 0.9;
/**
 * Words that hang in the air. That happens easily: a wall goes in a later
 * correction and the board that was nailed to it stays behind.
 */
export function looseWords(world: World): string[] {
  const rooms = world.rooms.filter((r) => r.area?.boards?.length);
  if (!world.site || !rooms.length) return [];
  const { parts } = sceneOf(world);
  const out: string[] = [];
  for (const r of rooms) {
    const middle = areaCenter(world.site, r);
    const near = parts.filter((p) => p.room === r.id);
    const loose = r.area!.boards!.filter((b) => {
      const at = middle.map((v, i) => v + b.at[i]);
      return !near.some((p) => {
        const c = p.cframe;
        const d = at.map((v, i) => v - c[i]);
        // Distance to the box of the part, in its own directions.
        const away = [0, 1, 2].map((k) => {
          const along = d[0] * c[3 + k] + d[1] * c[6 + k] + d[2] * c[9 + k];
          return Math.max(0, Math.abs(along) - p.size[k] / 2);
        });
        return Math.hypot(...away) <= reach;
      });
    });
    if (loose.length)
      out.push(
        `${r.id}: the words ${loose
          .slice(0, 3)
          .map((b) => `"${b.text}" at [${b.at.join(", ")}]`)
          .join(", ")}${
          loose.length > 3 ? ` and ${loose.length - 3} more` : ""
        } hang in the air. Put them on a wall, a post or a thing, or take them away`,
      );
  }
  return out;
}

/** Words of whoever builds games. A player counts in steps and metres. */
const makers =
  /(?:\d|%[ds.\d]+f?|\})\s*studs?\b|\bstuds (?:away|to go|left|from here|far)\b|\b(?:hitbox|spawn ?point|respawn|hp|npc|debug|todo|lorem)\b/i;
const stringsIn = (v: unknown): string[] =>
  typeof v === "string"
    ? [v]
    : v && typeof v === "object"
      ? Object.values(v).flatMap(stringsIn)
      : [];
/** Everything somebody reads while playing that sounds like a workshop. */
export function makerWords(
  spec: Pick<GameSpec, "systems" | "custom">,
): string[] {
  const said = [
    ...spec.systems.flatMap((s) => stringsIn(s.config)),
    ...spec.custom.flatMap((c) => [
      ...stringsIn(c.config ?? {}),
      // What a check says is for us, everything else somebody may read.
      ...c.source
        .split("\n")
        .filter((l) => !/^\s*--|\b(?:assert|error|warn|print)\(/.test(l))
        .flatMap((l) => l.match(/"[^"]*"|`[^`]*`/g) ?? []),
    ]),
  ].filter((t) => /\s/.test(t.trim()) && makers.test(t));
  return [...new Set(said)]
    .slice(0, 6)
    .map(
      (t) =>
        `Players read "${t.replace(/^["`]|["`]$/g, "").slice(0, 80)}". That is a word of the workshop: say it in steps or metres, or show it`,
    );
}
