import { z } from "zod";

/**
 * A town with streets, blocks, shops and towers around the places of a map.
 * Knows no genre: the same rows of houses serve a pilot who drives to work, a
 * chase or a delivery round. What stands on the pavement (lamps, trees, cars)
 * are models of this game, the fronts are drawn by library/world/studs.
 */
const key = z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,39}$/);
const hex = z.string().regex(/^[0-9a-f]{6}$/);
const cell = z.int().min(-240).max(240);
/** Fronts of houses drawn by world/studs, four columns by four floors a tile. */
export const fronts = ["sash", "office", "curtainwall"] as const;
export const City = z.strictObject({
  /** Grid x and z of the corner in the north-west, where the outer street begins. */
  at: z.tuple([cell, cell]),
  /** Studs of each block along x and along z, streets not included. */
  columns: z.array(z.int().min(72).max(320)).min(1).max(12),
  rows: z.array(z.int().min(72).max(320)).min(1).max(12),
  street: z.int().min(28).max(64).default(40),
  /** Walls of the houses. The first ones stand most often. */
  tones: z.array(hex).min(2).max(8),
  pavement: hex.default("a9a59c"),
  road: hex.default("3c3f45"),
  /** Floors of the lowest and of the tallest house. */
  floors: z.tuple([z.int().min(2).max(20), z.int().min(3).max(40)]),
  /** Block with the tallest houses: column and row from 0, broken numbers lie between. */
  centre: z.tuple([z.number().min(0).max(12), z.number().min(0).max(12)]),
  /** Blocks without houses, for places of the game or a square. */
  free: z
    .array(z.tuple([z.int().min(0), z.int().min(0)]))
    .max(60)
    .default([]),
  /** Blocks with grass and trees. */
  parks: z
    .array(z.tuple([z.int().min(0), z.int().min(0)]))
    .max(20)
    .default([]),
  /** Names over the shops on the ground floor. */
  shops: z.array(z.string().min(2).max(22)).min(1).max(40),
  /** Models of the world on the pavement and at the kerb. */
  lamp: key.optional(),
  tree: key.optional(),
  cars: z.array(key).max(8).default([]),
  things: z.array(key).max(8).default([]),
  roofs: z.array(key).max(6).default([]),
});
export type City = z.infer<typeof City>;
export const cityBudget = 9500;

type Vec2 = [number, number];
type Rect = { x: number; z: number; w: number; d: number };
export type Tools = {
  put: (
    name: string,
    pos: number[],
    size: number[],
    color: string,
    material?: string,
    look?: { solid?: boolean; clear?: number },
  ) => Record<string, unknown>;
  place: (name: string, model: string, at: number[], turn: number) => void;
  sign: (text: string) => Record<string, unknown>;
  roll: () => number;
};
const floor = 12;
const shop = 14;
const walk = 12;
const kerb = 0.6;

/** Blocks and streets in studs. Outside of everything runs one more street. */
export function plan(c: City, step: number) {
  const along = (from: number, sizes: number[]) => {
    const out: Vec2[] = [];
    let at = from + c.street;
    for (const s of sizes) {
      out.push([at, at + s]);
      at += s + c.street;
    }
    return out;
  };
  const columns = along(c.at[0] * step, c.columns);
  const rows = along(c.at[1] * step, c.rows);
  const x0 = c.at[0] * step,
    z0 = c.at[1] * step;
  const x1 = columns.at(-1)![1] + c.street,
    z1 = rows.at(-1)![1] + c.street;
  return {
    columns,
    rows,
    bounds: { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 },
    /** Middle of every street that runs along x, and along z. */
    across: [z0 + c.street / 2, ...rows.map((r) => r[1] + c.street / 2)],
    along: [x0 + c.street / 2, ...columns.map((r) => r[1] + c.street / 2)],
  };
}
export function cityProblems(
  c: City,
  step: number,
  areas: { id: string; rect: Rect }[],
): string[] {
  const out: string[] = [];
  const p = plan(c, step);
  if (c.floors[0] > c.floors[1]) out.push("City: floors are lowest first");
  for (const [name, list] of [
    ["free", c.free],
    ["parks", c.parks],
  ] as const)
    for (const [i, j] of list)
      if (!p.columns[i] || !p.rows[j])
        out.push(`City: ${name} names block ${i},${j}, which does not exist`);
  const open = new Set(c.free.map(String));
  p.columns.forEach(([x0, x1], i) =>
    p.rows.forEach(([z0, z1], j) => {
      if (open.has(String([i, j]))) return;
      for (const a of areas) {
        const r = a.rect;
        if (
          r.x + r.w / 2 > x0 &&
          r.x - r.w / 2 < x1 &&
          r.z + r.d / 2 > z0 &&
          r.z - r.d / 2 < z1
        )
          out.push(
            `City: area ${a.id} lies in block ${i},${j}, add the block to free`,
          );
      }
    }),
  );
  return out;
}
const mix = (a: string, b: string, t: number) =>
  [0, 2, 4]
    .map((i) =>
      Math.round(
        parseInt(a.slice(i, i + 2), 16) * (1 - t) +
          parseInt(b.slice(i, i + 2), 16) * t,
      )
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
/** What is left of a row of houses beside the areas that stand in it. */
export function gaps(from: number, to: number, taken: Rect[]) {
  const out: [number, number, number][] = [];
  let at = from;
  for (const r of [...taken].sort((p, q) => p.x - q.x)) {
    const [a, b] = [r.x - r.w / 2, r.x + r.w / 2];
    if (b <= at || a >= to) continue;
    if (a > at) out.push([out.length, at, a]);
    at = Math.max(at, b);
  }
  if (at < to) out.push([out.length, at, to]);
  return out;
}
const awnings = ["b5402e", "2f6f5e", "2c4f7c", "c98a2b", "7a3b4e", "3f4a57"];

export function buildCity(c: City, step: number, taken: Rect[], t: Tools) {
  const { put, place, sign, roll } = t;
  const p = plan(c, step);
  const b = p.bounds;
  const pick = <T>(list: readonly T[]) =>
    list[Math.floor(roll() * list.length)];
  const covered = (x: number, z: number, m: number) =>
    taken.some(
      (r) => Math.abs(x - r.x) < r.w / 2 + m && Math.abs(z - r.z) < r.d / 2 + m,
    );
  put("Asphalt", [b.x, 0.03, b.z], [b.w, 0.06, b.d], c.road, "Asphalt");
  // Lines in the middle and stripes to walk over where two streets meet.
  const line = (
    name: string,
    x: number,
    z: number,
    w: number,
    d: number,
    tone = "e9e4d4",
  ) => {
    if (!covered(x, z, 1))
      put(name, [x, 0.09, z], [w, 0.06, d], tone, "SmoothPlastic", {
        solid: false,
      });
  };
  p.across.forEach((z, j) =>
    p.columns.forEach(([x0, x1], i) => {
      const n = Math.max(2, Math.round((x1 - x0 - 16) / 24));
      for (let k = 0; k < n; k++)
        line(
          `LineX${j}_${i}_${k}`,
          x0 + 8 + ((k + 0.5) * (x1 - x0 - 16)) / n,
          z,
          11,
          0.7,
          "e2b23c",
        );
    }),
  );
  p.along.forEach((x, i) =>
    p.rows.forEach(([z0, z1], j) => {
      const n = Math.max(2, Math.round((z1 - z0 - 16) / 24));
      for (let k = 0; k < n; k++)
        line(
          `LineZ${i}_${j}_${k}`,
          x,
          z0 + 8 + ((k + 0.5) * (z1 - z0 - 16)) / n,
          0.7,
          11,
          "e2b23c",
        );
    }),
  );
  const stripes = Math.floor((c.street - 6) / 6);
  p.along.forEach((x, i) =>
    p.across.forEach((z, j) => {
      for (let k = 0; k < stripes; k++) {
        const off = (k - (stripes - 1) / 2) * 6;
        // Only where a block follows, on two of the four sides, that is enough to read.
        if (i < p.columns.length)
          line(`Zebra${i}_${j}_E${k}`, x + c.street / 2 + 5, z + off, 7, 3.2);
        if (j < p.rows.length)
          line(`Zebra${i}_${j}_S${k}`, x + off, z + c.street / 2 + 5, 3.2, 7);
      }
    }),
  );
  const open = new Set(c.free.map(String)),
    green = new Set(c.parks.map(String));
  let n = 0;
  p.columns.forEach(([x0, x1], i) =>
    p.rows.forEach(([z0, z1], j) => {
      const name = `B${i}_${j}`;
      const w = x1 - x0,
        d = z1 - z0,
        x = (x0 + x1) / 2,
        z = (z0 + z1) / 2;
      if (!open.has(String([i, j]))) {
        const slab = put(
          name + "_Walk",
          [x, kerb / 2, z],
          [w, kerb, d],
          c.pavement,
          "Concrete",
        );
        slab.$attributes = { Relief: "tiles" };
        put(
          name + "_Kerb",
          [x, kerb / 2 - 0.04, z],
          [w + 1, kerb, d + 1],
          mix(c.pavement, "ffffff", 0.35),
          "Concrete",
        );
      }
      // Lamps, trees and things in turn along the kerb, cars beside it.
      const side = (
        len: number,
        at: (v: number) => [number, number, number],
        out: Vec2,
      ) => {
        const spots = Math.floor((len - 12) / 27);
        for (let k = 0; k < spots; k++) {
          const v = (k - (spots - 1) / 2) * 27;
          const [px, pz, turn] = at(v);
          if (covered(px, pz, 3)) continue;
          const what =
            k % 3 === 1
              ? c.lamp
              : k % 3 === 0
                ? c.tree
                : c.things.length
                  ? pick(c.things)
                  : undefined;
          if (what && !open.has(String([i, j])))
            place(`${name}_P${n++}`, what, [px, kerb, pz], turn);
          if (c.cars.length && roll() < 0.24 && k > 0 && k < spots - 1) {
            const cx = px + out[0] * 7.5,
              cz = pz + out[1] * 7.5;
            if (!covered(cx, cz, 9))
              place(
                `${name}_C${n++}`,
                pick(c.cars),
                [cx, 0.06, cz],
                turn + 90 + (roll() < 0.5 ? 180 : 0),
              );
          }
        }
      };
      side(w, (v) => [x + v, z0 + 3, 0], [0, -1]);
      side(w, (v) => [x + v, z1 - 3, 180], [0, 1]);
      side(d, (v) => [x0 + 3, z + v, 90], [-1, 0]);
      side(d, (v) => [x1 - 3, z + v, -90], [1, 0]);
      if (open.has(String([i, j]))) return;
      if (green.has(String([i, j]))) {
        put(
          name + "_Lawn",
          [x, kerb + 0.1, z],
          [w - 2 * walk, 0.2, d - 2 * walk],
          "5f8f4a",
          "Grass",
        );
        put(
          name + "_PathX",
          [x, kerb + 0.16, z],
          [w - 2 * walk, 0.2, 7],
          "c9b58f",
          "Pebble",
        );
        put(
          name + "_PathZ",
          [x, kerb + 0.17, z],
          [7, 0.2, d - 2 * walk],
          "c9b58f",
          "Pebble",
        );
        if (c.tree)
          for (let k = 0; k < Math.round((w * d) / 1500); k++) {
            const px = x + (roll() - 0.5) * (w - 2 * walk - 12),
              pz = z + (roll() - 0.5) * (d - 2 * walk - 12);
            if (Math.abs(px - x) > 7 && Math.abs(pz - z) > 7)
              place(
                `${name}_T${k}`,
                c.tree,
                [px, kerb + 0.1, pz],
                roll() * 360,
              );
          }
        return;
      }
      // Two rows of houses back to back, each front looks at its own street.
      const far = Math.hypot(
        (i - c.centre[0]) / Math.max(1, c.columns.length / 2),
        (j - c.centre[1]) / Math.max(1, c.rows.length / 2),
      );
      const deep = Math.floor((d - 2 * walk - 6) / 2 / floor) * floor;
      for (const row of [-1, 1])
        for (const [k0, a0, a1] of gaps(
          x0 + walk,
          x1 - walk,
          taken.filter(
            (r) =>
              Math.abs(z + row * (d / 2 - walk - deep / 2) - r.z) <
              deep / 2 + r.d / 2,
          ),
        )) {
          let left = a1 - a0;
          const widths: number[] = [];
          while (left >= 36) {
            const next =
              left < 72
                ? Math.floor(left / floor) * floor
                : pick([36, 48, 48, 60]);
            widths.push(Math.min(next, 72));
            left -= widths.at(-1)!;
          }
          const gap = left / Math.max(1, widths.length);
          let at = a0 + gap / 2;
          widths.forEach((wide, k) => {
            house(
              `${name}_H${row < 0 ? "N" : "S"}${k0 ? k0 + "_" : ""}${k}`,
              at + wide / 2,
              z + row * (d / 2 - walk - deep / 2),
              wide,
              deep,
              row,
              far,
            );
            at += wide + gap;
          });
        }
    }),
  );

  function house(
    name: string,
    x: number,
    z: number,
    w: number,
    d: number,
    face: number,
    far: number,
  ) {
    const share = Math.max(0, 1 - far) ** 1.4 * (0.62 + roll() * 0.38);
    const rows = Math.max(
      c.floors[0],
      Math.round(
        c.floors[0] + (c.floors[1] - c.floors[0]) * share + (roll() - 0.5) * 2,
      ),
    );
    const front =
      rows > 13
        ? roll() < 0.7
          ? "curtainwall"
          : "office"
        : rows > 7
          ? roll() < 0.6
            ? "office"
            : "sash"
          : "sash";
    const tone =
      front === "curtainwall"
        ? mix(pick(c.tones), "7fa3b8", 0.72)
        : c.tones[
            Math.min(
              c.tones.length - 1,
              Math.floor(roll() ** 1.5 * c.tones.length),
            )
          ];
    const trim = mix(tone, roll() < 0.5 ? "ffffff" : "2a2622", 0.42);
    let y = kerb;
    // The ground floor belongs to a shop: deep windows, a door, a blind, a name.
    const f = z + (face * d) / 2;
    const base = put(
      name + "_Base",
      [x, y + shop / 2, z - face * 0.8],
      [w, shop, d - 1.6],
      mix(tone, "2a2622", 0.35),
      "Concrete",
    );
    base.$attributes = { Relief: "cement" };
    put(
      name + "_Glass",
      [x, y + 5.6, f - face * 0.7],
      [w - 5, 9, 0.5],
      "2b3f4a",
      "Glass",
      { solid: false },
    );
    for (const [k, share_] of [
      [0, -0.5],
      [1, -0.17],
      [2, 0.17],
      [3, 0.5],
    ] as const)
      put(
        `${name}_Post${k}`,
        [x + share_ * (w - 2.4), y + 5.4, f - face * 0.4],
        [2.2, 10.8, 1.2],
        trim,
        "Concrete",
      );
    put(
      name + "_Door",
      [x, y + 4.4, f - face * 0.35],
      [5.2, 8.8, 0.5],
      mix(tone, "101418", 0.75),
      "Metal",
    );
    put(
      name + "_Pane",
      [x, y + 4.8, f - face * 0.02],
      [3.8, 6.6, 0.3],
      "9fc4d2",
      "Glass",
      { solid: false, clear: 0.25 },
    );
    const cloth = pick(awnings);
    const awning = put(
      name + "_Awning",
      [x, y + 10.3, f + face * 1.3],
      [w - 6, 0.5, 4.2],
      cloth,
      "Fabric",
      { solid: false },
    );
    void awning;
    put(
      name + "_Valance",
      [x, y + 9.8, f + face * 3.3],
      [w - 6, 1, 0.3],
      mix(cloth, "ffffff", 0.75),
      "Fabric",
      { solid: false },
    );
    const board = put(
      name + "_Board",
      [x, y + 12.2, f + face * 0.25],
      [Math.min(w - 8, 30), 2.8, 0.6],
      mix(cloth, "0e1114", 0.55),
      "SmoothPlastic",
      { solid: false },
    );
    const words = sign(pick(c.shops));
    if (face > 0) (words.$properties as Record<string, unknown>).Face = "Back";
    board.Sign = words;
    y += shop;
    put(
      name + "_Belt",
      [x, y + 0.5, z],
      [w + 1.2, 1, d + 1.2],
      trim,
      "Concrete",
    );
    y += 1;
    // Towers step back twice on their way up.
    const steps = rows > 13 ? [0.5, 0.32, 0.18] : rows > 9 ? [0.72, 0.28] : [1];
    let ww = w,
      dd = d;
    steps.forEach((part, k) => {
      const high = Math.max(1, Math.round(rows * part)) * floor;
      const body = put(
        `${name}_Body${k}`,
        [x, y + high / 2, z],
        [ww, high, dd],
        tone,
        front === "curtainwall" ? "SmoothPlastic" : "Concrete",
      );
      body.$attributes = { Relief: front };
      y += high;
      put(
        `${name}_Ledge${k}`,
        [x, y + 0.6, z],
        [
          ww + (front === "curtainwall" ? 0.8 : 2),
          1.2,
          dd + (front === "curtainwall" ? 0.8 : 2),
        ],
        trim,
        "Concrete",
      );
      y += 1.2;
      if (k < steps.length - 1) {
        ww = Math.max(24, ww - floor);
        dd = Math.max(24, dd - floor);
      }
    });
    // A roof has walls around it, a stair house, and things that hum.
    for (const [k, px, pz, sx, sz] of [
      [0, 0, dd / 2 - 0.5, ww, 1],
      [1, 0, -dd / 2 + 0.5, ww, 1],
      [2, ww / 2 - 0.5, 0, 1, dd - 2],
      [3, -ww / 2 + 0.5, 0, 1, dd - 2],
    ])
      put(
        `${name}_Rim${k}`,
        [x + px, y + 1.4, z + pz],
        [sx, 2.8, sz],
        tone,
        "Concrete",
      );
    put(
      name + "_Stair",
      [x + ww * 0.22, y + 4, z - dd * 0.16],
      [10, 8, 9],
      mix(tone, "2a2622", 0.2),
      "Concrete",
    );
    if (c.roofs.length)
      place(
        name + "_Top",
        pick(c.roofs),
        [x - ww * 0.18, y, z + dd * 0.14],
        Math.floor(roll() * 4) * 90,
      );
    if (rows > 16) {
      put(name + "_Mast", [x, y + 19, z], [1.1, 38, 1.1], "c4cbd2", "Metal");
      put(
        name + "_Beacon",
        [x, y + 38.6, z],
        [1.8, 1.8, 1.8],
        "ff4a3a",
        "Neon",
        { solid: false },
      );
    }
  }
}
