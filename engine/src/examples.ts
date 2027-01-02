import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseSpec, type GameSpec } from "./spec.ts";
import { compileWorld } from "./world-plan.ts";

/**
 * A working setting of a block, library/<id>/example.json. The developer AI
 * reads it instead of guessing one, and the tests play it in an exported game.
 */
export type Example = {
  config: Record<string, unknown>;
  /** Spots of the map it needs, in studs from the middle of an area. */
  spots?: Record<string, [number, number]>;
  /** Other blocks it is played together with. */
  also?: Record<string, Record<string, unknown>>;
  models?: Record<string, string[]>;
};
const file = (id: string, name: string) =>
  fileURLToPath(new URL(`../library/${id}/${name}`, import.meta.url));
export function exampleOf(id: string): Example | undefined {
  const path = file(id, "example.json");
  return existsSync(path)
    ? (JSON.parse(readFileSync(path, "utf8")) as Example)
    : undefined;
}
export const hasPlay = (id: string) => existsSync(file(id, "play.luau"));

const table = [
  "box|0,2.6,0|5,0.4,3|8a5a34|Wood",
  "box|-2.1,1.2,-1.1|0.4,2.4,0.4|6b4326|Wood",
  "box|2.1,1.2,-1.1|0.4,2.4,0.4|6b4326|Wood",
  "box|-2.1,1.2,1.1|0.4,2.4,0.4|6b4326|Wood",
  "box|2.1,1.2,1.1|0.4,2.4,0.4|6b4326|Wood",
];
/** Several blocks in one small world. A fixture for tests, never a game for anybody. */
export function exampleGame(ids: string[]): GameSpec {
  const raw = structuredClone(
    compileWorld("Players collect crystals in a field and sell them"),
  ) as unknown as {
    world: {
      rooms: { id: string; area: Record<string, unknown> }[];
      site: { models: Record<string, string[]> };
    };
    systems: { id: string; config: Record<string, unknown> }[];
  };
  const spots: Record<string, [number, number]> = {};
  const configs = new Map(raw.systems.map((s) => [s.id, s]));
  const add = (id: string, config: Record<string, unknown>, mine: boolean) => {
    const had = configs.get(id);
    if (had && mine) had.config = { ...had.config, ...config };
    else if (!had) {
      const entry = { id, config };
      configs.set(id, entry);
      raw.systems.push(entry);
    }
  };
  raw.world.site.models.Table = table;
  for (const id of ids) {
    const example = exampleOf(id);
    if (!example) throw new Error(`${id} has no example.json`);
    Object.assign(spots, example.spots);
    Object.assign(raw.world.site.models, example.models);
    add(id, example.config, true);
  }
  for (const id of ids)
    for (const [other, config] of Object.entries(exampleOf(id)!.also ?? {}))
      add(other, config, false);
  if (Object.keys(spots).length)
    raw.world.rooms.find((r) => r.id === "Plaza")!.area.spots = spots;
  return parseSpec(raw);
}
