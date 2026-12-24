/**
 * What a player shows off. From legendary on a creature is no longer a small
 * round one with more details, it is a giant with an outline of its own: hard
 * plates, horns, wings, cracks that glow. Front is -z, feet stand on y 0, about
 * ten studs tall before anything scales it.
 */
import type { Body } from "./creatures.ts";
import { blend, line, type Line } from "./models.ts";

type V = [number, number, number];
const N = "Neon",
  S = "SmoothPlastic",
  P = "Plastic";
const deg = (v: number) => (v * 180) / Math.PI;
const lerp = (a: V, b: V, t: number) =>
  a.map((v, i) => v + (b[i] - v) * t) as V;

function forge() {
  const out: Line[] = [];
  const box = (at: V, size: V, color: string, mat = S, tilt?: V) =>
    void out.push(line("box", at, size, color, mat, tilt));
  const egg = (at: V, size: V, color: string, mat = S, tilt?: V) =>
    void out.push(line("egg", at, size, color, mat, tilt));
  /** A block from one point to another, `w` across and `t` deep. */
  const bar = (a: V, b: V, w: number, t: number, color: string, mat = S) => {
    const d = b.map((v, i) => v - a[i]) as V;
    const long = Math.hypot(...d);
    box(lerp(a, b, 0.5), [w, long, t], color, mat, [
      deg(Math.acos(d[1] / long)),
      deg(Math.atan2(d[0], d[2])),
      0,
    ]);
  };
  /** Horn, claw or blade: thick at the root, thin at the tip, may bend. */
  const horn = (
    a: V,
    bend: V,
    b: V,
    w: number,
    color: string,
    tip: string,
    mat = S,
  ) => {
    bar(a, bend, w, w, color);
    bar(bend, b, w * 0.55, w * 0.55, tip, mat);
  };
  const both = (f: (s: 1 | -1) => void) => {
    f(-1);
    f(1);
  };
  /** Glowing eyes under a heavy brow, they make it look dangerous. */
  const glare = (at: V, size: number, glow: string, brow: string) =>
    both((s) => {
      box([s * at[0], at[1], at[2]], [size, size * 0.42, 0.3], glow, N, [
        0,
        0,
        s * 16,
      ]);
      box(
        [s * at[0], at[1] + size * 0.42, at[2] - 0.05],
        [size * 1.4, size * 0.4, 0.55],
        brow,
        S,
        [0, 0, s * 20],
      );
    });
  return { out, box, egg, bar, horn, both, glare };
}

/** At most 74 lines, so that a crown of light still fits around it. */
export function titan(
  body: Body,
  [main, second, glow]: string[],
  roll: () => number,
): Line[] {
  const { out, box, egg, bar, horn, both, glare } = forge();
  const dark = blend(main, "120c22", 0.55),
    light = blend(main, "ffffff", 0.35),
    bone = blend(second, "fff6e0", 0.45),
    ink = "14121f";
  const more = roll() > 0.5;
  if (body === "drake") {
    egg([0, 4.4, 0.4], [4.2, 5, 4.4], main);
    box([0, 4.3, -1.5], [2.8, 3.8, 1], second, P, [-12, 0, 0]);
    for (const y of [3.2, 4.3, 5.4])
      box(
        [0, y, -2.1 + (y - 4) * 0.22],
        [2 - Math.abs(y - 4.3) * 0.5, 0.35, 0.3],
        glow,
        N,
      );
    both((s) => {
      bar([s * 1.7, 3.6, 0.8], [s * 2.3, 1.9, 0.2], 1.7, 2, main);
      bar([s * 2.3, 2, 0.4], [s * 2.2, 0.5, -0.2], 1.1, 1.2, dark);
      box([s * 2.2, 0.4, -0.7], [1.7, 0.8, 2.4], main);
      for (const x of [-0.5, 0.5])
        box([s * 2.2 + x, 0.3, -2.1], [0.4, 0.5, 0.8], bone);
      bar([s * 1.8, 5.3, -1], [s * 2.6, 4, -2.2], 0.9, 0.9, main);
      box([s * 2.6, 3.8, -2.6], [0.9, 0.5, 1.2], bone, S, [-24, 0, 0]);
      // Wings: one arm, three fingers, skin between them with a shining edge.
      const root: V = [s * 1.4, 6.2, 1.4],
        elbow: V = [s * 4.6, 10.2, 1.8];
      bar(root, elbow, 0.8, 0.8, dark);
      for (const [i, [x, y]] of (
        [
          [10.6, 12.4],
          [10.4, 8.2],
          [7.8, 4.8],
        ] as const
      ).entries()) {
        bar(elbow, [s * x, y, 2.4 + i * 0.2], 0.45, 0.45, dark);
        const mid: V = [
          s * (x * 0.55 + 1.6),
          y * 0.55 + 3.4 - i * 0.3,
          2.3 + i * 0.16,
        ];
        bar(
          [s * 3.4, 7.6 - i * 0.9, 1.9 + i * 0.15],
          [mid[0] + s * 2, mid[1] + 0.2, mid[2]],
          0.18,
          3.2 - i * 0.3,
          i % 2 ? main : second,
        );
      }
      horn(elbow, [s * 5, 11.2, 1.6], [s * 5.1, 12, 1.2], 0.5, bone, bone);
    });
    bar([0, 6.2, -0.4], [0, 8.6, -1.6], 1.9, 2, main);
    box([0, 9, -2.2], [2.7, 2, 2.8], main, P);
    box([0, 8.6, -4.1], [1.9, 1.1, 2], light);
    box([0, 7.8, -3.8], [1.6, 0.4, 2], dark, S, [14, 0, 0]);
    box([0, 8.05, -4.3], [1.3, 0.25, 1.4], glow, N);
    glare([0.95, 9.3, -3.66], 0.95, glow, dark);
    both((s) => {
      box([s * 0.6, 8.05, -4.9], [0.28, 0.6, 0.28], "ffffff");
      horn(
        [s * 0.9, 9.8, -1.6],
        [s * 1.7, 11.2, -0.8],
        [s * 1.5, 12.8, -1.6],
        0.75,
        bone,
        glow,
        N,
      );
      horn(
        [s * 1.3, 8.8, -1.4],
        [s * 2.5, 9.2, -0.6],
        [s * 3, 9.9, -0.4],
        0.5,
        bone,
        bone,
      );
    });
    bar([0, 3.4, 2.2], [0.6, 1.6, 4.6], 1.9, 1.8, main);
    bar([0.6, 1.7, 4.4], [2.4, 1, 6.4], 1.2, 1.1, dark);
    horn([2.2, 1.1, 6.2], [3.4, 1.8, 7.2], [3.8, 3.2, 7.4], 1, glow, glow, N);
    for (const [y, z] of [
      [9.6, -0.6],
      [7.6, 0.4],
      [6.2, 2.2],
      [3.6, 3.4],
    ])
      box([0, y, z], [0.35, 1.5, 1.5], glow, N, [45, 0, 0]);
  } else if (body === "golem") {
    box([0, 5.4, 0], [5, 4.2, 3.6], main, P);
    box([0, 7.4, 0.2], [6.4, 1.6, 4.2], second, P);
    box([0, 2.9, 0], [2.8, 1.4, 2.4], dark);
    // The heart burns through the plates.
    box([0, 5.6, -1.85], [1.8, 1.8, 0.5], glow, N, [0, 0, 45]);
    box([0, 5.6, -1.7], [2.8, 2.8, 0.4], dark, S, [0, 0, 45]);
    for (const [x, y, r] of [
      [-1.7, 4.4, 38],
      [1.6, 4.1, -30],
      [1.8, 6.6, 50],
      [-1.9, 6.5, -46],
    ])
      box([x, y, -1.86], [0.24, 1.7, 0.2], glow, N, [0, 0, r]);
    box([0, 9.1, -0.7], [2.6, 2.1, 2.5], main, P);
    box([0, 8.3, -1.9], [2.2, 0.8, 0.8], second);
    glare([0.62, 9.3, -2], 0.9, glow, dark);
    both((s) => {
      box([s * 4.1, 7.5, 0], [2.8, 2.6, 3.4], main, P, [0, 0, s * -10]);
      box([s * 4.2, 8.95, 0], [2.2, 0.5, 2.6], second, P, [0, 0, s * -10]);
      horn(
        [s * 4.4, 8.9, 0],
        [s * 5.2, 10.6, 0.2],
        [s * 5.1, 12, 0.1],
        1,
        glow,
        glow,
        N,
      );
      horn(
        [s * 3.4, 9, 0.9],
        [s * 3.7, 10.1, 1.3],
        [s * 3.6, 11, 1.4],
        0.7,
        glow,
        glow,
        N,
      );
      box([s * 4.9, 5.4, -0.2], [1.2, 1.4, 1.2], glow, N);
      box([s * 5.1, 3.3, -0.6], [2.6, 3.2, 2.8], main, P);
      box([s * 5.1, 4.2, -0.6], [2.9, 0.6, 3.1], second);
      for (const x of [-0.8, 0, 0.8])
        box([s * 5.1 + x, 1.6, -1.2], [0.7, 1, 1.4], dark);
      box([s * 1.6, 1.6, 0], [1.9, 2, 2], main, P);
      box([s * 1.7, 0.5, -0.4], [2.4, 1, 3], second, P);
      box([s * 1.6, 1.7, -1.04], [0.24, 1.3, 0.2], glow, N, [0, 0, s * 24]);
    });
    for (const [x, h] of [
      [0, 2.2],
      [-0.8, 1.5],
      [0.8, 1.5],
    ])
      box([x, 10.1 + h / 2, -0.6], [0.6, h, 0.6], glow, N, [0, 45, -x * 14]);
    box([0, 6.6, 2.2], [3.4, 3.4, 1.2], dark);
    for (const x of [-1, 1])
      box([x, 8.6, 2.4], [0.8, 2.8, 0.8], glow, N, [18, 0, -x * 12]);
  } else if (body === "bird") {
    egg([0, 4.6, 0.2], [3, 4.4, 3.4], main);
    egg([0, 4.4, -0.8], [2.2, 3.6, 2.2], second);
    bar([0, 6, -0.4], [0, 8.4, -1.3], 1.3, 1.4, main);
    egg([0, 9, -1.6], [2, 1.9, 2.3], main);
    horn(
      [0, 8.9, -2.5],
      [0, 8.8, -3.5],
      [0, 8.2, -4.1],
      0.75,
      "ffb02e",
      "e88a17",
    );
    glare([0.62, 9.35, -2.6], 0.7, glow, dark);
    for (const [i, a] of [-0.9, -0.45, 0, 0.45, 0.9].entries()) {
      const h = 2.8 - Math.abs(a) * 1.1;
      horn(
        [a * 0.7, 9.6, -1],
        [a * 1.3, 9.8 + h * 0.6, -0.4],
        [a * 2, 9.8 + h, 0.6],
        0.42,
        i % 2 ? second : main,
        glow,
        N,
      );
    }
    both((s) => {
      const root: V = [s * 1.2, 5.8, 0.4];
      // Five long feathers in a fan, each with a burning tip.
      for (const [i, [x, y]] of (
        [
          [4.4, 12.6],
          [7.6, 11.8],
          [9.4, 9.4],
          [9.4, 6.6],
          [7.6, 4.2],
        ] as const
      ).entries()) {
        const mid = lerp(root, [s * x, y, 1.2 + i * 0.25], 0.66);
        bar(root, mid, 0.3, 2.1 - i * 0.12, i % 2 ? second : main);
        bar(mid, [s * x, y, 1.2 + i * 0.25], 0.26, 1.3, glow, N);
      }
      bar(root, [s * 3.6, 8.4, 0.7], 0.9, 1.7, dark);
      bar([s * 0.8, 3, 0.2], [s * 0.9, 0.8, 0], 0.6, 0.6, "ffb02e");
      for (const a of [-0.5, 0, 0.5])
        bar([s * 0.9, 0.5, 0], [s * 0.9 + a, 0.2, -1.4], 0.36, 0.3, "e88a17");
    });
    for (const [x, y] of [
      [0, 1.6],
      [-1.4, 2.2],
      [1.4, 2.2],
      [-2.8, 3.4],
      [2.8, 3.4],
    ]) {
      bar(
        [x * 0.2, 3.4, 1.4],
        [x * 0.7, y + 0.6, 4],
        0.9,
        0.3,
        x ? second : main,
      );
      bar([x * 0.7, y + 0.6, 4], [x, y, 6.2], 0.7, 0.3, glow, N);
    }
  } else if (body === "beast") {
    egg([0, 4.6, 1.2], [3.8, 3.8, 6], main);
    egg([0, 5, -1], [4.4, 4.6, 3.6], main);
    both((s) => {
      for (const [x, z] of [
        [1.7, -1.6],
        [1.5, 3.2],
      ]) {
        bar(
          [s * x, 4, z],
          [s * (x + 0.2), 1.8, z + (z > 0 ? 0.6 : -0.1)],
          1.4,
          1.7,
          main,
        );
        bar(
          [s * (x + 0.2), 2, z + (z > 0 ? 0.6 : -0.1)],
          [s * (x + 0.2), 0.5, z],
          0.95,
          1.05,
          dark,
        );
        box([s * (x + 0.2), 0.4, z - 0.5], [1.4, 0.8, 1.9], second);
        box([s * (x + 0.2), 0.25, z - 1.6], [1.1, 0.4, 0.5], bone);
      }
      for (const [i, z] of [0.2, 1.5, 2.8].entries())
        box(
          [s * (1.92 - i * 0.12), 5, z],
          [0.25, 1.9 - i * 0.3, 0.3],
          glow,
          N,
          [s * 0, 0, s * 18],
        );
      horn(
        [s * 1, 9.2, -3],
        [s * 2.4, 10.6, -2.6],
        [s * 2.2, 12.2, -3.4],
        0.8,
        bone,
        glow,
        N,
      );
      bar([s * 1.3, 8.6, -2.6], [s * 2.3, 9.4, -2], 1, 0.5, main);
      box([s * 0.7, 6.1, -5.3], [0.32, 0.8, 0.32], "ffffff");
      box([s * 0.45, 5.9, -5.35], [0.24, 0.45, 0.24], "ffffff");
    });
    // A mane of blades around the neck.
    for (let i = 0; i < 9; i++) {
      const a = ((i - 4) / 4) * 2.1;
      const tip: V = [Math.sin(a) * 4.1, 6.9 + Math.cos(a) * 3.5, 0.2];
      bar(
        [Math.sin(a) * 1.6, 6.9 + Math.cos(a) * 1.5, -1.4],
        tip,
        1.1,
        0.5,
        i % 2 ? second : dark,
      );
      if (i % 2 === 0)
        bar(
          lerp([Math.sin(a) * 1.6, 6.9 + Math.cos(a) * 1.5, -1.4], tip, 0.8),
          [tip[0] * 1.2, 6.9 + (tip[1] - 6.9) * 1.2, 0.6],
          0.5,
          0.35,
          glow,
          N,
        );
    }
    box([0, 7.6, -3], [2.9, 2.6, 2.6], main, P);
    box([0, 6.9, -4.7], [1.8, 1.3, 1.8], light);
    box([0, 7.5, -5.5], [0.9, 0.5, 0.4], ink);
    box([0, 5.95, -4.5], [1.5, 0.45, 1.7], dark, S, [12, 0, 0]);
    glare([0.85, 8, -4.35], 0.9, glow, dark);
    bar([0, 5.4, 3.8], [0, 7.4, 6], 0.9, 0.9, main);
    horn([0, 7.2, 5.8], [0, 9.2, 6.2], [0, 10.8, 5.2], 1.3, second, glow, N);
  } else if (body === "serpent") {
    for (let i = 0; i < 10; i++) {
      const a = i * 0.72,
        r = 3.2 - i * 0.05;
      egg(
        [Math.sin(a) * r, 0.95 + i * 0.12, Math.cos(a) * r + 0.6],
        [2.3, 1.9, 2.5],
        i % 2 ? second : main,
      );
    }
    const neck: V[] = [
      [0, 2.6, 1.2],
      [0, 4.6, 0.8],
      [0, 6.6, 0],
      [0, 8.4, -0.9],
    ];
    neck.slice(1).forEach((p, i) => {
      bar(neck[i], p, 2.3 - i * 0.15, 2.1 - i * 0.15, main);
      box(
        [0, (neck[i][1] + p[1]) / 2, (neck[i][2] + p[2]) / 2 - 1.1],
        [1.4, 1.5, 0.3],
        light,
      );
      box(
        [0, (neck[i][1] + p[1]) / 2, (neck[i][2] + p[2]) / 2 - 1.3],
        [0.7, 0.7, 0.2],
        glow,
        N,
        [0, 0, 45],
      );
    });
    both((s) => {
      // The hood opens like a shield.
      bar([s * 0.8, 5.2, 0.4], [s * 3, 8.4, 0.2], 0.4, 2.4, second);
      bar([s * 0.8, 7.6, -0.2], [s * 3, 9.6, 0.2], 0.4, 2, main);
      bar([s * 2.2, 5.9, 0.2], [s * 3.9, 9.4, 0.3], 0.3, 0.4, glow, N);
      egg([s * 2.2, 7.8, -0.35], [1.1, 1.5, 0.4], glow, N, [0, 0, s * -34]);
      horn(
        [s * 0.8, 10, -1.2],
        [s * 1.7, 11.4, -0.2],
        [s * 1.4, 13, 0.2],
        0.7,
        bone,
        glow,
        N,
      );
      box([s * 0.6, 7.7, -3.6], [0.26, 1, 0.26], "ffffff");
    });
    box([0, 9.2, -1.6], [2.6, 1.8, 2.8], main, P);
    box([0, 8.6, -3.2], [1.9, 0.9, 1.2], light);
    box([0, 7.6, -2.6], [1.7, 0.4, 2], dark, S, [16, 0, 0]);
    bar([0, 7.8, -3], [0, 7, -4.8], 0.5, 0.16, "ff5f7a", N);
    glare([0.95, 9.4, -3.02], 0.85, glow, dark);
    for (const y of [3.6, 5.6, 7.6])
      box(
        [0, y + 0.6, 2.2 - (y - 3.6) * 0.42],
        [0.3, 1.3, 1.3],
        glow,
        N,
        [45, 0, 0],
      );
    horn(
      [-2.6, 2, 3],
      [-3.8, 3.4, 3.6],
      [-3.4, 4.8, 3.2],
      0.8,
      second,
      glow,
      N,
    );
  } else if (body === "crab") {
    egg([0, 3, 0.4], [5.4, 2.8, 5], main);
    for (const [z, w] of [
      [-1, 4],
      [0.6, 4.6],
      [2.2, 3.8],
    ]) {
      box([0, 4, z], [w, 1, 1.4], second, P);
      box([0, 4.6, z], [w * 0.5, 0.3, 0.3], glow, N);
    }
    glare([0.9, 3.4, -2.1], 0.9, glow, dark);
    both((s) => {
      box([s * 0.6, 2.2, -2.3], [0.5, 1, 0.5], bone, S, [-20, 0, s * 14]);
      for (const [i, z] of [-0.6, 0.9, 2.3].entries()) {
        bar([s * 2, 3, z], [s * 4.6, 4.4, z + (i - 1) * 0.9], 0.75, 0.75, main);
        bar(
          [s * 4.6, 4.4, z + (i - 1) * 0.9],
          [s * 5.8, 0.1, z + (i - 1) * 1.6],
          0.5,
          0.5,
          dark,
        );
      }
      bar([s * 2, 3.2, -1.4], [s * 4.4, 4.4, -2.6], 1.1, 1.1, main);
      bar([s * 4.4, 4.4, -2.6], [s * 4.2, 4.6, -4], 1.2, 1.2, dark);
      box([s * 4.1, 4.8, -5], [2.4, 2.2, 2.4], main, P);
      horn(
        [s * 4.8, 5.2, -6],
        [s * 5.1, 5.2, -7.6],
        [s * 4, 5, -8.8],
        1.1,
        second,
        bone,
      );
      horn(
        [s * 3.4, 4.6, -6],
        [s * 3, 4.5, -7.2],
        [s * 3.6, 4.5, -8.2],
        0.8,
        second,
        bone,
      );
      box([s * 4.1, 6, -5], [1.4, 0.3, 1.4], glow, N);
    });
    // The tail bends over the back, the sting shines above the head.
    const way: V[] = [
      [0, 3.8, 3],
      [0, 6, 4.8],
      [0, 8.8, 5],
      [0, 11, 3.6],
      [0, 11.8, 1.2],
    ];
    way.slice(1).forEach((p, i) => {
      bar(way[i], p, 1.7 - i * 0.2, 1.7 - i * 0.2, i % 2 ? second : main);
      box(p, [1.9 - i * 0.2, 0.5, 1.9 - i * 0.2], glow, N);
    });
    egg([0, 11.4, -0.2], [1.8, 1.8, 2], dark);
    horn([0, 11, -1], [0, 10, -2.2], [0, 8.4, -2.4], 0.9, glow, glow, N);
  } else if (body === "fish") {
    // It jumps out of a wave of its own, mouth wide open towards the player.
    egg([0, 4.6, 1.2], [5.6, 10, 5], main, S, [-8, 0, 0]);
    egg([0, 4.2, -0.3], [4.2, 8, 3.2], light, S, [-8, 0, 0]);
    for (const y of [2.6, 3.7, 4.8])
      box([0, y, -1.95 + (y - 2.6) * 0.08], [2.6, 0.28, 0.3], glow, N);
    box([0, 10, -1.7], [5, 2.2, 5.6], main, S, [16, 0, 0]);
    box([0, 11.2, -0.9], [3.4, 0.8, 4.6], dark, S, [16, 0, 0]);
    box([0, 8.8, -1.6], [4.4, 0.5, 5], ink, S, [16, 0, 0]);
    box([0, 6.3, -2.2], [4.4, 1.1, 4.8], dark, S, [-14, 0, 0]);
    box([0, 7.1, -2], [3.2, 0.6, 4], glow, N, [-14, 0, 0]);
    box([0, 7.8, -0.2], [3.8, 2.6, 0.8], ink);
    for (const x of [-1.9, -0.95, 0, 0.95, 1.9]) {
      box([x, 8.9, -4.3], [0.6, 1.3, 0.4], "ffffff", S, [0, 0, 45]);
      if (x)
        box([x * 0.95, 6.7, -4.5], [0.5, 1.1, 0.4], "ffffff", S, [0, 0, 45]);
    }
    glare([1.7, 11.1, -4.2], 1.3, glow, dark);
    both((s) => {
      for (const z of [-3, -1.8])
        box([s * 2.1, 8.4, z], [0.35, 1.1, 0.5], "ffffff", S, [45, 0, 0]);
      horn(
        [s * 2.2, 4.8, 0.6],
        [s * 6, 7.4, 0.2],
        [s * 9, 4.4, -0.6],
        1.5,
        second,
        glow,
        N,
      );
      bar([s * 2.2, 4, 1], [s * 6.6, 5.6, 0.8], 0.35, 2.6, second);
      for (const [i, z] of [-0.8, 0.2, 1.2].entries())
        box([s * (2.62 + i * 0.08), 5.8, z], [0.25, 2.2, 0.35], glow, N, [
          12,
          0,
          s * 6,
        ]);
      // The two halves of the tail stand up behind it.
      bar([0, 3.6, 6.4], [s * 4.6, 9.4, 7.6], 0.6, 2.2, second);
      bar([s * 0.6, 4.6, 6.2], [s * 5.2, 10.4, 7.4], 0.35, 0.5, glow, N);
    });
    bar([0, 1.6, 2.6], [0, 4, 6.6], 2, 2, main);
    bar([0, 9.6, 1], [0, 15, 4], 0.6, 3.2, second);
    bar([0, 10.4, -0.6], [0, 15.4, 2.8], 0.35, 0.5, glow, N);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const h = 1.5 + (i % 3) * 0.7;
      egg(
        [Math.sin(a) * 3.6, h / 2, 1 + Math.cos(a) * 3.6],
        [3, h, 3],
        i % 3 ? second : "ffffff",
      );
    }
  } else if (body === "moth") {
    egg([0, 5.6, 0], [2.2, 5, 2.2], main);
    for (const y of [4, 5, 6]) box([0, y, -1], [1.5, 0.3, 0.4], glow, N);
    egg([0, 8.4, -0.4], [2.2, 2, 2], second);
    glare([0.6, 8.6, -1.35], 0.85, glow, dark);
    both((s) => {
      horn(
        [s * 0.5, 9.2, -0.6],
        [s * 1.6, 11, -0.8],
        [s * 3, 12, -0.4],
        0.35,
        dark,
        glow,
        N,
      );
      // Two pairs of wings with an eye on each that stares back.
      bar([s * 0.8, 6.8, 0.3], [s * 6.4, 10.8, 1.2], 0.3, 4.6, main);
      bar([s * 1, 7.9, 0.2], [s * 7.4, 13, 1.2], 0.4, 0.6, glow, N);
      bar([s * 6.8, 12.6, 1.2], [s * 7.8, 8, 1.3], 0.35, 0.6, second);
      bar([s * 0.8, 5.6, 0.4], [s * 5.4, 2.8, 1.4], 0.3, 3.6, dark);
      bar([s * 4.4, 1.6, 1.3], [s * 6.6, 4, 1.4], 0.35, 0.6, glow, N);
      egg([s * 4.4, 9.4, 0.5], [2.4, 2.4, 0.4], second);
      egg([s * 4.4, 9.4, 0.3], [1.5, 1.5, 0.4], glow, N);
      box([s * 4.4, 9.4, 0.1], [0.4, 1.3, 0.3], ink);
      egg([s * 3.6, 3.8, 0.7], [1.5, 1.5, 0.4], glow, N);
      egg([s * 3.6, 3.8, 0.5], [0.8, 0.8, 0.4], ink);
      horn(
        [s * 0.7, 4.6, -0.6],
        [s * 1.8, 3.4, -1.8],
        [s * 1.4, 2, -2.2],
        0.45,
        dark,
        bone,
      );
      horn(
        [s * 0.6, 3.6, -0.2],
        [s * 1.2, 1.8, -0.6],
        [s * 1.1, 0.1, -0.8],
        0.45,
        dark,
        bone,
      );
    });
    for (let i = 0; i < 8; i++)
      egg(
        [Math.sin(i * 0.79) * 1.1, 7.2, Math.cos(i * 0.79) * 1.1],
        [1.1, 1.1, 1.1],
        light,
      );
    horn([0, 3.4, 0.4], [0, 1.8, 1.4], [0, 0.6, 1.2], 0.9, second, glow, N);
  } else if (body === "jelly") {
    egg([0, 8.4, 0], [7.4, 6, 7.4], main);
    egg([0, 9.6, 0], [5.4, 4.4, 5.4], light);
    box([0, 6.6, 0], [5.6, 0.8, 5.6], second, P, [0, 45, 0]);
    glare([1.2, 7.8, -3.45], 1.2, glow, dark);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      horn(
        [Math.sin(a) * 1.9, 10.8, Math.cos(a) * 1.9],
        [Math.sin(a) * 2.5, 12.2, Math.cos(a) * 2.5],
        [Math.sin(a) * 2.2, 13.4, Math.cos(a) * 2.2],
        0.7,
        bone,
        glow,
        N,
      );
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3,
        [x, z] = [Math.sin(a), Math.cos(a)];
      const knee: V = [x * 4, 4 + (i % 2), z * 4];
      bar([x * 2.2, 6.6, z * 2.2], knee, 1, 1, i % 2 ? main : second);
      bar(knee, [x * 2.8, 1.8, z * 2.8], 0.75, 0.75, i % 2 ? main : second);
      bar([x * 2.8, 1.9, z * 2.8], [x * 5, 0.3, z * 5], 0.45, 0.45, glow, N);
      egg([x * 4.4, 4 + (i % 2), z * 4.4], [0.7, 0.7, 0.7], glow, N);
    }
    for (const x of [-1.6, 0, 1.6])
      egg([x, 9.6 - Math.abs(x) * 0.3, -2.9], [0.7, 0.9, 0.4], glow, N);
  } else {
    // A king of slime with a mouth that swallows everything.
    egg([0, 4.4, 0.4], [9, 8.4, 8], main);
    egg([0, 1.2, 0.4], [10.4, 2.6, 9.4], second);
    box([0, 3.6, -3.3], [5.4, 2.6, 0.9], ink, S, [4, 0, 0]);
    box([0, 2.9, -3.5], [3.6, 0.7, 0.7], glow, N);
    for (const x of [-2, -1, 0, 1, 2]) {
      box([x, 4.6, -3.8], [0.7, 0.95, 0.5], "ffffff", S, [0, 0, 45]);
      if (Math.abs(x) < 2)
        box([x + 0.5, 2.5, -3.9], [0.55, 0.75, 0.5], "ffffff", S, [0, 0, 45]);
    }
    glare([1.7, 6.2, -3.05], 1.4, glow, dark);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      box(
        [Math.sin(a) * 2, 8.8, Math.cos(a) * 2 + 0.4],
        [1.9, 1.2, 0.5],
        "ffc83d",
        P,
        [0, deg(a), 0],
      );
      horn(
        [Math.sin(a) * 2.1, 9.2, Math.cos(a) * 2.1 + 0.4],
        [Math.sin(a) * 2.4, 10.4, Math.cos(a) * 2.4 + 0.4],
        [Math.sin(a) * 2.5, 11.2, Math.cos(a) * 2.5 + 0.4],
        0.75,
        "ffc83d",
        glow,
        N,
      );
    }
    both((s) => {
      bar([s * 3.6, 4.6, -0.6], [s * 6.2, 6.4, -1.8], 1.9, 1.9, main);
      egg([s * 6.4, 6.6, -2], [2.8, 2.6, 2.6], second);
      for (const a of [-0.9, 0, 0.9])
        horn(
          [s * 6.6 + a, 7.4, -2.4],
          [s * 6.9 + a * 1.3, 8.6, -2.8],
          [s * 6.8 + a * 1.4, 9.4, -3.4],
          0.5,
          bone,
          bone,
        );
      egg([s * 2.6, 2, -3.2], [1.2, 1.2, 0.8], glow, N);
      egg([s * 3.6, 7, 1], [1.4, 1.4, 1.4], light);
    });
  }
  return out.slice(0, 74);
}
/** The two rarest carry a wheel of light behind them, the last one more. */
export function crown(rarity: number, second: string, glow: string): Line[] {
  const out: Line[] = [];
  if (rarity < 6) return out;
  const r = 5.6;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    out.push(
      line(
        "box",
        [Math.sin(a) * r, 8 + Math.cos(a) * r, 3.2],
        [i % 2 ? 3 : 2.2, i % 2 ? 0.5 : 1.1, 0.4],
        i % 2 ? second : glow,
        N,
        [0, 0, -deg(a)],
      ),
    );
  }
  if (rarity === 7)
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      out.push(
        line(
          "box",
          [Math.sin(a) * 6.4, 2.6 + (i % 3) * 3, Math.cos(a) * 5],
          [0.9, 0.9, 0.9],
          i % 2 ? "ffffff" : glow,
          N,
          [45, i * 40, 35],
        ),
      );
    }
  return out;
}
