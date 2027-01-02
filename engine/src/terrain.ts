import { z } from "zod";

/**
 * Land as Roblox grows it: smooth voxels with grass, sand, rock and real water.
 * The heights are computed once while the game is built, so the map, the plants on
 * it, the pictures and the running game all stand on the same ground. The block
 * world/land only turns the stored grid into voxels.
 */
export const landMaterials = [
  "Grass",
  "LeafyGrass",
  "Sand",
  "Rock",
  "Slate",
  "Basalt",
  "Ground",
  "Mud",
  "Snow",
  "Sandstone",
  "Limestone",
  "Glacier",
  "Ice",
  "Salt",
  "Asphalt",
  "Concrete",
  "Pavement",
  "Cobblestone",
  "CrackedLava",
] as const;
type LandMaterial = (typeof landMaterials)[number];
const hex = z.string().regex(/^[0-9a-f]{6}$/i);
const kinds = ["hill", "peak", "mesa", "dune", "island", "basin"] as const;
export const Land = z.strictObject({
  /** What lies on flat ground, on steep ground and beside water, with its colour. */
  top: z.tuple([z.enum(landMaterials), hex]),
  steep: z.tuple([z.enum(landMaterials), hex]),
  shore: z.tuple([z.enum(landMaterials), hex]).optional(),
  /** What covers heights above so many studs, such as snow. */
  cap: z
    .tuple([z.enum(landMaterials), hex, z.int().min(20).max(300)])
    .optional(),
  /** Studs of land or sea around the places of the map. */
  reach: z.int().min(120).max(900).default(420),
  /** How uneven the free ground is, in studs. */
  rough: z.number().min(0).max(12).default(3),
  /** Hills, mountains, islands and hollows: grid x and z, radius and height in studs. */
  rises: z
    .array(
      z.strictObject({
        kind: z.enum(kinds),
        at: z.tuple([z.number(), z.number()]),
        wide: z.int().min(16).max(500),
        high: z.int().min(4).max(320),
      }),
    )
    .max(48)
    .default([]),
  /** Blades of grass that move in the wind, on Grass only. */
  blades: z.boolean().default(true),
  /** 0 a mirror, 1 a rough sea. */
  waves: z.number().min(0).max(1).default(0.25),
});
export type Land = z.infer<typeof Land>;
export type Flat = { x: number; z: number; w: number; d: number };
type Field = {
  /** Corner of the grid and distance of its points, in studs. */
  x: number;
  z: number;
  cell: number;
  columns: number;
  rows: number;
  heights: Float64Array;
  /** Index into `materials`, one for every point. */
  stuff: Uint8Array;
  materials: [LandMaterial, string][];
  at(x: number, z: number): number;
  /** Studs up per stud along, at the steepest. */
  slope(x: number, z: number): number;
};
export type { Field as LandField };

/** Where the water stands and how deep the bottom lies. */
export const waterLevel = -4;
export const seaBed = -26;
/** A little below the floors, so nothing of both lies in one plane. */
export const flatLevel = -0.25;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
/** Smooth noise between -1 and 1, the same for the same seed. */
function noiseOf(seed: number) {
  const hash = (x: number, z: number) => {
    let h = (x * 374761393 + z * 668265263 + seed * 974711) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const one = (x: number, z: number) => {
    const [i, k] = [Math.floor(x), Math.floor(z)];
    const [u, v] = [ease(x - i), ease(z - k)];
    return (
      mix(
        mix(hash(i, k), hash(i + 1, k), u),
        mix(hash(i, k + 1), hash(i + 1, k + 1), u),
        v,
      ) *
        2 -
      1
    );
  };
  return (x: number, z: number, octaves = 3) => {
    let [sum, size, all] = [0, 1, 0];
    for (let o = 0; o < octaves; o++) {
      sum += one(x * 2 ** o + o * 17.3, z * 2 ** o - o * 9.1) * size;
      all += size;
      size *= 0.5;
    }
    return sum / all;
  };
}
export const outsideOf = (r: Flat, x: number, z: number) =>
  Math.hypot(
    Math.max(0, Math.abs(x - r.x) - r.w / 2),
    Math.max(0, Math.abs(z - r.z) - r.d / 2),
  );

/**
 * The whole land. `flats` are the floors of places, `ways` the lines of roads:
 * there it is level, a few steps beside it the land begins to live.
 */
export function grow(
  land: Land,
  o: {
    seed: number;
    bounds: Flat;
    flats: Flat[];
    ways: { half: number; line: number[][] }[];
    step: number;
    sea: boolean;
  },
): Field {
  const { bounds: b } = o;
  const wide = Math.max(b.w, b.d) + 2 * land.reach;
  // 210 points a side show every hill and stay a small text in the file.
  const cell = Math.max(8, Math.ceil(wide / 210 / 4) * 4);
  const snap = (v: number) => Math.floor(v / cell) * cell;
  const [x0, z0] = [
    snap(b.x - b.w / 2 - land.reach),
    snap(b.z - b.d / 2 - land.reach),
  ];
  const columns = Math.ceil((b.w + 2 * land.reach) / cell) + 1;
  const rows = Math.ceil((b.d + 2 * land.reach) / cell) + 1;
  const noise = noiseOf(o.seed + 7);

  /** Mountains are cut by water: sharp ridges run down, valleys lie between. */
  const ridged = (x: number, z: number, wide: number, near: number) => {
    const [bx, bz] = [
      x / wide + noise(x / wide + 3, z / wide, 2) * 0.35,
      z / wide + noise(x / wide, z / wide + 8, 2) * 0.35,
    ];
    let [sum, size, all, keep] = [0, 1, 0, 1];
    for (let o = 0; o < 4; o++) {
      const f = 2.1 * 2.1 ** o;
      const crest = (1 - Math.abs(noise(bx * f + o * 5, bz * f, 1))) ** 2;
      sum += crest * size * keep;
      all += size;
      keep = Math.min(1, crest * 1.3);
      size *= 0.52;
    }
    const cut = sum / all;
    return near ** 1.25 * (0.42 + 0.78 * cut) * (0.75 + 0.45 * near);
  };
  type Rise = Land["rises"][number] & { x: number; z: number };
  const shapeOf = (r: Rise, x: number, z: number) => {
    // The outline of nothing in nature is a circle.
    const bent =
      Math.hypot(x - r.x, z - r.z) / r.wide +
      noise(x / (r.wide * 0.55) + r.x, z / (r.wide * 0.55)) * 0.24;
    const near = Math.max(0, 1 - bent);
    const rough = noise(x / 34 + 5, z / 34, 4);
    return {
      peak: () => ridged(x, z, r.wide, near),
      mesa: () => ease(near * 4.5) * (1 + rough * 0.05),
      dune: () =>
        ease(near) * (0.8 + 0.2 * Math.sin((x + z * 0.4) / 22 + rough * 2)),
      island: () => ease(near * 2.1) * (0.86 + 0.14 * rough),
      hill: () => ease(near * 1.15) * (1 + rough * 0.08),
      basin: () => ease(near * 1.6),
    }[r.kind]();
  };
  // The height somebody asked for is the height one gets, whatever noise does.
  const rises = land.rises.map((given) => {
    const r = {
      ...given,
      x: given.at[0] * o.step,
      z: given.at[1] * o.step,
    };
    let top = 0.01;
    for (let i = -8; i <= 8; i++)
      for (let k = -8; k <= 8; k++)
        top = Math.max(
          top,
          shapeOf(r, r.x + (i / 8) * r.wide, r.z + (k / 8) * r.wide),
        );
    return { ...r, top };
  });
  const height = (x: number, z: number) => {
    const out = outsideOf(b, x, z);
    const wild = noise(x / 90, z / 90) * land.rough;
    let h = flatLevel + Math.max(-1, wild);
    if (o.sea) {
      // A shore wanders, so nobody sees the rectangle a map is made of.
      const line = 34 + noise(x / 150 + 40, z / 150, 3) * 46;
      const beach = ease((out - line) / 58);
      h = mix(h, seaBed + noise(x / 60, z / 60, 2) * 4, beach);
    }
    for (const r of rises) {
      if (Math.hypot(x - r.x, z - r.z) > r.wide * 1.5) continue;
      const shape = shapeOf(r, x, z) / r.top;
      if (r.kind === "basin") h -= shape * r.high;
      else if (shape > 0)
        h = Math.max(
          h,
          mix(o.sea && out > 20 ? seaBed : flatLevel, r.high, shape),
        );
    }
    // Floors and roads lie level, the land leaves them gently.
    let near = Infinity;
    for (const f of o.flats) near = Math.min(near, outsideOf(f, x, z));
    for (const w of o.ways)
      for (const p of w.line)
        near = Math.min(near, Math.hypot(p[0] - x, p[2] - z) - w.half);
    const free = ease((near - cell) / 44);
    return Math.min(500, Math.max(-60, mix(flatLevel, h, free)));
  };
  const heights = new Float64Array(columns * rows);
  for (let k = 0; k < rows; k++)
    for (let i = 0; i < columns; i++)
      // Stored in eighths of a stud, so everybody counts with the same number.
      heights[k * columns + i] =
        Math.round(height(x0 + i * cell, z0 + k * cell) * 8) / 8;
  const point = (i: number, k: number) =>
    heights[
      Math.min(rows - 1, Math.max(0, k)) * columns +
        Math.min(columns - 1, Math.max(0, i))
    ];
  const at = (x: number, z: number) => {
    const [u, v] = [(x - x0) / cell, (z - z0) / cell];
    const [i, k] = [Math.floor(u), Math.floor(v)];
    return mix(
      mix(point(i, k), point(i + 1, k), u - i),
      mix(point(i, k + 1), point(i + 1, k + 1), u - i),
      v - k,
    );
  };
  const slope = (x: number, z: number) =>
    Math.hypot(
      at(x + cell / 2, z) - at(x - cell / 2, z),
      at(x, z + cell / 2) - at(x, z - cell / 2),
    ) / cell;
  const shore = land.shore ?? ["Sand", "d9c7a0"];
  const materials: [LandMaterial, string][] = [land.top, land.steep, shore];
  if (land.cap) materials.push([land.cap[0], land.cap[1]]);
  const stuff = new Uint8Array(columns * rows);
  for (let k = 0; k < rows; k++)
    for (let i = 0; i < columns; i++) {
      const [x, z] = [x0 + i * cell, z0 + k * cell];
      const h = point(i, k);
      const ragged = noise(x / 26 + 90, z / 26, 2);
      stuff[k * columns + i] =
        slope(x, z) > 0.72 + ragged * 0.2
          ? 1
          : h < waterLevel + 1.7 + ragged * 0.9 && (o.sea || h < -2.5)
            ? 2
            : land.cap && h > land.cap[2] + ragged * 14
              ? 3
              : 0;
    }
  return {
    x: x0,
    z: z0,
    cell,
    columns,
    rows,
    heights,
    stuff,
    materials,
    at,
    slope,
  };
}

const letters =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-";
/** The grid as text: two letters a height, one a material. */
export function written(f: Field) {
  let heights = "";
  let stuff = "";
  for (let i = 0; i < f.heights.length; i++) {
    const v = Math.round((f.heights[i] + 64) * 8);
    if (v < 0 || v > 4607) throw Error("Land lies too high or too deep");
    heights += letters[Math.floor(v / 72)] + String.fromCharCode(48 + (v % 72));
    stuff += letters[f.stuff[i]];
  }
  return { heights, stuff };
}

const rgb = (c: string) =>
  [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
/** What lies in the file of the game, world/land and the pictures read it. */
export function landNode(f: Field, land: Land, water: string, sea: boolean) {
  const text = written(f);
  const wet = sea || f.heights.some((h) => h < waterLevel - 1);
  return {
    $className: "Folder",
    $attributes: {
      X: f.x,
      Z: f.z,
      Cell: f.cell,
      Columns: f.columns,
      Rows: f.rows,
      Water: wet ? waterLevel : -1000,
      Tint: { Color3: rgb(water) },
      Waves: land.waves,
      Blades: land.blades,
      Materials: f.materials.map(([m, c]) => `${m}:${c}`).join(","),
    },
    Heights: {
      $className: "StringValue",
      $properties: { Value: text.heights },
    },
    Stuff: { $className: "StringValue", $properties: { Value: text.stuff } },
  };
}

/** What is wrong with the land of a map, for whoever draws it. */
export function landProblems(
  land: Land,
  field: Field,
  o: { flats: Flat[]; step: number },
): string[] {
  const out: string[] = [];
  for (const [i, r] of land.rises.entries()) {
    const [x, z] = [r.at[0] * o.step, r.at[1] * o.step];
    const on = o.flats.find((f) => outsideOf(f, x, z) < 1);
    if (on && r.kind !== "basin")
      out.push(
        `site.land.rises[${i}]: this ${r.kind} has its top on the floor of a place, where the land is level. Move it beside the place`,
      );
    if (
      x < field.x ||
      z < field.z ||
      x > field.x + field.cell * (field.columns - 1) ||
      z > field.z + field.cell * (field.rows - 1)
    )
      out.push(
        `site.land.rises[${i}]: this ${r.kind} lies outside the land, raise reach or move it closer`,
      );
  }
  return out;
}
