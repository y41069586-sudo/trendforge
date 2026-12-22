import { rgb } from "./places.ts";
import { forms, type Form } from "./shapes.ts";

/**
 * Small models as text, one line per part: `form|x,y,z|w,h,d|rrggbb|Material`.
 * The same lines build the statues on the map here and moving things inside the
 * game (library/world/models), so a preview shows what players will see.
 * Front is -z, the ground is y = 0.
 */
export type Line = string;
const n2 = (v: number) => String(Math.round(v * 100) / 100 + 0);
export function line(
  form: Form | "box",
  at: number[],
  size: number[],
  color: string,
  material = "SmoothPlastic",
): Line {
  return [
    form,
    at.map(n2).join(","),
    size.map(n2).join(","),
    color,
    material,
  ].join("|");
}
export const pattern =
  /^(box|round|roundX|roundZ|ball|slope[0-3])\|-?[\d.]+,-?[\d.]+,-?[\d.]+\|[\d.]+,[\d.]+,[\d.]+\|[0-9a-f]{6}\|[A-Za-z]+$/;
export function partsOf(lines: readonly Line[]) {
  return lines.map((text, i) => {
    const [form, at, size, color, material] = text.split("|");
    return {
      name: "P" + i,
      offset: at.split(",").map(Number),
      size: size.split(",").map(Number),
      color: rgb(color),
      material,
      form: forms.find((f) => f === form),
    };
  });
}
export const scaled = (lines: readonly Line[], k: number): Line[] =>
  lines.map((text) => {
    const [form, at, size, ...rest] = text.split("|");
    const by = (v: string) =>
      v
        .split(",")
        .map((x) => n2(Number(x) * k))
        .join(",");
    return [form, by(at), by(size), ...rest].join("|");
  });

/** Collects parts, optionally mirrored to both sides. */
function pen() {
  const out: Line[] = [];
  const add = (
    form: Form | "box",
    at: number[],
    size: number | number[],
    color: string,
    material?: string,
  ) => {
    out.push(
      line(
        form,
        at,
        typeof size === "number" ? [size, size, size] : size,
        color,
        material,
      ),
    );
  };
  const pair: typeof add = (form, [x, y, z], size, color, material) => {
    add(form, [-x, y, z], size, color, material);
    add(form, [x, y, z], size, color, material);
  };
  return { out, add, pair };
}
export const blend = (a: string, b: string, t: number) => {
  const [p, q] = [rgb(a), rgb(b)];
  return p
    .map((v, i) =>
      Math.round((v + (q[i] - v) * t) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
};

// ---------------------------------------------------------------- creatures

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
};
/**
 * One creature. `tier` 1 to 4 adds features and size, so rare ones can be told
 * apart from a distance. `roll` decides details within a body plan.
 */
export function creature(
  body: Body,
  [main, second, glow]: string[],
  tier: number,
  roll: () => number,
): Line[] {
  const { out, add, pair } = pen();
  const light = blend(main, "ffffff", 0.55),
    dark = blend(main, "10141c", 0.45);
  const eyes = (y: number, z: number, x: number, s: number) => {
    if (tier === 4) {
      pair("ball", [x, y, z], s, glow, "Neon");
      pair("ball", [x, y, z - s * 0.28], s * 0.62, "14181f");
    } else {
      pair("ball", [x, y, z], s, "ffffff");
      pair("ball", [x, y, z - s * 0.27], s * 0.64, "14181f");
    }
    pair("ball", [x + s * 0.12, y + s * 0.18, z - s * 0.52], s * 0.2, "ffffff");
  };
  // The highest point carries ears, horns or a crown.
  let top: [number, number, number] = [0, 3, 0];
  const variant = Math.floor(roll() * 3);
  if (body === "blob") {
    add("ball", [0, 1.7, 0], 3.2, main);
    add("ball", [0, 1.45, -0.42], 2.6, light);
    eyes(2.15, -1.32, 0.6, 0.72);
    pair("ball", [1.05, 1.5, -1.2], 0.42, blend(second, "ff8fa8", 0.5));
    pair("ball", [0.8, 0.35, -0.35], 0.95, second);
    pair("ball", [1.6, 1.5, -0.1], 0.8, second);
    if (variant === 1) add("ball", [0, 1.1, 1.6], 1, second);
    top = [0, 3.15, 0];
  } else if (body === "beast") {
    add("ball", [0, 1.7, 0.7], 2.6, main);
    add("ball", [0, 1.75, 1.35], 2.2, main);
    add("ball", [0, 2.75, -0.7], 2.5, main);
    add("ball", [0, 2.3, -1.6], 1.15, light);
    add("ball", [0, 2.55, -2.12], 0.42, "1c2028");
    eyes(3.05, -1.62, 0.58, 0.62);
    pair("round", [0.8, 0.5, -0.1], [0.75, 1, 0.75], second);
    pair("round", [0.8, 0.5, 1.7], [0.75, 1, 0.75], second);
    add("ball", [0, 2.2, 2.5], 0.95, second);
    add("ball", [0, 2.8, 2.95], 0.75, light);
    if (variant !== 1) {
      pair("ball", [0.95, 3.75, -0.5], 0.95, main);
      pair("ball", [0.98, 3.75, -0.74], 0.6, second);
    } else {
      pair("box", [0.75, 4.2, -0.4], [0.55, 1.6, 0.4], main);
      pair("box", [0.75, 4.2, -0.62], [0.3, 1.2, 0.06], second);
    }
    top = [0, 3.95, -0.7];
  } else if (body === "bird") {
    add("ball", [0, 1.75, 0.1], 2.7, main);
    add("ball", [0, 1.5, -0.35], 2.2, light);
    add("ball", [0, 3, -0.35], 1.9, main);
    eyes(3.2, -1.05, 0.48, 0.6);
    add("slope0", [0, 2.85, -1.6], [0.6, 0.5, 0.8], "ffb02e");
    pair("ball", [1.35, 1.9, 0.2], 1.2, second);
    pair("slope2", [1.55, 1.8, 1.2], [0.35, 1.2, 1.6], second);
    add("slope2", [0, 1.7, 1.8], [1.2, 0.5, 1.4], second);
    pair("round", [0.5, 0.3, 0], [0.2, 0.6, 0.2], "ffb02e");
    pair("box", [0.5, 0.08, -0.25], [0.55, 0.16, 0.8], "ffb02e");
    top = [0, 3.9, -0.3];
  } else if (body === "fish") {
    add("ball", [0, 2, 0], 2.9, main);
    add("ball", [0, 1.75, -0.3], 2.45, light);
    add("ball", [0, 2.05, 1.3], 1.7, main);
    eyes(2.4, -1.15, 0.72, 0.7);
    add("box", [0, 1.75, -1.55], [0.7, 0.16, 0.2], dark);
    add("slope0", [0, 2.85, 2.5], [0.3, 1.1, 1.4], second);
    add("slope2", [0, 1.5, 2.5], [0.3, 0.8, 1.2], second);
    add("slope0", [0, 3.55, 0.35], [0.3, 1.1, 1.8], second);
    pair("slope0", [1.55, 1.7, 0.2], [0.8, 0.2, 1.2], second);
    for (const [i, z] of [0.1, 0.8].entries())
      pair("ball", [1.25 - i * 0.25, 2.3, z], 0.5, second);
    top = [0, 3.5, -0.4];
  } else if (body === "serpent") {
    for (let i = 0; i < 6; i++)
      add(
        "ball",
        [
          Math.sin(i * 1.15) * 0.75,
          0.75 + (i < 2 ? (2 - i) * 0.75 : 0),
          i * 0.8,
        ],
        1.75 - i * 0.17,
        i % 2 ? second : main,
      );
    add("ball", [0, 3.3, -0.4], 2.1, main);
    add("ball", [0, 2.95, -1.1], 1.25, light);
    eyes(3.65, -1.1, 0.56, 0.6);
    add("box", [0, 2.7, -1.8], [0.22, 0.08, 0.5], "ff4f6e");
    add("ball", [0, 1.6, 4.6], 0.5, glow, "Neon");
    top = [0, 4.3, -0.4];
  } else if (body === "golem") {
    add("box", [0, 1.9, 0], [2.6, 2.1, 1.7], main, "Slate");
    add(
      "box",
      [0, 3.55, -0.1],
      [1.7, 1.25, 1.5],
      blend(main, "ffffff", 0.18),
      "Slate",
    );
    add("box", [0, 3.55, -0.88], [1.2, 0.5, 0.1], "14181f");
    pair("box", [0.32, 3.58, -0.95], [0.32, 0.3, 0.1], glow, "Neon");
    pair("box", [1.85, 1.75, -0.1], [0.95, 2.1, 1.1], second, "Slate");
    pair("box", [1.85, 0.6, -0.15], [1.15, 0.7, 1.3], main, "Slate");
    pair("box", [0.65, 0.45, 0], [0.85, 0.9, 1], second, "Slate");
    add("ball", [0, 2.1, -0.75], 0.85, glow, "Neon");
    pair("box", [1.1, 3.15, 0.5], [0.7, 0.6, 0.7], light, "Slate");
    top = [0, 4.2, -0.1];
  } else if (body === "moth") {
    for (let i = 0; i < 3; i++)
      add(
        "ball",
        [0, 2 - i * 0.3, i * 0.75],
        1.5 - i * 0.25,
        i % 2 ? light : main,
      );
    add("ball", [0, 2.6, -0.75], 1.7, main);
    eyes(2.75, -1.35, 0.5, 0.68);
    pair("box", [1.75, 3, 0.35], [2.4, 0.16, 1.7], second);
    pair("box", [2.1, 3.12, 0.3], [1.1, 0.12, 0.9], glow, "Neon");
    pair("box", [1.4, 2.3, 1.4], [1.7, 0.16, 1.3], light);
    pair("ball", [2.95, 3, 0.35], 1.3, second);
    pair("round", [0.4, 3.75, -0.8], [0.12, 1, 0.12], dark);
    pair("ball", [0.4, 4.3, -0.8], 0.38, glow, "Neon");
    top = [0, 3.4, -0.75];
  } else if (body === "jelly") {
    add("ball", [0, 3, 0], 3, main);
    add("round", [0, 2.35, 0], [3.1, 0.5, 3.1], light);
    add("ball", [0, 2.7, 0], 2.2, glow, "Neon");
    eyes(2.95, -1.42, 0.6, 0.66);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const h = 1.5 + (i % 2) * 0.5;
      add(
        "round",
        [Math.cos(a) * 0.95, 2.1 - h / 2, Math.sin(a) * 0.95],
        [0.32, h, 0.32],
        i % 2 ? second : light,
      );
    }
    top = [0, 4.4, 0];
  } else {
    add("ball", [0, 1.45, 0], 2.6, main);
    pair("ball", [0.85, 1.35, 0.15], 2, main);
    add("round", [0, 1, 0], [3.4, 0.5, 2.6], light);
    pair("round", [0.55, 2.8, -0.75], [0.22, 0.9, 0.22], main);
    eyes(3.3, -0.85, 0.55, 0.72);
    pair("ball", [2.35, 1.6, -1.2], 1.4, second);
    pair("slope2", [2.15, 2.4, -1.75], [0.45, 0.8, 0.9], second);
    pair("slope0", [2.65, 2.4, -1.65], [0.4, 0.8, 0.9], second);
    for (const z of [-0.4, 0.3, 1])
      pair("box", [1.95, 0.45, z], [1, 0.3, 0.3], second);
    top = [0, 2.75, 0.2];
  }
  if (tier >= 2)
    // Small crest along the back.
    for (let i = 0; i < 3; i++)
      add(
        "ball",
        [top[0], top[1] - i * 0.42, top[2] + 0.55 + i * 0.5],
        0.62 - i * 0.12,
        second,
      );
  if (tier === 3) {
    pair("slope2", [0.62, top[1] + 0.4, top[2]], [0.36, 1.1, 0.55], light);
    pair("ball", [0.62, top[1] + 1, top[2] + 0.2], 0.3, glow, "Neon");
  }
  if (tier === 4) {
    add("round", [0, top[1] + 0.3, top[2]], [1.5, 0.4, 1.5], "ffd23f", "Metal");
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      add(
        "box",
        [Math.cos(a) * 0.6, top[1] + 0.75, top[2] + Math.sin(a) * 0.6],
        [0.28, 0.6, 0.28],
        "ffd23f",
        "Metal",
      );
    }
    add("ball", [0, top[1] + 0.95, top[2]], 0.6, glow, "Neon");
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      add(
        "ball",
        [Math.cos(a) * 3.1, 1.6 + (i % 2) * 0.8, Math.sin(a) * 3.1],
        0.42,
        glow,
        "Neon",
      );
    }
  }
  return scaled(out, [0, 0.82, 0.92, 1.05, 1.2][tier]);
}

// ------------------------------------------------------------------ scenery

type Colors = { main: string; second: string; glow: string };
/** Things that float, stand or drift in a zone. About 12 to 30 studs wide. */
export const scenery: Record<
  string,
  (c: Colors, roll: () => number) => Line[]
> = {
  cloud({ main }) {
    const { out, add } = pen();
    for (const [x, y, z, s] of [
      [0, 0, 0, 11],
      [-7, -1, 1, 8],
      [7, -1, -1, 9],
      [-12, -2, 0, 5],
      [12, -2, 1, 6],
      [2, 2.5, 3, 8],
    ])
      add("ball", [x, y, z], s, blend(main, "ffffff", y > 0 ? 0.9 : 0.75));
    return out;
  },
  island({ main, second, glow }) {
    const { out, add } = pen();
    add("round", [0, 0, 0], [22, 2, 22], main, "Grass");
    add(
      "round",
      [0, -2.5, 0],
      [19, 3.4, 19],
      blend(second, "6b5a48", 0.7),
      "Slate",
    );
    add(
      "round",
      [0, -6, 0],
      [13, 4, 13],
      blend(second, "5a4a3c", 0.75),
      "Slate",
    );
    add(
      "round",
      [1, -9.6, 0],
      [6, 4, 6],
      blend(second, "4a3c30", 0.8),
      "Slate",
    );
    add("round", [-4, 4, 2], [1.4, 7, 1.4], "8a5f3c", "Wood");
    add("ball", [-4, 9, 2], 7, second);
    add("ball", [-1.5, 7.6, 0], 5, blend(second, "ffffff", 0.15));
    add("ball", [5, 1.6, -4], 3, blend(main, "ffffff", 0.2));
    add("box", [5, 2.4, 4], [1.2, 3, 1.2], glow, "Neon");
    add("box", [6.4, 1.8, 4.8], [0.8, 1.8, 0.8], glow, "Neon");
    return out;
  },
  planet({ main, second }, roll) {
    const { out, add } = pen();
    add("ball", [0, 0, 0], 22, main);
    add("round", [0, 0, 0], [22.3, 2.4, 22.3], blend(main, "ffffff", 0.25));
    add("round", [0, 5, 0], [20.2, 1.4, 20.2], second);
    add("round", [0, -5.5, 0], [19.3, 1.2, 19.3], blend(main, "10141c", 0.25));
    if (roll() > 0.35) add("round", [0, 0.6, 0], [40, 0.5, 40], second);
    return out;
  },
  star({ glow }) {
    const { out, add } = pen();
    add("ball", [0, 0, 0], 5, glow, "Neon");
    for (const [w, h, d] of [
      [14, 1, 1],
      [1, 14, 1],
      [1, 1, 14],
    ])
      add("box", [0, 0, 0], [w, h, d], blend(glow, "ffffff", 0.6), "Neon");
    return out;
  },
  rocks({ main, second, glow }) {
    const { out, add } = pen();
    add("ball", [0, 0, 0], 9, blend(main, "4a4a55", 0.4), "Slate");
    add("ball", [4, 2, 1], 6, blend(main, "4a4a55", 0.55), "Slate");
    add("ball", [-4, -1.5, -2], 6.4, blend(second, "4a4a55", 0.5), "Slate");
    add("box", [1, 5.6, 0], [1.6, 4, 1.6], glow, "Neon");
    add("box", [-3, 3.4, 2], [1.2, 3, 1.2], glow, "Neon");
    return out;
  },
  crystals({ main, second, glow }) {
    const { out, add } = pen();
    add("round", [0, -1, 0], [13, 3, 13], blend(main, "2b2f3a", 0.6), "Slate");
    for (const [x, z, h, w, c] of [
      [0, 0, 15, 3.4, glow],
      [4, 1, 9, 2.4, second],
      [-3.6, 2, 10, 2.6, main],
      [-2, -4, 6, 2, second],
      [3, -3.6, 7, 2, glow],
    ] as const) {
      add("box", [x, h / 2, z], [w, h, w], c, c === glow ? "Neon" : "Glass");
      add(
        "slope0",
        [x, h + w * 0.4, z],
        [w, w * 0.8, w],
        blend(c, "ffffff", 0.4),
      );
    }
    return out;
  },
  balloon({ main, second, glow }) {
    const { out, add } = pen();
    add("ball", [0, 9, 0], 13, main);
    add("round", [0, 9, 0], [13.3, 2.2, 13.3], second);
    add("round", [0, 3, 0], [5, 2, 5], blend(main, "10141c", 0.2));
    add("ball", [0, 1, 0], 1.4, glow, "Neon");
    add("box", [0, -3, 0], [4, 3, 4], "8a5f3c", "WoodPlanks");
    for (const [x, z] of [
      [-1.7, -1.7],
      [1.7, -1.7],
      [-1.7, 1.7],
      [1.7, 1.7],
    ])
      add("box", [x, 0.3, z], [0.2, 4, 0.2], "e6dcc4");
    return out;
  },
  lanterns({ main, second, glow }) {
    const { out, add } = pen();
    for (const [i, [x, y, z]] of [
      [0, 0, 0],
      [6, 4, 2],
      [-6, 2, -2],
    ].entries()) {
      add("round", [x, y, z], [3.4, 4, 3.4], glow, "Neon");
      add("round", [x, y + 2.3, z], [4, 0.6, 4], i ? second : main);
      add("round", [x, y - 2.3, z], [3.6, 0.5, 3.6], i ? second : main);
    }
    return out;
  },
  mushrooms({ main, second, glow }) {
    const { out, add } = pen();
    for (const [x, z, h, w] of [
      [0, 0, 12, 13],
      [8, 2, 7, 8],
      [-7, -2, 8, 9],
    ]) {
      add("round", [x, h / 2, z], [w * 0.2, h, w * 0.2], "efe6d2");
      add("round", [x, h, z], [w, 1.4, w], blend(main, "ffffff", 0.35));
      add("round", [x, h + 1.4, z], [w * 0.86, 1.6, w * 0.86], main);
      add("round", [x, h + 2.8, z], [w * 0.55, 1.4, w * 0.55], second);
      add("ball", [x + w * 0.25, h + 2.2, z - w * 0.2], w * 0.14, glow, "Neon");
    }
    return out;
  },
  coral({ main, second, glow }) {
    const { out, add } = pen();
    add("round", [0, 0, 0], [15, 2, 15], blend(second, "cdb98a", 0.6), "Sand");
    for (const [x, z, h, c] of [
      [0, 0, 10, main],
      [3, 2, 7, second],
      [-4, 1, 8, second],
      [-1, -4, 6, main],
      [4.5, -3, 5, glow],
    ] as const) {
      add("round", [x, h / 2, z], [1.3, h, 1.3], c);
      add("ball", [x, h, z], 2.6, blend(c, "ffffff", 0.2));
      add("ball", [x + 1.6, h * 0.62, z], 1.8, c);
    }
    return out;
  },
  kelp({ main, second, glow }) {
    const { out, add } = pen();
    for (const [i, x] of [-5, -1.5, 2, 5.5].entries())
      for (let k = 0; k < 4; k++)
        add(
          "box",
          [x + Math.sin(k * 1.2 + i) * 1.2, k * 5, Math.cos(k + i) * 1.4],
          [1.4, 5.4, 0.5],
          k % 2 ? second : main,
        );
    add("ball", [0, 12, 2], 1.4, glow, "Neon");
    return out;
  },
  reef({ main, second, glow }) {
    const { out, add } = pen();
    add("round", [-8, 7, 0], [6, 16, 6], main, "Slate");
    add("round", [8, 6, 0], [7, 14, 7], main, "Slate");
    add(
      "box",
      [0, 15.5, 0],
      [24, 4.4, 6],
      blend(main, "ffffff", 0.12),
      "Slate",
    );
    add("ball", [-8, 17, 0], 7.4, second);
    add("ball", [8, 17, 0], 6.4, second);
    for (const x of [-4, 0, 4]) add("ball", [x, 12.6, 0], 1.3, glow, "Neon");
    return out;
  },
  iceberg({ main, glow }) {
    const { out, add } = pen();
    add("box", [0, 2, 0], [18, 6, 14], blend(main, "ffffff", 0.7), "Ice");
    add("slope0", [-3, 9, 0], [10, 9, 9], blend(main, "ffffff", 0.85), "Snow");
    add("slope3", [5, 7, 1], [7, 6, 8], blend(main, "ffffff", 0.6), "Ice");
    add("box", [2, 1, -7.2], [4, 3, 0.6], glow, "Neon");
    return out;
  },
  magma({ main, second, glow }) {
    const { out, add } = pen();
    add("round", [0, 0, 0], [16, 4, 16], blend(main, "2b2220", 0.7), "Slate");
    add(
      "round",
      [0, 3.4, 0],
      [11, 3.2, 11],
      blend(main, "2b2220", 0.6),
      "Slate",
    );
    add("round", [0, 5.1, 0], [7.4, 0.5, 7.4], glow, "Neon");
    for (const [x, z] of [
      [-6, 4],
      [6, -3],
      [2, 7],
    ])
      add("box", [x, 1.2, z], [1.6, 3.6, 0.5], glow, "Neon");
    add("ball", [3, 10, 2], 2, second, "Neon");
    add("ball", [-3, 13, -1], 1.4, glow, "Neon");
    return out;
  },
  bones({ main, glow }) {
    const { out, add, pair } = pen();
    const bone = blend(main, "f1e8d2", 0.8);
    add("roundZ", [0, 8, 0], [1.6, 1.6, 22], bone);
    for (const z of [-8, -4, 0, 4, 8]) {
      pair("box", [4, 6.6, z], [6, 0.9, 0.9], bone);
      pair("box", [6.8, 3.6, z], [0.9, 6.4, 0.9], bone);
    }
    add("ball", [0, 8.6, -13], 6, bone);
    pair("ball", [1.5, 9.2, -15.4], 1.5, glow, "Neon");
    return out;
  },
  roots({ main, second, glow }) {
    const { out, add } = pen();
    for (const [i, x] of [-7, -2, 3, 8].entries()) {
      add(
        "round",
        [x, 5, i % 2 ? 2 : -2],
        [2, 14, 2],
        blend(main, "5a3f2a", 0.7),
        "Wood",
      );
      add("ball", [x, -2.4, i % 2 ? 2 : -2], 3, blend(second, "5a3f2a", 0.4));
    }
    add(
      "roundX",
      [0, 9, 0],
      [22, 1.8, 1.8],
      blend(main, "5a3f2a", 0.6),
      "Wood",
    );
    add("ball", [0, 5, 0], 1.8, glow, "Neon");
    return out;
  },
  wreck({ main, second, glow }) {
    const { out, add } = pen();
    add("box", [0, 2, 0], [8, 5, 20], blend(main, "6b4a30", 0.7), "WoodPlanks");
    add(
      "slope0",
      [0, 3, -13],
      [8, 7, 6],
      blend(main, "6b4a30", 0.6),
      "WoodPlanks",
    );
    add("box", [0, 6, 7], [8, 4, 6], blend(main, "7a5638", 0.7), "WoodPlanks");
    add("round", [0, 11, -2], [1, 14, 1], "8a5f3c", "Wood");
    add("box", [0, 13, -2], [10, 6, 0.3], second, "Fabric");
    add("box", [0, 6.4, 3.9], [2, 1.6, 0.3], glow, "Neon");
    return out;
  },
  towers({ main, second, glow }) {
    const { out, add } = pen();
    for (const [x, z, h, w] of [
      [0, 0, 30, 9],
      [9, 3, 21, 7],
      [-9, -2, 24, 8],
    ]) {
      add("box", [x, h / 2, z], [w, h, w], x ? second : main, "Concrete");
      for (let y = 4; y < h - 2; y += 6)
        add("box", [x, y, z], [w + 0.2, 1.4, w + 0.2], glow, "Neon");
    }
    return out;
  },
  gate({ main, second, glow }) {
    const { out, add } = pen();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      add(
        "ball",
        [Math.cos(a) * 11, Math.sin(a) * 11, 0],
        4,
        i % 3 ? main : second,
      );
    }
    add("roundZ", [0, 0, 0], [17, 17, 0.6], glow, "Neon");
    return out;
  },
};

/** The thing that flies. */
export const projectiles: Record<string, (c: Colors) => Line[]> = {
  ball({ main, second, glow }) {
    const { out, add } = pen();
    add("ball", [0, 1.4, 0], 2.8, main);
    add("round", [0, 1.4, 0], [2.86, 0.5, 2.86], second);
    add("ball", [0, 1.7, -1], 1, glow, "Neon");
    return out;
  },
  egg({ main, second }) {
    const { out, add } = pen();
    add("ball", [0, 1.35, 0], 2.7, blend(main, "ffffff", 0.75));
    add("ball", [0, 2.05, 0], 2.1, blend(main, "ffffff", 0.8));
    add("round", [0, 1.35, 0], [2.76, 0.34, 2.76], second);
    for (const [x, y, z] of [
      [0.8, 2.1, -0.75],
      [-0.7, 1.9, -0.9],
      [0.1, 2.7, -0.7],
      [-0.9, 2, 0.6],
    ])
      add("ball", [x, y, z], 0.55, main);
    return out;
  },
  pumpkin() {
    const { out, add } = pen();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      add(
        "ball",
        [Math.cos(a) * 0.62, 1.2, Math.sin(a) * 0.62],
        2.1,
        i % 2 ? "f08a24" : "e0761a",
      );
    }
    add("round", [0, 2.45, 0], [0.5, 0.9, 0.5], "4f8f4a");
    return out;
  },
  crate({ main, glow }) {
    const { out, add } = pen();
    add("box", [0, 1.3, 0], 2.4, "a8733f", "WoodPlanks");
    for (const y of [0.35, 2.25])
      add("box", [0, y, 0], [2.6, 0.4, 2.6], main, "Metal");
    add("box", [0, 1.3, -1.25], [0.8, 0.8, 0.1], glow, "Neon");
    return out;
  },
  rocket({ main, second, glow }) {
    const { out, add, pair } = pen();
    add("round", [0, 2, 0], [1.6, 3, 1.6], "f2f4f6");
    add("ball", [0, 3.6, 0], 1.6, main);
    add("round", [0, 2.4, 0], [1.68, 0.5, 1.68], second);
    pair("slope0", [0.95, 0.9, 0], [0.4, 1.4, 1.4], main);
    add("ball", [0, 0.4, 0], 1.1, glow, "Neon");
    return out;
  },
  lantern({ main, second, glow }) {
    const { out, add } = pen();
    add("round", [0, 1.4, 0], [1.9, 2, 1.9], glow, "Neon");
    add("round", [0, 2.6, 0], [2.3, 0.45, 2.3], main, "Metal");
    add("round", [0, 0.25, 0], [2.3, 0.5, 2.3], main, "Metal");
    add("ball", [0, 3, 0], 0.7, second, "Metal");
    return out;
  },
  lure({ main, second, glow }) {
    const { out, add } = pen();
    add("ball", [0, 1.9, 0], 2.2, second);
    add("ball", [0, 2.15, 0], 2.15, main);
    add("round", [0, 1.9, 0], [2.3, 0.24, 2.3], "2b333b");
    add("round", [0, 3.4, 0], [0.4, 0.9, 0.4], "2b333b");
    add("ball", [0, 3.9, 0], 0.7, glow, "Neon");
    add("round", [0, 0.6, 0], [0.22, 1, 0.22], "c5ced6", "Metal");
    add("box", [0.35, 0.1, 0], [0.8, 0.22, 0.22], "c5ced6", "Metal");
    add("box", [0.68, 0.4, 0], [0.22, 0.6, 0.22], "c5ced6", "Metal");
    return out;
  },
  fruit({ main, second }) {
    const { out, add } = pen();
    add("ball", [0, 1.3, 0], 2.6, main);
    add("ball", [-0.5, 1.9, -0.8], 0.7, blend(main, "ffffff", 0.6));
    add("round", [0, 2.8, 0], [0.25, 0.8, 0.25], "7a5638");
    add("slope1", [0.55, 2.9, 0], [1, 0.3, 0.6], second);
    return out;
  },
};
