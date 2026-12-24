import { z } from "zod";
import { bodies, creature } from "./creatures.ts";
import { blend, line, partsOf, scaled, type Line } from "./models.ts";
import { scenery } from "./scenery.ts";
import { dice } from "./site.ts";

/**
 * Things every place needs, drawn once with everything a person expects: a house
 * has a door somebody fits through, windows with frames and sills, a roof that
 * hangs over and a gable in the colour of the wall. A map gives size and colours,
 * so no two games show the same street.
 *
 * Blocks with studs, the look most big Roblox games share. A figure is 5 studs
 * tall and 4 wide, all sizes follow from that. Front is -z, the ground is y = 0.
 */
const hex = z.string().regex(/^[0-9a-f]{6}$/);
const S = "SmoothPlastic",
  P = "Plastic";
const dark = (c: string, t = 0.22) => blend(c, "20180f", t);
const pale = (c: string, t = 0.3) => blend(c, "ffffff", t);

export const Kit = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("house"),
    width: z.int().min(12).max(24).default(18),
    depth: z.int().min(10).max(18).default(14),
    floors: z.int().min(1).max(3).default(2),
    wall: hex,
    roof: hex,
    trim: hex.default("fff6e0"),
    door: hex.default("8a4b2a"),
    /** A shop has a wide window, a striped awning and a board for a name. */
    shop: z.boolean().default(false),
  }),
  z.strictObject({
    kind: z.literal("tree"),
    height: z.int().min(8).max(40).default(18),
    leaf: hex.default("4cb944"),
    trunk: hex.default("8a5a34"),
    fruit: hex.optional(),
    shape: z.enum(["round", "pine"]).default("round"),
  }),
  z.strictObject({
    kind: z.literal("garden"),
    width: z.int().min(12).max(30).default(20),
    depth: z.int().min(6).max(16).default(9),
    fence: hex.default("fff6e0"),
    path: hex.default("d9c7a3"),
    flowers: z.array(hex).min(1).max(4).default(["ff5d8f", "ffd23f", "ffffff"]),
  }),
  z.strictObject({
    kind: z.literal("stand"),
    main: hex,
    trim: hex.default("ffffff"),
    goods: z.array(hex).min(1).max(4),
  }),
  z.strictObject({
    kind: z.literal("figure"),
    shirt: hex,
    trousers: hex.default("3b5b92"),
    skin: hex.default("f2c79b"),
    hair: hex.default("5b3a22"),
    hat: hex.optional(),
    /** One arm up, for people who cheer. */
    waves: z.boolean().default(false),
  }),
  z.strictObject({
    kind: z.literal("lamp"),
    post: hex.default("3a3f4b"),
    light: hex.default("ffe28a"),
  }),
  z.strictObject({
    kind: z.literal("bench"),
    wood: hex.default("c98a4b"),
    legs: hex.default("3a3f4b"),
  }),
  /** Something to find, own or fight. Rare ones carry more and tower over others. */
  z.strictObject({
    kind: z.literal("creature"),
    body: z.enum(bodies),
    main: hex,
    second: hex,
    glow: hex,
    rarity: z.int().min(1).max(7).default(1),
    /** Another number gives other ears, patterns and faces. */
    seed: z.int().min(0).max(9999).default(1),
  }),
  /** Large things of a far zone: they float beside a flight or stand at the edge. */
  z.strictObject({
    kind: z.literal("scenery"),
    what: z.enum(Object.keys(scenery) as [string, ...string[]]),
    main: hex,
    second: hex,
    glow: hex,
    seed: z.int().min(0).max(9999).default(1),
  }),
  /** What somebody lifts: a bar along x with two heads. */
  z.strictObject({
    kind: z.literal("bar"),
    head: z
      .enum([
        "plates",
        "stones",
        "rings",
        "crates",
        "spikes",
        "flames",
        "crystals",
        "planets",
        "stars",
      ])
      .default("plates"),
    main: hex,
    second: hex,
    grip: hex.default("c9d3dc"),
    /** Size of the heads, 1 light to 6 giant. */
    weight: z.int().min(1).max(6).default(2),
  }),
  z.strictObject({
    kind: z.literal("egg"),
    shell: hex,
    marks: hex,
    pattern: z.enum(["spots", "bands", "zigzag", "cracks"]).default("spots"),
    glows: z.boolean().default(false),
  }),
]);
export type Kit = z.infer<typeof Kit>;
type Of<K extends Kit["kind"]> = Extract<Kit, { kind: K }>;

function window(
  out: Line[],
  x: number,
  y: number,
  front: number,
  trim: string,
  wide = 3,
  box?: string,
) {
  // Frame, glass behind a cross, a sill to lean on.
  out.push(
    line("box", [x, y, front - 0.15], [wide + 1, 4.6, 0.7], trim, S),
    line("box", [x, y, front - 0.3], [wide, 3.6, 0.7], "8fdcff", S),
    line("box", [x, y, front - 0.45], [0.35, 3.6, 0.7], trim, S),
    line("box", [x, y + 0.4, front - 0.5], [wide, 0.35, 0.7], trim, S),
    line("box", [x, y - 2.5, front - 0.6], [wide + 1.8, 0.5, 1.7], trim, S),
  );
  if (box)
    out.push(
      line("box", [x, y - 1.9, front - 0.9], [wide + 0.8, 0.9, 1], "8a4b2a", S),
      line(
        "box",
        [x, y - 1.2, front - 0.9],
        [wide + 0.4, 0.8, 0.8],
        "4cb944",
        S,
      ),
      line("box", [x - 1, y - 0.7, front - 1], [0.8, 0.7, 0.8], box, S),
      line("box", [x + 0.9, y - 0.7, front - 0.9], [0.8, 0.7, 0.8], box, S),
    );
}
function house(k: Of<"house">): Line[] {
  const { width: w, depth: d, floors, wall, roof, trim } = k;
  const out: Line[] = [];
  const tall = 9;
  const top = 1 + floors * tall;
  const f = -d / 2;
  // The board of a shop is the first part, a `sign` in set is written on it.
  if (k.shop)
    out.push(
      line("box", [0, 10.6, f - 0.7], [w - 3, 2.6, 1], dark(roof, 0.35), S),
    );
  out.push(line("box", [0, 0.5, 0], [w + 1.6, 1, d + 1.6], "a8a29a", P));
  for (let i = 0; i < floors; i++) {
    out.push(
      line(
        "box",
        [0, 1 + tall * (i + 0.5), 0],
        [w, tall, d],
        i % 2 ? pale(wall, 0.16) : wall,
        P,
      ),
    );
    if (i)
      out.push(
        line("box", [0, 1 + tall * i, 0], [w + 0.9, 0.9, d + 0.9], trim, S),
      );
  }
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      out.push(
        line(
          "box",
          [(x * w) / 2, 1 + (floors * tall) / 2, (z * d) / 2],
          [1.3, floors * tall, 1.3],
          trim,
          S,
        ),
      );
  // The door stands left of the middle, a shop shows its goods right of it.
  const door = k.shop ? -w / 2 + 4 : w >= 16 ? -w / 4 : 0;
  out.push(
    line("box", [door, 4.8, f - 0.15], [5.4, 7.6, 0.8], trim, S),
    line("box", [door, 4.4, f - 0.35], [4, 6.8, 0.8], k.door, S),
    line("box", [door, 6, f - 0.5], [2.8, 2, 0.8], "8fdcff", S),
    line("box", [door, 2.9, f - 0.5], [2.8, 2.2, 0.8], dark(k.door), S),
    line("ball", [door + 1.4, 4.2, f - 0.95], [0.5, 0.5, 0.5], "ffd23f", S),
    line("box", [door, 0.7, f - 2], [6, 1.4, 2.6], "c4bcae", P),
    line("box", [door, 0.35, f - 3.8], [6, 0.7, 1.8], "b3ab9d", P),
  );
  if (k.shop) {
    const x = 2.6,
      wide = w - 9.5;
    out.push(
      line("box", [x, 4.6, f - 0.2], [wide + 1, 5.4, 0.8], trim, S),
      line("box", [x, 4.6, f - 0.35], [wide, 4.4, 0.8], "bdeeff", S),
      line("box", [x, 1.7, f - 0.9], [wide + 1.4, 1.2, 1.8], k.door, S),
    );
    const n = Math.max(4, Math.round((w - 1) / 3));
    for (let i = 0; i < n; i++)
      out.push(
        line(
          "box",
          [((i + 0.5) / n - 0.5) * (w - 0.4), 8.2, f - 2],
          [(w - 0.4) / n, 0.7, 4.4],
          i % 2 ? "ffffff" : roof,
          P,
          [-22, 0, 0],
        ),
      );
  } else {
    out.push(
      line("box", [door, 9, f - 1.6], [7, 0.7, 3.8], roof, P, [-16, 0, 0]),
      line("box", [door - 2.6, 7.7, f - 1], [0.5, 2, 1.6], trim, S),
      line("box", [door + 2.6, 7.7, f - 1], [0.5, 2, 1.6], trim, S),
    );
    if (w >= 16) window(out, w / 4, 5.6, f, trim, 3.6, "ff5d8f");
  }
  for (let i = 1; i < floors; i++) {
    const n = w >= 22 && floors < 3 ? 3 : 2;
    for (let j = 0; j < n; j++)
      window(
        out,
        ((j + 0.5) / n - 0.5) * (w - 2),
        (k.shop ? 1.6 : 1) + tall * i + 4.8,
        f,
        trim,
        2.8,
        !k.shop && i === 1 && !(j % 2) ? "ffd23f" : undefined,
      );
  }
  // Windows on every floor of the other walls, so no side is a blank plate.
  for (let i = 0; i < floors; i++) {
    const y = 1 + tall * i + 4.9;
    for (const x of [-1, 1])
      out.push(
        line("box", [(x * w) / 2 + x * 0.2, y, 0], [0.8, 4.8, 4.4], trim, S),
        line(
          "box",
          [(x * w) / 2 + x * 0.35, y, 0],
          [0.8, 3.6, 3.2],
          "8fdcff",
          S,
        ),
      );
    out.push(
      line("box", [0, y, d / 2 + 0.2], [w * 0.5, 4.6, 0.8], trim, S),
      line("box", [0, y, d / 2 + 0.35], [w * 0.5 - 1.2, 3.4, 0.8], "8fdcff", S),
    );
  }
  // Gable in the colour of the wall, two slabs on top, a ridge and boards at the ends.
  const rise = Math.round(d * 0.42);
  const slope = Math.atan2(rise, d / 2);
  const deg = Math.round((slope * 180) / Math.PI);
  const long = d / 2 / Math.cos(slope) + 2.6;
  out.push(
    line(
      "slope0",
      [0, top + rise / 2, -d / 4],
      [w, rise, d / 2],
      pale(wall, 0.12),
      P,
    ),
    line(
      "slope2",
      [0, top + rise / 2, d / 4],
      [w, rise, d / 2],
      pale(wall, 0.12),
      P,
    ),
  );
  for (const s of [-1, 1]) {
    const mid = long / 2;
    const at = [
      0,
      top + rise + 0.6 - mid * Math.sin(slope),
      s * mid * Math.cos(slope),
    ];
    out.push(
      line("box", at, [w + 3, 1.2, long], s < 0 ? roof : dark(roof, 0.08), P, [
        s * deg,
        0,
        0,
      ]),
    );
    for (const x of [-1, 1])
      out.push(
        line(
          "box",
          [x * (w / 2 + 1.55), at[1] + 0.1, at[2]],
          [0.5, 1.7, long + 0.2],
          trim,
          S,
          [s * deg, 0, 0],
        ),
      );
  }
  out.push(
    line("box", [0, top + rise + 1, 0], [w + 3.6, 1, 1.6], dark(roof, 0.2), S),
    line(
      "box",
      [w / 4 + 1, top + rise * 0.9, d / 5],
      [2.6, 6, 2.6],
      "b5533c",
      P,
    ),
    line(
      "box",
      [w / 4 + 1, top + rise * 0.9 + 3.2, d / 5],
      [3.4, 0.8, 3.4],
      "d8d2c4",
      S,
    ),
  );
  for (const x of [-1, 1])
    out.push(
      line(
        "roundX",
        [x * (w / 2), top + rise * 0.42, 0],
        [0.7, 2.8, 2.8],
        trim,
        S,
      ),
      line(
        "roundX",
        [x * (w / 2 + 0.2), top + rise * 0.42, 0],
        [0.7, 2, 2],
        "8fdcff",
        S,
      ),
    );
  return out;
}
function tree(k: Of<"tree">): Line[] {
  const h = k.height,
    u = h / 18;
  const out = [
    line("box", [0, 4 * u, 0], [2.6 * u, 8 * u, 2.6 * u], k.trunk, P),
    line(
      "box",
      [0, 0.6 * u, 0],
      [4 * u, 1.2 * u, 1.6 * u],
      dark(k.trunk, 0.12),
      P,
    ),
    line(
      "box",
      [0, 0.5 * u, 0],
      [1.6 * u, 1 * u, 4 * u],
      dark(k.trunk, 0.12),
      P,
    ),
  ];
  if (k.shape === "pine") {
    for (let i = 0; i < 5; i++)
      out.push(
        line(
          "box",
          [0, (4.4 + i * 2.8) * u, 0],
          [(11 - i * 2.1) * u, 2.8 * u, (11 - i * 2.1) * u],
          i % 2 ? k.leaf : dark(k.leaf, 0.12),
          P,
          [0, i * 8, 0],
        ),
      );
    return out;
  }
  out.push(
    line(
      "box",
      [2.4 * u, 6.4 * u, 0],
      [3.4 * u, 1.1 * u, 1.1 * u],
      k.trunk,
      P,
      [0, 0, 32],
    ),
    line("box", [0, 9.6 * u, 0], [12 * u, 5 * u, 11 * u], dark(k.leaf, 0.1), P),
    line(
      "box",
      [-0.6 * u, 13 * u, 0.4 * u],
      [9.4 * u, 4.4 * u, 9 * u],
      k.leaf,
      P,
    ),
    line(
      "box",
      [0.4 * u, 16.4 * u, -0.2 * u],
      [5.6 * u, 3.2 * u, 5.4 * u],
      pale(k.leaf, 0.16),
      P,
    ),
    line(
      "box",
      [5.4 * u, 9 * u, 2.6 * u],
      [4 * u, 3.6 * u, 4.4 * u],
      k.leaf,
      P,
    ),
    line(
      "box",
      [-5.6 * u, 10.4 * u, -2.4 * u],
      [3.6 * u, 3.4 * u, 4 * u],
      pale(k.leaf, 0.1),
      P,
    ),
  );
  if (k.fruit)
    for (const [x, y, z] of [
      [-4, 8, -5.8],
      [2.6, 9.6, -5.8],
      [4.7, 13, -4],
      [-3, 13.4, -4.4],
      [6.3, 10, 4.4],
      [-6.2, 9, 3],
    ])
      out.push(
        line(
          "box",
          [x * u, y * u, z * u],
          [1.4 * u, 1.4 * u, 1.4 * u],
          k.fruit,
          S,
        ),
      );
  return out;
}
/** Front garden: a path to the door, a fence with a gap, beds and a letter box. */
function garden(k: Of<"garden">): Line[] {
  const { width: w, depth: d } = k;
  const door = w >= 16 ? -w / 4 : 0;
  const out = [
    line("box", [door, 0.12, 0], [4.6, 0.24, d], k.path, P),
    line(
      "box",
      [door + w / 2.6, 0.3, d / 2 - 1.8],
      [w / 2.4, 0.6, 2.6],
      "7a4f2e",
      P,
    ),
    line("box", [door + 4.6, 1.9, -d / 2 + 1.2], [0.6, 3.8, 0.6], "8a5a34", S),
    line("box", [door + 4.6, 4.2, -d / 2 + 1.2], [1.8, 1.4, 2.6], "e8453c", S),
    line("box", [door + 4.6, 4.4, -d / 2 - 0.2], [1.2, 0.3, 0.3], "ffffff", S),
    line("box", [door + 5.7, 4.8, -d / 2 + 1.6], [0.3, 1.4, 0.7], "ffd23f", S),
  ];
  const run = (a: number, b: number) => {
    if (b - a < 1.5) return;
    const n = Math.max(2, Math.round((b - a) / 2));
    out.push(
      line("box", [(a + b) / 2, 1.7, -d / 2], [b - a, 0.5, 0.35], k.fence, S),
    );
    for (let i = 0; i < n; i++)
      out.push(
        line(
          "box",
          [a + ((i + 0.5) * (b - a)) / n, 1.45, -d / 2 - 0.2],
          [1.1, 2.9, 0.4],
          k.fence,
          S,
        ),
      );
  };
  run(-w / 2, door - 2.8);
  run(door + 2.8, w / 2);
  for (const x of [-1, 1])
    out.push(
      line("box", [(x * w) / 2, 1.7, 0], [0.35, 0.5, d], k.fence, S),
      line("box", [(x * w) / 2, 1.45, 0], [0.5, 2.9, 1.1], k.fence, S),
    );
  const n = Math.max(3, Math.round(w / 6));
  for (let i = 0; i < n; i++) {
    const x = door + w / 2.6 + ((i + 0.5) / n - 0.5) * (w / 2.4 - 1.2),
      c = k.flowers[i % k.flowers.length];
    out.push(
      line("box", [x, 1.3, d / 2 - 1.8], [0.35, 1.6, 0.35], "3f9e3a", S),
      line("box", [x, 2.3, d / 2 - 1.8], [1.5, 0.8, 1.5], c, S),
      line(
        "box",
        [x, 2.8, d / 2 - 1.8],
        [0.7, 0.5, 0.7],
        c === "ffd23f" ? "e8453c" : "ffd23f",
        S,
      ),
    );
  }
  out.push(
    line("box", [door - 5, 1.2, d / 2 - 2], [3.2, 2.4, 3], "3f9e3a", P),
    line("box", [door - 5, 2.8, d / 2 - 2], [2, 1.2, 2], "5ccb52", P),
  );
  return out;
}
/** A market stand somebody could work at: counter, crates with goods, shelf, roof. */
function stand(k: Of<"stand">): Line[] {
  const { main, trim, goods } = k;
  const out = [
    // The board is the first part, a `sign` in set is written on it.
    line("box", [0, 13.8, -3.6], [12, 3, 0.8], dark(main, 0.3), S),
    line("box", [0, 0.3, 0.6], [14, 0.6, 9], "b98a58", P),
    line("box", [0, 2.3, -3], [13, 3.6, 2], main, P),
    line("box", [0, 4.3, -3.2], [14, 0.6, 3.2], "e2b77c", S),
    line("box", [0, 5.4, 4.7], [13, 9.8, 0.7], dark(main, 0.16), P),
    line("box", [0, 6, 3.6], [11.6, 0.5, 1.8], "e2b77c", S),
  ];
  for (const x of [-1, 1]) {
    out.push(
      line("box", [x * 6.4, 5.9, -3.9], [0.9, 10.6, 0.9], trim, S),
      line("box", [x * 6.6, 3, 1], [0.6, 4.8, 7], main, P),
      line("box", [x * 3.2, 2.3, -4.15], [4.6, 2.4, 0.4], trim, S),
    );
  }
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 2.2,
      c = i % 2 ? trim : main;
    out.push(
      line("box", [x, 11.2, -0.4], [2.2, 0.7, 12], c, P, [-14, 0, 0]),
      line("box", [x, 9.1, -6.3], [2.2, 1.5, 0.5], c, S),
    );
  }
  goods
    .concat(goods, goods)
    .slice(0, 5)
    .forEach((c, i) => {
      const x = (i - 2) * 2.5;
      out.push(
        line("box", [x, 5, -3.2], [2.2, 0.9, 2.2], "a8743f", S),
        line("box", [x - 0.4, 5.8, -3.4], [1, 1, 1], c, S),
        line("box", [x + 0.5, 5.7, -2.8], [0.9, 0.9, 0.9], pale(c, 0.2), S),
        line("box", [x, 7.1, 3.5], [1.4, 1.7, 1.2], c, S),
      );
    });
  // The back is seen too: a beam, a shutter and a poster.
  out.push(
    line("box", [0, 13.8, -3.4], [12.8, 3.8, 0.6], "ffd23f", S),
    line("box", [0, 5.6, 5.1], [13.2, 0.9, 0.5], trim, S),
    line("box", [0, 5.4, 5.05], [1, 9.6, 0.4], trim, S),
    line("box", [-3.4, 8, 5.1], [3, 3.4, 0.4], goods[0], S),
  );
  return out;
}
/** Somebody who belongs to the place. Classic proportions, an own face. */
function figure(k: Of<"figure">): Line[] {
  const out = [
    line("box", [-0.5, 1, 0], [0.96, 2, 1], k.trousers, S),
    line("box", [0.5, 1, 0], [0.96, 2, 1], k.trousers, S),
    line("box", [0, 3, 0], [2, 2, 1], k.shirt, S),
    line("box", [-1.5, 3, 0], [0.96, 2, 0.96], k.shirt, S),
    line("box", [-1.5, 2.3, 0], [1, 0.62, 1], k.skin, S),
    line("box", [0, 4.65, 0], [1.3, 1.3, 1.3], k.skin, S),
    line("box", [0, 5.25, 0.08], [1.5, 0.5, 1.5], k.hair, S),
    line("box", [0, 4.8, 0.62], [1.5, 1, 0.4], k.hair, S),
    line("box", [-0.28, 4.75, -0.63], [0.2, 0.34, 0.1], "14181f", S),
    line("box", [0.28, 4.75, -0.63], [0.2, 0.34, 0.1], "14181f", S),
    line("box", [0, 4.3, -0.63], [0.6, 0.12, 0.1], "14181f", S),
  ];
  const up = k.waves ? 1 : -1;
  out.push(
    line("box", [1.5, 3.5 + up * 0.5, 0], [0.96, 2, 0.96], k.shirt, S),
    line("box", [1.5, 3.5 + up * 1.2, 0], [1, 0.62, 1], k.skin, S),
  );
  if (k.hat)
    out.push(
      line("box", [0, 5.6, 0], [2.3, 0.25, 2.3], k.hat, S),
      line("box", [0, 6.1, 0], [1.5, 1, 1.5], k.hat, S),
    );
  return out;
}
const lamp = (k: Of<"lamp">): Line[] => [
  line("box", [0, 0.6, 0], [2.4, 1.2, 2.4], k.post, S),
  line("box", [0, 6, 0], [0.8, 10, 0.8], k.post, S),
  line("box", [0, 9.4, 0], [3.4, 0.4, 0.4], k.post, S),
  line("box", [0, 11.2, 0], [2.4, 0.5, 2.4], k.post, S),
  line("box", [0, 12.5, 0], [1.9, 2.2, 1.9], k.light, "Neon"),
  line("box", [0, 13.9, 0], [2.8, 0.7, 2.8], k.post, S),
  line("box", [0, 14.5, 0], [1.2, 0.6, 1.2], k.post, S),
];
const bench = (k: Of<"bench">): Line[] => [
  ...[-1.1, 0, 1.1].map((z) =>
    line("box", [0, 2, z], [8, 0.4, 0.9], k.wood, S),
  ),
  ...[3.2, 4.4].map((y) => line("box", [0, y, 1.8], [8, 0.9, 0.4], k.wood, S)),
  ...[-3, 3].flatMap((x) => [
    line("box", [x, 0.9, 0.1], [0.7, 1.8, 3.2], k.legs, S),
    line("box", [x, 3.1, 2.1], [0.7, 3.8, 0.4], k.legs, S),
  ]),
];

const N = "Neon";
const lively = (k: Of<"creature">): Line[] => {
  const lines = creature(
    k.body,
    [k.main, k.second, k.glow],
    Math.min(4, k.rarity),
    dice(k.seed, k.body),
  );
  if (k.rarity < 5) return lines;
  // Above legendary something of its own circles around it.
  const out = lines.slice(0, 74);
  const n = k.rarity === 5 ? 6 : 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const [x, z] = [Math.cos(a) * 3.6, Math.sin(a) * 3.6];
    const y = 2.6 + Math.sin(a * 2) * (k.rarity - 4) * 0.5;
    out.push(
      k.rarity === 7
        ? line(
            "box",
            [x, y, z],
            [0.8, 0.8, 0.8],
            i % 2 ? "ffffff" : k.glow,
            N,
            [45, i * 40, 35],
          )
        : line(
            k.rarity === 6 ? "ball" : "box",
            [x, y, z],
            k.rarity === 6 ? [0.8, 0.8, 0.8] : [0.5, 1.3, 0.5],
            i % 2 ? k.glow : k.second,
            N,
          ),
    );
  }
  if (k.rarity >= 6)
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * Math.PI * 2;
      out.push(
        line(
          "box",
          [Math.cos(a) * 2.2, 0.15, Math.sin(a) * 2.2],
          [2.2, 0.2, 0.5],
          k.glow,
          N,
          [0, (-a * 180) / Math.PI + 90, 0],
        ),
      );
    }
  return out;
};
function bar(k: Of<"bar">): Line[] {
  const { main, second, grip } = k;
  const r = 1 + k.weight * 0.42;
  const reach = 3 + r * 0.5;
  const out: Line[] = [
    line("roundX", [0, 0, 0], [reach * 2, 0.5, 0.5], grip, "Metal"),
    ...[-1.5, 1.5].map((x) =>
      line("roundX", [x, 0, 0], [1.2, 0.7, 0.7], dark(grip, 0.6), S),
    ),
  ];
  for (const s of [-1, 1]) {
    const x = (at: number) => s * (reach + at);
    const disc = (at: number, wide: number, d: number, c: string, m = S) =>
      out.push(line("roundX", [x(at), 0, 0], [wide, d, d], c, m));
    out.push(line("roundX", [x(-0.7), 0, 0], [0.4, 1.3, 1.3], second, S));
    if (k.head === "plates") {
      disc(0, 0.8, r * 2, main);
      disc(0, 0.9, r * 1.3, second);
      disc(0.8, 0.7, r * 1.6, dark(main));
      disc(1.4, 0.6, r * 1.1, second);
    } else if (k.head === "stones" || k.head === "planets") {
      const planet = k.head === "planets";
      out.push(
        line(
          "ball",
          [x(r * 0.6), 0, 0],
          [r * 2, r * 2, r * 2],
          main,
          planet ? S : "Slate",
        ),
      );
      if (planet) {
        const wide = r * 3.1;
        out.push(
          line("round", [x(r * 0.6), 0, 0], [wide, 0.25, wide], second, N, [
            24,
            0,
            s * 18,
          ]),
          line(
            "round",
            [x(r * 0.6), 0, 0],
            [wide * 0.84, 0.3, wide * 0.84],
            pale(main),
            S,
            [24, 0, s * 18],
          ),
          line(
            "ball",
            [x(r * 0.6), r * 0.5, -r * 0.7],
            [r * 0.8, r * 0.5, r * 0.5],
            pale(main, 0.45),
            S,
          ),
          line(
            "ball",
            [x(r * 0.9), -r * 0.4, -r * 0.7],
            [r * 0.6, r * 0.4, r * 0.5],
            dark(main),
            S,
          ),
        );
      } else
        for (const [i, [a, b]] of [
          [0.7, 0.4],
          [-0.6, 0.6],
          [0.2, -0.8],
          [-0.2, 0.9],
        ].entries())
          out.push(
            line(
              "ball",
              [x(r * 0.6 + a * r * 0.5), b * r * 0.8, -r * 0.55],
              [r * 0.7, r * 0.6, r * 0.6],
              i % 2 ? second : dark(main, 0.12),
              "Slate",
            ),
          );
    } else if (k.head === "rings") {
      // A thick ring of ten beads around a hole, sprinkled.
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const [y, z] = [Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8];
        out.push(
          line("ball", [x(0.4), y, z], [r * 0.7, r * 0.75, r * 0.75], main, S),
          line(
            "box",
            [x(0.4 + r * 0.33), y, z],
            [0.2, 0.3, 0.6],
            i % 2 ? second : "ffffff",
            S,
            [i * 36, 0, 0],
          ),
        );
      }
      disc(0.2, 0.4, r * 1.1, dark(second));
    } else if (k.head === "crates") {
      const w = r * 1.7;
      out.push(line("box", [x(w * 0.4), 0, 0], [w, w, w], main, P));
      for (const q of [-1, 1])
        out.push(
          line(
            "box",
            [x(w * 0.4), q * w * 0.46, 0],
            [w + 0.3, w * 0.16, w + 0.3],
            second,
            S,
          ),
          line(
            "box",
            [x(w * 0.4 + q * w * 0.46), 0, 0],
            [w * 0.16, w + 0.2, w + 0.3],
            second,
            S,
          ),
        );
      out.push(
        line(
          "ball",
          [x(w * 0.4), 0, -w * 0.5],
          [w * 0.36, w * 0.36, 0.5],
          "ffffff",
          S,
        ),
      );
    } else {
      const core = k.head === "spikes" ? "Metal" : S;
      out.push(
        line(
          "ball",
          [x(r * 0.5), 0, 0],
          [r * 1.5, r * 1.5, r * 1.5],
          main,
          core,
        ),
      );
      const n = k.head === "stars" ? 5 : 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const [y, z] = [Math.cos(a) * r, Math.sin(a) * r];
        const tilt: [number, number, number] = [(a * 180) / Math.PI, 0, 0];
        if (k.head === "spikes")
          out.push(
            line(
              "box",
              [x(r * 0.5), y, z],
              [0.5, r * 0.8, 0.5],
              second,
              "Metal",
              tilt,
            ),
          );
        else if (k.head === "crystals")
          out.push(
            line(
              "box",
              [x(r * 0.5 + (i % 2 ? 0.4 : -0.4)), y, z],
              [0.8, r * 1.1, 0.8],
              i % 2 ? main : second,
              i % 2 ? "Glass" : N,
              tilt,
            ),
          );
        else if (k.head === "stars")
          out.push(
            line(
              "box",
              [x(r * 0.5), y * 0.8, z * 0.8],
              [r * 0.5, r * 1.1, r * 0.75],
              main,
              S,
              tilt,
            ),
            line(
              "box",
              [x(r * 0.5), y * 1.35, z * 1.35],
              [r * 0.4, r * 0.6, r * 0.4],
              second,
              N,
              tilt,
            ),
          );
        else {
          // Flames lick upwards out of a dark coal, the middle one highest.
          const u = i / (n - 1) - 0.5;
          const high = r * (2.1 - Math.abs(u) * 2.4 - (i % 2) * 0.35);
          out.push(
            line(
              "egg",
              [
                x(r * 0.5 + (i % 2 ? 0.3 : -0.3)),
                r * 0.35 + high * 0.4,
                u * r * 1.5,
              ],
              [r * 0.62, high, r * 0.5],
              i % 2 ? "ffc93a" : second,
              N,
              [u * 34, 0, 0],
            ),
          );
        }
      }
    }
  }
  return out;
}
function egg(k: Of<"egg">): Line[] {
  const { shell, marks } = k;
  const M = k.glows ? N : S;
  // Two eggs in each other: a wide bottom, a narrow top.
  const wide = (y: number) => {
    const t = y < 0 ? y / 1.7 : y / 2.3;
    return 1.62 * Math.sqrt(Math.max(0, 1 - t * t));
  };
  const out: Line[] = [
    line("egg", [0, -0.05, 0], [3.3, 3.5, 3.3], shell, S),
    line("egg", [0, 0.5, 0], [2.95, 3.7, 2.95], shell, S),
    line("egg", [0, 1.35, 0], [2.2, 2.3, 2.2], pale(shell, 0.12), S),
    line("egg", [-0.62, 1.1, -1.12], [0.6, 1, 0.3], "ffffff", S, [18, 24, 12]),
  ];
  const on = (a: number, y: number, size: number[], tilt = 0) => {
    const r = wide(y) - 0.08;
    out.push(
      line(
        k.pattern === "spots" ? "ball" : "box",
        [Math.sin(a) * r, y, -Math.cos(a) * r],
        size,
        marks,
        M,
        [0, (-a * 180) / Math.PI, tilt],
      ),
    );
  };
  if (k.pattern === "spots")
    for (let i = 0; i < 16; i++) {
      const s = 0.6 + ((i * 7) % 5) * 0.13;
      on(i * 2.4, -1.1 + (i / 15) * 2.7, [s, s, 0.3]);
    }
  else if (k.pattern === "bands")
    for (const [y, h] of [
      [-0.7, 0.5],
      [0.35, 0.4],
      [1.25, 0.32],
    ])
      out.push(
        line(
          "round",
          [0, y, 0],
          [wide(y) * 2 + 0.14, h, wide(y) * 2 + 0.14],
          marks,
          M,
        ),
      );
  else
    for (const [row, y] of [-0.5, 0.75].entries())
      for (let i = 0; i < 18; i++)
        on(
          (i / 18) * Math.PI * 2 + row * 0.2,
          y + (k.pattern === "cracks" ? ((i * 5) % 4) * 0.12 - 0.18 : 0),
          [0.26, 0.74, 0.26],
          (i % 2 ? 1 : -1) *
            (k.pattern === "cracks" ? 34 + ((i * 3) % 4) * 9 : 42),
        );
  return out;
}

export function drawKit(input: z.input<typeof Kit>): Line[] {
  const k = Kit.parse(input);
  switch (k.kind) {
    case "house":
      return house(k);
    case "tree":
      return tree(k);
    case "garden":
      return garden(k);
    case "stand":
      return stand(k);
    case "figure":
      return figure(k);
    case "lamp":
      return lamp(k);
    case "bench":
      return bench(k);
    case "creature":
      return lively(k);
    case "scenery":
      return scenery[k.what](k, dice(k.seed, k.what));
    case "bar": {
      // Two stations stand next to each other, so no bar reaches further.
      const lines = bar(k);
      const wide = Math.max(
        ...partsOf(lines).map((p) => Math.abs(p.offset[0]) + p.size[0] / 2),
      );
      return wide > 10.4 ? scaled(lines, 10.4 / wide) : lines;
    }
    case "egg":
      return egg(k);
  }
}
