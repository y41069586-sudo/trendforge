import { layouts, styles, planArchitecture } from "./architecture.ts";
import { activityAssets, interpretBrief } from "./activities.ts";
import { districtAssets } from "./district.ts";
import { z } from "zod";
import { World } from "./world.ts";
import { parseSpec } from "./spec.ts";
import { outdoorAssets } from "./exterior.ts";

export const TerrainRequest = z
  .object({
    layout: z.enum(layouts).optional(),
    architecture: z.enum(styles).optional(),
    brief: z.string().trim().min(1).max(300).optional(),
    natural: z.boolean().default(false),
    buildings: z.int().min(0).max(24).default(0),
    seed: z.int().min(0).max(2147483647).default(42),
    columns: z.int().min(2).max(6).default(3),
    rows: z.int().min(2).max(6).default(3),
    plots: z.int().min(0).max(24).default(6),
    relief: z.int().min(0).max(5).default(2),
    loops: z.int().min(0).max(25).default(1),
    style: z.enum(["coast", "sky"]).default("coast"),
  })
  .strict();

export function landscape(input: z.input<typeof TerrainRequest>) {
  const options = TerrainRequest.parse(input);
  const { seed, columns, rows, plots, relief, loops, style } = options;
  if (plots > 2 * (rows + columns) || loops > (columns - 1) * (rows - 1))
    throw Error("Not enough perimeter or loop capacity");
  let state = seed;
  function pick(n: number) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  }
  const rooms: World["rooms"] = [];
  const links: World["links"] = [];
  const node = (x: number, z: number) => "Node" + x + "_" + z;
  const topX = pick(columns),
    topZ = pick(rows);
  const edges: World["links"] = [];
  const boundary: { from: string; x: number; z: number; floor: number }[] = [];
  for (let z = 0; z < rows; z++)
    for (let x = 0; x < columns; x++) {
      const id = node(x, z);
      const floor = Math.min(relief, Math.abs(topX - x) + Math.abs(topZ - z));
      rooms.push({ id, x, z, floor, kind: "yard", light: 1, hide: false });
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        const nx = x + dx,
          nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= columns || nz >= rows)
          boundary.push({ from: id, x: nx, z: nz, floor });
        else if (dx + dz > 0) edges.push({ from: id, to: node(nx, nz) });
      }
    }
  // Grow a spanning tree from spawn before spending the requested cycle budget.
  const spawn = node(0, 0),
    seen = new Set([spawn]);
  while (seen.size < rooms.length) {
    const frontier = edges.filter((e) => seen.has(e.from) !== seen.has(e.to));
    const edge = frontier[pick(frontier.length)];
    links.push(edge);
    edges.splice(edges.indexOf(edge), 1);
    seen.add(edge.from);
    seen.add(edge.to);
  }
  for (let i = 0; i < loops; i++)
    links.push(...edges.splice(pick(edges.length), 1));
  for (let i = 0; i < plots; i++) {
    const [{ x, z, floor, from }] = boundary.splice(pick(boundary.length), 1);
    const id = "Plot" + (i + 1);
    rooms.push({
      id,
      x,
      z,
      floor: Math.min(relief, floor + pick(2)),
      kind: "yard",
      light: 1,
      hide: false,
      pad: 64 + 16 * pick(3),
    });
    links.push({ from, to: id });
  }
  const plan = options.brief ? interpretBrief(options.brief) : [];
  if (plan.length && input.buildings === undefined)
    options.buildings = plan.length;
  if (plan.length > options.buildings)
    throw Error("Too few buildings for requested activities");
  if (options.buildings > plots) throw Error("More buildings than plots");
  if (!options.buildings && (options.layout || options.architecture))
    throw Error("Architecture requires buildings or a recognized brief");
  const uses = ["pavilion", "workshop", "studio"] as const;
  const offset = pick(3);
  rooms
    .filter((r) => r.pad)
    .slice(0, options.buildings)
    .forEach((r, i) => {
      const task = plan[i % plan.length];
      r.building = task?.building ?? uses[(i + offset) % 3];
      if (task) r.activity = task.activity;
      planArchitecture(
        r,
        seed,
        i,
        options.brief ?? "",
        options.layout,
        options.architecture,
      );
    });
  if (options.natural)
    for (const link of links) {
      const from = rooms.find((r) => r.id === link.from)!,
        to = rooms.find((r) => r.id === link.to)!;
      if (from.floor === to.floor)
        link.bend = (pick(2) ? -1 : 1) * (10 + pick(6));
    }
  const world = World.parse({
    spawn,
    seed,
    rooms,
    links,
    outdoor: {
      style,
      ...(options.natural ? { natural: true, spacing: 192 } : {}),
    },
  });
  return parseSpec({
    version: 3,
    world,
    assets: [
      ...new Set([
        ...outdoorAssets,
        ...plan.flatMap((p) => activityAssets(p.activity)),
        ...(options.buildings ? districtAssets : []),
      ]),
    ],
    meta: {
      title: "Terraces " + seed,
      theme: style,
      genres: ["exploration"],
      pitch: "Explore connected terraces and their expansion plots.",
      source: {
        kind: "prompt",
        prompt: options.brief ?? JSON.stringify(options),
      },
    },
    design: {
      coreLoop: plan.length
        ? "Restore every station together in any order."
        : "Explore the road network from the first junction.",
      sessionMinutes: 5,
    },
    tests: [{ metric: "rooms", op: "eq", value: rooms.length }],
    systems: [
      { id: "world/atmosphere", config: { preset: "day" } },
      ...(plan.length
        ? [
            { id: "world/triggers", config: { stations: true } },
            { id: "ui/hud", config: {} },
            { id: "fx/feel", config: { mood: "bright" } },
            { id: "ui/guide", config: {} },
          ]
        : []),
    ],
  });
}
