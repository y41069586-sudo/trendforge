import { sculptor } from "./creatures.ts";
import { blend, type Line } from "./models.ts";

export type Colors = { main: string; second: string; glow: string };
type V = [number, number, number];
type Tools = ReturnType<typeof sculptor>;
const sin = (d: number) => Math.sin((d * Math.PI) / 180);
const cos = (d: number) => Math.cos((d * Math.PI) / 180);
const pale = (c: string, k: number) => blend(c, "ffffff", k);
const dim = (c: string, k: number) => blend(c, "151a2c", k);

/** A leaning crystal with a pointed top. `lean` is its tilt in degrees. */
function shard(
  t: Tools,
  at: V,
  long: number,
  wide: number,
  color: string,
  lean: [number, number] = [0, 0],
  glow = false,
) {
  const [rx, rz] = lean;
  // The upper direction after tilting around x and z.
  const up: V = [-sin(rz) * cos(0), cos(rx) * cos(rz), sin(rx) * cos(rz)];
  const on = (k: number) => at.map((v, i) => v + up[i] * k) as V;
  const material = glow ? "Neon" : "Glass";
  t.part("box", on(long / 2), [wide, long, wide], color, [rx, 0, rz], material);
  t.part(
    "box",
    on(long),
    [wide * 0.72, wide * 0.72, wide * 0.72],
    pale(color, 0.35),
    [rx + 35, 0, rz + 45],
    material,
  );
}
/** A leafy crown of uneven balls, lighter where the sun hits it. */
function crown(t: Tools, at: V, k: number, color: string) {
  const [x, y, z] = at;
  t.egg([x, y, z], [5.4 * k, 4.4 * k, 5.2 * k], dim(color, 0.12));
  t.egg(
    [x - 1.9 * k, y - 0.5 * k, z - 0.9 * k],
    [3.8 * k, 3.1 * k, 3.6 * k],
    dim(color, 0.2),
  );
  t.egg(
    [x + 1.9 * k, y - 0.3 * k, z + 0.6 * k],
    [3.9 * k, 3.3 * k, 3.9 * k],
    color,
  );
  t.egg(
    [x + 0.2 * k, y + 1.5 * k, z - 0.4 * k],
    [4 * k, 3.1 * k, 3.8 * k],
    pale(color, 0.12),
  );
  t.egg(
    [x + 0.9 * k, y + 0.7 * k, z - 1.9 * k],
    [2.7 * k, 2.2 * k, 2.4 * k],
    pale(color, 0.2),
  );
}

/** Things that float, stand or drift in a zone. About 12 to 30 studs wide. */
export const scenery: Record<
  string,
  (c: Colors, roll: () => number) => Line[]
> = {
  cloud({ main }, roll) {
    const t = sculptor();
    const shade = pale(main, 0.72),
      bright = pale(main, 0.93);
    // A flat shaded base under a heap of bright puffs.
    t.egg([0, -1.6, 0], [27, 4.4, 11], shade);
    for (const [x, y, z, w, h] of [
      [0, 1.4, 0.4, 13, 9.6],
      [-6.6, 0, 0.8, 10, 7],
      [6.8, 0.3, -0.4, 10.6, 7.6],
      [-11, -0.9, 0, 6.6, 4.8],
      [11.2, -0.8, 0.8, 7, 5],
      [3.4, 3.4, 1.2, 8, 6.6],
      [-3.4, 2.6, -1.6, 8, 6.2],
      [2, 0, -3.6, 9, 5.6],
    ])
      t.egg(
        [x, y + roll() * 0.8, z],
        [w, h, w * 0.9],
        y > 1 ? "ffffff" : bright,
      );
    return t.out;
  },
  island({ main, second, glow }, roll) {
    const t = sculptor();
    const grass = blend(main, "6cc95a", 0.45),
      earth = blend(second, "6b5140", 0.72),
      stone = blend(second, "565064", 0.7);
    t.egg([0, 0, 0], [24, 4.2, 22], grass);
    t.egg([0, -2.6, 0], [22, 6.4, 20], earth);
    t.egg([0.6, -6, 0], [15, 8, 14], stone);
    t.egg([-0.4, -10, 0.4], [8.6, 8.4, 8], dim(earth, 0.2));
    t.egg([0.6, -14, 0], [3.8, 7, 3.6], dim(stone, 0.2));
    // Grass hangs over the edge in uneven tongues.
    for (let i = 0; i < 9; i++) {
      const a = i * 40 + roll() * 16;
      t.egg(
        [sin(a) * 10.7, -1.1 - (i % 3) * 0.5, -cos(a) * 9.8],
        [4.4, 3 + (i % 3), 2.6],
        i % 2 ? grass : dim(grass, 0.1),
        [0, -a, 0],
      );
    }
    t.limb([-4.6, 1, 2.4], [-3.8, 7, 2.2], 1.5, "8a5f3c");
    t.limb([-4, 4.4, 2.2], [-6.4, 7, 2], 0.8, "7a5235");
    crown(t, [-4, 9.4, 2.2], 1.35, blend(second, "58b84e", 0.5));
    t.egg([6, 2, -4.6], [3.4, 2.4, 3], "9a98a8", [0, 20, 8]);
    t.egg([4.2, 1.8, -5.4], [2, 1.5, 1.8], "85839a");
    // A stream that falls over the front edge.
    t.egg([4.6, 1.55, 1.2], [6.6, 0.9, 5], "8fe3ff");
    t.limb([6, 1.2, -4], [7.4, 1, -9.4], [2.4, 0.6], "8fe3ff");
    t.part("box", [7.6, -4.6, -10.4], [2.3, 11.4, 0.6], "b9f0ff", [3, 14, 0]);
    t.part("box", [7.9, -5, -10.7], [0.7, 11, 0.5], "ffffff", [3, 14, 0]);
    for (const [x, z, c] of [
      [-8, -3.4, glow],
      [-6.4, -5.6, "ffffff"],
      [0.4, -7, glow],
    ] as const) {
      t.limb([x, 1, z], [x + 0.2, 2.8, z], 0.24, dim(grass, 0.35));
      t.egg([x + 0.2, 3, z], [1.3, 0.8, 1.3], c);
    }
    shard(t, [-1.8, -9, -4.4], 3.4, 1.1, glow, [150, 16], true);
    shard(t, [2.4, -8.6, -4.8], 2.6, 0.9, glow, [140, -20], true);
    return t.out;
  },
  planet({ main, second, glow }, roll) {
    const t = sculptor();
    const m = t.egg([0, 0, 0], [22, 22, 22], main);
    const lean = 14 + roll() * 12;
    // Bands are slices of slightly larger flat ellipsoids.
    for (const [y, h, c] of [
      [1.6, 3, pale(main, 0.3)],
      [5.8, 1.6, second],
      [-4.8, 2.4, second],
      [-8, 1.2, dim(main, 0.2)],
    ] as const) {
      const w = 2 * Math.sqrt(11.12 ** 2 - y ** 2);
      t.part("round", [-sin(lean) * y, cos(lean) * y, 0], [w, h * 0.5, w], c, [
        0,
        0,
        lean,
      ]);
    }
    for (let i = 0; i < 6; i++) {
      const s = 2.2 + roll() * 2.6;
      const [az, el] = [-70 + i * 34 + roll() * 20, -44 + roll() * 96];
      t.patch(m, az, el, [s, s, 0.4], dim(main, 0.24));
      t.patch(m, az, el, [s * 0.7, s * 0.7, 0.4], dim(main, 0.38), {
        lift: 0.06,
      });
    }
    if (roll() > 0.3) {
      t.part("round", [0, 0, 0], [42, 0.34, 42], second, [6, 0, lean]);
      t.part("round", [0, 0, 0], [37, 0.42, 37], pale(second, 0.4), [
        6,
        0,
        lean,
      ]);
      t.part("round", [0, 0, 0], [31, 0.5, 31], dim(second, 0.25), [
        6,
        0,
        lean,
      ]);
    }
    // A small moon.
    const moon = t.egg([15, 11, -9], [4.6, 4.6, 4.6], pale(glow, 0.3));
    t.patch(moon, -20, 10, [1.4, 1.4, 0.2], dim(glow, 0.2));
    return t.out;
  },
  star({ glow }) {
    const t = sculptor();
    const hot = pale(glow, 0.6);
    t.ball([0, 0, 0], 5.4, glow, true);
    // Long rays thin out in two steps, short ones fill the diagonals.
    for (const a of [0, 45, 90, 135]) {
      const long = a % 90 ? 9 : 17;
      t.part("box", [0, 0, 0], [long * 0.6, 1.5, 1.5], hot, [0, 0, a], "Neon");
      t.part("box", [0, 0, 0], [long, 0.7, 0.7], "ffffff", [0, 0, a], "Neon");
    }
    t.part("box", [0, 0, 0], [0.7, 0.7, 15], "ffffff", [0, 0, 0], "Neon");
    return t.out;
  },
  rocks({ main, second, glow }, roll) {
    const t = sculptor();
    const stone = blend(main, "4a4a5c", 0.45);
    // Broken blocks lean into each other, no two at the same angle.
    for (const [x, y, z, w, h, d, c] of [
      [0, 0, 0, 9.6, 7.4, 8.4, stone],
      [4.6, 1.4, 1, 6.2, 6.4, 6.4, pale(stone, 0.12)],
      [-4.4, -0.8, -1, 6.4, 5.6, 6.2, blend(second, "4a4a5c", 0.5)],
      [-1.2, 3.4, 0.4, 6, 4, 5.4, pale(stone, 0.2)],
      [1.2, -3.8, 0.4, 6.6, 4.4, 5.6, dim(stone, 0.25)],
      [2.4, -1, -4, 4.4, 4, 3.4, pale(stone, 0.08)],
      [0, -6.4, 0.6, 3.6, 3.4, 3.4, dim(stone, 0.35)],
    ] as const)
      t.part(
        "box",
        [x, y, z],
        [w, h, d],
        c,
        [roll() * 44 - 22, roll() * 90, roll() * 44 - 22],
        "Slate",
      );
    shard(t, [0.6, 4.4, -1], 5.4, 1.6, glow, [-12, -10], true);
    shard(t, [2.8, 3.8, -1.6], 3.4, 1.2, pale(glow, 0.3), [-20, -34]);
    shard(t, [-1.8, 4.6, -0.6], 3.6, 1.2, pale(glow, 0.2), [6, 24]);
    // Loose pieces drift along.
    t.part("box", [-9.4, 4, 2], [2.2, 1.7, 2], stone, [20, 40, 30], "Slate");
    t.part(
      "box",
      [8.8, -4.4, -3],
      [1.8, 1.5, 1.6],
      pale(stone, 0.15),
      [40, 30, 16],
      "Slate",
    );
    return t.out;
  },
  crystals({ main, second, glow }) {
    const t = sculptor();
    const stone = blend(main, "2b2f45", 0.6);
    t.egg([0, -0.6, 0], [16, 4.6, 14], stone);
    t.egg([-5, 0, 3], [6, 4, 5], pale(stone, 0.12));
    t.egg([5.4, -0.4, -2.6], [6, 3.6, 5.4], dim(stone, 0.2));
    shard(t, [0, 0, 0], 14, 3.2, glow, [0, 3], true);
    shard(t, [3.4, 0.2, 0.8], 9.4, 2.4, second, [6, -20]);
    shard(t, [-3.2, 0.2, 1], 10.4, 2.6, main, [4, 17]);
    shard(t, [-2, 0.4, -3.6], 6, 1.9, second, [-24, 12]);
    shard(t, [2.8, 0.4, -3.4], 6.8, 1.9, pale(main, 0.3), [-20, -14]);
    shard(t, [0.4, 0.6, 4], 6, 1.7, pale(second, 0.3), [26, 4]);
    shard(t, [-5.6, 1, -1], 3.6, 1.2, glow, [-8, 34], true);
    shard(t, [6, 0.8, -1.6], 3.4, 1.1, glow, [-10, -38], true);
    return t.out;
  },
  balloon({ main, second, glow }) {
    const t = sculptor();
    t.egg([0, 10, 0], [13.4, 14.6, 13.4], main);
    // Thin ellipsoids through the envelope show as stripes from top to bottom.
    for (const a of [0, 60, 120])
      t.egg([0, 10, 0], [3, 14.75, 13.6], a === 60 ? glow : second, [0, a, 0]);
    t.part("round", [0, 3.4, 0], [6.2, 1.6, 6.2], dim(second, 0.12));
    t.part("round", [0, 2.5, 0], [4.8, 0.9, 4.8], dim(main, 0.3));
    t.egg([0, 17.2, 0], [3.2, 0.9, 3.2], glow);
    t.ball([0, 1, 0], 1.3, "ffb347", true);
    t.part("round", [0, -3.4, 0], [4, 2.8, 4], "a8733f", undefined, "Wood");
    for (const y of [-4.6, -3.4, -2.1])
      t.part("round", [0, y, 0], [4.3, 0.36, 4.3], "7f5229");
    t.part("round", [0, -1.9, 0], [4.7, 0.5, 4.7], pale(main, 0.2));
    for (const a of [45, 135, 225, 315])
      t.limb(
        [sin(a) * 2, -1.8, -cos(a) * 2],
        [sin(a) * 2.6, 2.9, -cos(a) * 2.6],
        0.16,
        "efe5cf",
      );
    for (const a of [0, 90, 180, 270])
      t.egg([sin(a) * 2.25, -3.2, -cos(a) * 2.25], [1, 1.3, 1], "d9c08c");
    return t.out;
  },
  lanterns({ main, second, glow }) {
    const t = sculptor();
    for (const [i, [x, y, z, k]] of [
      [0, 0, 0, 1.15],
      [6.6, 4.4, 2, 0.85],
      [-6.4, 2.6, -2, 0.95],
      [1.6, 8, 3, 0.65],
    ].entries()) {
      const c = i % 2 ? second : main;
      // A glowing core with paper ribs around it.
      t.ball([x, y, z], 3.5 * k, glow, true);
      for (const h of [-1.15, 0, 1.15]) {
        const w = 2 * Math.sqrt(1.92 ** 2 - h ** 2) * k;
        t.part("round", [x, y + h * k, z], [w, 0.16 * k, w], c);
      }
      t.part("round", [x, y + 1.85 * k, z], [2.1 * k, 0.5 * k, 2.1 * k], c);
      t.part("round", [x, y - 1.85 * k, z], [1.9 * k, 0.5 * k, 1.9 * k], c);
      t.limb([x, y + 2 * k, z], [x, y + 3.6 * k, z], 0.14, "3a2f2a");
      t.limb([x, y - 2 * k, z], [x, y - 3.9 * k, z], 0.4 * k, dim(c, 0.1));
      t.ball([x, y - 2.3 * k, z], 0.56 * k, "ffcf33");
    }
    return t.out;
  },
  mushrooms({ main, second, glow }, roll) {
    const t = sculptor();
    for (const [x, z, h, w, bend] of [
      [0, 0, 12, 14, 1],
      [8.4, 2, 7, 8.6, -0.8],
      [-7.4, -1.6, 8, 9.6, 0.9],
      [3.6, -5.6, 3.4, 4.4, 0.4],
    ]) {
      const top: V = [x + bend, h, z];
      const stem = "f3e8d6";
      t.limb([x, -0.6, z], [x + bend * 0.2, h * 0.5, z], w * 0.24, stem);
      t.limb([x + bend * 0.1, h * 0.4, z], top, w * 0.2, stem);
      t.egg([x, 0, z], [w * 0.36, w * 0.18, w * 0.36], dim(stem, 0.12));
      t.part(
        "round",
        [top[0], h * 0.72, z],
        [w * 0.34, w * 0.05, w * 0.34],
        pale(second, 0.4),
      );
      t.egg(
        [top[0], h - w * 0.02, z],
        [w * 0.94, w * 0.2, w * 0.94],
        pale(main, 0.6),
      );
      const cap = t.egg([top[0], h + w * 0.13, z], [w, w * 0.5, w], main);
      for (let i = 0; i < 6; i++) {
        const s = w * (0.13 + roll() * 0.09);
        t.patch(
          cap,
          i * 62 - 30,
          22 + (i % 3) * 20,
          [s, s, 0.3],
          i % 2 ? "fff4e6" : second,
        );
      }
    }
    for (const [x, z] of [
      [-3, -6.4],
      [6, -5],
      [-9, 3],
    ]) {
      t.limb([x, 0, z], [x + 0.2, 1.6, z], 0.4, "f3e8d6");
      t.ball([x + 0.2, 2, z], 1.2, glow, true);
    }
    return t.out;
  },
  coral({ main, second, glow }, roll) {
    const t = sculptor();
    t.egg([0, -0.6, 0], [18, 3.6, 16], blend(second, "e8d3a0", 0.72));
    // Branching corals: every branch ends in two thinner ones.
    const branch = (
      a: V,
      d: V,
      long: number,
      w: number,
      c: string,
      n: number,
    ) => {
      const b = a.map((v, i) => v + d[i] * long) as V;
      t.limb(a, b, w, c);
      if (!n) return void t.ball(b, w * 1.15, pale(c, 0.35));
      for (const s of [-1, 1]) {
        const turn = roll() * 360;
        const v: V = [
          d[0] + s * 0.75 * cos(turn),
          d[1],
          d[2] + s * 0.75 * sin(turn),
        ];
        const k = Math.hypot(...v);
        branch(b, v.map((q) => q / k) as V, long * 0.72, w * 0.74, c, n - 1);
      }
    };
    branch([0, 0, 0], [0, 1, 0], 6, 2.5, main, 2);
    branch([5.4, 0, -1.4], [0.2, 0.98, 0], 4.2, 1.9, second, 2);
    branch([-5.4, 0, -2], [-0.2, 0.98, 0], 4.8, 1.9, glow, 2);
    // A fan, tubes and a ball coral.
    t.egg([-3, 4, 4.6], [8, 7.4, 0.6], pale(second, 0.2), [0, 18, 0]);
    t.egg([-3.1, 4, 4.3], [5.4, 5, 0.6], pale(second, 0.45), [0, 18, 0]);
    for (const [x, z, h] of [
      [4.4, 4, 5],
      [6, 3.4, 3.6],
      [5.4, 5.2, 2.8],
    ]) {
      t.part("round", [x, h / 2, z], [1.5, h, 1.5], main);
      t.part("round", [x, h, z], [1.8, 0.4, 1.8], pale(main, 0.4));
      t.part("round", [x, h + 0.16, z], [1.1, 0.14, 1.1], dim(main, 0.5));
    }
    const brain = t.egg([1.6, 1.3, -5], [4, 3.2, 3.8], pale(glow, 0.1));
    for (const a of [-40, 0, 40])
      t.patch(brain, a, 30, [0.4, 2.2, 0.24], dim(glow, 0.2), { roll: a });
    return t.out;
  },
  kelp({ main, second, glow }) {
    const t = sculptor();
    t.egg([0, -2.4, 0], [16, 2.6, 9], blend(second, "d8c69a", 0.7));
    for (const [i, x] of [-5.4, -1.8, 2, 5.6].entries()) {
      const c = i % 2 ? second : main;
      const high = 4 + (i % 3);
      const p = (k: number): V => [
        x + Math.sin(k * 1.1 + i) * 1.5,
        k * 4 - 2,
        Math.cos(k * 0.9 + i) * 1.4,
      ];
      for (let k = 0; k < high; k++) {
        t.limb(p(k), p(k + 1), 0.5, dim(c, 0.25));
        const [a, b] = [p(k + 0.6), k % 2 ? 1 : -1];
        t.limb(a, [a[0] + b * 3.1, a[1] + 1.9, a[2]], [0.3, 1.3], c);
        t.limb(a, [a[0] - b * 2.2, a[1] + 1.4, a[2]], [0.3, 1], pale(c, 0.15));
      }
      if (i % 2) t.ball([p(high)[0], p(high)[1], p(high)[2]], 1.3, glow, true);
    }
    return t.out;
  },
  reef({ main, second, glow }, roll) {
    const t = sculptor();
    const stone = blend(main, "5b5a72", 0.35);
    // A natural arch grown over with corals.
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = 180 - (i / (n - 1)) * 180;
      const s = 7.6 - 1.7 * sin(a) + roll() * 0.8;
      t.egg(
        [cos(a) * 10, sin(a) * 14, (i % 2) * 0.7],
        [s, s * 0.95, s * 0.95],
        i % 2 ? stone : pale(stone, 0.12),
      );
    }
    for (const [i, a] of [24, 52, 88, 122, 158].entries()) {
      const c = [second, glow, pale(second, 0.35)][i % 3];
      const x = cos(a) * 13,
        y = sin(a) * 17;
      t.egg([x, y, -0.6], [3.4, 2.6, 3.2], c);
      for (const lean of [-0.7, 0, 0.7])
        t.limb(
          [x, y, -0.6],
          [x + lean * 1.8 + cos(a), y + 2.4, -0.6],
          0.6,
          pale(c, 0.25),
        );
    }
    for (const x of [-4, 0, 4])
      t.limb([x, 11.4, 0], [x + 0.4, 8 - Math.abs(x) * 0.3, 0], 0.6, main);
    for (const x of [-4, 0, 4])
      t.ball([x + 0.4, 7.7 - Math.abs(x) * 0.3, 0], 1.1, glow, true);
    return t.out;
  },
  iceberg({ main, second, glow }) {
    const t = sculptor();
    const ice = pale(main, 0.55),
      snow = "f7fbff";
    t.egg([0, -0.6, 0], [25, 6, 19], ice);
    t.egg([0, 1.3, 0.6], [22, 3.8, 16], snow);
    // Peaks are tall blocks standing on one corner, white towards the top.
    for (const [x, z, h, w, turn] of [
      [-2, 1, 13, 7.4, 20],
      [4.6, 2.4, 8.6, 6, 50],
      [-7.4, 0.6, 7, 5, -12],
      [2.6, -3.6, 4.6, 4, 34],
    ] as const) {
      const color = pale(ice, 0.15);
      t.part(
        "box",
        [x, h * 0.3, z],
        [w, h * 0.74, w * 0.9],
        color,
        [0, turn, 0],
        "Ice",
      );
      t.part(
        "box",
        [x, h * 0.66, z],
        [w * 0.72, w * 0.72, w * 0.8],
        pale(ice, 0.45),
        [0, turn, 45],
        "Ice",
      );
      t.part(
        "box",
        [x, h * 0.66 + w * 0.2, z],
        [w * 0.55, w * 0.55, w * 0.62],
        snow,
        [0, turn, 45],
      );
      t.part(
        "box",
        [x + w * 0.4, h * 0.2, z - w * 0.36],
        [w * 0.5, h * 0.5, w * 0.4],
        pale(ice, 0.3),
        [6, turn + 24, -8],
        "Ice",
      );
    }
    t.egg([8.6, 2.6, -3.6], [5.4, 2.8, 4.6], snow);
    t.egg([-8, 2.4, -4.4], [5, 2.4, 4], snow);
    shard(t, [6, 1.8, -6], 4, 1.3, glow, [-14, -18], true);
    shard(t, [-5, 1.8, -6], 3.2, 1.1, pale(second, 0.3), [-18, 16]);
    return t.out;
  },
  magma({ main, second, glow }, roll) {
    const t = sculptor();
    const crust = blend(main, "2b2430", 0.78);
    for (let i = 0; i < 6; i++) {
      const w = 20 - i * 2.7;
      t.part(
        "round",
        [0, i * 2.1, 0],
        [w, 2.4, w],
        i % 2 ? crust : pale(crust, 0.07),
        undefined,
        "Slate",
      );
    }
    for (let i = 0; i < 8; i++) {
      const a = i * 45 + roll() * 20;
      const s = 3 + roll() * 2.6;
      t.egg(
        [sin(a) * 9, 0.4, -cos(a) * 9],
        [s * 1.2, s, s * 1.1],
        i % 2 ? crust : dim(crust, 0.3),
      );
    }
    t.part("round", [0, 11.8, 0], [6, 0.5, 6], glow, undefined, "Neon");
    // Lava runs down the slope in three streams.
    for (const [a, w] of [
      [-28, 1.7],
      [70, 1.2],
      [200, 1.5],
    ]) {
      const at = (rr: number, y: number): V => [sin(a) * rr, y, -cos(a) * rr];
      t.part("box", at(5.9, 6.6), [w, 13.2, 0.9], glow, [38, -a, 0], "Neon");
      t.ball(at(9.9, 1.2), w * 1.5, second, true);
    }
    for (const [x, y, z, s] of [
      [0.6, 14.6, 0, 3.6],
      [-0.8, 17, 0.8, 4.6],
      [1, 20, 0.4, 5.8],
    ])
      t.egg(
        [x, y, z],
        [s * 1.15, s, s],
        blend("4c4453", "ffffff", (y - 14) / 24),
      );
    t.ball([3, 14.4, -1.4], 0.9, glow, true);
    t.ball([-2.8, 16, -0.6], 0.7, second, true);
    return t.out;
  },
  bones({ main, glow }) {
    const t = sculptor();
    const bone = blend(main, "f6eddb", 0.86),
      old = blend(main, "cbbd9f", 0.8);
    for (let i = 0; i < 9; i++) {
      const z = i * 2.9 - 9;
      const y = 9 - Math.abs(i - 3) * 0.35;
      t.egg(
        [0, y, z],
        [2.5 - i * 0.13, 2.1 - i * 0.1, 2.7],
        i % 2 ? old : bone,
      );
      if (i < 7)
        t.limb(
          [0, y + 0.6, z],
          [0, y + 2.4 - i * 0.12, z + 0.7],
          [0.5, 0.9],
          bone,
        );
      if (i > 0 && i < 6) {
        const w = 5.4 - Math.abs(i - 3) * 0.6;
        t.both((s) => {
          t.limb([s * 0.8, y, z], [s * w, y - 1.8, z - 0.3], 0.9, bone);
          t.limb(
            [s * w * 0.97, y - 1.5, z - 0.3],
            [s * w, y - 5.4, z - 0.6],
            0.8,
            bone,
          );
          t.limb(
            [s * w, y - 5, z - 0.6],
            [s * w * 0.6, y - 7.6, z - 0.8],
            0.62,
            old,
          );
        });
      }
    }
    const skull = t.egg([0, 9.4, -13], [6.4, 5.2, 6.6], bone);
    t.egg([0, 7.8, -16.2], [4.4, 3, 4.4], bone);
    t.egg([0, 6, -15.4], [3.8, 1.2, 4.6], old, [-10, 0, 0]);
    t.both((s) => {
      t.patch(skull, 34 * s, 8, [1.9, 1.9, 0.8], "2a2430");
      t.ball(t.spot(skull, 34 * s, 8, 0).at, 0.9, glow, true);
      t.limb([s * 2, 11, -12], [s * 4.4, 13.6, -10], 1.1, old);
    });
    return t.out;
  },
  roots({ main, second, glow }, roll) {
    const t = sculptor();
    const wood = blend(main, "6a4a33", 0.72);
    for (const [i, x] of [-8, -3, 2.4, 8].entries()) {
      const z = i % 2 ? 2.4 : -2.4;
      const p = (k: number): V => [
        x + Math.sin(k * 1.3 + i * 2) * 1.7,
        13 - k * 4.4,
        z + Math.cos(k * 1.1 + i) * 1.3,
      ];
      for (let k = 0; k < 4; k++)
        t.limb(p(k), p(k + 1), 2.6 - k * 0.46, k % 2 ? wood : pale(wood, 0.08));
      const end = p(4);
      for (const s of [-1, 1])
        t.limb(
          end,
          [end[0] + s * 1.6, end[1] - 1.8, end[2] - 0.6],
          0.5,
          dim(wood, 0.15),
        );
      const leaf = p(1.5);
      t.egg(
        [leaf[0] + 1.4, leaf[1], leaf[2] - 0.8],
        [2.6, 0.5, 1.6],
        blend(second, "5fae55", 0.4),
        [0, 0, 24],
      );
    }
    t.limb([-10, 11, 0], [2, 13.4, 0.8], 2.6, wood);
    t.limb([0, 13, 0.6], [11, 10.6, -0.4], 2.4, pale(wood, 0.06));
    for (const [x, y, z] of [
      [-5.4, 4, 0],
      [0, 7, -1.4],
      [5.4, 3, 0.6],
    ]) {
      t.limb([x, y + 6 - roll(), z], [x, y + 0.6, z], 0.16, dim(wood, 0.3));
      t.ball([x, y, z], 1.7, glow, true);
      t.egg([x, y + 0.95, z], [1.9, 0.7, 1.9], blend(second, "5fae55", 0.5));
    }
    return t.out;
  },
  wreck({ main, second, glow }) {
    const t = sculptor();
    const wood = blend(main, "7a5230", 0.76),
      old = dim(wood, 0.22);
    // A round hull with ribs, a slanted mast and a torn sail.
    t.egg([0, 2.6, 0], [11, 8.4, 28], old);
    t.part(
      "box",
      [0, 5.6, 0.4],
      [9.4, 0.7, 19],
      pale(wood, 0.12),
      undefined,
      "WoodPlanks",
    );
    for (const z of [-7.6, -2.6, 2.6, 7.6])
      t.both((s) =>
        t.limb(
          [s * 4.6, 1.4, z],
          [s * 5.1, 7.4 - Math.abs(z) * 0.1, z],
          [0.7, 0.9],
          wood,
        ),
      );
    for (const y of [3.2, 5])
      t.both((s) =>
        t.limb([s * 5, y, -9], [s * 5, y, 9], [0.5, 0.7], pale(wood, 0.18)),
      );
    t.limb([0, 6, -12], [0, 9.4, -18.4], 0.9, wood);
    t.part("box", [0, 8, 8], [8, 4.4, 5.6], wood, [-4, 0, 0], "WoodPlanks");
    t.part(
      "box",
      [0, 10.4, 8.2],
      [8.8, 0.6, 6.4],
      blend(second, "8a3a3a", 0.3),
      [-4, 0, 0],
    );
    t.both((s) => {
      t.part(
        "round",
        [s * 2.2, 8.2, 5.1],
        [1.7, 0.4, 1.7],
        "ffcf6b",
        [90, 0, 0],
      );
      t.ball([s * 2.2, 8.2, 5.1], 1, glow, true);
    });
    t.limb([0, 5, -2], [2.2, 20, -1], 1, pale(wood, 0.1));
    t.limb([-4.8, 15.6, -1.5], [7.4, 17, -1.5], 0.6, wood);
    // The torn sail hangs from its yard in strips of different length.
    for (const [i, h] of [8.6, 9.4, 7, 8.2, 5].entries())
      t.part(
        "box",
        [
          -3.6 + i * 2.3,
          15.4 + i * 0.27 - h / 2,
          -2.1 - Math.sin((i + 0.5) * 0.63) * 0.7,
        ],
        [2.36, h, 0.3],
        i % 2 ? pale(second, 0.25) : "fff3df",
        [5, (i - 2) * -9, 5],
        "Fabric",
      );
    t.part("round", [1.9, 18, -1.1], [2.8, 1.3, 2.8], wood, [0, 0, -8]);
    t.egg([-6, 0.6, -6], [6, 3.4, 6], blend(second, "8b8a9a", 0.6));
    t.egg([5.4, 0.2, 7], [7, 3.4, 6], blend(second, "7c7a8e", 0.6));
    return t.out;
  },
  towers({ main, second, glow }, roll) {
    const t = sculptor();
    for (const [i, [x, z, h, w]] of [
      [0, 0, 30, 9],
      [9.4, 2.4, 21, 7.6],
      [-9.4, -1.6, 24, 8],
    ].entries()) {
      const c = i ? (i > 1 ? pale(second, 0.1) : second) : main;
      t.part("box", [x, h / 2, z], [w, h, w], c);
      // Corner strips, a plinth and a roof edge frame the walls.
      t.part("box", [x, 1.2, z], [w + 0.8, 2.4, w + 0.8], dim(c, 0.3));
      t.part("box", [x, h + 0.3, z], [w + 1, 1, w + 1], pale(c, 0.45));
      for (let y = 5; y < h - 2; y += 4.6) {
        const lit = roll() > 0.35;
        t.part(
          "box",
          [x, y, z],
          [w + 0.16, 2, w * 0.76],
          lit ? glow : dim(c, 0.55),
          undefined,
          lit ? "Neon" : "Glass",
        );
        t.part(
          "box",
          [x, y, z],
          [w * 0.76, 2, w + 0.16],
          lit ? dim(c, 0.55) : glow,
          undefined,
          lit ? "Glass" : "Neon",
        );
        t.part("box", [x, y - 1.25, z], [w + 0.5, 0.36, w + 0.5], pale(c, 0.3));
      }
    }
    // Roof life: a water tank, a garden, a mast.
    t.part("round", [-10.4, 27, -2], [4, 3.4, 4], "a8733f", undefined, "Wood");
    t.egg([-10.4, 28.8, -2], [4.5, 2, 4.5], "7f5229");
    t.egg([9.4, 22.6, 2.4], [5.6, 2.6, 4.6], "6cc05a");
    t.egg([11, 23.2, 1.4], [3, 2.4, 2.8], "84d46a");
    t.limb([1.6, 30, 1.6], [1.6, 38, 1.6], 0.5, "d5dbe0");
    t.ball([1.6, 38.2, 1.6], 1.2, "ff5a5a", true);
    return t.out;
  },
  gate({ main, second, glow }) {
    const t = sculptor();
    const stone = blend(main, "5a5470", 0.35);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 360;
      const at: V = [cos(a) * 11.4, sin(a) * 11.4, 0];
      t.part("box", at, [4.2, 4.9, 3.6], i % 2 ? stone : pale(stone, 0.16), [
        0,
        0,
        a,
      ]);
      if (i % 2)
        t.part(
          "box",
          [cos(a) * 11.4, sin(a) * 11.4, 0],
          [1.3, 1.3, 4],
          glow,
          [0, 0, a + 45],
          "Neon",
        );
    }
    // The way through turns inwards in rings of light.
    for (const [w, c, d] of [
      [19, second, 0.5],
      [14.4, pale(second, 0.3), 0.8],
      [9.6, glow, 1.1],
      [4.8, "ffffff", 1.4],
    ] as const)
      t.part("roundZ", [0, 0, 0], [w, w, d], c, undefined, "Neon");
    t.both((s) => {
      t.part(
        "box",
        [s * 9.6, -11.4, 0],
        [6.4, 4.4, 6],
        dim(stone, 0.12),
        [0, 0, 0],
      );
      shard(t, [s * 13.4, -10, -1.4], 5.4, 1.5, glow, [-6, -14 * s], true);
    });
    return t.out;
  },
};

/** The thing that flies. */
export const projectiles: Record<string, (c: Colors) => Line[]> = {
  ball({ main, second, glow }) {
    const t = sculptor();
    const m = t.egg([0, 1.45, 0], [2.9, 2.9, 2.9], main);
    for (const a of [0, 90])
      t.egg([0, 1.45, 0], [0.7, 2.96, 2.96], second, [0, a, 0]);
    t.part("round", [0, 1.45, 0], [2.95, 0.34, 2.95], second);
    for (const [az, el] of [
      [-45, 36],
      [45, 36],
      [135, 36],
      [-135, 36],
      [-45, -36],
      [45, -36],
    ])
      t.patch(m, az, el, [0.9, 0.9, 0.2], glow);
    t.patch(m, -24, 52, [0.7, 0.4, 0.1], "ffffff", { roll: 20, lift: 0.05 });
    return t.out;
  },
  egg({ main, second, glow }) {
    const t = sculptor();
    const shell = pale(main, 0.82);
    // Two ellipsoids give the round bottom and the narrow top of an egg.
    const low = t.egg([0, 1.46, 0], [2.86, 2.92, 2.86], shell);
    const m = t.egg([0, 1.72, 0], [2.72, 3.72, 2.72], shell);
    // Painted rings cover the seam between them.
    t.part("round", [0, 1.52, 0], [2.96, 0.5, 2.96], second);
    t.part("round", [0, 1.2, 0], [2.9, 0.12, 2.9], glow);
    t.part("round", [0, 1.84, 0], [2.86, 0.12, 2.86], glow);
    for (let i = 0; i < 10; i++)
      t.patch(low, i * 36, 2, [0.34, 0.34, 0.16], "ffffff", {
        roll: 45,
        lift: 0.1,
      });
    for (let i = 0; i < 5; i++) {
      t.patch(m, i * 72 + 20, 36, [0.72, 0.84, 0.14], main);
      t.patch(m, i * 72 + 56, 60, [0.4, 0.46, 0.12], second);
      t.patch(low, i * 72 + 4, -42, [0.62, 0.56, 0.14], main);
    }
    t.patch(m, -14, 40, [0.3, 0.66, 0.1], "ffffff", { roll: 20, lift: 0.08 });
    return t.out;
  },
  pumpkin({ glow }) {
    const t = sculptor();
    for (let i = 0; i < 8; i++) {
      const a = i * 45 + 22.5;
      t.egg(
        [sin(a) * 0.74, 1.25, -cos(a) * 0.74],
        [1.5, 2.5, 1.7],
        i % 2 ? "f28a22" : "ff9d33",
        [0, -a, 0],
      );
    }
    t.limb([0, 2.2, 0], [0.12, 2.9, 0.1], 0.56, "5a8f3f");
    t.limb([0.1, 2.8, 0.1], [0.55, 3.2, 0.2], 0.36, "6aa34a");
    t.egg([-0.62, 2.62, -0.1], [1.2, 0.2, 0.8], "6fbf4f", [0, 20, 14]);
    // A friendly face, lit from inside.
    t.both((s) =>
      t.part(
        "box",
        [s * 0.52, 1.62, -1.46],
        [0.44, 0.44, 0.3],
        glow,
        [0, 0, 45],
        "Neon",
      ),
    );
    t.part("box", [0, 0.92, -1.52], [1.1, 0.24, 0.28], glow, undefined, "Neon");
    t.both((s) =>
      t.part(
        "box",
        [s * 0.62, 1.04, -1.48],
        [0.24, 0.34, 0.28],
        glow,
        [0, 0, -30 * s],
        "Neon",
      ),
    );
    return t.out;
  },
  crate({ main, second, glow }) {
    const t = sculptor();
    t.part(
      "box",
      [0, 1.4, 0],
      [2.5, 2.5, 2.5],
      "b9824a",
      undefined,
      "WoodPlanks",
    );
    for (const y of [0.26, 2.54])
      t.part("box", [0, y, 0], [2.8, 0.44, 2.8], main);
    for (const x of [-1.2, 1.2])
      for (const z of [-1.2, 1.2])
        t.part("box", [x, 1.4, z], [0.44, 2.5, 0.44], dim(main, 0.15));
    t.part("box", [0, 1.5, -1.34], [0.84, 0.84, 0.2], "ffcf33");
    t.part("box", [0, 1.46, -1.46], [0.26, 0.4, 0.1], glow, undefined, "Neon");
    t.egg([0, 3.1, 0], [1.3, 0.9, 0.5], second);
    return t.out;
  },
  rocket({ main, second, glow }) {
    const t = sculptor();
    const m = t.egg([0, 2.5, 0], [2.1, 5, 2.1], "f7f8fb");
    t.part("round", [0, 0.8, 0], [1.5, 0.6, 1.5], second);
    t.cap(m, 0, 90, 0.72, main, 0.1);
    t.patch(m, 0, 12, [1.05, 1.05, 0.34], main);
    t.patch(m, 0, 12, [0.72, 0.72, 0.34], "8fe3ff", { lift: 0.08 });
    t.patch(m, -8, 18, [0.22, 0.22, 0.2], "ffffff", { lift: 0.22 });
    for (const a of [0, 120, 240])
      t.limb(
        [sin(a + 60) * 0.8, 1.9, -cos(a + 60) * 0.8],
        [sin(a + 60) * 1.7, 0.4, -cos(a + 60) * 1.7],
        [0.34, 1.1],
        main,
      );
    t.ball([0, 0.3, 0], 1.1, glow, true);
    return t.out;
  },
  lantern({ main, second, glow }) {
    const t = sculptor();
    t.ball([0, 1.6, 0], 2.3, glow, true);
    for (const h of [-0.72, 0, 0.72]) {
      const w = 2 * Math.sqrt(1.28 ** 2 - h ** 2);
      t.part("round", [0, 1.6 + h, 0], [w, 0.12, w], main);
    }
    t.part("round", [0, 2.76, 0], [1.5, 0.36, 1.5], main);
    t.part("round", [0, 0.44, 0], [1.4, 0.34, 1.4], main);
    t.limb([0, 2.8, 0], [0, 3.5, 0], 0.2, "3a2f2a");
    t.limb([0, 0.4, 0], [0, -0.7, 0], 0.4, second);
    return t.out;
  },
  lure({ main, second, glow }) {
    const t = sculptor();
    const m = t.egg([0, 2, 0], [2.2, 2.7, 2.2], main);
    t.cap(m, 0, -90, 0.9, "ffffff");
    t.part("round", [0, 1.95, 0], [2.26, 0.22, 2.26], "2b333b");
    t.both((s) => {
      t.patch(m, 34 * s, 24, [0.56, 0.56, 0.24], "ffffff");
      t.patch(m, 34 * s, 24, [0.32, 0.32, 0.24], "14181f", { lift: 0.06 });
      t.limb([s * 0.95, 1.8, 0.2], [s * 1.9, 1.3, 0.6], [0.24, 0.9], second);
    });
    t.limb([0, 3.2, 0], [0, 4, 0], 0.3, "2b333b");
    t.ball([0, 4.2, 0], 0.7, glow, true);
    t.limb([0, 0.7, 0], [0, -0.4, 0], 0.22, "c5ced6");
    t.limb([0, -0.4, 0], [0.7, -0.7, 0], 0.2, "c5ced6");
    t.limb([0.7, -0.7, 0], [0.9, 0, 0], 0.2, "c5ced6");
    return t.out;
  },
  fruit({ main, second }) {
    const t = sculptor();
    const m = t.egg([0, 1.35, 0], [2.8, 2.6, 2.7], main);
    t.egg([-0.5, 1.6, 0], [1.9, 2.3, 2.3], pale(main, 0.08));
    t.limb([0, 2.3, 0], [0.24, 3.2, 0.1], 0.26, "7a5638");
    t.egg([0.86, 3, 0.05], [1.3, 0.22, 0.72], second, [0, 0, 22]);
    t.patch(m, -36, 38, [0.46, 0.8, 0.12], "ffffff", { roll: 30, lift: 0.1 });
    return t.out;
  },
};
