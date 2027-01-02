import { sculptor } from "./creatures.ts";
import { blend, type Line } from "./models.ts";

/**
 * Places worth walking to. Each one is a thing people recognise from afar and
 * has corners to look behind. Front is -z, one walks in there. They are built
 * from the colours of the world, so a stone circle on the moon is no copy of
 * the one in a meadow.
 */
type T = ReturnType<typeof sculptor>;
type Look = { main: string; second: string; stone: string; plant: string };
const sin = (d: number) => Math.sin((d * Math.PI) / 180);
const cos = (d: number) => Math.cos((d * Math.PI) / 180);
const dark = (c: string, k = 0.25) => blend(c, "0b0d12", k);
const pale = (c: string, k = 0.3) => blend(c, "ffffff", k);

const builders = {
  // Walls that fell long ago, an arch still stands.
  ruin(t: T, { stone, main, plant }: Look) {
    const wall = (
      x: number,
      z: number,
      w: number,
      h: number,
      d: number,
      n: number,
    ) => {
      for (let i = 0; i < n; i++)
        t.part(
          "box",
          [x, h * ((i + 0.5) / n), z],
          [
            w * (w > d ? 1 - i * 0.13 : 1),
            h / n - 0.12,
            d * (d > w ? 1 - i * 0.13 : 1),
          ],
          i % 2 ? pale(stone, 0.12) : dark(stone, 0.12),
          undefined,
          "Slate",
        );
    };
    wall(-11, 2, 2.2, 9, 15, 4);
    wall(4, 10.5, 15, 7.6, 2.2, 3);
    wall(11, -1, 2.2, 5.4, 9, 2);
    wall(-4.5, 1, 9, 4.6, 1.8, 2);
    for (const s of [-1, 1]) {
      t.part("round", [s * 5, 5, -10.5], [2.6, 10, 2.6], stone);
      t.part("box", [s * 5, 0.6, -10.5], [4, 1.2, 4], dark(stone, 0.2));
      t.part("box", [s * 5, 10.3, -10.5], [3.8, 1, 3.8], pale(stone, 0.2));
      for (let i = 0; i < 2; i++)
        t.part("round", [s * 5, 3 + i * 4, -10.5], [3, 0.5, 3], main);
    }
    t.part("box", [0, 11.8, -10.5], [15, 2, 3], stone, [0, 0, 2], "Slate");
    t.part("box", [0, 11.8, -12.1], [5, 1.4, 0.4], main, [0, 0, 2]);
    for (const [x, z, a, k] of [
      [6, 4, 20, 2.6],
      [-7, -6.5, 50, 2.2],
      [8.5, -7, 75, 1.9],
    ])
      t.part(
        "box",
        [x, k / 2, z],
        [k * 1.5, k, k],
        dark(stone, 0.05),
        [8, a, 6],
        "Slate",
      );
    t.part(
      "roundX",
      [2, 1.2, 3.6],
      [8, 2.4, 2.4],
      pale(stone, 0.1),
      [0, 24, 0],
    );
    for (const [x, y, z, w] of [
      [-11, 9, -2, 4],
      [-11, 8.6, 5, 3.4],
      [1, 7.8, 10.5, 5],
      [8, 7.2, 10.5, 3],
      [11, 5.6, 1, 3],
      [-5, 4.8, 1, 3.6],
    ])
      t.egg([x, y, z], [w, 1.5, 3], plant);
    for (const [x, z] of [
      [-9.4, -5],
      [9.4, 5],
      [-2.4, 9],
    ])
      t.egg([x, 2.4, z], [1.3, 4.8, 1], dark(plant, 0.1));
  },
  // Rocks around a hollow in which something glows.
  cave(t: T, { stone, main, second, plant }: Look) {
    for (const [a, r, w, h] of [
      [44, 12, 9, 11],
      [76, 12.4, 10, 13],
      [108, 12, 10, 14],
      [145, 11.6, 10, 15],
      [180, 11.4, 11, 16],
      [215, 11.6, 10, 15],
      [252, 12, 10, 14],
      [284, 12.4, 10, 13],
      [316, 12, 9, 11],
    ])
      t.egg(
        [sin(a) * r, h * 0.36, -cos(a) * r],
        [w, h, w],
        a % 2 ? dark(stone, 0.1) : stone,
        [0, -a, 0],
      );
    // The roof leaves the front open, so nobody walks into the dark.
    for (const [x, z, w, d] of [
      [0, 5, 22, 13],
      [-5, 0, 13, 11],
      [5.5, 0.5, 13, 11],
    ])
      t.egg([x, 12.6, z], [w, 5, d], dark(stone, 0.18));
    t.egg([-3, 14.4, 5], [10, 2.4, 8], plant);
    t.egg([6, 13.8, 2], [6, 2, 6], dark(plant, 0.1));
    for (const [x, z, h, tilt] of [
      [-5.4, 4.6, 4.2, 12],
      [-4, 5.6, 6, -4],
      [-2.8, 4.8, 3, -16],
      [5.6, 3.4, 3.4, -14],
      [4.6, 4.8, 5.2, 6],
    ]) {
      const c = x < 0 ? main : second;
      t.part("box", [x, h / 2, z], [1.2, h, 1.2], c, [tilt, 40, tilt], "Neon");
      t.part(
        "box",
        [x, h * 0.4, z],
        [1.6, h * 0.8, 1.6],
        pale(c),
        [tilt, 40, tilt],
        "Glass",
      );
    }
    t.part("round", [0, 0.1, 1], [9, 0.2, 9], dark(stone, 0.35));
    for (const s of [-1, 1]) {
      t.limb([s * 5.6, 0, -9.6], [s * 5.2, 5.4, -10], 0.9, "7a4e2d");
      t.part(
        "round",
        [s * 5.2, 5.8, -10],
        [1.3, 1.5, 1.3],
        "ffc46b",
        undefined,
        "Neon",
      );
    }
    t.part("box", [0, 1.4, 6.8], [4.6, 2.8, 2.4], dark(stone, 0.05));
  },
  // Standing stones around a table with a sign nobody can read.
  circle(t: T, { stone, main, second, plant }: Look) {
    for (let i = 0; i < 7; i++) {
      const a = 35 + i * 48.4;
      const [x, z] = [sin(a) * 11.4, -cos(a) * 11.4];
      const h = 8.6 + ((i * 5) % 4) * 1.1;
      t.part(
        "box",
        [x, h / 2, z],
        [4, h, 2.2],
        i % 2 ? stone : pale(stone, 0.12),
        [i % 3 ? 3 : -4, -a, i % 2 ? 3 : -2],
        "Slate",
      );
      t.part(
        "box",
        [sin(a) * 10.1, h * 0.62, -cos(a) * 10.1],
        [1.3, 2.2, 0.3],
        i % 2 ? main : second,
        [0, -a, 45],
        "Neon",
      );
      t.egg([x, 0.4, z], [6, 1.6, 4], plant, [0, -a, 0]);
      if (i % 3 === 0)
        t.egg([x, h, z], [3.6, 1.2, 2.4], dark(plant, 0.1), [0, -a, 0]);
    }
    for (const a of [59, 252])
      t.part(
        "box",
        [sin(a) * 11.4, 11.4, -cos(a) * 11.4],
        [12, 1.8, 2.8],
        dark(stone, 0.12),
        [0, -a, 2],
        "Slate",
      );
    t.part("round", [0, 0.25, 0], [12, 0.5, 12], dark(stone, 0.15));
    t.part("round", [0, 0.55, 0], [9, 0.16, 9], main, undefined, "Neon");
    t.part("round", [0, 0.62, 0], [8, 0.16, 8], pale(stone, 0.1));
    t.part("round", [0, 2, 0], [3.4, 3, 3.4], stone);
    t.part("round", [0, 3.7, 0], [6.4, 0.8, 6.4], pale(stone, 0.2));
    t.part("box", [0, 4.3, 0], [2, 0.5, 2], second, [0, 45, 0], "Neon");
  },
  // A tree so old that a door and windows fit into it.
  tree(t: T, { main, second, plant }: Look) {
    const bark = "7a5233";
    t.part("round", [0, 6, 2], [9, 12, 9], bark, undefined, "Wood");
    t.egg([0, 12, 2], [11, 6, 11], bark);
    for (let i = 0; i < 9; i++) {
      const a = i * 40 + 20;
      const at = (r: number, y: number): [number, number, number] => [
        sin(a) * r,
        y,
        2 - cos(a) * r,
      ];
      if (i !== 8) t.limb(at(4, 3.6), at(9.6, -0.4), 2.2, dark(bark, 0.12));
      t.part(
        "box",
        at(4.4, 7),
        [1, 9, 0.5],
        i % 2 ? pale(bark, 0.12) : dark(bark, 0.15),
        [0, -a, 0],
        "Wood",
      );
    }
    for (const [x, y, z, w, h] of [
      [0, 20, 2, 24, 11],
      [-8, 17, 0, 14, 8],
      [8.4, 17.6, 3, 14, 8],
      [0, 17, 10, 15, 8],
      [2, 24, 1, 14, 8],
    ])
      t.egg(
        [x, y, z],
        [w, h, w * 0.92],
        y > 19 ? pale(plant, 0.12) : dark(plant, 0.06),
      );
    // Door and step.
    t.part("box", [0, 2.8, -2.7], [3.4, 5.6, 0.7], dark(main, 0.1));
    t.part("roundZ", [0, 5.6, -2.7], [3.4, 3.4, 0.7], dark(main, 0.1));
    t.part("box", [0, 2.6, -3.1], [2.4, 4.6, 0.3], pale(main, 0.2));
    t.ball([0.9, 2.6, -3.4], 0.45, "f0c550");
    t.part("round", [0, 0.3, -4.4], [5, 0.6, 4], "a08c76");
    // One window, off the middle. Two would look like eyes.
    t.part("roundZ", [2.1, 9.8, -2.2], [2.4, 2.4, 0.5], dark(bark, 0.35));
    t.part(
      "roundZ",
      [2.1, 9.8, -2.4],
      [1.8, 1.8, 0.5],
      "ffdf8a",
      undefined,
      "Neon",
    );
    for (const s of [-1, 1]) {
      t.limb([s * 6, 13.6, -4], [s * 6, 10.6, -4], 0.16, "4a3a2a");
      t.part(
        "round",
        [s * 6, 9.9, -4],
        [1.3, 1.5, 1.3],
        s < 0 ? main : second,
        undefined,
        "Neon",
      );
    }
    for (const [a, w] of [
      [140, 3.4],
      [215, 2.8],
      [70, 2.6],
    ]) {
      const [x, z] = [sin(a) * 8.4, 2 - cos(a) * 8.4];
      t.part("round", [x, 1, z], [0.9, 2, 0.9], "f1e4cf");
      t.egg([x, 2.4, z], [w, 1.8, w], second);
    }
  },
  // Something flew or sailed here and never left again.
  wreck(t: T, { main, second, plant, stone }: Look) {
    const hull = "8a5f3c";
    t.egg([0, -0.2, 2], [24, 2.2, 20], stone);
    for (let i = 0; i < 6; i++) {
      const x = -9 + i * 3.6;
      const w = 3.7;
      const r = [3.4, 5, 5.8, 5.8, 5, 3.6][i];
      for (const s of [-1, 1])
        for (let k = 0; k < 3; k++) {
          // Two holes in the side are the way in.
          if (s < 0 && k < 2 && (i === 2 || i === 3)) continue;
          t.part(
            "box",
            [x, 1.2 + k * 2.3, 2 + s * (r - 1.6 + k * 0.7)],
            [w, 2.2, 0.8],
            (i + k) % 2 ? hull : dark(hull, 0.12),
            [s * -14, 0, -3],
            "Wood",
          );
        }
      t.limb(
        [x, 0.6, 2 - r + 1],
        [x - 0.3, 8.6, 2 - r - 0.8],
        0.8,
        dark(hull, 0.3),
      );
    }
    t.part(
      "box",
      [-7, 7.6, 2],
      [8, 0.5, 9],
      pale(hull, 0.12),
      [0, 0, -3],
      "WoodPlanks",
    );
    t.part(
      "box",
      [9.8, 7.4, 2],
      [4.6, 0.5, 7],
      pale(hull, 0.12),
      [0, 0, 8],
      "WoodPlanks",
    );
    t.part("round", [1, 11, 2], [1.1, 20, 1.1], dark(hull, 0.2), [0, 0, -9]);
    t.part(
      "roundZ",
      [2.2, 15.6, 2],
      [0.6, 0.6, 12],
      dark(hull, 0.2),
      [0, 0, -9],
    );
    for (let i = 0; i < 3; i++)
      t.part(
        "box",
        [2 - i * 0.25, 13.8 - i * 2.2, -1.4 + i * 2.6],
        [0.25, 6 - i * 1.4, 3],
        i % 2 ? pale(main, 0.55) : main,
        [0, 4, -9],
        "Fabric",
      );
    t.part("box", [3.2, 20.6, 3.4], [0.2, 2, 3], second, [0, 0, -9], "Fabric");
    t.ball([-12.4, 5, 2], 2.6, second);
    t.limb([-9.5, 5, 2], [-14.4, 7, 2], 0.9, dark(hull, 0.2));
    for (const [x, z, a] of [
      [6.6, -7, 15],
      [9, -5.6, 60],
      [-5, 10, 30],
    ]) {
      t.part("box", [x, 1.3, z], [2.6, 2.6, 2.6], pale(hull, 0.2), [0, a, 0]);
      t.part("box", [x, 1.3, z], [2.8, 0.5, 2.8], dark(hull, 0.2), [0, a, 0]);
    }
    t.part("round", [-7, 1.5, -6.6], [2.4, 3, 2.4], hull);
    t.part("round", [-7, 1.5, -6.6], [2.6, 0.5, 2.6], "46525d");
    for (const [x, z, w] of [
      [-10, 8, 5],
      [11, 7, 4.4],
      [-11, -4, 3.4],
    ])
      t.egg([x, 0.9, z], [w, 3, w], plant);
  },
  // Something to look behind, on its own at the edge of a place.
  thicket(t: T, { main, second, plant, stone }: Look) {
    for (const [x, z, w, h] of [
      [-2.6, 0.6, 6, 5.4],
      [2.2, 1.4, 6.6, 6.4],
      [0.2, -1.2, 5, 3.6],
    ])
      t.egg(
        [x, h * 0.36, z],
        [w, h, w * 0.86],
        h > 6 ? plant : dark(plant, 0.1),
      );
    t.egg([4.8, 0.9, -0.8], [3.4, 2.8, 3], stone, [0, 30, 6]);
    t.egg([-4.8, 0.6, -0.6], [2.4, 2, 2.2], dark(stone, 0.1));
    t.part("roundX", [-0.6, 0.8, -3.4], [7, 1.6, 1.6], "7a5233", [0, 14, 0]);
    for (const s of [-1, 1])
      t.part(
        "roundX",
        [s * 3.4 - 0.6, 0.8, -3.4 - s * 0.85],
        [0.2, 1.3, 1.3],
        "d9b98a",
        [0, 14, 0],
      );
    for (const [x, y, z, c] of [
      [-2.6, 3.6, -1.4, main],
      [1.4, 4.2, -0.9, second],
      [3.4, 3.4, -0.7, main],
      [-0.2, 2.2, -3, second],
    ] as const)
      t.ball([x, y, z], 0.7, c);
  },
  boulders(t: T, { main, second, stone }: Look) {
    for (const [x, z, w, h, a] of [
      [-2.6, 1, 6, 6.6, 20],
      [2.8, 0.4, 6.4, 5, 70],
      [0.2, -2.2, 4.4, 3, 45],
      [5.6, -1.6, 2.6, 2, 10],
    ])
      t.egg(
        [x, h * 0.34, z],
        [w, h, w * 0.86],
        a > 40 ? stone : pale(stone, 0.1),
        [0, a, 5],
      );
    for (const [x, z, h, tilt, c] of [
      [-0.2, 1.4, 6.4, 8, main],
      [1.2, 2, 4.4, -16, main],
      [-5, -1, 3, 18, second],
    ] as const) {
      t.part("box", [x, h / 2, z], [1.1, h, 1.1], c, [tilt, 40, tilt], "Neon");
      t.part(
        "box",
        [x, h * 0.42, z],
        [1.5, h * 0.8, 1.5],
        pale(c),
        [tilt, 40, tilt],
        "Glass",
      );
    }
  },
  // Somebody camped here not long ago and will be back.
  camp(t: T, { main, second, plant, stone }: Look) {
    for (const [x, z, a, c] of [
      [-7, 4.5, 28, main],
      [7, 5, -30, second],
    ] as const) {
      const at = (
        u: number,
        y: number,
        v: number,
      ): [number, number, number] => [
        x + cos(a) * u - sin(a) * v,
        y,
        z + sin(a) * u + cos(a) * v,
      ];
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          t.part(
            "box",
            at(s * 2.1, 3.1, (i - 1) * 3),
            [0.35, 7.4, 2.95],
            i % 2 ? pale(c, 0.45) : c,
            [0, -a, s * 34],
            "Fabric",
          );
      t.part("box", at(0, 3, 4.2), [3.4, 5.6, 0.3], dark(c, 0.15), [0, -a, 0]);
      t.part("box", at(0, 0.3, 0), [6, 0.5, 9], dark(c, 0.3), [0, -a, 0]);
      t.limb(at(0, 0, -4.8), at(0, 6.6, -4.8), 0.4, "6b4630");
    }
    for (let i = 0; i < 7; i++)
      t.egg(
        [sin(i * 51) * 2.6, 0.5, -4 - cos(i * 51) * 2.6],
        [1.6, 1.3, 1.6],
        stone,
      );
    for (const [x, z, h, c] of [
      [0, -4, 3.6, "ffb02e"],
      [-0.8, -3.6, 2.4, "ff7a2b"],
      [0.8, -4.4, 2.6, "ffd36a"],
    ] as const)
      t.part("egg", [x, h / 2, z], [1.6, h, 1.6], c, undefined, "Neon");
    for (const [x, z, a] of [
      [-5.4, -5.4, 70],
      [5.4, -5, -68],
    ])
      t.part("roundX", [x, 0.9, z], [6, 1.8, 1.8], "7a5233", [0, a, 0], "Wood");
    // Crates, a table with a map and a flag seen from everywhere.
    for (const [x, y, z, k] of [
      [0.4, 1.5, 10.4, 3],
      [3, 1.2, 11, 2.4],
      [0.8, 4, 10.6, 2],
    ]) {
      t.part("box", [x, y, z], [k, k, k], "c08a52", [0, 12, 0], "Wood");
      t.part("box", [x, y, z], [k + 0.2, 0.4, k + 0.2], "7a5233", [0, 12, 0]);
    }
    t.part("box", [11, 2.6, -3], [3, 0.4, 5], "a8683a", undefined, "Wood");
    t.part("box", [11, 1.2, -3], [0.8, 2.4, 3.6], "7a5233", undefined, "Wood");
    t.part("box", [11, 2.86, -3], [2, 0.1, 3], "f0e4c4", [0, 8, 0]);
    t.limb([-12, 0, -2], [-12, 15, -2], 0.6, "ffffff");
    for (let i = 0; i < 3; i++)
      t.part(
        "box",
        [-10.6 + i * 1.8, 13 - i * 0.2, -2 - (i % 2) * 0.3],
        [1.9, 3 - i * 0.5, 0.25],
        i % 2 ? pale(second) : second,
        [0, i % 2 ? 12 : -12, 0],
        "Fabric",
      );
    t.egg([-11, 1.4, 11], [5, 3.6, 5], plant);
    t.egg([12, 1.2, 10], [4.6, 3, 4.6], dark(plant, 0.1));
  },
};
type Cover = "thicket" | "boulders";
export type Sight = Exclude<keyof typeof builders, Cover>;
export const sights = Object.keys(builders).filter(
  (k) => k !== "thicket" && k !== "boulders",
) as Sight[];
/** The sign of each place and what a hint calls it. */
export const calls: Record<Sight, { sign: string; hint: string }> = {
  ruin: { sign: "Old ruin", hint: "a broken wall" },
  cave: { sign: "Glowing cave", hint: "the rocks" },
  circle: { sign: "Stone circle", hint: "a standing stone" },
  tree: { sign: "Hollow tree", hint: "the old tree" },
  wreck: { sign: "Lost wreck", hint: "the wreck" },
  camp: { sign: "Lonely camp", hint: "a tent" },
};
/** The name of its model, and how hints speak of it. */
export const modelOf = (kind: Sight) => kind[0].toUpperCase() + kind.slice(1);
export const sightNames: Record<string, string> = Object.fromEntries(
  sights.map((k) => [modelOf(k), calls[k].hint]),
);

sightNames.Bushes = "the bushes";
sightNames.Boulders = "the boulders";
/** Something low to look behind. Bushes where bushes grow, rocks elsewhere. */
export function cover(place: string, look: Look) {
  const t = sculptor();
  const bare = ["Space", "Lava", "Desert", "Snow"].includes(place);
  builders[bare ? "boulders" : "thicket"](t, look);
  return { name: bare ? "Boulders" : "Bushes", lines: t.out };
}
/** Which of them a kind of place would have. A tree house on the moon has none. */
const fits: Record<string, Sight[]> = {
  // A sailing ship on the moon is no wreck, it is a mistake.
  Space: ["cave", "circle", "camp", "ruin"],
  Lava: ["cave", "ruin", "circle", "camp"],
  Snow: ["camp", "cave", "wreck", "ruin", "circle"],
  Desert: ["ruin", "camp", "wreck", "circle", "cave"],
  Island: ["wreck", "cave", "ruin", "camp", "tree"],
  City: ["ruin", "camp", "wreck", "circle", "tree"],
};
export const sightsFor = (place: string): Sight[] =>
  fits[place] ?? ["tree", "ruin", "cave", "circle", "camp"];
export function sight(kind: Sight, look: Look): Line[] {
  const t = sculptor();
  builders[kind](t, look);
  return t.out;
}
