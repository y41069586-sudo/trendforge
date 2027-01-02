import { z } from "zod";
import { partsOf } from "./models.ts";
import { hull, materials } from "./shapes.ts";
import {
  Bench,
  finish,
  framed,
  moulding,
  panels,
  tint,
  type Block,
  type Crafted,
  type Wall,
} from "./craft.ts";

/**
 * Buildings somebody can walk through, written as a floor plan: rooms as
 * rectangles, doors between them, lamps, places to hide and named spots. The
 * engine draws walls, frames, ceilings and doors, checks that every place can be
 * reached and writes the plan down for whoever walks there without a player
 * (library/world/building). Nothing in here knows what kind of game it is.
 *
 * Studs in the axes of the area: x to the right, z to the back, front at -z.
 */
const key = z.string().regex(/^[A-Za-z][A-Za-z0-9]{0,29}$/);
const hex = z.string().regex(/^[0-9a-f]{6}$/);
const even = z.int().min(-112).max(112).multipleOf(2);
const small = z.number().min(-112).max(112);
export const lampKinds = [
  "none",
  "tubes",
  "bulbs",
  "globes",
  "chandelier",
] as const;
export const doorKinds = [
  "arch",
  "door",
  "double",
  "lift",
  "shutter",
  "curtain",
] as const;
/** How a floor is laid, drawn by library/world/studs. */
export const floors = [
  "none",
  "boards",
  "parquet",
  "tiles",
  "checker",
  "cobbles",
  "carpet",
  "cement",
  "meadow",
  "earth",
] as const;
export const papers = ["none", "damask", "stripes", "cement"] as const;
/** Panels, mouldings and beams, plain strips, or the walls of a workshop. */
export const joineries = ["classic", "plain", "rough"] as const;
export const Building = z.strictObject({
  /** Studs from floor to ceiling. Something tall needs a high ceiling. */
  high: z.int().min(9).max(36).default(12),
  /** Colour of frames, skirting and rails. */
  trim: hex,
  rooms: z
    .array(
      z.strictObject({
        id: key,
        /** Name of a department or room, on a plate above every door into it. */
        sign: z.string().min(1).max(24).optional(),
        /** x and z of the left front corner, then of the right back one. */
        box: z.tuple([even, even, even, even]),
        floor: hex,
        material: z.enum(materials).default("WoodPlanks"),
        /** Upper part of the walls. */
        wall: hex,
        paper: z.enum(materials).default("Fabric"),
        /** Without them the materials decide, see joineryOf. */
        laid: z.enum(floors).optional(),
        print: z.enum(papers).optional(),
        joinery: z.enum(joineries).optional(),
        /** Lower part, up to the rail. Without it the wall is one piece. */
        panel: hex.optional(),
        ceiling: hex.default("3a3632"),
        /**
         * Under the sky: a yard, a square, a path between houses. No ceiling, no
         * lamps, and no wall towards another place under the sky or the outside.
         * Whoever hunts or hides finds the way there like in a house.
         */
        air: z.boolean().optional(),
        high: z.int().min(9).max(36).optional(),
        lamps: z.enum(lampKinds).default("bulbs"),
        /** Colour of the light, and how bright it is. */
        glow: hex.default("ffd9a0"),
        light: z.number().min(0).max(3).default(1),
        /** Lamps with the same word are switched together. */
        power: key.default("Main"),
      }),
    )
    .min(1)
    .max(40),
  doors: z
    .array(
      z.strictObject({
        id: key,
        between: z.tuple([key, key]),
        /** Middle of the door along the shared wall, x or z. */
        at: small,
        wide: z.int().min(4).max(24).multipleOf(2).default(6),
        high: z.number().min(7).max(30).default(8.5),
        kind: z.enum(doorKinds).default("door"),
        color: hex.default("5a3a26"),
        /** Stays shut until the game opens it. What somebody reads who tries. */
        locked: z.string().min(1).max(60).optional(),
      }),
    )
    .max(48)
    .default([]),
  windows: z
    .array(
      z.strictObject({
        room: key,
        /** 0 front (-z), 1 right, 2 back, 3 left. Only in walls to the outside. */
        side: z.int().min(0).max(3),
        at: small,
        wide: z.number().min(2).max(40).default(6),
        y: z.number().min(0).max(20).default(3),
        high: z.number().min(2).max(24).default(5),
        /** What shines in from outside. */
        glow: hex.default("2c3a55"),
        /**
         * window: bars and tinted glass. view: one clear pane, for a look over a
         * city or a runway. open: no glass, the way out if y is 0.
         */
        look: z.enum(["window", "view", "open"]).default("window"),
      }),
    )
    .max(40)
    .default([]),
  /** Furniture somebody can hide in: a model with its front at -z. */
  hides: z
    .array(
      z.strictObject({
        id: key,
        model: z.string(),
        at: z.tuple([small, small]),
        turn: z.number().min(-360).max(360).default(0),
        /** Height of the eyes inside. */
        eyes: z.number().min(1).max(10).default(4.6),
      }),
    )
    .max(40)
    .default([]),
  /**
   * Named places the game speaks of: x, z, studs above the floor, degrees. Below
   * the floor is the street under a flat high up.
   */
  spots: z
    .record(
      key,
      z.union([
        z.tuple([small, small]),
        z.tuple([small, small, z.number().min(-160).max(200)]),
        z.tuple([
          small,
          small,
          z.number().min(-160).max(200),
          z.number().min(-360).max(360),
        ]),
      ]),
    )
    .default({}),
});
export type Building = z.infer<typeof Building>;
type Room = Building["rooms"][number];
type Door = Building["doors"][number];
type Placed = {
  model: string;
  at: [number, number] | number[];
  y?: number;
  turn?: number;
  scale?: number;
};
/** Studs of one square of the plan. */
export const square = 2;

/** The wall two rooms share: the axis it runs along, where it is, from and to. */
export function shared(a: Room, b: Room) {
  const [ax0, az0, ax1, az1] = a.box;
  const [bx0, bz0, bx1, bz1] = b.box;
  for (const [line, near] of [
    [ax1, bx0],
    [ax0, bx1],
  ])
    if (line === near) {
      const [from, to] = [Math.max(az0, bz0), Math.min(az1, bz1)];
      if (to > from) return { along: "z" as const, line, from, to };
    }
  for (const [line, near] of [
    [az1, bz0],
    [az0, bz1],
  ])
    if (line === near) {
      const [from, to] = [Math.max(ax0, bx0), Math.min(ax1, bx1)];
      if (to > from) return { along: "x" as const, line, from, to };
    }
}
const byId = (b: Building, id: string) => b.rooms.find((r) => r.id === id);
export const doorSpan = (b: Building, d: Door) => {
  const [p, q] = d.between.map((id) => byId(b, id));
  const wall = p && q ? shared(p, q) : undefined;
  return wall && { ...wall, a: d.at - d.wide / 2, b: d.at + d.wide / 2 };
};

/** What furniture covers on the plan, in the axes of the area. */
export function footprint(
  models: Record<string, readonly string[]>,
  p: Placed,
) {
  const k = p.scale ?? 1;
  const t = ((p.turn ?? 0) * Math.PI) / 180;
  return partsOf(models[p.model] ?? []).flatMap((part) => {
    const [w, h, d] = hull(part).map((v) => (v * k) / 2);
    const [ox, oy, oz] = part.offset.map((v) => v * k);
    const low = oy - h + (p.y ?? 0),
      high = oy + h + (p.y ?? 0);
    // Rugs are walked over, lamps and signs hang above everybody.
    if (high < 0.7 || low > 6.5) return [];
    const hw = Math.abs(w * Math.cos(t)) + Math.abs(d * Math.sin(t)),
      hd = Math.abs(w * Math.sin(t)) + Math.abs(d * Math.cos(t));
    const x = p.at[0] + ox * Math.cos(t) - oz * Math.sin(t),
      z = p.at[1] + ox * Math.sin(t) + oz * Math.cos(t);
    return [{ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, high }];
  });
}
export type Plan = {
  w: number;
  h: number;
  x: number;
  z: number;
  /** Letter of the room of every square, # outside. */
  rooms: string[];
  /** . free, o something low, # something nobody sees through. */
  floor: string[];
  /** Free squares between the feet of one thing, such as a wheel or a stand. */
  under: [number, number][];
  doors: {
    id: string;
    along: "x" | "z";
    line: number;
    from: number;
    to: number;
    open: boolean;
  }[];
};
const letters =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
/** The plan as squares, for walking and for seeing. */
export function planOf(
  b: Building,
  models: Record<string, readonly string[]>,
  set: Placed[],
): Plan {
  const x = Math.min(...b.rooms.map((r) => r.box[0]));
  const z = Math.min(...b.rooms.map((r) => r.box[1]));
  const w = (Math.max(...b.rooms.map((r) => r.box[2])) - x) / square;
  const h = (Math.max(...b.rooms.map((r) => r.box[3])) - z) / square;
  const rooms = Array.from({ length: h }, () => Array<string>(w).fill("#"));
  // Places under the sky lie open to each other, on the plan they are one.
  const names = b.rooms.map((_, i) => i);
  for (let again = true; again; ) {
    again = false;
    for (const [i, r] of b.rooms.entries())
      for (const [k, o] of b.rooms.entries())
        if (r.air && o.air && names[k] < names[i] && shared(r, o)) {
          names[i] = names[k];
          again = true;
        }
  }
  b.rooms.forEach((r, i) => {
    for (let c = (r.box[0] - x) / square; c < (r.box[2] - x) / square; c++)
      for (let q = (r.box[1] - z) / square; q < (r.box[3] - z) / square; q++)
        rooms[q][c] = letters[names[i]];
  });
  const floor: string[][] = rooms.map((row) =>
    row.map((v) => (v === "#" ? "#" : ".")),
  );
  const things = [
    ...set.flatMap((p) => footprint(models, p)),
    ...b.hides.flatMap((p) => footprint(models, p)),
  ];
  for (let q = 0; q < h; q++)
    for (let c = 0; c < w; c++) {
      if (floor[q][c] === "#") continue;
      const [px, pz] = [x + (c + 0.5) * square, z + (q + 0.5) * square];
      for (const t of things)
        if (
          px > t.x0 - 0.7 &&
          px < t.x1 + 0.7 &&
          pz > t.z0 - 0.7 &&
          pz < t.z1 + 0.7
        ) {
          // Seen through only what lies low, and past the edge of tall things.
          const inside =
            px > t.x0 - 0.2 &&
            px < t.x1 + 0.2 &&
            pz > t.z0 - 0.2 &&
            pz < t.z1 + 0.2;
          if (t.high > 5 && inside) floor[q][c] = "#";
          else if (floor[q][c] === ".") floor[q][c] = "o";
        }
    }
  // Something turns or hangs between the feet of a wheel, a stand or a crane.
  // A gate is not deep, one walks through it.
  const under = new Map<string, [number, number]>();
  for (const p of set) {
    const feet = footprint(models, p);
    const at = (c: number, q: number) => {
      const [px, pz] = [x + (c + 0.5) * square, z + (q + 0.5) * square];
      return feet.some(
        (t) =>
          px > t.x0 - 0.7 &&
          px < t.x1 + 0.7 &&
          pz > t.z0 - 0.7 &&
          pz < t.z1 + 0.7,
      );
    };
    const span = (a: number, b: number, from: number, most: number) =>
      [
        Math.max(0, Math.floor((a - from) / square)),
        Math.min(most - 1, Math.floor((b - from) / square)),
      ] as const;
    if (feet.length < 2) continue;
    const [c0, c1] = span(
      Math.min(...feet.map((t) => t.x0)),
      Math.max(...feet.map((t) => t.x1)),
      x,
      w,
    );
    const [q0, q1] = span(
      Math.min(...feet.map((t) => t.z0)),
      Math.max(...feet.map((t) => t.z1)),
      z,
      h,
    );
    const seek = (rows: [number, number][][]) => {
      // Every line that has feet at both ends, and at least three of them deep.
      const found = rows.map((line) => {
        const on = line.map(([c, q]) => at(c, q));
        const [a, b] = [on.indexOf(true), on.lastIndexOf(true)];
        return line.filter((_, i) => i > a && i < b && !on[i]);
      });
      if (found.filter((l) => l.length).length < 3) return;
      for (const [c, q] of found.flat())
        if (floor[q][c] === ".") under.set(`${c},${q}`, [c, q]);
    };
    const range = (a: number, b: number) =>
      Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
    seek(range(q0, q1).map((q) => range(c0, c1).map((c) => [c, q])));
    seek(range(c0, c1).map((c) => range(q0, q1).map((q) => [c, q])));
  }
  return {
    w,
    h,
    x,
    z,
    rooms: rooms.map((r) => r.join("")),
    floor: floor.map((r) => r.join("")),
    under: [...under.values()],
    doors: b.doors.flatMap((d) => {
      const s = doorSpan(b, d);
      if (!s) return [];
      const [line, side] = s.along === "z" ? [s.line - x, z] : [s.line - z, x];
      return [
        {
          id: d.id,
          along: s.along,
          line: line / square,
          from: Math.ceil((s.a - side) / square - 0.01),
          to: Math.floor((s.b - side) / square + 0.01) - 1,
          open: !d.locked,
        },
      ];
    }),
  };
}
/** The plan as text for the running game. */
export const planText = (p: Plan) =>
  [
    [p.w, p.h, p.x, p.z].join(","),
    p.rooms.join("/"),
    p.floor
      .map((row, q) =>
        [...row]
          .map((v, c) =>
            p.under.some(([a, b]) => a === c && b === q) ? "u" : v,
          )
          .join(""),
      )
      .join("/"),
    p.doors
      .map((d) =>
        [d.id, d.along, d.line, d.from, d.to, d.open ? 1 : 0].join(","),
      )
      .join("/"),
  ].join("|");
const cellOf = (p: Plan, x: number, z: number) =>
  [
    Math.min(p.w - 1, Math.max(0, Math.floor((x - p.x) / square))),
    Math.min(p.h - 1, Math.max(0, Math.floor((z - p.z) / square))),
  ] as const;
/** Every square somebody reaches from one, with the doors that stand open. */
export function reached(
  p: Plan,
  x: number,
  z: number,
  open: (id: string) => boolean,
  /** Squares around the start that count, for things on a table. */
  near = 0,
) {
  const pass = new Set<string>();
  for (const d of p.doors)
    if (open(d.id))
      for (let i = d.from; i <= d.to; i++)
        pass.add(
          d.along === "z"
            ? `${d.line - 1},${i}>${d.line},${i}`
            : `${i},${d.line - 1}>${i},${d.line}`,
        );
  const [c0, r0] = cellOf(p, x, z);
  const queue: [number, number][] = [[c0, r0]];
  for (let dc = -near; dc <= near; dc++)
    for (let dr = -near; dr <= near; dr++)
      if (p.floor[r0 + dr]?.[c0 + dc] === ".") queue.push([c0 + dc, r0 + dr]);
  const seen = new Set(queue.map(([c, r]) => `${c},${r}`));
  for (const [c, r] of queue)
    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const [nc, nr] = [c + dc, r + dr];
      const id = `${nc},${nr}`;
      if (p.floor[nr]?.[nc] !== "." || seen.has(id)) continue;
      if (p.rooms[nr][nc] !== p.rooms[r][c]) {
        const way =
          dc + dr > 0 ? `${c},${r}>${nc},${nr}` : `${nc},${nr}>${c},${r}`;
        if (!pass.has(way)) continue;
      }
      seen.add(id);
      queue.push([nc, nr]);
    }
  return {
    has: (px: number, pz: number, near = 0) => {
      const [c, r] = cellOf(p, px, pz);
      for (let dc = -near; dc <= near; dc++)
        for (let dr = -near; dr <= near; dr++)
          if (seen.has(`${c + dc},${r + dr}`)) return true;
      return false;
    },
    size: seen.size,
  };
}
/** Where somebody stands to get into a hiding place. */
export const beside = (h: Building["hides"][number], far: number) => {
  const t = (h.turn * Math.PI) / 180;
  return [h.at[0] + Math.sin(t) * far, h.at[1] - Math.cos(t) * far] as const;
};
const deepOf = (models: Record<string, readonly string[]>, model: string) =>
  Math.max(
    ...partsOf(models[model] ?? []).map((p) => hull(p)[2] / 2 - p.offset[2]),
    1,
  );

/** What makes a building impossible to walk through, with what to change. */
export function buildingProblems(
  id: string,
  b: Building,
  size: number[],
  models: Record<string, readonly string[]>,
  set: Placed[],
): string[] {
  const out: string[] = [];
  const say = (text: string) => out.push(`Building ${id}: ${text}`);
  const ids = b.rooms.map((r) => r.id);
  if (new Set(ids).size !== ids.length) say("two rooms share an id");
  for (const list of [b.doors, b.hides] as { id: string }[][])
    if (new Set(list.map((v) => v.id)).size !== list.length)
      say("two doors or two hiding places share an id");
  for (const r of b.rooms) {
    const [x0, z0, x1, z1] = r.box;
    if (x1 - x0 < 6 || z1 - z0 < 6)
      say(`room ${r.id} is smaller than 6 by 6, or its corners are swapped`);
    if (
      x0 < -size[0] / 2 ||
      x1 > size[0] / 2 ||
      z0 < -size[1] / 2 ||
      z1 > size[1] / 2
    )
      say(`room ${r.id} leaves the area of ${size.join(" by ")} studs`);
  }
  b.rooms.forEach((r, i) => {
    for (const o of b.rooms.slice(i + 1))
      if (
        Math.min(r.box[2], o.box[2]) > Math.max(r.box[0], o.box[0]) &&
        Math.min(r.box[3], o.box[3]) > Math.max(r.box[1], o.box[1])
      )
        say(`rooms ${r.id} and ${o.id} overlap`);
  });
  for (const d of b.doors) {
    const span = doorSpan(b, d);
    const [p, q] = d.between;
    if (!span) say(`door ${d.id}: ${p} and ${q} share no wall`);
    else if (span.a < span.from + 0.5 || span.b > span.to - 0.5)
      say(
        `door ${d.id} at ${d.at} does not fit into the wall of ${p} and ${q}, which runs along ${span.along} from ${span.from} to ${span.to}`,
      );
    else {
      const low = Math.min(...d.between.map((n) => byId(b, n)!.high ?? b.high));
      if (d.high > low - 0.5) say(`door ${d.id} is higher than its room`);
    }
  }
  for (const w of b.windows) {
    const r = byId(b, w.room);
    if (!r) {
      say(`a window has the unknown room ${w.room}`);
      continue;
    }
    const [x0, z0, x1, z1] = r.box;
    const [from, to] = w.side % 2 ? [z0, z1] : [x0, x1];
    if (w.at - w.wide / 2 < from + 0.5 || w.at + w.wide / 2 > to - 0.5)
      say(`the window at ${w.at} does not fit into room ${r.id}`);
    if (w.y + w.high > (r.high ?? b.high) - 0.4)
      say(`the window at ${w.at} of room ${r.id} is higher than the wall`);
  }
  for (const h of b.hides)
    if (!models[h.model])
      say(`hiding place ${h.id} uses the unknown model ${h.model}`);
  if (out.length) return out;

  const plan = planOf(b, models, set);
  const start = Object.values(b.spots)[0] ?? [
    (b.rooms[0].box[0] + b.rooms[0].box[2]) / 2,
    (b.rooms[0].box[1] + b.rooms[0].box[3]) / 2,
  ];
  const all = reached(plan, start[0], start[1], () => true);
  if (all.size < 4)
    say(`nobody can stand at the first spot ${start.slice(0, 2).join(", ")}`);
  for (const [name, at] of Object.entries(b.spots))
    // Something on a table or a wall is reached from beside it, over the heads
    // turns or hangs what nobody has to reach.
    if ((at[2] ?? 0) < 9 && !all.has(at[0], at[1], (at[2] ?? 0) > 1 ? 2 : 1))
      say(
        `spot ${name} at ${at[0]}, ${at[1]} cannot be reached: it stands in furniture, or no door leads there`,
      );
  for (const h of b.hides) {
    const [x, z] = beside(h, deepOf(models, h.model) + 1.6);
    if (!all.has(x, z, 1))
      say(
        `hiding place ${h.id}: nobody gets to its front at ${x.toFixed(1)}, ${z.toFixed(1)}`,
      );
  }
  for (const d of plan.doors) {
    const side = (n: number) => {
      for (let i = d.from; i <= d.to; i++) {
        const [c, r] = d.along === "z" ? [n, i] : [i, n];
        if (all.has(plan.x + (c + 0.5) * square, plan.z + (r + 0.5) * square))
          return true;
      }
      return false;
    };
    if (!side(d.line) || !side(d.line - 1))
      say(`door ${d.id} is blocked by furniture`);
  }
  for (const r of b.rooms) {
    const [x0, z0, x1, z1] = r.box;
    let free = false;
    for (let x = x0 + 1; x < x1; x += 2)
      for (let z = z0 + 1; z < z1; z += 2) free ||= all.has(x, z);
    if (!free) say(`nobody gets into room ${r.id}, give it a door`);
  }
  return out;
}

// ------------------------------------------------------------------- drawing
type Look = {
  form?: string;
  tilt?: number[];
  ghost?: boolean;
  solid?: boolean;
  clear?: number;
};
type Put = (
  name: string,
  pos: number[],
  size: number[],
  color: string,
  material?: string,
  look?: Look,
) => Record<string, unknown>;
/** Words painted on a flat side of a part, as large as it allows. */
export const boardFonts = [
  "GothamBlack",
  "Oswald",
  "Merriweather",
  "SpecialElite",
  "Fondamento",
  "PatrickHand",
  "LuckiestGuy",
  "FredokaOne",
  "Bangers",
] as const;
/** Fat letters of bright games, they wear the outline people know from there. */
const playful = /^(?:LuckiestGuy|FredokaOne|Bangers)$/;
export function lettering(
  text: string,
  [w, h]: number[],
  ink: string,
  font: string,
  face = "Front",
  side?: "left" | "right",
) {
  const fit = 50 * Math.min(1, 16 / Math.max(w, h));
  return {
    $className: "SurfaceGui",
    $properties: {
      Face: face,
      LightInfluence: 0.7,
      SizingMode: "FixedSize",
      CanvasSize: [Math.round(w * fit), Math.round(h * fit)],
    },
    Words: {
      $className: "TextLabel",
      $properties: {
        Size: {
          UDim2: [
            [0.92, 0],
            [0.84, 0],
          ],
        },
        Position: {
          UDim2: [
            [0.04, 0],
            [0.08, 0],
          ],
        },
        BackgroundTransparency: 1,
        Text: text,
        Font: font,
        TextColor3: [0, 2, 4].map(
          (i) => parseInt(ink.slice(i, i + 2), 16) / 255,
        ),
        TextScaled: true,
        TextWrapped: true,
        ...(side ? { TextXAlignment: side === "left" ? "Left" : "Right" } : {}),
      },
      ...(playful.test(font)
        ? {
            Outline: {
              $className: "UIStroke",
              $properties: {
                Color: [0.11, 0.12, 0.2],
                Thickness: Math.max(2, Math.round(h * fit * 0.045)),
                LineJoinMode: "Round",
              },
            },
          }
        : {}),
    },
  };
}
const shade = (c: string, k: number) =>
  [0, 2, 4]
    .map((i) =>
      Math.max(
        0,
        Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k)),
      )
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
const light = (kind: string, color: string, range: number, power: number) => ({
  $className: kind,
  $properties: {
    Range: range,
    Brightness: power,
    Color: [0, 2, 4].map((i) => parseInt(color.slice(i, i + 2), 16) / 255),
    Shadows: false,
  },
});

/** What the materials of a room ask for, unless its plan says otherwise. */
export function joineryOf(r: Room) {
  const rough =
    /Concrete|Brick|Metal|DiamondPlate|Slate|Cobblestone|Granite|Rock|Limestone|Sandstone|Pavement|Asphalt/;
  const odd = [...r.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 2;
  const studs = (m: string) => m === "Plastic";
  return {
    laid:
      r.laid ??
      (studs(r.material)
        ? "none"
        : r.material === "WoodPlanks"
          ? "boards"
          : r.material === "Wood"
            ? "parquet"
            : r.material === "Marble"
              ? odd
                ? "tiles"
                : "checker"
              : r.material === "Fabric"
                ? "carpet"
                : r.material === "Concrete"
                  ? "cement"
                  : "none"),
    print:
      r.print ??
      (r.paper === "Fabric"
        ? odd
          ? "stripes"
          : "damask"
        : r.paper === "Concrete"
          ? "cement"
          : "none"),
    joinery:
      r.joinery ??
      (rough.test(r.paper)
        ? "rough"
        : /Fabric|Wood/.test(r.paper)
          ? "classic"
          : "plain"),
  } as const;
}
/**
 * Where the joiner takes over: `join` shows a mesh in place of the parts called
 * `Crafted`, at the marker `name`. Without it the parts stay as they are.
 */
export type Joiner = (
  name: string,
  key: string,
  at: number[],
  make: () => Crafted,
  /** The part itself is the marker, because it moves and the mesh with it. */
  leaf?: Record<string, unknown>,
) => void;
const crafted = (part: Record<string, unknown>, key: string, of: string) => {
  part.$attributes = {
    ...(part.$attributes as object),
    Crafted: key,
    Of: of,
  };
};
/** Skirting, panels, rail, frames and cornice of one wall, between its openings. */
function trimmed(
  bench: Bench,
  r: Room,
  trim: string,
  high: number,
  wall: Wall,
  [from, to]: [number, number],
  holes: { a: number; b: number; low: number; high: number }[],
  rail: number,
) {
  const { joinery } = joineryOf(r);
  const classic = joinery === "classic";
  // Free pieces of wall at the floor, a window leaves the part below it.
  const free: [number, number][] = [];
  let at = from;
  for (const k of holes.filter((h) => h.low < rail)) {
    free.push([at, k.a]);
    at = k.b;
  }
  free.push([at, to]);
  const inner = 0.5;
  for (const [a, e] of free) {
    if (e - a < 0.05) continue;
    const face = r.panel ? inner + 0.18 : inner;
    if (joinery === "rough")
      moulding(
        bench,
        wall,
        [a, e],
        [
          [face + 0.22, 0],
          [face + 0.22, 0.66],
          [face + 0.14, 0.76],
          [face, 0.76],
        ],
        trim,
      );
    else
      moulding(
        bench,
        wall,
        [a, e],
        [
          [face + 0.26, 0],
          [face + 0.26, 0.22],
          [face + 0.18, 0.28],
          [face + 0.18, 0.72],
          [face + 0.13, 0.78],
          [face + 0.13, 0.84],
          [face + 0.04, 0.98],
          [face, 1],
        ],
        trim,
      );
    if (!r.panel) continue;
    panels(
      bench,
      wall,
      [a, e],
      [0.7, rail - 0.1],
      face,
      r.panel,
      classic ? 3.2 : 1.25,
    );
    moulding(
      bench,
      wall,
      [a, e],
      [
        [face, rail - 0.3],
        [face + 0.1, rail - 0.2],
        [face + 0.1, rail - 0.08],
        [face + 0.26, rail + 0.02],
        [face + 0.26, rail + 0.16],
        [face + 0.18, rail + 0.24],
        [inner, rail + 0.28],
      ],
      trim,
    );
  }
  if (joinery === "rough")
    return moulding(
      bench,
      wall,
      [from, to],
      [
        [inner, high - 0.7],
        [inner + 0.3, high - 0.6],
        [inner + 0.3, high],
      ],
      trim,
    );
  const c = Math.max(0.6, Math.min(1.35, high * 0.06)) * (classic ? 1 : 0.6);
  const cove = Array.from({ length: 6 }, (_, i): [number, number] => {
    const t = (i / 5) * (Math.PI / 2);
    return [
      inner + c * (0.22 + 0.78 * (1 - Math.cos(t))),
      high - c * (1.15 - 0.85 * Math.sin(t)),
    ];
  });
  moulding(
    bench,
    wall,
    [from, to],
    [
      [inner, high - c * 1.5],
      [inner + c * 0.12, high - c * 1.42],
      [inner + c * 0.12, high - c * 1.26],
      [inner + c * 0.22, high - c * 1.2],
      ...cove,
      [inner + c * 1.12, high - c * 0.28],
      [inner + c * 1.12, high],
    ],
    trim,
  );
  // High walls are divided, otherwise they stand there empty.
  const [low, up] = [(r.panel ? rail : 1) + 1.1, high - c * 1.5 - 1];
  if (!classic || up - low < 7) return;
  let start = from;
  for (const k of [...holes, { a: to, b: to }]) {
    const [a, e] = [start + 1.6, k.a - 1.6];
    start = k.b;
    if (e - a < 3) continue;
    const n = Math.max(1, Math.round((e - a) / 8.5));
    const wide = (e - a - (n - 1) * 1.2) / n;
    for (let i = 0; i < n; i++)
      framed(
        bench,
        wall,
        [a + i * (wide + 1.2), a + i * (wide + 1.2) + wide],
        [low, up],
        inner,
        tint(r.wall, 0.78),
      );
  }
}
/** How many lamps hang along both sides, beams run between them. */
const lampRows = (r: Room) => {
  const [x0, z0, x1, z1] = r.box;
  const step = r.lamps === "chandelier" ? 40 : 18;
  return [x1 - x0, z1 - z0].map((v) =>
    Math.max(1, Math.min(4, Math.round(v / step))),
  );
};

/** Loose ground, on which feet and wheels leave something behind. */
const loose = [
  "Ground",
  "Grass",
  "LeafyGrass",
  "Mud",
  "Pebble",
  "Sand",
  "Snow",
];
/**
 * A yard is never one even colour: wheels have run over it, water stood there,
 * weeds come through at the edge. Flat and without collision, the same each time.
 */
export function worn(r: Room, top: number, put: Put) {
  if (!r.air || !loose.includes(r.material)) return;
  const [x0, z0, x1, z1] = r.box;
  const [w, d] = [x1 - x0, z1 - z0];
  let seed = [...r.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  const roll = () =>
    (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
  const flat = { solid: false };
  const y = top + 0.1;
  const n = "Worn_" + r.id;
  let layer = 0;
  // Every layer lies a hair higher, so none of them flickers.
  const lift = () => y + 0.004 * (++layer % 14);
  // Stains out of several rounds, no circle can be read in them.
  const stains = Math.max(2, Math.min(9, Math.round((w * d) / 620)));
  for (let i = 0; i < stains; i++) {
    const size = 3 + roll() * 5;
    const [cx, cz] = [
      x0 + size + 2 + roll() * Math.max(1, w - 2 * size - 4),
      z0 + size + 2 + roll() * Math.max(1, d - 2 * size - 4),
    ];
    const color = tint(r.floor, i % 3 ? 0.88 : 1.07);
    const along = roll() * Math.PI;
    for (let k = 0; k < 4; k++) {
      const wide = size * (1.3 - k * 0.22) * (0.8 + roll() * 0.4);
      const off = (k - 1.4) * size * 0.45;
      put(
        `${n}_Stain${i}_${k}`,
        [
          cx + Math.cos(along) * off + (roll() - 0.5) * 2,
          lift(),
          cz + Math.sin(along) * off + (roll() - 0.5) * 2,
        ],
        [wide, 0.04, wide],
        color,
        i % 3 ? "Ground" : r.material,
        { ...flat, form: "round" },
      );
    }
  }
  // Two wheels went the long way, a little to one side and back.
  const long = Math.max(w, d);
  if (long > 30 && Math.min(w, d) > 14) {
    const steps = Math.ceil(long / 5);
    const mid = (roll() - 0.5) * Math.min(w, d) * 0.4;
    const bend = 2 + roll() * 3;
    const at = (t: number, side: number) => {
      const across = mid + Math.sin(t * 4 + (seed % 3)) * bend + side;
      const go = -long / 2 + 1 + t * (long - 2);
      return w > d
        ? [(x0 + x1) / 2 + go, (z0 + z1) / 2 + across]
        : [(x0 + x1) / 2 + across, (z0 + z1) / 2 + go];
    };
    for (let i = 0; i < steps; i++)
      for (const side of [-2.3, 2.3]) {
        const [a, b] = [at(i / steps, side), at((i + 1) / steps, side)];
        put(
          `${n}_Rut${i}${side < 0 ? "a" : "b"}`,
          [(a[0] + b[0]) / 2, lift(), (a[1] + b[1]) / 2],
          [0.95, 0.04, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.35],
          tint(r.floor, 0.84),
          "Ground",
          {
            ...flat,
            tilt: [
              0,
              (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI,
              0,
            ],
          },
        );
      }
  }
  // Weeds and stones, most of them where nobody walks.
  const green = r.material !== "Sand" && r.material !== "Snow";
  const many = Math.min(26, Math.round((w * d) / 240));
  for (let i = 0; i < many; i++) {
    const edge = roll() < 0.7;
    const [u, v] = [roll(), edge ? roll() * 0.12 : roll()];
    const side = Math.floor(roll() * 4);
    const [fx, fz] = [
      [u, v],
      [1 - v, u],
      [u, 1 - v],
      [v, u],
    ][side];
    const [px, pz] = [x0 + 0.8 + fx * (w - 1.6), z0 + 0.8 + fz * (d - 1.6)];
    if (green && i % 4)
      for (let k = 0; k < 6; k++) {
        const high = 0.5 + roll() * 1.0;
        put(
          `${n}_Weed${i}_${k}`,
          [
            px + (roll() - 0.5) * 0.5,
            y + high * 0.42,
            pz + (roll() - 0.5) * 0.5,
          ],
          [0.05, high, 0.11],
          tint(["4d5a34", "5d6338", "3f4b2e"][k % 3], 0.8 + roll() * 0.4),
          "Fabric",
          { ...flat, tilt: [(roll() - 0.5) * 50, roll() * 360, 0] },
        );
      }
    else {
      const s = 0.3 + roll() * 0.7;
      put(
        `${n}_Stone${i}`,
        [px, y + s * 0.15, pz],
        [s * 1.4, s * 0.7, s],
        tint(r.floor, 0.85 + roll() * 0.4),
        "Slate",
        { ...flat, tilt: [roll() * 20, roll() * 360, roll() * 20] },
      );
    }
  }
}

/** Draws a building. `top` is the height of the ground it stands on. */
export function drawBuilding(
  b: Building,
  put: Put,
  top: number,
  join?: Joiner,
) {
  const rail = 3.6;
  b.rooms.forEach((r) => {
    const [x0, z0, x1, z1] = r.box;
    const [w, d] = [x1 - x0, z1 - z0];
    const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    const high = r.high ?? b.high;
    const n = "R_" + r.id;
    const { laid, print } = joineryOf(r);
    const key = `Room_${r.id}_`;
    const bench = new Bench();
    const blocks: Block[] = [];
    const floor = put(
      n + "_Floor",
      [mx, top + 0.05, mz],
      [w, 0.1, d],
      r.floor,
      // The drawing brings its own boards, below it lies only grain.
      laid === "boards" || laid === "parquet" ? "Wood" : r.material,
    );
    if (laid !== "none") floor.$attributes = { Relief: laid };
    if (!r.air)
      put(
        n + "_Top",
        [mx, top + high + 0.4, mz],
        [w, 0.8, d],
        r.ceiling,
        "Concrete",
      );
    // The markers other parts of the engine look for.
    put(
      n + "_Zone",
      [mx, top + high / 2, mz],
      [w, high, d],
      "ffffff",
      "Concrete",
      {
        ghost: true,
      },
    );
    // What stands around a place under the sky is drawn by hand.
    if (r.air) return worn(r, top, put);
    [
      { side: 0, along: "x", line: z0, from: x0, to: x1, into: 1 },
      { side: 1, along: "z", line: x1, from: z0, to: z1, into: -1 },
      { side: 2, along: "x", line: z1, from: x0, to: x1, into: -1 },
      { side: 3, along: "z", line: x0, from: z0, to: z1, into: 1 },
    ].forEach((s) => {
      const holes = [
        ...b.doors
          .filter((k) => k.between.includes(r.id))
          .flatMap((k) => {
            const span = doorSpan(b, k)!;
            return span.along === s.along && span.line === s.line
              ? [
                  {
                    a: span.a,
                    b: span.b,
                    low: 0,
                    high: k.high,
                    glow: "",
                    view: false,
                  },
                ]
              : [];
          }),
        ...b.windows
          .filter((k) => k.room === r.id && k.side === s.side)
          .map((k) => ({
            a: k.at - k.wide / 2,
            b: k.at + k.wide / 2,
            low: k.y,
            high: k.y + k.high,
            glow: k.look === "open" ? "" : k.glow,
            view: k.look === "view",
          })),
      ].sort((p, q) => p.a - q.a);
      let count = 0;
      const slab = (
        a: number,
        e: number,
        y0: number,
        y1: number,
        color: string,
        material: string,
        thick = 0.5,
        look: Look = {},
      ) => {
        if (e - a < 0.05 || y1 - y0 < 0.05) return;
        const off = s.line + s.into * (thick / 2);
        const at =
          s.along === "x"
            ? [(a + e) / 2, top + (y0 + y1) / 2, off]
            : [off, top + (y0 + y1) / 2, (a + e) / 2];
        const size =
          s.along === "x" ? [e - a, y1 - y0, thick] : [thick, y1 - y0, e - a];
        const part = put(
          `${n}_W${s.side}_${count++}`,
          at,
          size,
          color,
          material,
          look,
        );
        if (join && color !== r.wall && material !== "Glass")
          crafted(part, key, n);
        else if (color === r.wall && print !== "none" && material === r.paper)
          part.$attributes = { Relief: print };
        return { at, size };
      };
      const wallAt: Wall = (a, y, out) =>
        s.along === "x"
          ? [a - mx, y, s.line + s.into * out - mz]
          : [s.line + s.into * out - mx, y, a - mz];
      // Bars and sills of a window, made like furniture.
      const wooden = (...v: Parameters<typeof slab>) => {
        const made = slab(...v);
        if (made)
          blocks.push({
            at: [made.at[0] - mx, made.at[1] - top, made.at[2] - mz],
            size: made.size,
            color: v[4],
            material: "Wood",
            plain: true,
          });
      };
      const wall = (a: number, e: number, y0: number, y1: number) => {
        if (r.panel && y0 < rail) {
          slab(a, e, y0, Math.min(rail, y1), r.panel, "WoodPlanks", 0.56);
          slab(a, e, rail, y1, r.wall, r.paper);
        } else slab(a, e, y0, y1, r.wall, r.paper);
        if (y0 === 0) {
          slab(a, e, 0, 0.8, b.trim, "Wood", 0.72, { solid: false });
          if (r.panel && y1 > rail)
            slab(a, e, rail - 0.15, rail + 0.2, b.trim, "Wood", 0.78, {
              solid: false,
            });
        }
      };
      let from = s.from;
      for (const k of holes) {
        wall(from, k.a, 0, high);
        if (k.low) wall(k.a, k.b, 0, k.low);
        slab(k.a, k.b, k.high, high, r.wall, r.paper);
        if (k.glow) {
          slab(
            k.a,
            k.b,
            k.low,
            k.high,
            k.glow,
            "Glass",
            0.2,
            k.view ? { clear: 0.86 } : {},
          );
          // Frame and bars.
          wooden(k.a - 0.3, k.b + 0.3, k.low - 0.4, k.low, b.trim, "Wood", 0.9);
          wooden(
            k.a - 0.3,
            k.b + 0.3,
            k.high,
            k.high + 0.4,
            b.trim,
            "Wood",
            0.8,
          );
          const bars = Math.max(1, Math.round((k.b - k.a) / (k.view ? 9 : 4)));
          for (let i = 0; i <= bars; i++) {
            const at = k.a + ((k.b - k.a) * i) / bars;
            wooden(at - 0.17, at + 0.17, k.low, k.high, b.trim, "Wood", 0.7);
          }
          if (!k.view)
            wooden(
              k.a,
              k.b,
              (k.low + k.high) / 2 - 0.14,
              (k.low + k.high) / 2 + 0.14,
              b.trim,
              "Wood",
              0.62,
            );
        }
        from = k.b;
      }
      wall(from, s.to, 0, high);
      slab(s.from, s.to, high - 0.7, high, b.trim, "Wood", 0.9, {
        solid: false,
      });
      if (join)
        trimmed(bench, r, b.trim, high, wallAt, [s.from, s.to], holes, rail);
      for (const o of b.rooms) {
        const edge = o.air ? shared(r, o) : undefined;
        if (!edge || edge.along !== s.along || edge.line !== s.line) continue;
        outside(
          b,
          o,
          s,
          edge,
          holes,
          high,
          (kind, at, size, color, material) =>
            put(`${n}_O${s.side}_${o.id}${kind}`, at, size, color, material, {
              solid: false,
            }),
          top,
        );
      }
    });
    if (join) {
      if (joineryOf(r).joinery === "classic" && high >= 14) {
        const [nx, nz] = lampRows(r);
        const beam = (at: number[], size: number[]) =>
          blocks.push({
            at,
            size,
            color: b.trim,
            material: "Wood",
            plain: true,
          });
        for (let i = 1; i < nx; i++)
          beam([(i / nx - 0.5) * w, high - 0.45, 0], [1.1, 0.9, d]);
        for (let i = 1; i < nz; i++)
          beam([0, high - 0.4, (i / nz - 0.5) * d], [w, 0.8, 1]);
      }
      join(n, key, [mx, top, mz], () => finish(bench, blocks, true));
    }
    lamps(r, high, put, top);
  });
  for (const d of b.doors) door(b, d, put, top, join);
}
/**
 * A house seen from a place under the sky: boards in the colour of that place, a
 * plinth, posts at the corners, an eave and frames around windows and doors.
 * Without it one looks at the bare back of the wall inside.
 */
function outside(
  b: Building,
  o: Room,
  s: { along: string; line: number; from: number; to: number; into: number },
  edge: { from: number; to: number },
  holes: { a: number; b: number; low: number; high: number }[],
  high: number,
  put: (
    name: string,
    at: number[],
    size: number[],
    color: string,
    material: string,
  ) => unknown,
  top: number,
) {
  let i = 0;
  const board = (
    a: number,
    e: number,
    y0: number,
    y1: number,
    thick: number,
    color = o.wall,
    material: string = o.paper,
  ) => {
    if (e - a < 0.05 || y1 - y0 < 0.05) return;
    const off = s.line - (s.into * thick) / 2;
    const [m, y] = [(a + e) / 2, top + (y0 + y1) / 2];
    put(
      String(i++),
      s.along === "x" ? [m, y, off] : [off, y, m],
      s.along === "x" ? [e - a, y1 - y0, thick] : [thick, y1 - y0, e - a],
      color,
      material,
    );
  };
  const wall = (a: number, e: number, y0: number, y1: number) => {
    board(a, e, y0, y1, 0.3);
    if (!y0) board(a, e, 0, Math.min(1.1, y1), 0.55, "6b6660", "Concrete");
  };
  let from = edge.from;
  for (const k of holes) {
    const [a, e] = [Math.max(k.a, edge.from), Math.min(k.b, edge.to)];
    if (e <= a) continue;
    wall(from, a, 0, high);
    if (k.low) wall(a, e, 0, k.low);
    board(a, e, k.high, high, 0.3);
    // Two uprights, a lintel and a sill where it is no door.
    for (const at of [a - 0.2, e + 0.2])
      board(at - 0.25, at + 0.25, k.low, k.high, 0.5, b.trim, "Wood");
    board(a - 0.6, e + 0.6, k.high, k.high + 0.5, 0.62, b.trim, "Wood");
    if (k.low)
      board(a - 0.6, e + 0.6, k.low - 0.35, k.low, 0.8, b.trim, "Wood");
    from = e;
  }
  wall(from, edge.to, 0, high);
  for (const at of [edge.from + 0.4, edge.to - 0.4])
    board(at - 0.4, at + 0.4, 0, high, 0.7, b.trim, "Wood");
  board(edge.from, edge.to, high - 0.3, high + 0.9, 0.95, b.trim, "Wood");
}
function lamps(r: Room, high: number, put: Put, top: number) {
  if (r.lamps === "none") return;
  const [x0, z0, x1, z1] = r.box;
  const step = r.lamps === "chandelier" ? 40 : 18;
  const [nx, nz] = lampRows(r);
  let i = 0;
  for (let a = 0; a < nx; a++)
    for (let c = 0; c < nz; c++) {
      const x = x0 + ((a + 0.5) * (x1 - x0)) / nx,
        z = z0 + ((c + 0.5) * (z1 - z0)) / nz;
      const n = `Lamp_${r.id}_${i++}`;
      const range = Math.min(40, 12 + high * 0.9 + step * 0.5);
      const shine = (at: number[], size: number[], look: Look) => {
        const bulb = put(n, at, size, r.glow, "Neon", {
          ...look,
          solid: false,
        });
        bulb.Light = light("PointLight", r.glow, range, 0.9 * r.light);
        bulb.$attributes = {
          Power: r.power,
          Room: r.id,
          Bright: 0.9 * r.light,
        };
      };
      const y = top + high;
      if (r.lamps === "tubes") {
        put(n + "Box", [x, y - 0.35, z], [1.6, 0.5, 7], "c9ccc6", "Metal", {
          solid: false,
        });
        shine([x, y - 0.75, z], [0.5, 0.3, 6.4], {});
      } else if (r.lamps === "bulbs") {
        put(
          n + "Cord",
          [x, y - 1.1, z],
          [0.12, 2.2, 0.12],
          "15120f",
          "Fabric",
          { solid: false },
        );
        put(n + "Shade", [x, y - 2.4, z], [2, 0.7, 2], "2e2a26", "Metal", {
          form: "round",
          solid: false,
        });
        shine([x, y - 2.95, z], [0.8, 0.8, 0.8], { form: "ball" });
      } else if (r.lamps === "globes") {
        put(n + "Rod", [x, y - 0.9, z], [0.2, 1.8, 0.2], "8a6d33", "Metal", {
          solid: false,
        });
        put(n + "Cap", [x, y - 1.8, z], [1.2, 0.4, 1.2], "8a6d33", "Metal", {
          form: "round",
          solid: false,
        });
        shine([x, y - 2.8, z], [2, 2, 2], { form: "ball" });
      } else {
        put(n + "Chain", [x, y - 2, z], [0.25, 4, 0.25], "8a6d33", "Metal", {
          solid: false,
        });
        put(n + "Ring", [x, y - 4.4, z], [7, 0.4, 7], "8a6d33", "Metal", {
          form: "round",
          solid: false,
        });
        put(n + "Bowl", [x, y - 4.9, z], [4.4, 0.7, 4.4], "6b5226", "Metal", {
          form: "round",
          solid: false,
        });
        for (let k = 0; k < 8; k++) {
          const t = (k / 8) * Math.PI * 2;
          put(
            `${n}Arm${k}`,
            [x + Math.cos(t) * 3.2, y - 3.7, z + Math.sin(t) * 3.2],
            [0.35, 1.1, 0.35],
            "f3e6c4",
            "SmoothPlastic",
            { form: "round", solid: false },
          );
          put(
            `${n}Drop${k}`,
            [x + Math.cos(t) * 2.4, y - 5.6, z + Math.sin(t) * 2.4],
            [0.4, 1, 0.4],
            "bcd2dc",
            "Glass",
            { form: "ball", solid: false },
          );
        }
        shine([x, y - 5.6, z], [1.8, 1.8, 1.8], { form: "ball" });
      }
    }
}
function door(b: Building, d: Door, put: Put, top: number, join?: Joiner) {
  const span = doorSpan(b, d)!;
  const n = "Door_" + d.id;
  const across = span.along === "x";
  // Doors that look the same share one mesh.
  const same = [d.kind, d.wide, d.high, d.color, b.trim, across ? "x" : "z"]
    .join("_")
    .replace(/\./g, "p");
  const middleAt = across ? [d.at, top, span.line] : [span.line, top, d.at];
  const frameKey = "Frame_" + same;
  const own = (
    u: number,
    y: number,
    v: number,
    [sw, sh, sd]: number[],
    color: string,
    material: string,
    look: Partial<Block> = {},
  ): Block => ({
    at: across ? [u, y, v] : [v, y, u],
    size: across ? [sw, sh, sd] : [sd, sh, sw],
    color,
    material,
    ...look,
  });
  // u runs along the wall, v through it.
  const box = (
    name: string,
    u: number,
    y: number,
    v: number,
    size: number[],
    color: string,
    material: string,
    look: Look = {},
  ) =>
    put(
      name,
      across
        ? [d.at + u, top + y, span.line + v]
        : [span.line + v, top + y, d.at + u],
      across ? size : [size[2], size[1], size[0]],
      color,
      material,
      look,
    );
  const [w, h] = [d.wide, d.high];
  const metal = d.kind === "lift" || d.kind === "shutter";
  const frame = metal ? "6d7276" : b.trim;
  const stuff = metal ? "Metal" : "Wood";
  const parts: Block[] = [];
  const framePart = (
    name: string,
    u: number,
    y: number,
    size: number[],
    color: string,
  ) => {
    crafted(box(name, u, y, 0, size, color, stuff), frameKey, n);
    parts.push(own(u, y, 0, size, color, stuff));
  };
  for (const s of [-1, 1])
    framePart(
      `${n}_Post${s < 0 ? "L" : "R"}`,
      s * (w / 2 + 0.05),
      h / 2,
      [0.7, h, 1.7],
      frame,
    );
  framePart(n + "_Head", 0, h + 0.2, [w + 1.6, 0.8, 1.8], frame);
  if (d.kind === "arch")
    crafted(
      box(
        n + "_Key",
        0,
        h + 0.3,
        0,
        [1.4, 1.4, 2],
        shade(b.trim, 1.35),
        "Wood",
      ),
      frameKey,
      n,
    );
  // The casing: foot, two steps up the sides, a cornice above.
  if (!metal)
    for (const v of [-1, 1]) {
      for (const u of [-1, 1]) {
        const at = u * (w / 2 + 0.55);
        const strip = (x: number, wide: number, deep: number) =>
          parts.push(
            own(
              at + u * x,
              h / 2 + 0.55,
              v * (0.72 + deep / 2),
              [wide, h - 1.1, deep],
              frame,
              "Wood",
              { plain: true },
            ),
          );
        strip(0.05, 1.1, 0.24);
        strip(0.46, 0.28, 0.4);
        strip(-0.4, 0.14, 0.32);
        parts.push(
          own(at + u * 0.1, 0.58, v * 0.94, [1.36, 1.16, 0.48], frame, "Wood"),
        );
      }
      parts.push(
        own(0, h + 0.3, v * 0.9, [w + 2.5, 0.7, 0.4], frame, "Wood", {
          plain: true,
        }),
        own(
          0,
          h + 0.7,
          v * 0.98,
          [w + 2.9, 0.2, 0.62],
          shade(frame, 1.15),
          "Wood",
          { plain: true },
        ),
      );
      if (d.kind === "arch")
        parts.push(
          own(
            0,
            h + 0.28,
            v * 1.05,
            [1.1, 1.15, 0.5],
            shade(b.trim, 1.35),
            "Wood",
          ),
        );
    }
  join?.(n, frameKey, middleAt, () => finish(new Bench(), parts));
  // Whoever stands before a door reads where it leads.
  const [p, q] = d.between.map((id) => b.rooms.find((r) => r.id === id)!);
  const middle = (r: Room) =>
    across ? r.box[1] + r.box[3] : r.box[0] + r.box[2];
  for (const [from, to] of [
    [p, q],
    [q, p],
  ]) {
    if (!to.sign || (from.high ?? b.high) < h + 2.6) continue;
    const s = middle(from) < middle(to) ? -1 : 1;
    const wide = Math.min(12, Math.max(6, to.sign.length * 0.62 + 1.4));
    const v = s * 0.72;
    const plate = put(
      `${n}_Sign${s < 0 ? "A" : "B"}`,
      across
        ? [d.at, top + h + 1.7, span.line + v]
        : [span.line + v, top + h + 1.7, d.at],
      across ? [wide, 1.7, 0.3] : [0.3, 1.7, wide],
      shade(b.trim, 0.55),
      "Wood",
      { solid: false },
    );
    plate.Words = lettering(
      to.sign,
      [wide, 1.7],
      "e9d9a8",
      "Merriweather",
      across ? (s < 0 ? "Front" : "Back") : s < 0 ? "Left" : "Right",
    );
  }
  if (d.kind === "arch") return;
  const mark = put(
    n + "_Mark",
    across ? [d.at, top + 3.6, span.line] : [span.line, top + 3.6, d.at],
    [1, 1, 1],
    "ffffff",
    "Concrete",
    { ghost: true },
  );
  mark.$attributes = {
    Door: d.id,
    Kind: d.kind,
    Along: span.along,
    Wide: w,
    High: h,
    Locked: d.locked ?? "",
  };
  // Handles are for hands: a high door has them no higher than a low one. They
  // stay parts of their own, so they can go down before the door opens.
  const grip = Math.min(h * 0.44, 3.5);
  /** A leaf of a door the way it is joined: stiles, rails, panels or panes. */
  const leaf = (i: number, wide: number): Block[] => {
    const tall = h - 0.3;
    const [lw, dark] = [wide - 0.06, shade(d.color, 0.8)];
    const side = d.kind === "door" ? 1 : i ? -1 : 1;
    const out: Block[] = [];
    const wood = (
      u: number,
      y: number,
      sw: number,
      sh: number,
      deep: number,
      color = d.color,
      plain = true,
    ) => out.push(own(u, y, 0, [sw, sh, deep], color, "Wood", { plain }));
    if (d.kind === "double") {
      // Panes above, panels below.
      const [stile, low] = [Math.min(0.7, lw * 0.2), tall * 0.42];
      for (const q of [-1, 1])
        wood(q * (lw / 2 - stile / 2), 0, stile, tall, 0.44);
      wood(0, tall / 2 - 0.35, lw - stile * 2, 0.7, 0.44);
      out.push(
        own(
          0,
          -tall / 2 + low / 2,
          0,
          [lw - stile * 2, low, 0.4],
          d.color,
          "Wood",
        ),
      );
      const [from, to] = [-tall / 2 + low, tall / 2 - 0.7];
      out.push(
        own(
          0,
          (from + to) / 2,
          0,
          [lw - stile * 2, to - from, 0.08],
          "93a7a3",
          "Glass",
        ),
      );
      wood(0, (from + to) / 2, 0.16, to - from, 0.26, dark);
      for (const q of [1 / 3, 2 / 3])
        wood(0, from + (to - from) * q, lw - stile * 2, 0.16, 0.26, dark);
    } else out.push(own(0, 0, 0, [lw, tall, 0.44], d.color, "Wood"));
    const at = side * (wide / 2 - 0.5);
    for (const v of [-1, 1])
      out.push(
        own(at, grip - h / 2, v * 0.24, [0.34, 1.1, 0.06], "8a6d33", "Metal", {
          plain: true,
        }),
      );
    return out;
  };
  if (d.kind === "door" || d.kind === "double") {
    const leaves = d.kind === "door" ? 1 : 2;
    const wide = (w - 0.7) / leaves;
    for (let i = 0; i < leaves; i++) {
      const u = leaves === 1 ? 0 : (i ? 1 : -1) * (wide / 2);
      const l = `${n}_L${i + 1}`;
      const key = `Leaf_${same}_${i + 1}`;
      const root = box(
        l,
        u,
        h / 2 - 0.05,
        0,
        [wide - 0.06, h - 0.3, 0.44],
        d.color,
        "Wood",
      );
      crafted(root, key, l);
      join?.(l, key, [], () => finish(new Bench(), leaf(i, wide)), root);
      for (const v of [-1, 1]) {
        for (const [k, y, tall] of [
          [0, h * 0.27, h * 0.34],
          [1, h * 0.7, h * 0.42],
        ])
          crafted(
            box(
              `${l}_Panel${k}${v < 0 ? "A" : "B"}`,
              u,
              y,
              v * 0.25,
              [wide - 1.5, tall, 0.12],
              d.kind === "double" && k === 1 ? "93a7a3" : shade(d.color, 0.78),
              d.kind === "double" && k === 1 ? "Glass" : "Wood",
              { solid: false },
            ),
            key,
            l,
          );
        const side = leaves === 1 ? 1 : i ? -1 : 1;
        const at = u + side * (wide / 2 - 0.55);
        const pull = d.kind === "double";
        box(
          `${l}_Neck${v < 0 ? "A" : "B"}`,
          at,
          grip,
          v * 0.4,
          [0.24, 0.24, 0.34],
          "b08d45",
          "Metal",
          { solid: false },
        );
        box(
          `${l}_Handle${v < 0 ? "A" : "B"}`,
          pull ? at : at - side * 0.4,
          grip,
          v * 0.58,
          pull ? [0.2, 1.9, 0.2] : [1.05, 0.2, 0.2],
          "b08d45",
          "Metal",
          { solid: false },
        );
      }
    }
  } else if (d.kind === "lift") {
    for (const s of [-1, 1]) {
      const l = `${n}_L${s < 0 ? 1 : 2}`;
      const key = `Leaf_${same}_1`;
      const size = [(w - 0.7) / 2 - 0.04, h - 0.1, 0.5];
      const root = box(
        l,
        (s * (w - 0.7)) / 4,
        h / 2,
        0,
        [(w - 0.7) / 2 - 0.04, h - 0.1, 0.5],
        d.color,
        "Metal",
      );
      crafted(root, key, l);
      join?.(
        l,
        key,
        [],
        () =>
          finish(new Bench(), [
            own(0, 0, 0, size, d.color, "Metal"),
            own(0, 0.4, 0, [0.16, h - 2.4, 0.62], shade(d.color, 0.7), "Metal"),
            own(
              0,
              -h * 0.36,
              0,
              [size[0] - 0.3, 0.22, 0.6],
              shade(d.color, 0.85),
              "Metal",
            ),
          ]),
        root,
      );
      crafted(
        box(
          l + "_Line",
          (s * (w - 0.7)) / 4,
          h / 2,
          0,
          [0.3, h - 1.6, 0.62],
          shade(d.color, 0.7),
          "DiamondPlate",
          { solid: false },
        ),
        l && key,
        l,
      );
    }
  } else if (d.kind === "shutter") {
    for (let i = 0; i < 6; i++) {
      const tall = (h - 0.2) / 6;
      box(
        `${n}_L${i + 1}`,
        0,
        tall * (i + 0.5),
        0,
        [w - 0.7, tall - 0.08, i % 2 ? 0.5 : 0.36],
        i % 2 ? d.color : shade(d.color, 0.85),
        "Metal",
      );
    }
  } else {
    // A curtain can be walked through, but nobody sees through it.
    const folds = Math.max(4, Math.round(w / 0.9));
    const key = "Cloth_" + same;
    for (let i = 0; i < folds; i++)
      crafted(
        box(
          `${n}_Fold${i}`,
          ((i + 0.5) / folds - 0.5) * (w - 0.4),
          h / 2 - 0.1,
          i % 2 ? 0.16 : -0.16,
          [(w - 0.4) / folds + 0.12, h - 0.5, 0.32],
          i % 2 ? d.color : shade(d.color, 0.8),
          "Fabric",
          { solid: false },
        ),
        key,
        n + "_Cloth",
      );
    join?.(n + "_Cloth", key, middleAt, () =>
      finish(new Bench(), [
        own(0, h / 2 - 0.1, 0, [w - 0.4, h - 0.5, 0.22], d.color, "Fabric"),
        ...Array.from({ length: folds }, (_, i) =>
          own(
            ((i + 0.5) / folds - 0.5) * (w - 0.4),
            h - 0.2,
            0,
            [0.12, 0.46, 0.46],
            "b08d45",
            "Metal",
          ),
        ),
      ]),
    );
    box(n + "_Rod", 0, h - 0.2, 0, [w, 0.3, 0.3], "b08d45", "Metal", {
      solid: false,
    });
  }
}
/** Hiding places and named spots, invisible, for the running game. */
export function markPlaces(
  b: Building,
  models: Record<string, readonly string[]>,
  put: Put,
  top: number,
) {
  for (const h of b.hides) {
    const deep = deepOf(models, h.model);
    const [fx, fz] = beside(h, deep + 1.6);
    const [ex, ez] = beside(h, deep + 0.1);
    const ghost: Look = { ghost: true };
    const front = put(
      "Hide_" + h.id,
      [fx, top + 3, fz],
      [1, 1, 1],
      "ffffff",
      "Concrete",
      { ...ghost, tilt: [0, -h.turn, 0] },
    );
    front.$attributes = { For: `HideBox_${h.id}_` };
    put(
      "HideIn_" + h.id,
      [h.at[0], top + 3, h.at[1]],
      [1, 1, 1],
      "ffffff",
      "Concrete",
      { ...ghost, tilt: [0, -h.turn, 0] },
    );
    put(
      "HideEye_" + h.id,
      [ex, top + h.eyes, ez],
      [1, 1, 1],
      "ffffff",
      "Concrete",
      { ...ghost, tilt: [0, -h.turn, 0] },
    );
  }
  spotMarks(b.spots, put, top);
}
export function spotMarks(spots: Building["spots"], put: Put, top: number) {
  for (const [name, at] of Object.entries(spots)) {
    // The middle of somebody who stands there. A thing that lies at the place
    // lies three studs lower, world/touch and story/chapters know that.
    const mark = put(
      "Spot_" + name,
      [at[0], top + 3 + (at[2] ?? 0), at[1]],
      [1, 1, 1],
      "ffffff",
      "Concrete",
      {
        ghost: true,
        tilt: [0, -(at[3] ?? 0), 0],
      },
    );
    if ((at[2] ?? 0) > 0) mark.$attributes = { Above: at[2] };
  }
}
