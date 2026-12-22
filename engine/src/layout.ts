import { furnish } from "./furnish.ts";
import { z } from "zod";
import type { World, assetsFor } from "./world.ts";

const id = z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,39}$/);
const note = z.string().trim().min(1).max(240);
const placement = z.object({
  id,
  model: id,
  x: z.number().min(-16).max(16),
  z: z.number().min(-16).max(16),
  turn: z.int().min(0).max(3).default(0),
  scale: z.number().min(0.4).max(2).default(1),
  mount: z.enum(["floor", "wall", "ceiling", "surface"]).default("floor"),
  height: z.number().min(0).max(11).optional(),
  on: id.optional(),
  group: id.optional(),
  clue: note.optional(),
});
export const dressing = z.object({
  purpose: note,
  clearPickupView: z.boolean().optional(),
  /** Objects whose sight lines from the walkways furniture must leave free. */
  keepClear: z.array(z.enum(["hide", "prop"])).max(2).optional(),
  /** Starts the furnishing groups at another place, for rooms that look alike. */
  variant: z.int().min(0).max(7).optional(),
  groups: z.array(id).max(5).optional(),
  history: note.optional(),
  condition: note.optional(),
  mood: note.optional(),
  use: note.optional(),
  emptyReason: note.optional(),
  items: z.array(placement).max(48).default([]),
});
type Room = World["rooms"][number];
type Box = { x: number; y: number; z: number; w: number; h: number; d: number };
const overlaps = (a: Box, b: Box) =>
  Math.abs(a.x - b.x) * 2 < a.w + b.w - 1e-5 &&
  Math.abs(a.z - b.z) * 2 < a.d + b.d - 1e-5 &&
  a.y < b.y + b.h - 1e-5 &&
  b.y < a.y + a.h - 1e-5;
function rotate(x: number, z: number, t: number) {
  return [
    [x, z],
    [-z, x],
    [-x, -z],
    [z, -x],
  ][t];
}

/** Corner position of the light mast in a yard, on both axes. */
export const yardMast = -14.5;
// Keep a full cross clear for waypoints, spawn, pursuit and emergency exits.
export function arrange(
  r: Room,
  assets: ReturnType<typeof assetsFor>,
  seed = 0,
) {
  const plan = r.dressing;
  const items = furnish(r, seed);
  if (plan && !plan.emptyReason && !items.length && !r.prop)
    throw Error("Unfurnished room " + r.id);
  const used = new Map<string, Box>();
  const block = (x: number, z: number, w: number, d: number, h = 8, y = 0) => ({
    x,
    z,
    w,
    d,
    h,
    y,
  });
  const reserved = [
    block(0, 0, 6, 32),
    block(0, 0, 32, 6),
    block(6, 10, 1, 1, 1, 6.5),
    block(0, 0, 5, 1, 1, 11),
  ];
  if (r.kind === "yard")
    reserved.push(
      block(yardMast, yardMast, 1, 1, 12),
      block(yardMast + 2.2, yardMast, 5.2, 1.2, 1.2, 10.8),
    );
  if (r.hide) reserved.push(block(-11, 9, 6, 7));
  if (r.pickup) reserved.push(block(-10, -8, 5, 6));
  if (r.pickup && plan?.clearPickupView) {
    // Sightlines from the two main aisles and center to the stand.
    // Keep low furniture eligible underneath the sightlines.
    reserved.push(block(-5, -9, 10, 2, 2.4, 3), block(-10, -4.5, 2, 9, 2.4, 3));
    for (let i = 1; i <= 10; i++)
      reserved.push(block(-i, -0.9 * i, 2, 2, 2.4, 3));
  }
  for (const [name, x, z] of [
    ["hide", -10, 7.4],
    ["prop", 7, -5],
  ] as const) {
    if (!plan?.keepClear?.includes(name) || (name === "hide" ? !r.hide : !r.prop))
      continue;
    for (const [fromX, fromZ] of [
      [0, 0],
      [x, 0],
      [0, z],
    ])
      for (let i = 0; i <= 8; i++)
        reserved.push(
          block(fromX + ((x - fromX) * i) / 8, fromZ + ((z - fromZ) * i) / 8, 1.6, 1.6, 2.6, 3),
        );
  }
  // Leave the last stretch from the central aisle to the card clear.
  if (r.pickup && plan?.items.some((item) => item.group === "Station"))
    reserved.push(block(-5, -9, 5, 3, 6));
  if (r.prop) {
    for (const p of assets[r.prop].parts!) {
      const [x, y, z] = p.offset;
      const [w, h, d] = p.size;
      reserved.push(block(10 + x, -7 + z, w, d, h, y - h / 2));
    }
  }
  const depth =
    r.kind === "hall" && !r.hide && !r.prop && !r.pickup ? 7.4 : 14.85;
  return items.map((item, index) => {
    const { id, model, turn, scale, mount } = item;
    const asset = Object.hasOwn(assets, model) ? assets[model] : undefined;
    if (!asset?.parts?.length || asset.type !== "model" || used.has(id))
      throw Error("Invalid furnishing " + r.id + "/" + id);
    if (asset.mount && asset.mount !== mount)
      throw Error("Invalid mount " + model);
    const parts = asset.parts.map((p) => {
      const [x, z] = rotate(p.offset[0], p.offset[2], turn);
      const [w, d] = rotate(p.size[0], p.size[2], turn);
      return {
        ...p,
        pos: [x * scale, p.offset[1] * scale, z * scale],
        dims: [Math.abs(w) * scale, p.size[1] * scale, Math.abs(d) * scale],
      };
    });
    const bounds = [0, 1, 2].map((i) => {
      const lo = Math.min(...parts.map((p) => p.pos[i] - p.dims[i] / 2)),
        hi = Math.max(...parts.map((p) => p.pos[i] + p.dims[i] / 2));
      return { size: hi - lo, center: (hi + lo) / 2, min: lo };
    });
    const [w, h, d] = bounds.map((b) => b.size);
    const base = item.on ? used.get(item.on) : undefined;
    if ((mount === "surface") !== !!base || (item.on && !base))
      throw Error("Missing supporting object " + id);
    if (mount === "ceiling" && r.kind === "yard")
      throw Error("No ceiling in yard");
    const y = base
      ? base.y + base.h
      : mount === "ceiling"
        ? 12 - h
        : mount === "wall"
          ? (item.height ?? 5)
          : 0;
    const origin = { x: item.x + (base?.x ?? 0), z: item.z + (base?.z ?? 0) };
    function fits(b: Box) {
      if (
        y < 0 ||
        y + h > 12 ||
        Math.abs(b.x) + w / 2 > 14.86 ||
        Math.abs(b.z) + d / 2 > depth + 0.01
      )
        return false;
      if (
        base &&
        (Math.abs(base.x - b.x) * 2 + w > base.w + 0.001 ||
          Math.abs(base.z - b.z) * 2 + d > base.d + 0.001)
      )
        return false;
      if (
        mount === "wall" &&
        Math.min(14.85 - Math.abs(b.x) - w / 2, depth - Math.abs(b.z) - d / 2) >
          0.12
      )
        return false;
      return (
        !reserved.some((a) => overlaps(a, b)) &&
        ![...used.values()].some((a) => overlaps(a, b))
      );
    }
    let box = { ...origin, y, w, h, d };
    if (!fits(box)) {
      const options: Box[] = [];
      // Deterministic nearest legal replacement. Never silently drop a requested asset.
      for (let i = -14; i <= 14; i++)
        for (let j = -14; j <= 14; j++) {
          const x =
            mount === "wall" && turn % 2 ? Math.sign(i) * (14.85 - w / 2) : i;
          const z =
            mount === "wall" && !(turn % 2)
              ? Math.sign(j) * (depth - d / 2)
              : j;
          const candidate = { x, y, z, w, h, d };
          if (fits(candidate)) options.push(candidate);
        }
      const distance = (b: Box) =>
        (b.x - origin.x) ** 2 + (b.z - origin.z) ** 2;
      options.sort((a, b) => distance(a) - distance(b));
      if (!options.length)
        throw Error("No safe placement in room " + r.id + " for " + id);
      const tied = options.filter((a) => distance(a) === distance(options[0]));
      box = tied[(seed + index) % tied.length];
    }
    const relocated = box.x !== origin.x || box.z !== origin.z;
    if (mount === "wall") {
      // Close the tolerated gap so nothing hangs in front of its wall.
      const flush = { ...box };
      if (14.85 - Math.abs(box.x) - w / 2 < depth - Math.abs(box.z) - d / 2)
        flush.x = Math.sign(box.x) * (14.85 - w / 2);
      else flush.z = Math.sign(box.z) * (depth - d / 2);
      if (fits(flush)) box = flush;
    }
    used.set(id, box);
    return {
      id,
      model,
      box,
      relocated,
      parts: parts.map((p, i) => ({
        name: "Item_" + id + "_" + i,
        position: [
          box.x + p.pos[0] - bounds[0].center,
          y + p.pos[1] - bounds[1].min,
          box.z + p.pos[2] - bounds[2].center,
        ],
        size: p.dims,
        color: p.color,
        material: p.material ?? "Metal",
      })),
    };
  });
}
