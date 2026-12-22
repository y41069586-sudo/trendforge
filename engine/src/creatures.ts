import { blend, line, scaled, type Line } from "./models.ts";
import type { Form, Tilt } from "./shapes.ts";

export const bodies = [
  "blob",
  "beast",
  "bird",
  "fish",
  "serpent",
  "golem",
  "moth",
  "jelly",
  "crab",
  "drake",
] as const;
export type Body = (typeof bodies)[number];
/** Endings of a creature's name, so the name says what it looks like. */
export const bodyNames: Record<Body, string[]> = {
  blob: ["Puff", "Blobbin", "Mochi"],
  beast: ["Cub", "Paw", "Hound"],
  bird: ["Chick", "Wing", "Owlet"],
  fish: ["Fin", "Guppy", "Ray"],
  serpent: ["Coil", "Wyrm", "Noodle"],
  golem: ["Golem", "Block", "Titan"],
  moth: ["Moth", "Flutter", "Glimmer"],
  jelly: ["Jelly", "Bell", "Drifter"],
  crab: ["Pincer", "Shell", "Clawbert"],
  drake: ["Drake", "Scale", "Ember"],
};

type V = [number, number, number];
/** An upright stretched ball that other parts can sit on. */
type Mass = { at: V; size: V };
const ink = "14181f";
const degrees = (v: number) => (v * 180) / Math.PI;
const sin = (d: number) => Math.sin((d * Math.PI) / 180);
const cos = (d: number) => Math.cos((d * Math.PI) / 180);
const lerp = (a: V, b: V, t: number) =>
  a.map((v, i) => v + (b[i] - v) * t) as V;

/**
 * Modelling tools. Everything that belongs to a surface is placed by angle on
 * it, so faces, spots and spikes follow any body instead of floating near it.
 * `az` turns from the front to the right, `el` goes up, both in degrees.
 */
export function sculptor() {
  const out: Line[] = [];
  const part = (
    form: Form | "box",
    at: number[],
    size: number | number[],
    color: string,
    tilt?: Tilt,
    material?: string,
  ) =>
    void out.push(
      line(
        form,
        at,
        typeof size === "number" ? [size, size, size] : size,
        color,
        material,
        tilt,
      ),
    );
  const egg = (at: V, size: V, color: string, tilt?: Tilt): Mass => {
    part("egg", at, size, color, tilt);
    return { at, size };
  };
  const ball = (at: number[], size: number, color: string, glow = false) =>
    part("ball", at, size, color, undefined, glow ? "Neon" : undefined);
  /** Point and outward direction on a mass. */
  const spot = (m: Mass, az: number, el: number, lift = 0) => {
    const d: V = [sin(az) * cos(el), sin(el), -cos(az) * cos(el)];
    const n = d.map((v, i) => v / m.size[i]);
    const k = Math.hypot(...n);
    const normal = n.map((v) => v / k) as V;
    return {
      at: d.map(
        (v, i) => m.at[i] + (v * m.size[i]) / 2 + normal[i] * lift,
      ) as V,
      normal,
      /** Turns the front of a part outwards. */
      tilt: [
        degrees(Math.asin(normal[1])),
        degrees(Math.atan2(-normal[0], -normal[2])),
        0,
      ] as V,
    };
  };
  /** Lays a flat oval onto a mass. Size is width, height and thickness. */
  const patch = (
    m: Mass,
    az: number,
    el: number,
    size: V,
    color: string,
    more: { roll?: number; lift?: number } = {},
  ): Mass => {
    const s = spot(m, az, el, more.lift);
    return egg(s.at, size, color, [s.tilt[0], s.tilt[1], more.roll ?? 0]);
  };
  /**
   * A large marking with the curve of its mass, such as a belly. `share` is its
   * size compared to the mass, it rises only slightly above the surface.
   */
  const cap = (
    m: Mass,
    az: number,
    el: number,
    share: number,
    color: string,
    lift = 0.07,
  ): Mass => {
    const s = spot(m, az, el);
    const size = m.size.map((v) => v * share) as V;
    const own = spot({ at: [0, 0, 0], size }, az, el);
    return egg(
      s.at.map((v, i) => v - own.at[i] + s.normal[i] * lift) as V,
      size,
      color,
    );
  };
  /** A pointed or rounded limb between two points. */
  const limb = (
    a: V,
    b: V,
    thick: number | [number, number],
    color: string,
  ) => {
    const d = b.map((v, i) => v - a[i]) as V;
    const long = Math.hypot(...d);
    const [w, t] = typeof thick === "number" ? [thick, thick] : thick;
    return egg(lerp(a, b, 0.5), [w, long + Math.min(w, t) * 0.6, t], color, [
      degrees(Math.acos(d[1] / long)),
      degrees(Math.atan2(d[0], d[2])),
      0,
    ]);
  };
  /** A spike standing on a mass. */
  const spike = (
    m: Mass,
    az: number,
    el: number,
    long: number,
    wide: number,
    color: string,
    lean: V = [0, 0, 0],
  ) => {
    const { at, normal } = spot(m, az, el, -wide * 0.3);
    return limb(
      at,
      at.map((v, i) => v + (normal[i] + lean[i]) * long) as V,
      wide,
      color,
    );
  };
  const both = (f: (s: 1 | -1) => void) => {
    f(-1);
    f(1);
  };
  return { out, part, egg, ball, spot, patch, cap, limb, spike, both };
}

/**
 * One creature. `tier` 1 to 4 adds features and size, so rare ones can be told
 * apart from a distance. `roll` decides details within a body plan, so two
 * creatures with the same plan still differ in ears, tail, pattern and face.
 */
export function creature(
  body: Body,
  [main, second, glow]: string[],
  tier: number,
  roll: () => number,
): Line[] {
  const t = sculptor();
  const { egg, ball, patch, cap, limb, spike, both, part, spot } = t;
  const pick = <T>(list: readonly T[]) =>
    list[Math.floor(roll() * list.length)];
  const light = blend(main, "ffffff", 0.62),
    dark = blend(main, "1a1330", 0.38),
    deep = blend(second, "1a1330", 0.3),
    blush = blend(main, "ff6f91", 0.6),
    claw = blend(light, "fff6e0", 0.6);
  const gaze = pick(["bead", "iris", "iris"] as const);

  /** Two eyes that lie in the head, with lids and light points. */
  const eyes = (m: Mass, az: number, el: number, s: number) =>
    both((k) => {
      const a = az * k;
      if (tier === 4) {
        patch(m, a, el, [s * 1.12, s * 1.2, s * 0.6], ink, { lift: -s * 0.1 });
        const g = spot(m, a, el, -s * 0.06);
        ball(g.at, s * 0.66, glow, true);
        patch(m, a, el, [s * 0.2, s * 0.6, s * 0.3], ink, { lift: s * 0.16 });
        patch(m, a, el + 24 * s, [s * 1.35, s * 0.42, s * 0.5], dark, {
          roll: -16 * k,
          lift: s * 0.06,
        });
        return;
      }
      if (gaze === "bead")
        patch(m, a, el, [s * 0.92, s * 1.16, s * 0.6], ink, { lift: -s * 0.1 });
      else {
        patch(m, a, el, [s, s * 1.2, s * 0.6], "ffffff", { lift: -s * 0.12 });
        patch(
          m,
          a * 0.95,
          el,
          [s * 0.74, s * 0.94, s * 0.5],
          blend(blend(second, glow, 0.35), ink, 0.25),
          { lift: -s * 0.02 },
        );
        patch(m, a * 0.95, el, [s * 0.5, s * 0.68, s * 0.4], ink, {
          lift: s * 0.06,
        });
      }
      // Light points stay inside the pupil on heads of any width.
      const step = degrees(s / (m.size[0] / 2));
      ball(
        spot(m, a - step * 0.12, el + step * 0.24, s * 0.1).at,
        s * 0.27,
        "ffffff",
      );
      ball(
        spot(m, a + step * 0.12, el - step * 0.2, s * 0.13).at,
        s * 0.13,
        "ffffff",
      );
      if (tier === 3)
        patch(m, a, el + 26 * s, [s * 1.15, s * 0.36, s * 0.46], dark, {
          roll: -13 * k,
          lift: s * 0.05,
        });
    });
  const cheeks = (m: Mass, az: number, el: number, s: number) =>
    both((k) => patch(m, az * k, el, [s, s * 0.62, 0.1], blush));
  const smile = (m: Mass, el: number, s: number) => {
    if (tier === 4) {
      patch(m, 0, el, [s * 1.5, s * 0.34, 0.16], ink);
      both((k) =>
        patch(m, k * 13 * s, el - 5, [s * 0.2, s * 0.42, 0.16], "ffffff", {
          lift: 0.05,
        }),
      );
      return;
    }
    patch(m, 0, el, [s, s * 0.66, 0.16], "5c1f33");
    patch(m, 0, el - 5 * s, [s * 0.62, s * 0.34, 0.16], "ff7d93", {
      lift: 0.04,
    });
  };
  const pattern = tier < 2 ? "plain" : pick(["spots", "stripes", "saddle"]);
  /** Markings over the back and sides of a mass, never over its face. */
  const mark = (m: Mass, face = 62) => {
    const big = Math.max(...m.size) / 3.2;
    if (pattern === "spots")
      for (let i = 0; i < 9; i++) {
        const s = (0.42 + roll() * 0.5) * big;
        patch(
          m,
          (i % 2 ? 1 : -1) * (face + 12 + roll() * (165 - face)),
          -8 + roll() * 72,
          [s, s * 0.9, 0.1],
          second,
        );
      }
    else if (pattern === "stripes")
      for (const [i, a] of [100, 130, 160].entries())
        both((k) =>
          patch(m, a * k, 30 - i * 4, [0.3 * big, 1.5 * big, 0.1], second, {
            roll: 16 * k,
          }),
        );
    else if (pattern === "saddle") {
      cap(m, 180, 56, 0.86, second);
      cap(m, 180, 58, 0.6, blend(second, glow, 0.5), 0.14);
    }
  };
  /** Feathers or fins that fan out behind the shoulders. */
  const wings = (at: V, k: number, a: string, b: string) =>
    both((s) => {
      for (const [i, turn] of [28, 54, 80].entries()) {
        const long = (2.5 - i * 0.42) * k;
        const tip: V = [
          s * (at[0] + sin(turn) * long),
          at[1] + cos(turn) * long,
          at[2] + 0.35 * k + i * 0.08,
        ];
        limb(
          [s * at[0], at[1], at[2]],
          tip,
          [0.24 * k, 1.12 * k],
          i % 2 ? b : a,
        );
      }
      ball([s * at[0], at[1], at[2]], 0.7 * k, a);
    });

  let head: Mass;
  /** Where horns and a crown go, seen from the middle of the head. */
  let crownAt = 74;
  let back: V = [0.6, 2.4, 1];
  if (body === "blob") {
    head = egg([0, 1.72, 0], [3.7, 3.2, 3.3], main);
    cap(head, 0, -34, 0.8, light);
    mark(head);
    eyes(head, 23, 13, 0.92);
    cheeks(head, 44, 0, 0.62);
    smile(head, 0, 0.5);
    both((s) => {
      egg([s * 0.85, 0.3, -0.7], [1.15, 0.66, 1.5], second);
      limb([s * 1.6, 1.75, -0.35], [s * 2.15, 1.05, -0.75], 0.72, second);
    });
    const hat = pick(["sprout", "ears", "curl"]);
    if (hat === "sprout" && tier < 3) {
      limb([0, 3.2, 0], [0.1, 4, 0.05], 0.2, "4f9a4a");
      egg([0.62, 4.1, 0], [1.2, 0.26, 0.7], "7fd05c", [0, 0, 24]);
      egg([-0.45, 4.15, 0], [1.1, 0.26, 0.66], "66bd4d", [0, 0, -28]);
    } else if (hat === "ears")
      both((s) => {
        limb([s * 0.85, 2.9, 0], [s * 1.35, 4.1, 0.1], [0.85, 0.5], main);
        limb([s * 0.9, 3, -0.2], [s * 1.28, 3.85, -0.1], [0.45, 0.26], second);
      });
    else if (tier < 3)
      for (const [i, [x, y]] of [
        [0, 3.4],
        [0.18, 3.85],
        [0.5, 4.05],
      ].entries())
        ball([x, y, 0], 0.72 - i * 0.16, second);
    egg([0, 1.25, 1.75], [0.95, 0.85, 0.95], second);
    back = [1, 2.1, 1.15];
  } else if (body === "beast") {
    const torso = egg([0, 1.65, 0.95], [2.3, 2.1, 3], main);
    cap(torso, 0, -60, 0.8, light);
    mark(torso, 74);
    both((s) => {
      for (const z of [0, 1.75]) {
        limb([s * 0.72, 1.5, z], [s * 0.78, 0.5, z - 0.05], 0.92, main);
        egg([s * 0.78, 0.3, z - 0.2], [1, 0.62, 1.2], second);
      }
    });
    head = egg([0, 3.25, -0.75], [3.1, 2.7, 2.6], main);
    const muzzle = egg([0, 2.72, -1.86], [1.5, 1.05, 1.05], light);
    patch(muzzle, 0, 34, [0.6, 0.42, 0.36], "2a1f2d", { lift: 0.04 });
    patch(muzzle, 0, -14, [0.56, 0.3, 0.14], "5c1f33");
    if (tier >= 3)
      both((s) => patch(muzzle, 24 * s, -18, [0.18, 0.42, 0.16], "ffffff"));
    eyes(head, 27, 11, 0.82);
    cheeks(head, 50, -9, 0.56);
    const ears = pick(["round", "point", "long"]);
    both((s) => {
      if (ears === "round") {
        egg([s * 1.2, 4.45, -0.55], [1.2, 1.2, 0.6], main, [0, 0, -18 * s]);
        egg([s * 1.2, 4.42, -0.78], [0.74, 0.76, 0.36], second);
      } else if (ears === "point") {
        limb([s * 0.85, 4, -0.5], [s * 1.5, 5.15, -0.45], [1.15, 0.5], main);
        limb(
          [s * 0.92, 4.1, -0.72],
          [s * 1.4, 4.85, -0.66],
          [0.62, 0.28],
          second,
        );
      } else {
        limb([s * 0.62, 4.2, -0.5], [s * 0.95, 6.1, -0.2], [0.85, 0.42], main);
        limb(
          [s * 0.66, 4.4, -0.7],
          [s * 0.93, 5.8, -0.4],
          [0.46, 0.22],
          second,
        );
      }
    });
    if (ears === "point") {
      // A bushy tail with a light tip.
      limb([0, 2, 2.2], [0, 2.9, 3.3], 0.95, main);
      limb([0, 2.7, 3.1], [0, 3.9, 3.35], 1.15, main);
      egg([0, 4.1, 3.3], [0.85, 0.95, 0.85], light);
    } else if (ears === "long") egg([0, 2.1, 2.5], [1.05, 1, 0.95], light);
    else {
      limb([0, 2, 2.2], [0, 2.6, 2.95], 0.5, main);
      ball([0, 2.85, 3], 0.72, second);
    }
    crownAt = 84;
    back = [0.75, 2.45, 0.9];
  } else if (body === "bird") {
    const owl = roll() > 0.55;
    head = egg([0, 2.35, 0], owl ? [3, 3.5, 2.7] : [2.8, 3.5, 2.8], main);
    cap(head, 0, -38, 0.84, light);
    mark(head, 80);
    if (owl) {
      both((s) => cap(head, 24 * s, 27, 0.5, light, 0.05));
      eyes(head, 21, 26, 0.86);
      both((s) =>
        limb([s * 0.75, 3.6, -0.3], [s * 1.35, 4.6, -0.3], [0.7, 0.4], second),
      );
    } else {
      eyes(head, 27, 27, 0.72);
      cheeks(head, 47, 8, 0.52);
      if (tier < 4)
        for (const [i, a] of [-26, 0, 26].entries())
          limb(
            [0, 3.85, 0.1],
            [sin(a) * 0.8, 3.95 + cos(a) * (i === 1 ? 1.15 : 0.85), 0.35],
            [0.42, 0.26],
            i === 1 ? glow : second,
          );
    }
    const y = owl ? 2.55 : 2.6;
    egg([0, y, -1.5], [0.72, 0.46, 1.05], "ffb02e", [-12, 0, 0]);
    egg([0, y - 0.24, -1.4], [0.5, 0.3, 0.7], "e88a17", [14, 0, 0]);
    if (tier < 3)
      both((s) => {
        egg([s * 1.45, 2, 0.15], [0.5, 2, 1.55], second, [18, 0, 14 * s]);
        egg([s * 1.62, 1.75, 0.35], [0.36, 1.35, 1.05], deep, [24, 0, 16 * s]);
      });
    for (const a of [-24, 0, 24])
      limb(
        [0, 1.4, 1.1],
        [sin(a) * 1.3, 1.5, 1.1 + cos(a) * 1.35],
        [0.62, 0.26],
        a ? second : deep,
      );
    both((s) => {
      part("round", [s * 0.6, 0.45, 0], [0.24, 0.7, 0.24], "f09a1e");
      for (const a of [-26, 0, 26])
        limb(
          [s * 0.6, 0.14, 0],
          [s * 0.6 + sin(a) * 0.62, 0.12, -cos(a) * 0.66],
          [0.3, 0.22],
          "ffb02e",
        );
    });
    back = [1.05, 2.5, 0.6];
  } else if (body === "fish") {
    head = egg([0, 2.25, 0], [2.7, 2.9, 3.9], main);
    cap(head, 0, -58, 0.86, light);
    mark(head, 66);
    eyes(head, 40, 14, 0.94);
    both((s) => patch(head, 62 * s, -10, [0.5, 0.36, 0.1], blush));
    // Open lips in front, a two part tail, soft fins all around.
    egg([0, 2, -1.92], [0.95, 0.42, 0.42], second);
    egg([0, 1.72, -1.86], [0.8, 0.36, 0.4], deep);
    limb([0, 2.3, 1.75], [0, 3.75, 3.1], [0.34, 1.15], second);
    limb([0, 2.2, 1.75], [0, 0.95, 3], [0.34, 1.05], second);
    egg([0, 2.3, 2], [0.75, 0.95, 0.9], deep);
    limb([0, 3.4, -0.3], [0, 4.5, 0.9], [0.3, 1.5], second);
    if (tier > 1) limb([0, 3.5, 0.5], [0, 4.1, 1.7], [0.26, 0.9], glow);
    both((s) => {
      limb([s * 1.2, 1.9, -0.2], [s * 2.3, 1.3, 0.7], [1.05, 0.26], second);
      limb([s * 0.6, 1, 0.5], [s * 0.95, 0.35, 1.1], [0.62, 0.22], second);
    });
    back = [1.1, 2.8, 0.6];
  } else if (body === "serpent") {
    // A tapering body that winds along the ground and rises to the head.
    const way: [number, number, number, number][] = [
      [0, 2.75, -0.55, 1.45],
      [0, 2.05, -0.2, 1.6],
      [0.05, 1.25, 0.15, 1.75],
      [0.55, 0.88, 0.95, 1.7],
      [1.15, 0.8, 1.8, 1.55],
      [0.95, 0.72, 2.75, 1.38],
      [0.1, 0.62, 3.25, 1.18],
      [-0.75, 0.52, 3.1, 0.98],
      [-1.3, 0.45, 2.5, 0.78],
    ];
    way.forEach(([x, y, z, s], i) => {
      egg(
        [x, y, z],
        [s, s * 0.96, s * 1.05],
        i % 2 && tier > 1 ? second : main,
      );
      if (i < 3)
        egg([x, y - 0.05, z - s * 0.3], [s * 0.66, s * 0.62, s * 0.62], light);
      if (i > 1 && i < 8)
        limb(
          [x, y + s * 0.3, z],
          [x, y + s * 0.5 + 0.42, z + 0.2],
          [0.22, 0.5],
          tier > 1 ? glow : second,
        );
    });
    limb([-1.4, 0.5, 2.3], [-1.75, 0.95, 1.4], [0.3, 0.95], second);
    head = egg([0, 3.7, -0.75], [2.4, 2, 2.35], main);
    const snout = egg([0, 3.3, -1.75], [1.6, 1, 1.2], light);
    both((s) => patch(snout, 20 * s, 34, [0.16, 0.12, 0.1], "3a2430"));
    patch(snout, 0, -8, [0.95, 0.12, 0.1], "5c1f33", { lift: -0.02 });
    limb([0, 3.02, -2.2], [0, 2.75, -2.85], [0.26, 0.12], "ff5f7a");
    eyes(head, 34, 22, 0.76);
    cheeks(head, 60, -2, 0.46);
    if (tier < 3)
      both((s) =>
        limb(
          [s * 0.85, 4.35, -0.3],
          [s * 1.65, 4.85, 0.5],
          [0.62, 0.26],
          second,
        ),
      );
    back = [0.5, 2.3, 0.35];
  } else if (body === "golem") {
    const rock = blend(main, "7d7a88", 0.18),
      pale = blend(rock, "ffffff", 0.22),
      under = blend(second, "45424f", 0.25);
    const slab = (at: V, size: V, color: string, tilt?: Tilt) =>
      part("box", at, size, color, tilt, "Slate");
    slab([0, 2.25, 0], [3, 2, 2], rock, [0, 4, 0]);
    slab([0, 2.95, 0.05], [3.5, 1.1, 2.3], pale, [0, -3, 2]);
    slab([0, 1.25, 0], [2.1, 0.7, 1.6], under);
    both((s) => {
      slab([s * 0.72, 0.62, 0], [1.05, 1.25, 1.25], under, [0, 4 * s, 0]);
      slab([s * 0.74, 0.2, -0.2], [1.3, 0.42, 1.7], rock, [0, 6 * s, 0]);
      slab([s * 2.25, 2.7, 0], [1.35, 1.35, 1.5], rock, [0, 0, -10 * s]);
      slab([s * 2.45, 1.75, -0.1], [0.95, 1.1, 1], under, [0, 0, -4 * s]);
      slab([s * 2.5, 0.85, -0.2], [1.4, 1.2, 1.5], pale, [6, 8 * s, -3 * s]);
      for (const x of [-0.38, 0, 0.38])
        slab([s * 2.5 + x, 0.75, -0.98], [0.3, 0.72, 0.3], under);
    });
    // Moss on the shoulders and a bright core, both readable from afar.
    egg([-1.95, 3.45, 0.1], [1.5, 0.5, 1.4], "6fbf5a", [0, 0, 8]);
    egg([0.95, 3.55, 0.35], [1.6, 0.44, 1.3], "82cf69", [0, 0, -4]);
    ball([0, 2.3, -0.72], 1.05, glow, true);
    slab([0, 4.25, -0.25], [2.1, 1.5, 1.8], pale, [0, -2, 0]);
    slab([0, 4.72, -0.45], [2.35, 0.42, 1.95], rock, [5, 0, 0]);
    slab([0, 4.18, -1.13], [1.7, 0.62, 0.16], ink);
    both((s) => {
      part(
        "box",
        [s * 0.42, 4.2, -1.22],
        [0.46, 0.4, 0.1],
        glow,
        undefined,
        "Neon",
      );
      slab([s * 0.5, 3.72, -1.15], [0.4, 0.3, 0.2], under);
    });
    if (tier > 1)
      for (const [x, y, z, h, a] of [
        [2.2, 3.7, 0.3, 1.5, -14],
        [1.7, 3.7, 0.6, 1, 10],
        [-2.4, 3.6, 0.5, 1.2, 16],
      ])
        part(
          "box",
          [x, y, z],
          [0.5, h * (0.8 + tier * 0.15), 0.5],
          glow,
          [10, 45, a],
          "Glass",
        );
    head = { at: [0, 4.2, -0.25], size: [2.2, 1.6, 1.9] };
    crownAt = 90;
    back = [1.1, 3.1, 1];
  } else if (body === "moth") {
    head = egg([0, 3, -0.75], [2.1, 1.95, 1.9], main);
    egg([0, 2.35, 0], [1.9, 1.5, 1.4], light);
    for (const [i, z] of [0.75, 1.4, 1.95].entries())
      egg(
        [0, 2 - i * 0.22, z],
        [1.35 - i * 0.22, 1.25 - i * 0.2, 1.1],
        i % 2 ? main : second,
      );
    eyes(head, 28, 6, 0.84);
    cheeks(head, 48, -14, 0.42);
    smile(head, -20, 0.34);
    both((s) => {
      // Four broad wings that face the viewer.
      const upper: Mass = {
        at: [s * 2.35, 3.75, 0.55],
        size: [3.3, 2.5, 0.24],
      };
      egg(upper.at, upper.size, second, [0, -12 * s, 28 * s]);
      egg([s * 2.4, 3.8, 0.42], [2.5, 1.8, 0.24], main, [0, -12 * s, 28 * s]);
      egg([s * 2.75, 4, 0.3], [1.05, 1.05, 0.22], blend(glow, "ffffff", 0.3), [
        0,
        -12 * s,
        28 * s,
      ]);
      egg([s * 2.8, 4, 0.2], [0.5, 0.5, 0.2], ink, [0, -12 * s, 0]);
      egg([s * 1.75, 1.95, 0.7], [2.1, 1.7, 0.22], second, [
        0,
        -10 * s,
        -30 * s,
      ]);
      egg([s * 1.8, 1.92, 0.58], [1.4, 1.1, 0.22], light, [
        0,
        -10 * s,
        -30 * s,
      ]);
      if (tier > 1)
        limb([s * 2, 1.3, 0.8], [s * 2.5, -0.1, 1.1], [0.5, 0.18], glow);
      limb([s * 0.4, 3.85, -0.9], [s * 0.85, 4.75, -1.15], 0.16, dark);
      limb([s * 0.85, 4.7, -1.15], [s * 1.35, 5, -1.3], 0.16, dark);
      ball([s * 1.42, 5.02, -1.32], 0.42, glow, true);
    });
    crownAt = 82;
    back = [0.7, 2.8, 0.3];
  } else if (body === "jelly") {
    head = egg([0, 3.3, 0], [3.7, 2.9, 3.7], main);
    cap(head, 0, 90, 0.72, light);
    mark(head, 70);
    eyes(head, 23, -6, 0.88);
    cheeks(head, 42, -17, 0.58);
    smile(head, -20, 0.42);
    for (let i = 0; i < 10; i++) {
      const a = i * 36 + 18;
      egg(
        [sin(a) * 1.55, 2.28, -cos(a) * 1.55],
        [1.12, 0.74, 0.76],
        i % 2 ? second : light,
        [0, -a, 0],
      );
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 60 + 30;
      const r = 0.95;
      const w = i % 2 ? 0.55 : -0.55;
      const p = (k: number, y: number): V => [
        sin(a + w * 45 * k) * (r + 0.12 * k),
        y,
        -cos(a + w * 45 * k) * (r + 0.12 * k),
      ];
      const c = i % 2 ? second : light;
      limb(p(0, 2.1), p(1, 1.15), 0.46, c);
      limb(p(1, 1.25), p(-0.4, 0.3), 0.36, c);
      ball(p(-0.6, 0.22), 0.34, glow, true);
    }
    back = [1.2, 3, 0.9];
  } else if (body === "crab") {
    head = egg([0, 1.65, 0.15], [4, 2.2, 3.1], main);
    egg([0, 1.2, 0.05], [3.7, 1.3, 2.95], light);
    mark(head, 50);
    both((s) => {
      limb([s * 0.6, 2.3, -0.9], [s * 0.78, 3.35, -1.15], 0.36, main);
      const eye = egg([s * 0.8, 3.6, -1.15], [0.98, 1.08, 0.95], "ffffff");
      patch(eye, 8 * s, 4, [0.6, 0.76, 0.26], tier === 4 ? glow : ink);
      ball(spot(eye, -12, 24, 0.08).at, 0.22, "ffffff");
      cap(eye, 180, 38, 0.97, dark, 0.06);
      // Arms with an open claw, larger on one side.
      const k = s > 0 ? 1.15 : 0.95;
      limb([s * 1.7, 1.5, -0.7], [s * 2.6, 1.55, -1.55], 0.66, second);
      egg([s * 2.75, 1.95, -2], [1.35 * k, 1.5 * k, 1.05 * k], second, [
        -24,
        0,
        -8 * s,
      ]);
      limb(
        [s * 2.45, 2.3, -2.2],
        [s * 2.2, 3.15 * k, -2.75],
        [0.62 * k, 0.5],
        second,
      );
      limb(
        [s * 3.05, 2.3, -2.2],
        [s * 3.05, 2.95 * k, -2.85],
        [0.5 * k, 0.42],
        deep,
      );
      for (const [i, z] of [-0.2, 0.65, 1.45].entries()) {
        limb([s * 1.6, 1.25, z], [s * 2.45, 1.1, z + 0.1 * i], 0.42, second);
        limb(
          [s * 2.4, 1.15, z + 0.1 * i],
          [s * 2.8, 0.15, z + 0.2 * i],
          0.32,
          deep,
        );
      }
    });
    smile(head, 2, 0.6);
    cheeks(head, 34, 8, 0.5);
    if (tier > 1)
      for (const a of [-60, 0, 60]) spike(head, a + 180, 58, 0.6, 0.5, claw);
    crownAt = 88;
    back = [0.9, 2.4, 0.9];
  } else {
    // A sitting dragon child with a round belly and a long tail.
    const torso = egg([0, 1.75, 0.35], [2.6, 2.7, 2.4], main);
    cap(torso, 0, -14, 0.8, light, 0.14);
    for (const e of [16, 0, -16])
      patch(torso, 0, e, [1.05, 0.1, 0.14], blend(light, main, 0.55), {
        lift: 0.12,
      });
    mark(torso, 80);
    const tail: V[] = [
      [0, 0.85, 1.4],
      [0.3, 0.55, 2.4],
      [1.1, 0.45, 3.05],
      [2, 0.55, 3.05],
    ];
    for (let i = 1; i < tail.length; i++)
      limb(tail[i - 1], tail[i], 1.25 - i * 0.26, main);
    limb([1.9, 0.6, 3.05], [2.85, 1.25, 2.85], [0.9, 0.32], glow);
    both((s) => {
      egg([s * 1.05, 0.95, 0], [1.15, 1.5, 1.6], main, [0, 0, 10 * s]);
      egg([s * 1.12, 0.32, -0.75], [0.95, 0.6, 1.35], second);
      limb([s * 1.05, 2.2, -0.45], [s * 1.35, 1.45, -1.05], 0.58, main);
      for (const x of [-0.24, 0, 0.24]) {
        ball([s * 1.12 + x, 0.2, -1.38], 0.24, claw);
        ball([s * 1.35 + x * 0.7, 1.4, -1.32], 0.18, claw);
      }
    });
    head = egg([0, 3.85, -0.35], [2.7, 2.35, 2.35], main);
    const snout = egg([0, 3.4, -1.35], [1.75, 1.15, 1.35], light);
    both((s) => patch(snout, 18 * s, 38, [0.2, 0.14, 0.12], "3a2430"));
    patch(snout, 0, -10, [1.05, 0.13, 0.1], "5c1f33", { lift: -0.02 });
    both((s) => patch(snout, 26 * s, -18, [0.16, 0.36, 0.14], "ffffff"));
    eyes(head, 31, 20, 0.84);
    cheeks(head, 58, -6, 0.46);
    for (const [i, [y, z]] of [
      [4.95, 0.25],
      [4.35, 0.95],
      [3, 1.45],
      [2.1, 1.75],
    ].entries())
      limb(
        [0, y - 0.35, z - 0.15],
        [0, y + 0.4 - i * 0.05, z + 0.35],
        [0.26, 0.66],
        glow,
      );
    if (tier < 3)
      both((s) =>
        limb([s * 0.75, 4.65, 0], [s * 1.25, 5.45, 0.55], 0.46, claw),
      );
    if (tier < 4) wings([0.75, 2.7, 1.2], 0.85, second, deep);
    back = [0.8, 2.7, 1.2];
  }

  const peak = spot(head, 0, crownAt > 84 ? 90 : crownAt);
  if (tier === 2 && body !== "golem")
    // A bright stone on the forehead.
    patch(head, 0, body === "bird" ? 54 : 46, [0.42, 0.58, 0.3], glow);
  if (tier === 3) {
    if (body === "bird" || body === "fish")
      // A glowing comb over the middle of the head.
      for (const [i, e] of [52, 76, 100, 124].entries())
        spike(
          head,
          e > 90 ? 180 : 0,
          e > 90 ? 180 - e : e,
          1.15 - Math.abs(i - 1.4) * 0.22,
          0.42,
          i % 2 ? glow : claw,
          [0, 0.3, 0.4],
        );
    else if (body !== "golem")
      both((s) => {
        const root = spot(head, 38 * s, 58, -0.2).at;
        const bend: V = [root[0] + s * 0.5, root[1] + 0.7, root[2] + 0.3];
        limb(root, bend, 0.6, claw);
        limb(
          bend,
          [bend[0] + s * 0.08, bend[1] + 0.6, bend[2] - 0.2],
          0.42,
          claw,
        );
      });
    if (body !== "drake" && body !== "moth") wings(back, 0.75, second, light);
  }
  if (tier === 4) {
    if (body !== "moth") wings(back, 1.25, second, blend(glow, "ffffff", 0.25));
    // The crown sits slightly back, a crab wears it behind its eyes.
    const [x, y, z] = [
      0,
      head.at[1] + head.size[1] / 2 + 0.1,
      peak.at[2] + (body === "crab" ? 0.5 : 0),
    ];
    const gold = "ffcf33";
    part("round", [x, y, z], [1.7, 0.6, 1.7], gold);
    part("round", [x, y - 0.24, z], [1.86, 0.18, 1.86], "e8a51c");
    part("round", [x, y + 0.27, z], [1.44, 0.1, 1.44], "b3264a");
    for (let i = 0; i < 6; i++) {
      const at = [x + sin(i * 60) * 0.72, y + 0.42, z - cos(i * 60) * 0.72];
      part("box", at, [0.46, 0.46, 0.22], gold, [0, -i * 60, 45]);
    }
    ball([x, y + 0.02, z - 0.84], 0.4, glow, true);
  }
  // The feet touch the ground after scaling.
  return scaled(t.out, [0, 0.8, 0.88, 0.98, 1.12][tier]);
}
