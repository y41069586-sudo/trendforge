import { sculptor } from "./creatures.ts";
import { blend, partsOf, type Line } from "./models.ts";
import { sceneOf } from "./opening.ts";
import { centerOf, reach } from "./scene.ts";
import {
  areaCenter,
  blocks,
  facingOf,
  headingOf,
  sample,
  siteProblems,
} from "./site.ts";
import { hull } from "./shapes.ts";
import { isFear, type Feeling } from "./style.ts";
import type { World } from "./world.ts";

/**
 * The shop as a place: a counter with a keeper behind it and the goods lying on
 * top. What the goods are is decided in the game (economy/shop), this only makes
 * room for them. Front is -z like for all models.
 *
 * The order of the first parts is fixed: 0 the board with the name, 1 the lamp,
 * 2 and up one cushion for each thing on sale.
 */
type T = ReturnType<typeof sculptor>;
type V = [number, number, number];
export const firstWare = 2;
const dark = (c: string, k = 0.3) => blend(c, "0b0d12", k);
const pale = (c: string, k = 0.35) => blend(c, "ffffff", k);

type Look = { main: string; second: string };
type Kind = {
  /** Without a colour of its own it takes the main one of the game. */
  board: [V, V, string, string];
  /** Its x is a share of half the width. */
  lamp: [V, V, string, string];
  cushion: { y: number; z: number; colors: string[]; round: boolean };
  build: (t: T, half: number, look: Look) => void;
};
const box = (
  t: T,
  at: V,
  size: V,
  color: string,
  material = "Wood",
  tilt?: V,
) => t.part("box", at, size, color, tilt, material);

/** A row of cloth strips that slopes to the customer and ends in round flaps. */
function awning(t: T, half: number, a: string, b: string) {
  const n = 9;
  const w = (half * 2 + 2.4) / n;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w;
    const c = i % 2 ? b : a;
    box(t, [x, 10.9, -0.6], [w, 0.4, 8.6], c, "SmoothPlastic", [-14, 0, 0]);
    t.egg([x, 9.5, -4.85], [w, 1.4, 0.5], c);
  }
}
/** A round friend with big eyes, half hidden by the counter. */
function friend(t: T, body: string, hat: string) {
  const m = t.egg([0, 4.7, 1.7], [4.4, 5, 3.8], body);
  t.cap(m, 0, -16, 0.72, pale(body, 0.5));
  for (const s of [-1, 1]) {
    const e = t.patch(m, s * 21, 22, [1.25, 1.55, 0.7], "ffffff");
    t.patch(e, s * -8, 0, [0.72, 0.95, 0.4], "14181f");
    t.ball([s * 0.62 + 0.18, 6.05, -0.62], 0.26, "ffffff");
    t.limb([s * 2, 4.6, 1.2], [s * 3.1, 4, -0.9], 0.95, body);
    t.patch(m, s * 38, 4, [0.8, 0.5, 0.3], "ff8fa3");
  }
  t.patch(m, 0, 4, [1.1, 0.42, 0.3], "a8323e");
  // A cap with a stiff peak.
  t.egg([0, 7.1, 1.6], [3.4, 1.7, 3.1], hat);
  t.egg([0, 6.75, 0], [2.5, 0.35, 1.9], dark(hat, 0.15), [-10, 0, 0]);
}
const kinds = {
  // Nothing to see but two eyes. The only warm light falls on the goods.
  dread: {
    board: [[0, 8.9, -2.9], [7.4, 1.5, 0.3], "2c211b", "Wood"],
    lamp: [[0.42, 7.5, -2.2], [0.9, 1.1, 0.9], "ffc46b", "Neon"],
    cushion: {
      y: 3.75,
      z: -2.1,
      colors: ["7a2a2c", "a6843c", "8b8680"],
      round: false,
    },
    build(t, half) {
      const wood = "33261e";
      for (let i = 0; i < 4; i++)
        box(
          t,
          [0, 0.45 + i * 0.86, -3 + (i % 2) * 0.08],
          [half * 2, 0.78, 0.5],
          i % 2 ? wood : dark(wood, 0.2),
          "Wood",
          [0, 0, i % 2 ? 0 : 1],
        );
      box(t, [0, 3.45, -2], [half * 2 + 0.8, 0.35, 3], dark(wood, 0.3));
      for (const s of [-1, 1]) {
        box(t, [s * (half - 0.2), 1.7, -1], [0.5, 3.4, 4], dark(wood, 0.25));
        box(t, [s * half, 4.9, 2.6], [0.8, 9.8, 0.8], wood, "Wood", [0, 0, s]);
        box(t, [s * half, 4.9, -2.9], [0.6, 9.8, 0.6], wood, "Wood", [
          0,
          0,
          s * -2,
        ]);
        // Heavy cloth hangs down at the sides.
        for (let i = 0; i < 3; i++)
          t.egg(
            [s * (half - 0.7 - i * 0.75), 6.6 - i * 0.2, -2.4 + i * 0.1],
            [1.1, 6 - i * 1.2, 0.8],
            i % 2 ? "3a1717" : "2b1012",
          );
        // Candles that have burned for a long time.
        for (const [x, h] of [
          [half - 0.7, 1.3],
          [half - 1.5, 0.8],
        ]) {
          t.part("round", [s * x, 3.6 + h / 2, -1.1], [0.5, h, 0.5], "d9cfb4");
          t.part(
            "egg",
            [s * x, 3.9 + h, -1.1],
            [0.22, 0.5, 0.22],
            "ffb84d",
            undefined,
            "Neon",
          );
        }
      }
      // Darkness fills the booth behind the counter.
      box(t, [0, 5, 2.9], [half * 2, 9.9, 0.4], "0c0a0b", "Fabric");
      box(
        t,
        [0, 9.9, 0],
        [half * 2 + 1.2, 0.5, 6.6],
        "1d1714",
        "Wood",
        [-4, 0, 1],
      );
      t.egg([0, 5.1, 1.5], [3.6, 5.4, 2.2], "121014");
      t.egg([0, 7.2, 1.2], [2.4, 2.8, 2], "0d0b0e");
      for (const s of [-1, 1]) {
        t.part(
          "egg",
          [s * 0.5, 7.3, 0.22],
          [0.42, 0.34, 0.2],
          "e8f0ff",
          undefined,
          "Neon",
        );
        // Long pale fingers rest on the wood.
        for (let i = 0; i < 3; i++)
          t.limb(
            [s * (2.1 + i * 0.34), 3.7, -0.5],
            [s * (2.2 + i * 0.38), 3.72, -1.5 + i * 0.12],
            0.2,
            "a79f92",
          );
      }
      box(t, [half * 0.42, 8.7, -2.2], [0.08, 1.6, 0.08], "1a1817", "Metal");
    },
  },
  play: {
    board: [[0, 13, -2.6], [9, 2.4, 0.5], "", "SmoothPlastic"],
    lamp: [[0, 9.9, -1.6], [1.1, 1.1, 1.1], "fff0b8", "Neon"],
    cushion: {
      y: 4.1,
      z: -2.6,
      colors: ["ff8fb8", "ffd45a", "8fe08a", "8fc8ff", "c9a2ff"],
      round: true,
    },
    build(t, half, look) {
      for (let i = 0; i < 6; i++)
        box(
          t,
          [(i - 2.5) * (half / 3), 1.7, -3.4],
          [half / 3 - 0.06, 3.4, 0.6],
          i % 2 ? "e6b06a" : "f0c283",
        );
      box(t, [0, 3.62, -2.5], [half * 2 + 0.8, 0.5, 3], "a8683a");
      box(t, [0, 0.3, 0], [half * 2 + 1, 0.6, 7.4], "c98d52");
      box(t, [0, 5.5, 3.3], [half * 2, 10.4, 0.5], pale(look.second, 0.55));
      for (const s of [-1, 1])
        for (const z of [-3.6, 3.3])
          t.part("round", [s * half, 5.5, z], [0.8, 10.8, 0.8], "ffffff");
      awning(t, half, look.main, "fffaf0");
      t.part("round", [0, 12, -2.3], [0.5, 2.4, 0.5], "a8683a");
      // Shelves at the back with boxes and jars.
      for (const [i, y] of [5, 7.4].entries()) {
        box(t, [0, y, 2.6], [half * 2 - 0.6, 0.25, 1.4], "a8683a");
        for (let k = 0; k < 6; k++) {
          const x = (k - 2.5) * (half / 3.2);
          if (Math.abs(x) < 2.6) continue;
          const c = [look.main, look.second, "ffd45a", "ff8fb8"][(k + i) % 4];
          if ((k + i) % 2)
            box(t, [x, y + 0.72, 2.6], [1.2, 1.2, 1.1], c, "SmoothPlastic");
          else t.part("round", [x, y + 0.72, 2.6], [1, 1.2, 1], c);
        }
      }
      friend(t, look.second, look.main);
    },
  },
  old: {
    board: [[0, 11.5, -2.4], [8, 2, 0.4], "6b4630", "Wood"],
    lamp: [[0.72, 7.6, -2.6], [0.9, 1.2, 0.9], "ffcf7a", "Neon"],
    cushion: {
      y: 4.05,
      z: -2.4,
      colors: ["8f2f33", "35557a", "56703a"],
      round: false,
    },
    build(t, half, look) {
      const wood = "7a5233";
      for (let i = 0; i < 3; i++)
        box(
          t,
          [0, 0.75 + i * 1.02, -3.2],
          [half * 2, 0.96, 0.5],
          i % 2 ? wood : blend(wood, "ffffff", 0.1),
        );
      box(t, [0, 3.6, -2.3], [half * 2 + 0.8, 0.45, 3.2], dark(wood, 0.3));
      box(t, [0, 5, 3], [half * 2, 9.6, 0.4], blend(wood, "ffffff", 0.2));
      for (const s of [-1, 1]) {
        for (const z of [-3.4, 3])
          box(t, [s * half, 5, z], [0.9, 10, 0.9], dark(wood, 0.2));
        // Cart wheels and barrels at the sides.
        t.part(
          "roundX",
          [s * (half + 0.7), 1.7, 0.6],
          [0.4, 3.4, 3.4],
          "4a3322",
        );
        t.part("roundX", [s * (half + 0.9), 1.7, 0.6], [0.3, 1, 1], "9a7a4a");
      }
      // Steep shingles.
      for (const z of [-1, 1])
        for (let i = 0; i < 4; i++)
          box(
            t,
            [0, 12.1 - i * 0.86, z * (0.7 + i * 1.12)],
            [half * 2 + 2, 0.4, 1.7],
            i % 2 ? "8a4a35" : "9c5840",
            "Slate",
            [z * 37, 0, 0],
          );
      box(t, [half * 0.72, 9.2, -2.6], [0.14, 2.4, 0.14], "2b2622", "Metal");
      // A keeper with hood and beard.
      t.egg([0, 4.9, 1.6], [3.8, 5.4, 3], look.main);
      t.egg([0, 7.7, 1.5], [2.7, 2.9, 2.6], "e0b088");
      t.egg([0, 8.3, 1.9], [3.3, 3.2, 2.9], dark(look.main, 0.25));
      t.egg([0, 6.8, 0.6], [2, 2.1, 0.9], "d8d2c6");
      for (const s of [-1, 1]) {
        t.ball([s * 0.5, 7.85, 0.3], 0.34, "1c1a18");
        t.limb([s * 1.7, 5.6, 1.1], [s * 2.6, 4.2, -0.8], 1, look.main);
        t.ball([s * 2.7, 4.2, -1], 0.8, "e0b088");
      }
      t.egg([0, 7.45, 0.18], [0.5, 0.55, 0.5], "cf9a70");
    },
  },
  future: {
    board: [[0, 10.6, -2.6], [8.6, 1.9, 0.3], "101722", "Metal"],
    lamp: [[0, 8.9, -1.2], [9, 0.2, 0.5], "d8f4ff", "Neon"],
    cushion: { y: 3.9, z: -2.4, colors: ["6fe3ff"], round: true },
    build(t, half, look) {
      box(t, [0, 1.7, -2.6], [half * 2, 3.4, 2.4], "c9d3dc", "Metal");
      box(t, [0, 3.6, -2.5], [half * 2 + 0.8, 0.35, 3.2], "28323e", "Metal");
      box(t, [0, 1.5, -3.86], [half * 2 - 1, 0.25, 0.12], look.main, "Neon");
      box(t, [0, 2.4, -3.86], [half * 1.3, 0.12, 0.12], look.second, "Neon");
      box(t, [0, 5, 3], [half * 2, 9.6, 0.4], "28323e", "Metal");
      box(t, [0, 9.6, 0], [half * 2 + 1.4, 0.6, 7.6], "dfe7ee", "Metal");
      for (const s of [-1, 1]) {
        box(t, [s * half, 4.8, 2.6], [0.8, 9.2, 0.8], "8d99a6", "Metal");
        box(t, [s * (half + 0.6), 9.6, 0], [0.2, 0.3, 7.4], look.main, "Neon");
        for (let i = 0; i < 3; i++)
          box(
            t,
            [s * (half - 2), 4.8 + i * 1.5, 2.72],
            [2.6, 1.1, 0.14],
            i % 2 ? look.main : look.second,
            "Neon",
          );
      }
      // A round robot with one wide visor.
      t.egg([0, 4.8, 1.4], [3.6, 3.8, 3], "f1f5f8");
      const head = t.egg([0, 7.2, 1.3], [3.5, 2.7, 2.8], "f1f5f8");
      t.patch(head, 0, 2, [2.6, 1.2, 0.7], "141b26");
      for (const s of [-1, 1]) {
        t.part(
          "egg",
          [s * 0.55, 7.25, -0.36],
          [0.44, 0.6, 0.16],
          look.main,
          undefined,
          "Neon",
        );
        t.limb([s * 1.8, 5.2, 1.2], [s * 2.8, 4.2, -0.8], 0.6, "8d99a6");
        t.ball([s * 2.8, 4.2, -0.9], 0.9, "f1f5f8");
      }
      t.limb([0, 8.4, 1.3], [0, 9.2, 1.3], 0.14, "8d99a6");
    },
  },
} satisfies Record<string, Kind>;

export function stallKind({ tone }: Feeling): keyof typeof kinds {
  if (isFear(tone)) return "dread";
  if (tone.old > 0.55) return "old";
  if (tone.future > 0.45) return "future";
  return "play";
}
export function stall(
  kind: keyof typeof kinds,
  wares: number,
  look: Look,
): Line[] {
  const t = sculptor();
  const k: Kind = kinds[kind];
  const half = Math.min(9, Math.max(6.6, wares * 1.22));
  t.part(
    "box",
    k.board[0],
    k.board[1],
    k.board[2] || look.main,
    undefined,
    k.board[3],
  );
  const [x, y, z] = k.lamp[0];
  t.part("box", [x * half, y, z], k.lamp[1], k.lamp[2], undefined, k.lamp[3]);
  const gap = Math.min(3, (half * 2 - 1.6) / wares);
  for (let i = 0; i < wares; i++) {
    const { y, z, colors, round } = k.cushion;
    t.part(
      round ? "round" : "egg",
      [(i - (wares - 1) / 2) * gap, y, z],
      round ? [gap * 0.86, 0.25, gap * 0.86] : [gap * 0.86, 0.6, 2],
      colors[i % colors.length],
      undefined,
      kind === "future" ? "Neon" : "Fabric",
    );
  }
  k.build(t, half, look);
  return t.out;
}

/** The best players for everybody to see. The first part carries the names. */
export function board(kind: keyof typeof kinds, look: Look): Line[] {
  const t = sculptor();
  const old = kind === "old" || kind === "dread";
  const metal = kind === "future";
  const post = old ? "6b4630" : metal ? "8d99a6" : "ffffff";
  const from = old ? "Wood" : metal ? "Metal" : "SmoothPlastic";
  box(t, [0, 7, -0.3], [11, 8.6, 0.5], old ? "2c211b" : "18202c", from);
  box(t, [0, 7, 0.2], [12, 9.6, 0.6], look.main, from);
  for (const s of [-1, 1]) {
    t.part("round", [s * 6.3, 5.8, 0.2], [1, 11.6, 1], post, undefined, from);
    t.ball([s * 6.3, 12, 0.2], 1.6, look.second);
    // Bricks around the foot, so it stands in the ground and not on it.
    t.part("round", [s * 6.3, 0.7, 0.2], [2.4, 1.4, 2.4], "8c7a66");
    for (let i = 0; i < 3; i++)
      t.part("round", [s * 6.3, 4 + i * 2.4, 0.2], [1.3, 0.4, 1.3], look.main);
  }
  box(t, [0, 1, 0.2], [11.4, 2, 1.6], "8c7a66", "Brick");
  for (let i = 0; i < 5; i++)
    t.part("round", [(i - 2) * 2.2, 2.2, 0.2], [1.2, 0.4, 1.2], "a08c76");
  // A cup on top says what it is about from afar.
  const gold = "f0c550";
  box(t, [0, 12.2, 0.2], [3, 0.8, 1.8], dark(gold, 0.2), "Metal");
  t.part("round", [0, 13.2, 0.2], [0.8, 1.4, 0.8], gold, undefined, "Metal");
  t.egg([0, 14.8, 0.2], [3, 2.8, 2.6], gold);
  t.part("round", [0, 15.9, 0.2], [2.8, 0.5, 2.8], pale(gold));
  for (const s of [-1, 1])
    t.part(
      "roundZ",
      [s * 1.7, 14.9, 0.2],
      [1.7, 1.7, 0.4],
      dark(gold, 0.1),
      undefined,
      "Metal",
    );
  // Its back is seen too.
  for (let i = 0; i < 3; i++)
    box(t, [0, 4.4 + i * 2.6, 0.6], [11.2, 0.7, 0.4], look.second, from);
  return t.out;
}
export const placeBoard = (
  world: World,
  kind: keyof typeof kinds,
  look: Look,
) => placeModel(world, "Board", board(kind, look), undefined, 0.35);

export const placeStall = (
  world: World,
  kind: keyof typeof kinds,
  wares: number,
  look: Look,
) =>
  placeModel(
    world,
    "Stall",
    stall(kind, wares, look),
    { dread: "Take one", play: "Shop", old: "Trader", future: "Supply" }[kind],
    0.55,
  );

/**
 * Finds room for a model on the first place, close to the start and facing it.
 * Everything already built counts, it never stands in a way or in a tree.
 */
function placeModel(
  world: World,
  name: string,
  lines: Line[],
  sign: string | undefined,
  /** 1 is straight ahead of a new player, 0 beside them. */
  aside: number,
) {
  const site = world.site;
  const hub = world.rooms.find((r) => r.id === world.spawn);
  if (!site || !hub?.area || site.surround === "void") return;
  const a = hub.area;
  const scene = sceneOf(world);
  const c = areaCenter(site, hub);
  // The first parts of an area are its floor and its invisible markers.
  const solid = scene.parts.filter((p) => {
    const at = centerOf(p);
    const r = reach(p);
    return (
      at[1] + r[1] > c[1] + 0.8 &&
      at[1] - r[1] < c[1] + 9 &&
      Math.hypot(at[0] - c[0], at[2] - c[2]) < a.width + r[0] + r[2] &&
      !["Zone", "Waypoint", "Floor", "Rim"].includes(p.name)
    );
  });
  const ways = site.routes.flatMap((r) =>
    sample(site, r).map((p) => ({ p, half: (r.width ?? 12) / 2 })),
  );
  const own = partsOf(lines);
  const size = own.reduce(
    (m, p) => {
      const h = hull(p);
      return [
        Math.max(m[0], Math.abs(p.offset[0]) + h[0] / 2),
        Math.max(m[1], Math.abs(p.offset[2]) + h[2] / 2),
      ];
    },
    [0, 0],
  );
  const front = headingOf(a.turn);
  const ahead = headingOf(facingOf(world));
  // Between the first player and the camera behind them, see scripts/eye.luau.
  const edge = (front[0] ? a.width : a.depth) / 2 - 8;
  const sight = [0, 5, 10, 15, 20].map((back) => [
    c[0] + front[0] * edge - ahead[0] * back - (ahead[2] * back) / 5,
    c[2] + front[2] * edge - ahead[2] * back + (ahead[0] * back) / 5,
  ]);
  const spots: {
    at: [number, number];
    turn: number;
    scale: number;
    cost: number;
  }[] = [];
  // On a small place it is better to see a smaller stall than to miss it.
  for (const scale of [1, 0.85, 0.75])
    for (const share of [0.86, 0.78, 0.68, 0.58, 0.48])
      for (let angle = 0; angle < 360; angle += 12) {
        const rad = (angle * Math.PI) / 180;
        const far = (Math.min(a.width, a.depth) / 2) * share;
        const at: [number, number] = [
          Math.sin(rad) * far,
          -Math.cos(rad) * far,
        ];
        // Axes of the area, its front looks to its entrance.
        const wx = -front[2] * at[0] - front[0] * at[1];
        const wz = front[0] * at[0] - front[2] * at[1];
        const seen = (wx * ahead[0] + wz * ahead[2]) / far;
        // Off to the side of what a new player looks at, never behind the back.
        spots.push({
          at,
          turn: angle + 180,
          scale,
          cost: Math.abs(seen - aside) - share * 0.4 + (1 - scale) * 2,
        });
      }
  spots.sort((p, q) => p.cost - q.cost);
  for (const s of spots) {
    const entry = {
      model: name,
      at: s.at.map((v) => Math.round(v * 10) / 10) as [number, number],
      y: 0,
      turn: s.turn % 360,
      scale: s.scale,
      ...(sign ? { sign } : {}),
    };
    const middle = [
      c[0] - front[2] * s.at[0] - front[0] * s.at[1],
      c[2] + front[0] * s.at[0] - front[2] * s.at[1],
    ];
    const out = unitFlat([c[0] - middle[0], c[2] - middle[1]]);
    const inside = (
      x: number,
      z: number,
      rx: number,
      rz: number,
      more: number,
    ) => {
      const dx = x - middle[0],
        dz = z - middle[1];
      const depth = dx * out[0] + dz * out[1];
      const side = Math.abs(-dx * out[1] + dz * out[0]);
      const r = Math.max(rx, rz);
      return (
        side < size[0] * s.scale + r * 0.8 + more &&
        depth > -size[1] * s.scale - r * 0.8 - more &&
        depth < size[1] * s.scale + 5 + r * 0.8 + more
      );
    };
    if (
      solid.some((p) => {
        const at = centerOf(p),
          r = reach(p);
        return inside(at[0], at[2], r[0], r[2], 0);
      })
    )
      continue;
    if (sight.some(([x, z]) => inside(x, z, 3, 3, 2))) continue;
    if (ways.some(({ p, half }) => inside(p[0], p[2], half, half, 1))) continue;
    if (blocks(lines, a, entry)) continue;
    const next: World = {
      ...world,
      rooms: world.rooms.map((r) =>
        r === hub
          ? { ...r, area: { ...a, set: [...(a.set ?? []), entry] } }
          : r,
      ),
      site: { ...site, models: { ...site.models, [name]: lines } },
    };
    if (siteProblems(next).length) continue;
    return next;
  }
}
const unitFlat = (v: [number, number]) => {
  const n = Math.hypot(...v) || 1;
  return [v[0] / n, v[1] / n];
};
