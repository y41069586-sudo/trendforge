import type { World, assetsFor } from "./world.ts";

export const layouts = ["hall", "left", "right", "court"] as const;
export const styles = ["timber", "moderne", "foundry"] as const;
type Room = World["rooms"][number];
type Piece = (
  name: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number[],
  material?: string,
) => Record<string, unknown>;

export function planArchitecture(
  r: Room,
  seed: number,
  index: number,
  brief: string,
  layout?: (typeof layouts)[number],
  style?: (typeof styles)[number],
) {
  const n = seed + index;
  const instructed = /innenhof|courtyard/i.test(brief)
    ? "court"
    : /linker flügel|left wing/i.test(brief)
      ? "left"
      : /rechter flügel|right wing/i.test(brief)
        ? "right"
        : undefined;
  const look = /holz|timber|wooden/i.test(brief)
    ? "timber"
    : /industrial|industrie|foundry/i.test(brief)
      ? "foundry"
      : /moderne|art deco/i.test(brief)
        ? "moderne"
        : undefined;
  r.layout =
    layout ??
    instructed ??
    (r.activity === "care"
      ? "court"
      : r.activity === "travel"
        ? "hall"
        : r.activity === "rest"
          ? n % 2
            ? "right"
            : "left"
          : layouts[n % 4]);
  r.architecture =
    style ??
    look ??
    (r.building === "workshop"
      ? "foundry"
      : r.activity === "rest"
        ? "timber"
        : r.activity === "care"
          ? "moderne"
          : styles[n % 3]);
}
export const palettes = {
  timber: {
    wall: [0.92, 0.8, 0.61],
    trim: [0.54, 0.26, 0.12],
    roof: [0.09, 0.24, 0.21],
    material: "WoodPlanks",
  },
  foundry: {
    wall: [0.54, 0.29, 0.21],
    trim: [0.95, 0.58, 0.13],
    roof: [0.14, 0.18, 0.23],
    material: "Metal",
  },
  moderne: {
    wall: [0.96, 0.91, 0.76],
    trim: [0.05, 0.48, 0.53],
    roof: [0.08, 0.22, 0.33],
    material: "Concrete",
  },
};
// In local coordinates an arriving player looks along +Z, so +X is on their left.
export function hasWing(room: Room, side: number) {
  return (
    room.layout === "court" || room.layout === (side > 0 ? "left" : "right")
  );
}
export function skyline(
  style: keyof typeof palettes,
  wide: number,
  depth: number,
  eaves: number,
  piece: Piece,
) {
  const { wall, trim, roof, material } = palettes[style],
    base = eaves + 1;
  if (style === "timber") {
    // Rotate each roof plane about its local Z axis, preserving plot orientation.
    const run = wide + 2,
      rise = run * 0.32,
      span = Math.hypot(run, rise);
    for (const side of [-1, 1]) {
      const p = piece(
        "Pitch" + side,
        (side * run) / 2,
        base + 1 + rise / 2,
        depth / 2,
        span,
        0.8,
        depth + 6,
        roof,
        "WoodPlanks",
      );
      const frame = p.CFrame as number[],
        c = run / span,
        s = (-side * rise) / span;
      for (const i of [3, 6, 9]) {
        const x = frame[i],
          y = frame[i + 1];
        frame[i] = c * x + s * y;
        frame[i + 1] = c * y - s * x;
      }
    }
    for (const z of [-1, depth + 1])
      for (let i = -9; i <= 9; i++) {
        const h = 0.7 + rise * (1 - (Math.abs(i) + 0.5) / 10);
        piece(
          "Gable" + z + "_" + i,
          (i * run) / 10,
          base + h / 2,
          z,
          run / 10,
          h,
          0.6,
          i % 3 ? wall : trim,
          material,
        );
      }
    piece(
      "Ridge",
      0,
      base + 1 + rise,
      depth / 2,
      0.9,
      1,
      depth + 7,
      trim,
      material,
    );
  } else if (style === "moderne") {
    for (let i = 0; i < 3; i++) {
      const w = wide * (1.55 - i * 0.36);
      piece(
        "Crown" + i,
        0,
        base + 1.25 + i * 2.5,
        depth / 2,
        w,
        2.5,
        depth * 0.62,
        trim,
        "Glass",
      );
      piece(
        "Band" + i,
        0,
        base + 2.25 + i * 2.5,
        depth / 2,
        w + 2,
        0.65,
        depth * 0.62 + 1,
        wall,
      );
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++)
        piece(
          "Fin" + side + "_" + i,
          side * (9 + i * 1.15),
          eaves / 2 + 1,
          0.55,
          0.65,
          eaves + 2.2 - i,
          1,
          wall,
        );
  } else {
    for (const side of [-1, 1]) {
      piece(
        "Monitor" + side,
        side * wide * 0.5,
        base + 2,
        depth * 0.54,
        wide * 0.74,
        4,
        depth * 0.65,
        roof,
        material,
      );
      for (let i = 0; i < 5; i++)
        piece(
          "Louver" + side + "_" + i,
          side * wide * 0.5,
          base + 0.5 + i * 0.72,
          depth * 0.215 - 0.2,
          wide * 0.69,
          0.28,
          0.6,
          trim,
          material,
        );
    }
    piece("Flue", wide * 0.81, base + 6, depth * 0.81, 3, 12, 3, wall, "Brick");
    piece(
      "FlueCap",
      wide * 0.81,
      base + 12,
      depth * 0.81,
      3.6,
      0.9,
      3.6,
      roof,
      material,
    );
  }
}

// A side room opens directly onto the central forecourt. The nearest wall
// stands outside even a 24-stud road. Keep the door-to-room path unobstructed.
export function wing(
  r: Room,
  side: number,
  wide: number,
  piece: Piece,
  assets: ReturnType<typeof assetsFor>,
) {
  const { wall, trim, roof, material } = palettes[r.architecture ?? "moderne"];
  const outer = wide + 2,
    inner = 13,
    span = outer - inner,
    mid = (side * (inner + outer)) / 2,
    len = r.pad! * 0.3,
    h = 11;
  const key = "Wing" + (side > 0 ? "L" : "R");
  piece(
    key + "Floor",
    mid,
    0.025,
    -len / 2,
    span,
    0.05,
    len,
    wall,
    material,
  ).CanCollide = false;
  piece(
    key + "Roof",
    mid,
    h + 0.5,
    -len / 2,
    span + 1.64,
    1.06,
    len + 1.66,
    roof,
    material,
  );
  piece(key + "Outside", side * outer, h / 2, -len / 2, 0.8, h, len, wall);
  piece(key + "Rear", mid, h / 2, 0, span, h, 0.65, wall);
  const jamb = (len - 8) / 2;
  for (const i of [-1, 1])
    piece(
      key + "Wall" + i,
      side * inner,
      h / 2,
      -len / 2 + i * (4 + jamb / 2),
      0.75,
      h,
      jamb,
      wall,
    );
  piece(key + "Lintel", side * inner, 10, -len / 2, 0.9, 2, 8, trim, material);
  piece(
    key + "Window",
    mid,
    6,
    -len,
    span,
    6,
    0.35,
    [0.19, 0.47, 0.54],
    "Glass",
  ).Transparency = 0.4;
  piece(key + "Apron", mid, 1.5, -len, span, 3, 0.8, wall);
  piece(key + "Coping", mid, 10, -len, span, 2, 0.8, trim, material);
  for (let i = 0; i <= 4; i++)
    piece(
      key + "Pier" + i,
      side * (inner + (span * i) / 4),
      5.5,
      -len,
      0.55,
      11,
      0.95,
      roof,
      material,
    );
  piece(
    key + "Lamp",
    mid,
    10.75,
    -len / 2,
    span * 0.7,
    0.4,
    0.7,
    [1, 0.91, 0.68],
    "Neon",
  );
  const storage = r.building === "workshop";
  const keys =
    r.activity === "care" && side > 0
      ? ["SupplyChest", "MedCart"]
      : storage
        ? ["ToolTower", "CrateStack"]
        : ["WaitingBench", "Ficus"];
  // Larger rooms have space beyond the clear route for a second furniture bay.
  if (span >= 18) {
    keys.push(
      storage ? "CrateStack" : "WaitingBench",
      storage ? "ToolTower" : "StandingLamp",
      "Ficus",
    );
    piece(
      key + "Divider",
      side * (outer - 4),
      2.1,
      -len * 0.68,
      6,
      4.2,
      0.35,
      trim,
      material,
    );
  }
  keys.forEach((name, i) => {
    const parts = assets[name].parts!;
    const bounds = [0, 1, 2].map((j) => {
      const min = Math.min(...parts.map((p) => p.offset[j] - p.size[j] / 2)),
        max = Math.max(...parts.map((p) => p.offset[j] + p.size[j] / 2));
      return j === 1 ? min : (min + max) / 2;
    });
    const dir = i % 2 ? 1 : -1;
    const x =
      i < 2 ? mid - (span >= 18 ? side * 2.6 : 0) : side * (outer - 4.25);
    const z = i === 4 ? -len / 2 : i % 2 ? 3 - len : -3;
    for (const p of parts)
      piece(
        key + "Item" + i + p.name,
        x + dir * (p.offset[0] - bounds[0]),
        p.offset[1] - bounds[1] + 0.05,
        z + dir * (p.offset[2] - bounds[2]),
        ...p.size,
        p.color,
        p.material,
      );
  });
}
