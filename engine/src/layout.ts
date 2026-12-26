import { furnish } from "./furnish.ts";
import { compose, type Entry } from "./interiors.ts";
import { hull, turnForm } from "./shapes.ts";
import { z } from "zod";
import type { Place } from "./places.ts";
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
  mount: z
    .enum(["floor", "wall", "ceiling", "surface", "decal"])
    .default("floor"),
  height: z.number().min(0).max(11).optional(),
  on: id.optional(),
  group: id.optional(),
  clue: note.optional(),
});
export const dressing = z.object({
  purpose: note,
  clearPickupView: z.boolean().optional(),
  /** Objects whose sight lines from the walkways furniture must leave free. */
  keepClear: z
    .array(z.enum(["hide", "prop"]))
    .max(2)
    .optional(),
  /** Starts the furnishing groups at another place, for rooms that look alike. */
  variant: z.int().min(0).max(7).optional(),
  groups: z.array(id).max(5).optional(),
  /** Furnish complete working areas for the first known group instead of single objects. */
  scheme: z.literal("composed").optional(),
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
/** Whether an object stands between a player's eyes, 5 studs up, and a target. */
function crosses(b: Box, [x, z, toX, toZ, toY]: number[]) {
  let near = 0,
    far = 1;
  for (const [from, to, center, size] of [
    [x, toX, b.x, b.w],
    [z, toZ, b.z, b.d],
  ]) {
    const d = to - from;
    const a = (center - size / 2 - from) / (d || 1e-9),
      c = (center + size / 2 - from) / (d || 1e-9);
    near = Math.max(near, Math.min(a, c));
    far = Math.min(far, Math.max(a, c));
  }
  if (near >= far) return false;
  const start = 5 + (toY - 5) * near,
    end = 5 + (toY - 5) * far;
  return (
    b.y + b.h > Math.min(start, end) - 0.3 && b.y < Math.max(start, end) + 2
  );
}
/** Quarter turns: 0 north, 1 east, 2 south, 3 west. Sights are x, z, x, z, y. */
export type Openings = {
  closed: number[];
  sights: number[][];
  places?: Place[];
};
export function arrange(
  r: Room,
  assets: ReturnType<typeof assetsFor>,
  seed = 0,
  { closed, sights, places }: Openings = { closed: [], sights: [] },
) {
  const plan = r.dressing;
  const concept = compose(r, seed, places);
  const items = furnish(r, seed, places);
  if (plan && !plan.emptyReason && !items.length && !r.prop && !concept)
    throw Error("Unfurnished room " + r.id);
  const used = new Map<string, Box>();
  const solids = new Map<string, Box[]>();
  const block = (x: number, z: number, w: number, d: number, h = 8, y = 0) => ({
    x,
    z,
    w,
    d,
    h,
    y,
  });
  const reserved = [
    ...(concept && !concept.hall
      ? [0, 1, 2, 3].map((side) => {
          // Nobody walks up to a wall without a door. Its center can hold a focal point.
          const length = closed.includes(side) ? 9 : 16;
          const [x, z] = rotate(0, -length / 2, side);
          return side % 2 ? block(x, z, length, 6) : block(x, z, 6, length);
        })
      : [block(0, 0, 6, 32), block(0, 0, 32, 6)]),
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
  if (r.pickup && (plan?.clearPickupView || concept)) {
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
    if (name === "hide" ? !r.hide : !r.prop) continue;
    if (!plan?.keepClear?.includes(name) && !(concept && name === "hide"))
      continue;
    for (const [fromX, fromZ] of [
      [0, 0],
      [x, 0],
      [0, z],
    ])
      for (let i = 0; i <= 8; i++)
        reserved.push(
          block(
            fromX + ((x - fromX) * i) / 8,
            fromZ + ((z - fromZ) * i) / 8,
            1.6,
            1.6,
            2.6,
            3,
          ),
        );
  }
  // Leave the last stretch from the central aisle to the card clear.
  if (
    r.pickup &&
    (concept || plan?.items.some((item) => item.group === "Station"))
  )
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
  type Item = (typeof items)[number];
  /** `reach` limits how far decor may move. Without it the object is required. */
  function put(item: Item, index: number, reach?: number) {
    const { id, model, turn, scale, mount } = item;
    const asset = Object.hasOwn(assets, model) ? assets[model] : undefined;
    if (!asset?.parts?.length || asset.type !== "model" || used.has(id))
      throw Error("Invalid furnishing " + r.id + "/" + id);
    if (
      asset.mount &&
      asset.mount !== mount &&
      !(item.on && asset.mount === "floor")
    )
      throw Error("Invalid mount " + model);
    const parts = asset.parts.map((p) => {
      const [x, z] = rotate(p.offset[0], p.offset[2], turn);
      const tall = hull(p);
      const [w, d] = rotate(tall[0], tall[2], turn);
      const dims = [Math.abs(w) * scale, tall[1] * scale, Math.abs(d) * scale];
      return {
        ...p,
        // A tilted part keeps its own axes and turns as a whole.
        form: p.tilt ? p.form : p.form && turnForm(p.form, turn),
        tilt: p.tilt && [p.tilt[0], p.tilt[1] - 90 * turn, p.tilt[2]],
        pos: [x * scale, p.offset[1] * scale, z * scale],
        dims,
        full: p.tilt ? p.size.map((v) => v * scale) : dims,
      };
    });
    const bounds = [0, 1, 2].map((i) => {
      const lo = Math.min(...parts.map((p) => p.pos[i] - p.dims[i] / 2)),
        hi = Math.max(...parts.map((p) => p.pos[i] + p.dims[i] / 2));
      return { size: hi - lo, center: (hi + lo) / 2, min: lo };
    });
    const [w, h, d] = bounds.map((b) => b.size);
    const base = item.on ? used.get(item.on) : undefined;
    if (reach !== undefined && item.on && !base) return;
    if ((mount === "surface") !== !!base || (item.on && !base))
      throw Error("Missing supporting object " + id);
    if (mount === "ceiling" && r.kind === "yard")
      throw Error("No ceiling in yard");
    // What lies on something rests on the part below it, not on the top of the
    // whole object: a phone on the desk beside the monitor.
    const rest = (x: number, z: number) => {
      const top = Math.max(
        ...solids
          .get(item.on!)!
          .filter((s) =>
            overlaps({ ...s, y: 0, h: 1 }, { x, z, w, d, y: 0, h: 1 }),
          )
          .map((s) => s.y + s.h),
        base!.y,
      );
      // Summing part heights leaves rounding noise at the highest surface.
      const full = base!.y + base!.h;
      return Math.abs(top - full) < 1e-6 ? full : top;
    };
    const y = base
      ? rest(item.x + base.x, item.z + base.z)
      : mount === "ceiling"
        ? 12 - h
        : mount === "wall"
          ? (item.height ?? 5)
          : 0;
    const origin = { x: item.x + (base?.x ?? 0), z: item.z + (base?.z ?? 0) };
    function fits(b: Box) {
      if (
        b.y < 0 ||
        b.y + h > 12 ||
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
      if (mount === "decal") return true;
      if (
        mount === "wall" &&
        Math.min(14.85 - Math.abs(b.x) - w / 2, depth - Math.abs(b.z) - d / 2) >
          0.12
      )
        return false;
      return (
        !reserved.some((a) => overlaps(a, b)) &&
        ![...used].some(([id, a]) => id !== item.on && overlaps(a, b))
      );
    }
    let box = { ...origin, y, w, h, d };
    // Decor always respects sight lines, authored objects once a repair asks.
    const guarded =
      reach !== undefined || !!plan?.clearPickupView || !!plan?.keepClear;
    const obstructs = (b: Box) => guarded && sights.some((s) => crosses(b, s));
    if (!fits(box) || (mount !== "surface" && obstructs(box))) {
      const options: Box[] = [];
      if (reach !== undefined) {
        if (mount === "surface") return;
        // Decor may slide a little, then it is left out instead of drifting away.
        const steps = Math.round(reach * 2);
        const wide = mount === "wall" && !(turn % 2),
          deep = mount === "wall" && turn % 2;
        for (let i = -steps; i <= steps; i++)
          for (let j = -steps; j <= steps; j++) {
            if ((wide && j) || (deep && i)) continue;
            const candidate = {
              ...box,
              x: origin.x + i / 2,
              z: origin.z + j / 2,
            };
            if (fits(candidate) && !obstructs(candidate))
              options.push(candidate);
          }
      } else
        // Deterministic nearest legal replacement. Never silently drop a requested asset.
        for (let i = -14; i <= 14; i++)
          for (let j = -14; j <= 14; j++) {
            const x =
              mount === "wall" && turn % 2 ? Math.sign(i) * (14.85 - w / 2) : i;
            const z =
              mount === "wall" && !(turn % 2)
                ? Math.sign(j) * (depth - d / 2)
                : j;
            const candidate = { x, y: base ? rest(x, z) : y, z, w, h, d };
            if (fits(candidate)) options.push(candidate);
          }
      const distance = (b: Box) =>
        (b.x - origin.x) ** 2 + (b.z - origin.z) ** 2;
      options.sort(
        (a, b) => +obstructs(a) - +obstructs(b) || distance(a) - distance(b),
      );
      if (!options.length && reach !== undefined) return;
      if (!options.length)
        throw Error("No safe placement in room " + r.id + " for " + id);
      const tied = options.filter(
        (a) =>
          distance(a) === distance(options[0]) &&
          obstructs(a) === obstructs(options[0]),
      );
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
    if (mount !== "decal") {
      used.set(id, box);
      solids.set(
        id,
        parts.map((p) => ({
          x: box.x + p.pos[0] - bounds[0].center,
          y: box.y + p.pos[1] - p.dims[1] / 2 - bounds[1].min,
          z: box.z + p.pos[2] - bounds[2].center,
          w: p.dims[0],
          h: p.dims[1],
          d: p.dims[2],
        })),
      );
    }
    return {
      id,
      model,
      box,
      relocated,
      on: item.on,
      group: item.group,
      turn,
      flat: mount === "decal",
      /** Chosen by a room concept, not by the author. */
      decor: reach !== undefined,
      parts: parts.map((p, i) => ({
        name: "Item_" + id + "_" + i,
        position: [
          box.x + p.pos[0] - bounds[0].center,
          box.y + p.pos[1] - bounds[1].min,
          box.z + p.pos[2] - bounds[2].center,
        ],
        size: p.full,
        color: p.color,
        material: p.material ?? "Metal",
        form: p.form,
        tilt: p.tilt,
      })),
    };
  }
  type Placed = NonNullable<ReturnType<typeof put>>;
  const placed = items.map((item, i) => put(item, i)!);
  if (!concept) return placed;

  let count = 0;
  const wallAt = 14.85;
  /** Places entries in a corner or wall frame. Returns false if the first one does not fit. */
  function stage(
    entries: Entry[],
    frame: (e: Entry) => [number, number],
    quarter: number,
    reach: number,
    group: string,
    needed: boolean,
  ) {
    let last: { id: string; box: Box } | undefined;
    for (const [n, e] of entries.entries()) {
      const asset = assets[e.model];
      const mount = e.on ? "surface" : (asset?.mount ?? "floor");
      if (e.on && !last) continue;
      const turn = (e.turn + (e.on ? 0 : quarter)) % 4;
      let [x, z] = e.on ? rotate(e.u, e.v, quarter) : frame(e);
      const size = asset.size ?? [1, 1, 1];
      if (mount === "wall") {
        // One wall never shows the same large object twice.
        if (
          size[0] >= 4.5 &&
          placed.some((p) => p.model === e.model && p.turn === turn)
        )
          continue;
        // Flush with the wall behind the object.
        if (turn % 2) x = Math.sign(x) * (wallAt - size[2] / 2);
        else z = Math.sign(z) * (depth - size[2] / 2);
      }
      const id = "Zone" + count++;
      const entry = put(
        {
          id,
          model: e.model,
          x,
          z,
          turn: e.on ? quarter : turn,
          scale: 1,
          mount,
          height: e.height,
          on: e.on ? last!.id : undefined,
          group,
        },
        count,
        reach,
      );
      if (!entry) {
        if (!n && needed) return false;
        if (!e.on) last = undefined;
        continue;
      }
      placed.push(entry);
      if (!e.on) last = entry;
    }
    return true;
  }
  for (const side of closed)
    if (!concept.hall)
      stage(
        concept.focus[(side + concept.shift) % concept.focus.length],
        (e) => rotate(e.u, e.v - wallAt, side) as [number, number],
        side,
        0.5,
        "focus",
        false,
      );
  const free = concept.zones.slice();
  // Sight lines end at walls that face the aisles, so both corridor sides count.
  const corners = [0, 1, 2, 3].map((i) => (i + concept.shift) % 4);
  for (const corner of corners) {
    const frame = (e: Entry): [number, number] => {
      if (!concept.hall)
        return rotate(e.u - wallAt, e.v - wallAt, corner) as [number, number];
      // Corridors only have a north and a south wall.
      const south = corner > 1;
      const x = corner % 2 ? 3 + e.u : e.u - wallAt;
      return south ? [-x, depth - e.v] : [x, e.v - depth];
    };
    const quarter = concept.hall ? (corner > 1 ? 2 : 0) : corner;
    const taken =
      !concept.hall &&
      ((r.prop && corner === 1) ||
        (r.pickup && corner === 0) ||
        (r.hide && corner === 3));
    const next = taken
      ? -1
      : free.findIndex((z) =>
          stage(z.entries, frame, quarter, 1.5, z.name, true),
        );
    if (next >= 0) free.splice(next, 1);
    else if (concept.edges.length)
      stage(concept.edges[corner % 2], frame, quarter, 3, "edge", false);
  }
  if (concept.marking)
    for (const x of [-5.4, 5.4]) placed.push(...flat(concept.marking, x, 0, 0));
  concept.wear.forEach((model, i) => {
    // One trace on each of two neighbouring aisles, never a symmetric pattern.
    const [x, z] = rotate(
      i ? 8.5 : 6,
      i ? -1.6 : 1.4,
      (i * 3 + concept.shift) % 4,
    );
    if (Math.abs(z) < depth - 2) placed.push(...flat(model, x, z, i % 2));
  });
  function flat(model: string, x: number, z: number, turn: number): Placed[] {
    const entry = put(
      { id: "Zone" + count++, model, x, z, turn, scale: 1, mount: "decal" },
      count,
      0,
    );
    return entry ? [entry] : [];
  }
  return placed;
}
