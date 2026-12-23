import { sculptor } from "./creatures.ts";
import { blend, partsOf } from "./models.ts";
import { readPart } from "./places.ts";
import type { Mount } from "./shapes.ts";

// Original low-poly landscape models. Outdoor worlds scatter and scale them.
type Tools = ReturnType<typeof sculptor>;
type V = [number, number, number];
const lit = (c: string, k = 0.14) => blend(c, "f4ffd0", k);
const dark = (c: string, k = 0.16) => blend(c, "12304a", k);
const sin = (d: number) => Math.sin((d * Math.PI) / 180);
const cos = (d: number) => Math.cos((d * Math.PI) / 180);

/** Uneven masses of leaves, brighter towards the top and the sun. */
function leaves(t: Tools, [x, y, z]: V, k: number, c: string) {
  t.egg([x, y, z], [6.4 * k, 4.8 * k, 6.2 * k], c);
  t.egg(
    [x - 2 * k, y - 0.9 * k, z - 0.8 * k],
    [4 * k, 3 * k, 3.8 * k],
    dark(c),
  );
  t.egg(
    [x + 2.1 * k, y - 0.5 * k, z + 0.9 * k],
    [4.2 * k, 3.4 * k, 4 * k],
    dark(c, 0.08),
  );
  t.egg(
    [x + 0.4 * k, y + 1.7 * k, z - 0.5 * k],
    [4.4 * k, 3.2 * k, 4.2 * k],
    lit(c),
  );
}
/** Skirts of needles that narrow towards the tip, each tilted a little. */
function needles(t: Tools, c: string, snow?: string) {
  t.part("round", [0, 1.2, 0], [1, 2.6, 1], "6b4630", undefined, "Wood");
  for (const [i, [y, w, h]] of [
    [3, 6.8, 2.4],
    [4.6, 5.7, 2.3],
    [6.1, 4.6, 2.2],
    [7.6, 3.5, 2.2],
    [9.1, 2.3, 2.4],
  ].entries()) {
    const lean: V = [i % 2 ? 4 : -3, i * 40, i % 2 ? -4 : 3];
    t.egg([0, y, 0], [w, h, w], i % 2 ? lit(c, 0.08) : c, lean);
    if (snow && i % 2 === 0)
      t.egg([0, y + h * 0.22, 0], [w * 0.82, h * 0.66, w * 0.82], snow, lean);
  }
  t.egg([0, 10.6, 0], [1, 2.8, 1], snow ?? lit(c, 0.2));
}
const petals = (t: Tools, x: number, z: number, h: number, c: string) => {
  t.egg([x, h, z], [1.2, 0.6, 1.2], c, [-14, 0, 10]);
  t.ball([x - 0.05, h + 0.26, z - 0.06], 0.48, "ffe27a");
};
/** A bundle of blades. */
const tuft = (t: Tools, x: number, z: number, k: number, c: string) => {
  for (const [a, h] of [
    [20, 1.9],
    [140, 1.5],
    [260, 1.7],
  ])
    t.limb(
      [x, -0.1, z],
      [x + sin(a) * 0.6 * k, h * k, z - cos(a) * 0.6 * k],
      0.34 * k,
      c,
    );
};

const sculpted: Record<string, { tags: string[]; build: (t: Tools) => void }> =
  {
    RoundTree: {
      tags: ["forest", "meadow", "park"],
      build(t) {
        t.limb([0, -0.6, 0], [0.2, 4, 0], 1.5, "7d5236");
        t.limb([0.1, 2.8, 0], [0.3, 6.4, 0.1], 1.2, "8a5c3d");
        t.limb([0.1, 3.4, 0], [2, 6, 0.6], 0.6, "7d5236");
        leaves(t, [0.2, 7.8, 0], 1.12, "5cb54f");
      },
    },
    TallTree: {
      tags: ["forest", "park"],
      build(t) {
        t.limb([0, -0.6, 0], [0, 6, 0], 1.2, "7a5a44");
        t.egg([0, 7.2, 0], [4.8, 7.6, 4.8], "49a35a");
        t.egg([0.5, 9.6, -0.3], [3.7, 6, 3.7], lit("49a35a"));
        t.egg([-0.9, 5.4, 0.7], [3.6, 4.4, 3.6], dark("49a35a"));
      },
    },
    BlossomTree: {
      tags: ["meadow", "park", "fantasy"],
      build(t) {
        t.limb([0, -0.6, 0], [-0.5, 3.4, 0], 1.3, "6d4a44");
        t.limb([-0.5, 2.8, 0], [0.6, 6, 0.2], 1, "7a544c");
        t.limb([-0.3, 3.2, 0], [-2.2, 5.6, -0.4], 0.6, "6d4a44");
        leaves(t, [0.3, 7.2, 0], 1.05, "f7a3c6");
        t.egg([-2.6, 6, -0.6], [3, 2.2, 2.8], "ffc2db");
      },
    },
    DeadTree: {
      tags: ["dread"],
      build(t) {
        const bark = "463d38";
        t.limb([0, -0.6, 0], [0.4, 4.6, 0.2], 1.2, bark);
        t.limb([0.3, 4, 0.2], [-0.4, 9.4, 0], 0.85, bark);
        for (const [a, b, w] of [
          [[0.3, 4.2, 0.2], [3.2, 7, -0.6], 0.5],
          [[2.8, 6.6, -0.5], [4.6, 6.8, -1.6], 0.28],
          [[0, 6, 0.1], [-2.8, 8.4, 0.8], 0.45],
          [[-2.4, 8, 0.7], [-3.2, 10.2, 0.2], 0.26],
          [[-0.2, 7.6, 0], [1.2, 10.8, 0.6], 0.36],
        ] as [V, V, number][])
          t.limb(a, b, w, bark);
      },
    },
    BareFir: {
      tags: ["dread"],
      build(t) {
        t.limb([0, -0.6, 0], [0.2, 12, 0], 0.9, "3d3733");
        for (let i = 0; i < 9; i++) {
          const a = i * 137;
          const y = 2.6 + i;
          const r = 3.2 - i * 0.27;
          t.limb([0, y, 0], [sin(a) * r, y - 0.7, -cos(a) * r], 0.3, "3d3733");
          if (i % 2)
            t.egg(
              [sin(a) * r * 0.7, y - 0.7, -cos(a) * r * 0.7],
              [2, 0.5, 1.2],
              "3f4d43",
              [0, -a, 0],
            );
        }
      },
    },
    Gravestone: {
      tags: ["dread"],
      build(t) {
        t.egg([0, -0.2, 1.2], [2.8, 1, 4], "3f3a33");
        t.part(
          "box",
          [0, 1.4, 0],
          [2, 2.9, 0.6],
          "757b7d",
          [-5, 6, 4],
          "Slate",
        );
        t.part(
          "roundZ",
          [-0.18, 2.8, 0.1],
          [2, 2, 0.58],
          "757b7d",
          [-5, 6, 4],
          "Slate",
        );
        t.egg([0.7, 0.5, -0.4], [1.3, 1, 0.7], "4f5f47");
      },
    },
    DryGrass: {
      tags: ["dread", "desert"],
      build(t) {
        tuft(t, 0, 0, 1, "77745a");
        tuft(t, 1.2, 0.7, 0.7, "646350");
      },
    },
    Fir: {
      tags: ["forest", "snow", "mountain"],
      build: (t) => needles(t, "2f8a5c"),
    },
    SnowFir: {
      tags: ["snow"],
      build: (t) => needles(t, "3b7f68", "f4f9ff"),
    },
    Palm: {
      tags: ["beach", "island", "desert"],
      build(t) {
        const trunk: V[] = [
          [0, -0.4, 0],
          [0.3, 3.2, 0],
          [1, 6.4, 0],
          [2.1, 9.4, 0],
        ];
        for (let i = 0; i < 3; i++)
          t.limb(
            trunk[i],
            trunk[i + 1],
            1.25 - i * 0.14,
            i % 2 ? "b08a57" : "9d7748",
          );
        const [x, y, z] = trunk[3];
        for (let i = 0; i < 7; i++) {
          const a = i * 51.4;
          // Fronds rise from the crown and bow down at half their length.
          const mid: V = [x + sin(a) * 2.6, y + 1, z - cos(a) * 2.6];
          const end: V = [x + sin(a) * 5, y - 0.9, z - cos(a) * 5];
          const c = i % 2 ? "4fb24f" : "3f9d49";
          t.limb([x, y, z], mid, [1.3, 0.34], c);
          t.limb(mid, end, [1.05, 0.3], lit(c, 0.1));
        }
        for (const [dx, dz] of [
          [0.6, -0.4],
          [-0.6, -0.2],
          [0, 0.7],
        ])
          t.ball([x + dx, y - 0.6, z + dz], 0.85, "7a5230");
      },
    },
    Cactus: {
      tags: ["desert"],
      build(t) {
        const c = "58a35a";
        t.egg([0, 3.6, 0], [2.3, 8.2, 2.3], c);
        t.limb([0.6, 3, 0], [2.6, 3.4, 0], 1.2, dark(c, 0.1));
        t.egg([2.5, 4.7, 0], [1.3, 3.6, 1.3], c);
        t.limb([-0.6, 4.2, 0], [-2.4, 4.5, 0], 1.1, dark(c, 0.1));
        t.egg([-2.3, 5.6, 0], [1.2, 3, 1.2], c);
        t.egg([0, 7.7, 0], [1.4, 0.7, 1.4], "ff7bb0");
        t.egg([2.5, 6.5, 0], [0.8, 0.5, 0.8], "ffd35a");
      },
    },
    Rocks: {
      tags: ["mountain", "desert", "beach", "forest"],
      build(t) {
        const c = "8f94a0";
        const block = (at: V, size: V, color: string, tilt: V) =>
          t.part("box", at, size, color, tilt, "Slate");
        block([0, 1, 0], [3.6, 3.2, 3.2], c, [12, 28, -9]);
        block([2.2, 0.5, 0.8], [2.4, 2, 2.2], dark(c, 0.14), [-10, 60, 14]);
        block(
          [-1.9, 0.4, -0.9],
          [2.1, 1.7, 1.9],
          blend(c, "ffffff", 0.16),
          [16, -20, 12],
        );
        t.egg([-0.3, 2.5, -0.1], [2.6, 0.9, 2.4], "74b85c", [10, 0, -8]);
      },
    },
    Bush: {
      tags: ["forest", "meadow", "park", "beach"],
      build(t) {
        const c = "4fa64c";
        t.egg([0, 1, 0], [3.4, 2.8, 3.2], c);
        t.egg([1.6, 0.8, 0.5], [2.5, 2, 2.4], dark(c, 0.1));
        t.egg([-1.4, 0.7, -0.4], [2.4, 1.9, 2.3], lit(c));
        t.ball([0.4, 2.1, -0.9], 0.42, "ff7f8f");
        t.ball([-0.9, 1.5, -1.2], 0.36, "ff7f8f");
        t.ball([1.7, 1.4, -0.5], 0.36, "ff7f8f");
      },
    },
    FlowerPatch: {
      tags: ["meadow", "park"],
      build(t) {
        t.egg([0, 0.1, 0], [3.8, 1.3, 3.6], "57a94e");
        petals(t, -0.9, 0.7, 0.85, "ffb52e");
        petals(t, 0.9, 0.5, 0.8, "ff6f9f");
        petals(t, 0, -0.8, 0.9, "ffffff");
        petals(t, 1.3, -0.8, 0.55, "a989ff");
      },
    },
    GrassTuft: {
      tags: ["meadow", "park", "forest"],
      build(t) {
        tuft(t, 0, 0, 1, "6cc257");
        tuft(t, 1.3, 0.8, 0.7, "5bb04b");
      },
    },
    WaterReeds: {
      tags: ["water"],
      build(t) {
        for (const [x, z, h] of [
          [0, 0, 4],
          [0.8, 0.4, 3.2],
          [-0.7, 0.3, 3.5],
        ]) {
          t.limb([x, -0.5, z], [x * 1.5, h, z], 0.2, "5fa556");
          t.egg([x * 1.5, h, z], [0.5, 1.4, 0.5], "8a5a35");
        }
        tuft(t, 0.2, -0.6, 1.1, "6cc257");
      },
    },
    Crystal: {
      tags: ["cave", "space", "fantasy"],
      build(t) {
        t.egg([0, 0, 0], [5, 1.8, 4.6], "4a4666");
        for (const [x, z, h, w, c, rx, rz] of [
          [0, 0, 6, 1.5, "9a83ff", 0, 4],
          [1.2, 0.3, 4.2, 1.1, "6fd6ff", 6, -20],
          [-1.1, -0.3, 3.8, 1, "d08bff", -8, 22],
          [0.3, -1.1, 2.6, 0.8, "6fd6ff", -26, -4],
        ] as const) {
          const up: V = [-sin(rz), cos(rx) * cos(rz), sin(rx) * cos(rz)];
          const on = (k: number): V => [
            x + up[0] * k,
            up[1] * k,
            z + up[2] * k,
          ];
          t.part("box", on(h / 2), [w, h, w], c, [rx, 0, rz], "Glass");
          t.part(
            "box",
            on(h),
            [w * 0.72, w * 0.72, w * 0.72],
            blend(c, "ffffff", 0.4),
            [rx + 35, 0, rz + 45],
            "Neon",
          );
        }
      },
    },
    GiantMushroom: {
      tags: ["fantasy", "forest", "candy"],
      build(t) {
        t.limb([0, -0.6, 0], [0.3, 6, 0], 1.7, "f3e7cf");
        t.egg([0.3, 5.7, 0], [6, 1.3, 6], "fbdccb");
        const m = t.egg([0.3, 6.5, 0], [6.6, 3.4, 6.6], "ea4f63");
        for (const [a, e, s] of [
          [-20, 30, 1.2],
          [50, 46, 0.9],
          [-90, 40, 1],
          [130, 32, 1.2],
          [200, 56, 0.9],
        ])
          t.patch(m, a, e, [s, s, 0.24], "fff4e6");
      },
    },
    LavaRock: {
      tags: ["lava"],
      build(t) {
        const c = "3a3038";
        t.part(
          "round",
          [0, 0.1, 0],
          [6.6, 0.3, 6.6],
          "ff6a2b",
          undefined,
          "Neon",
        );
        t.part("box", [0, 1.5, 0], [4.2, 4, 3.8], c, [14, 30, -10], "Slate");
        t.part(
          "box",
          [2, 0.9, 1.2],
          [2.6, 2.4, 2.4],
          dark(c, 0.3),
          [-12, 60, 16],
          "Slate",
        );
        t.part(
          "box",
          [-0.3, 1.7, -0.1],
          [0.5, 4.2, 4],
          "ff8a3a",
          [14, 50, -18],
          "Neon",
        );
      },
    },
  };
// Built things keep their straight lines.
const rows: Record<string, { mount?: Mount; tags: string[]; parts: string }> = {
  Mesa: {
    tags: ["desert"],
    parts:
      "0 1.5 0 9 3 9 b5663c Sand round; 0 4.5 0 7.4 3 7.4 c47a49 Sand round; 0 7.5 0 6.4 3 6.4 a9582f Sand round; 0 9.4 0 6.8 .8 6.8 cf8a57 Sand round",
  },
  Lollipop: {
    tags: ["candy"],
    parts:
      "0 3 0 .5 6 .5 ffffff SmoothPlastic round; 0 7.4 0 4.2 4.2 .8 ff6fa8 SmoothPlastic roundZ; 0 7.4 0 2.7 2.7 .9 ffe066 SmoothPlastic roundZ; 0 7.4 0 1.2 1.2 1 6fd6ff SmoothPlastic roundZ",
  },
  Antenna: {
    tags: ["space", "city"],
    parts:
      "0 .4 0 3 .8 3 5d6875 Metal round; 0 4 0 .5 7 .5 aab6c0 Metal round; 0 7.4 0 3.6 .5 3.6 cfd8df Metal round; 0 8.2 0 .4 1.4 .4 aab6c0 Metal round; 0 9 0 .7 .7 .7 ff5a3c Neon ball",
  },
  CityBlock: {
    tags: ["city"],
    parts:
      "0 5 0 9 10 9 56657a Concrete; 0 10.2 0 9.4 .5 9.4 39465a Concrete; 0 2.2 4.55 7.6 1.2 .16 ffd98a Neon; 0 4.6 4.55 7.6 1.2 .16 9cc7e0 Glass; 0 7 4.55 7.6 1.2 .16 ffd98a Neon; 0 2.2 -4.55 7.6 1.2 .16 9cc7e0 Glass; 0 4.6 -4.55 7.6 1.2 .16 ffd98a Neon; 0 7 -4.55 7.6 1.2 .16 9cc7e0 Glass",
  },
  Barn: {
    tags: ["farm"],
    parts:
      "0 3 0 9 6 11 a8443a Wood; 0 7.2 2.75 9 2.4 5.5 6d4a3a Wood slope2; 0 7.2 -2.75 9 2.4 5.5 6d4a3a Wood slope0; 0 2.4 5.56 4 4.8 .16 f1e6d4 Wood; 0 2.4 5.66 3.2 .4 .12 a8443a Wood; 0 5.6 5.56 1.6 1.2 .16 f1e6d4 Wood",
  },
  HayBale: {
    tags: ["farm", "meadow"],
    parts:
      "0 1.4 0 3 2.8 2.8 d9b34a Grass roundX; -1 1.4 0 .24 2.92 2.92 a5822f Fabric roundX; 1 1.4 0 .24 2.92 2.92 a5822f Fabric roundX",
  },
  CropRows: {
    tags: ["farm"],
    parts:
      "0 .15 0 9 .3 9 6e4a2e Grass; -3 .9 0 1.2 1.4 8.4 6aa84f Grass roundZ; 0 .9 0 1.2 1.4 8.4 78b85a Grass roundZ; 3 .9 0 1.2 1.4 8.4 6aa84f Grass roundZ",
  },
};
export const nature = [
  ...Object.entries(sculpted).map(([key, row]) => {
    const t = sculptor();
    row.build(t);
    return {
      key,
      mount: "floor" as Mount,
      tags: ["nature", ...row.tags],
      parts: partsOf(t.out) as unknown as ReturnType<typeof readPart>[],
    };
  }),
  ...Object.entries(rows).map(([key, row]) => ({
    key,
    mount: row.mount ?? ("floor" as Mount),
    tags: ["nature", ...row.tags],
    parts: row.parts.split(";").map((line) => readPart(tidy(line))),
  })),
];
// Leading zeros are optional above, `readPart` splits on single spaces.
function tidy(line: string) {
  return line.trim().replace(/\s+/g, " ");
}
/** Models that belong to a kind of landscape. */
export const scenery = (tag: string) =>
  nature.filter((n) => n.tags.includes(tag)).map((n) => n.key);
