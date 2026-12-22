import { hasWing, wing, skyline, palettes } from "./architecture.ts";
import { interior } from "./activities.ts";
import type { World, assetsFor } from "./world.ts";
type Room = World["rooms"][number];
type Node = Record<string, unknown>;
export type Box = (
  name: string,
  pos: number[],
  size: number[],
  color?: number[],
  material?: string,
  marker?: boolean,
) => Node;
export const districtAssets = [
  "Hedge",
  "CrateStack",
  "ToolTower",
  "Ficus",
  "WaitingBench",
  "CoffeeTable",
  "LibraryShelf",
  "StandingLamp",
  "Pallet",
  "Pine",
  "Boulder",
];
const ivory = [0.95, 0.85, 0.66],
  ink = [0.11, 0.2, 0.26],
  yellow = [1, 0.72, 0.23],
  glass = [0.23, 0.59, 0.65];
function orient(part: Node, c: number, s: number) {
  const p = part.$properties as Node;
  p.CFrame = [
    ...(p.CFrame as number[]).slice(0, 3),
    c,
    0,
    -s,
    0,
    1,
    0,
    s,
    0,
    c,
  ];
  return p;
}
export function frontage(
  r: Room,
  approach: Room,
  assets: ReturnType<typeof assetsFor>,
  box: Box,
  seed: number,
) {
  const dx = r.x - approach.x,
    dz = r.z - approach.z;
  const wide = (r.pad! - 22) / 2,
    depth = r.pad! / 2 - 10;
  const open = r.building === "pavilion",
    industrial = r.building === "workshop";
  const eaves = open ? 12 : industrial ? 18 : 15;
  const palette = r.architecture ? palettes[r.architecture] : undefined;
  const accent =
    palette?.trim ??
    (industrial
      ? [0.94, 0.39, 0.16]
      : open
        ? [0.08, 0.56, 0.52]
        : [0.25, 0.44, 0.72]);
  const piece = (
    name: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number[],
    material = "Concrete",
  ) =>
    orient(
      box(
        "House_" + name,
        [dz * x + dx * z, y, -dx * x + dz * z],
        [w, h, d],
        color,
        material,
      ),
      dz,
      -dx,
    );
  // Ends just short of the road so both front edges do not flicker.
  piece(
    "Walk",
    0,
    0.04,
    -r.pad! / 4,
    14,
    0.08,
    r.pad! / 2 - 0.1,
    ivory,
  ).CanCollide = false;
  piece("Back", 0, eaves / 2, depth, 2 * wide, eaves, 1, ivory);
  piece("Header", 0, eaves - 2, 1, 2 * wide, 4, 1, accent);
  piece("Canopy", 0, 10.5, -2, 19, 0.7, 7, accent, "Metal");
  piece("Light", 0, 10, -3, 13, 0.25, 0.5, ivory, "Neon");
  piece(
    "Roof",
    0,
    eaves + 0.5,
    depth / 2,
    2 * wide + 3,
    1,
    depth + 4,
    palette?.roof ?? ink,
    "Metal",
  );
  for (const side of [-1, 1]) {
    const key = side < 0 ? "L" : "R";
    const x = side * wide;
    if (hasWing(r, side)) wing(r, side, wide, piece, assets);
    if (!open) {
      piece(
        "Wall" + key,
        x,
        eaves / 2,
        depth / 2,
        1,
        eaves,
        depth,
        palette?.wall ?? ivory,
      );
      const span = wide - 8,
        mid = side * (8 + span / 2);
      piece("Sill" + key, mid, 1.5, 1, span, 3, 1, ink);
      piece(
        "Pane" + key,
        mid,
        (eaves - 1) / 2,
        1,
        span,
        eaves - 7,
        0.35,
        glass,
        "Glass",
      ).Transparency = 0.35;
      for (let j = 0; j < 4; j++)
        piece(
          "Frame" + key + j,
          side * (8 + (j * span) / 3),
          (eaves - 1) / 2,
          1,
          0.45,
          eaves - 7,
          0.6,
          ink,
          "Metal",
        );
    } else {
      piece("Post" + key, x, eaves / 2, 1, 0.94, eaves, 0.94, ivory);
      piece("PostRear" + key, x, eaves / 2, depth - 1, 1, eaves, 1, ivory);
    }
    piece("Edge" + key, x, eaves + 1.5, depth / 2, 1, 1, depth + 4, accent);
    piece(
      "Stripe" + key,
      side * 7,
      0.08,
      -r.pad! / 4,
      0.32,
      0.12,
      r.pad! / 2,
      yellow,
    ).CanCollide = false;
  }
  if (r.architecture) skyline(r.architecture, wide, depth, eaves, piece);
  else if (industrial) {
    for (let j = 0; j < 2; j++) {
      const x = (j ? 1 : -1) * wide * 0.62;
      piece("Stack" + j, x, eaves + 6, depth - 5, 4, 11, 4, ink, "Metal");
      piece("Cap" + j, x, eaves + 10, depth - 5, 4.2, 1.7, 4.2, accent);
    }
  } else if (open) {
    for (let j = 0; j < 4; j++)
      piece(
        "Tier" + j,
        0,
        eaves + 1.9 + j * 1.6,
        depth / 2,
        wide * (1.9 - j * 0.35),
        1.6,
        depth - j * 4,
        accent,
        "WoodPlanks",
      );
  } else {
    piece(
      "Penthouse",
      wide * 0.23,
      eaves + 4,
      depth * 0.62,
      wide,
      6,
      depth * 0.6,
      glass,
      "Glass",
    );
    piece(
      "Top",
      wide * 0.23,
      eaves + 7.5,
      depth * 0.62,
      wide + 2,
      1,
      depth * 0.6 + 2,
      ivory,
    );
  }
  if (r.activity) {
    interior(r.activity, wide, depth, seed, assets, piece);
    const rear = depth - 2;
    const floorColor = industrial
      ? [0.22, 0.25, 0.28]
      : open
        ? [0.56, 0.37, 0.22]
        : [0.67, 0.76, 0.78];
    const surface = open ? "WoodPlanks" : "Concrete";
    piece(
      "Inlay",
      0,
      0.01,
      depth / 2,
      wide * 2 - 1,
      0.04,
      depth - 1,
      floorColor,
      surface,
    ).CanCollide = false;
    for (const side of [-1, 1]) {
      piece(
        "Lane" + side,
        side * 3.4,
        0.045,
        depth / 2,
        0.25,
        0.04,
        depth - 1,
        accent,
      ).CanCollide = false;
      piece(
        "Cornice" + side,
        side * (wide - 1),
        eaves - 1,
        depth / 2,
        1,
        1.5,
        depth - 1,
        accent,
      );
      for (let j = 0; j < 3; j++)
        piece(
          "Rib" + side + "_" + j,
          side * (wide - 0.85),
          eaves / 2,
          (depth * (j + 1)) / 4,
          0.65,
          eaves - 2,
          0.6,
          ink,
          "Metal",
        );
    }
    piece("Console", 0, 1.6, rear, 5, 3.2, 2, ink, "Metal");
    piece("Station", 0, 4, rear, 4, 1.6, 1, yellow, "Neon");
    for (const side of [-1, 1]) {
      const x = (side * wide) / 2;
      piece("Trim" + side, x, 1.1, depth - 0.65, wide - 1, 2.2, 0.25, accent);
      piece(
        "Rail" + side,
        x,
        eaves - 0.5,
        depth / 2,
        1,
        1,
        depth - 3,
        ink,
        "Metal",
      );
      const light = box(
        "House_Fixture" + side,
        [dz * x + (dx * depth) / 2, eaves - 1.25, -dx * x + (dz * depth) / 2],
        [0.8, 0.5, depth - 6],
        ivory,
        "Neon",
      );
      orient(light, dz, -dx);
      light.Glow = {
        $className: "PointLight",
        $properties: { Range: 30, Brightness: 1.6, Color: ivory },
      };
      if (wide >= 28)
        piece(
          "Screen" + side,
          side * (wide - 6),
          4,
          depth * 0.34,
          11,
          8,
          0.5,
          accent,
          "WoodPlanks",
        );
    }
  } else {
    const items = industrial
      ? ["CrateStack", "Pallet", "ToolTower", "CrateStack"]
      : open
        ? ["Ficus", "WaitingBench", "CoffeeTable", "Ficus"]
        : ["LibraryShelf", "StandingLamp", "Ficus", "WaitingBench"];
    items.forEach((name, i) => {
      const x = (i % 2 ? 1 : -1) * (wide - 6),
        z = i < 2 ? 7 : depth - 5;
      for (const p of assets[name].parts!)
        piece(
          name + i + p.name,
          x + p.offset[0],
          p.offset[1],
          z + p.offset[2],
          ...p.size,
          p.color,
          p.material,
        );
    });
  }
  for (const side of [-1, 1])
    if (!hasWing(r, side))
      for (const p of assets.Hedge.parts!)
        piece(
          "Hedge" + (side < 0 ? "L" : "R") + p.name,
          side * (wide - 5) + p.offset[0],
          p.offset[1],
          -9 + p.offset[2],
          ...p.size,
          p.color,
          p.material,
        );
  const count = 2 + (seed % 3);
  for (let j = 0; j < count; j++)
    piece("Vent" + j, -wide * 0.7 + j * 3, eaves - 2, 0.4, 1.8, 1.2, 0.3, ink);
}

// End sections are tangent to the junctions. Overlap the inside seams so
// adjacent oriented boxes also cover the outside of each bend.
export function bendRoad(
  box: Box,
  from: Room,
  to: Room,
  run: number,
  width: number,
  bend: number,
  pierHeight: number,
) {
  const half = (from.pad ?? 48) / 2,
    dx = to.x - from.x,
    dz = to.z - from.z;
  const lateral = (i: number) =>
    bend * Math.sin(Math.PI * Math.max(0, Math.min(1, (i - 1) / 8))) ** 2;
  const step = run / 10;
  for (let i = 0; i < 10; i++) {
    const a = lateral(i),
      b = lateral(i + 1),
      len = Math.hypot(step, b - a);
    const c = step / len,
      s = (b - a) / len;
    const axisX = dx * c - dz * s,
      axisZ = dz * c + dx * s;
    const x = dx * (half + step * (i + 0.5)) - (dz * (a + b)) / 2,
      z = dz * (half + step * (i + 0.5)) + (dx * (a + b)) / 2;
    const part = (
      name: string,
      side: number,
      y: number,
      length: number,
      h: number,
      w: number,
      color: number[],
      solid = false,
    ) => {
      const p = box(
        name + i + "_" + to.id,
        [x - side * axisZ, y, z + side * axisX],
        [length, h, w],
        color,
        solid ? "Asphalt" : "SmoothPlastic",
      );
      const props = orient(p, axisX, axisZ);
      props.CanCollide = solid;
      if (solid) props.Transparency = 1;
      else {
        props.CanTouch = false;
        props.CanQuery = false;
      }
    };
    part(
      "Road_",
      0,
      -0.5,
      len + width * 0.38,
      1,
      width,
      [0.16, 0.19, 0.23],
      true,
    );
    // Keep physics level while overlapping visual layers have distinct depths.
    const inset = (i % 2) * 0.018;
    part(
      "Deck_",
      0,
      inset,
      len + width * 0.38,
      0.05,
      width,
      [0.16, 0.19, 0.23],
    );
    if (pierHeight && (i === 2 || i === 7))
      part(
        "Column_",
        0,
        -1 - pierHeight / 2,
        4,
        pierHeight,
        width * 0.68,
        [0.38, 0.42, 0.46],
      );
    for (const side of [-1, 1])
      part(
        side === 1 ? "LineR" : "LineL",
        side * (width / 2 - 0.65),
        0.06 + inset,
        len + width * 0.35,
        0.08,
        0.23,
        ivory,
      );
    part("Stripe", 0, 0.045, len * 0.43, 0.09, 0.28, yellow);
  }
}

// Seeded shelf islands use staggered rocky outcrops and coastal vegetation.
export function headland(
  box: Box,
  assets: ReturnType<typeof assetsFor>,
  cx: number,
  cz: number,
  base: number,
  seed: number,
) {
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const spin = next() * Math.PI;
  for (let i = 0; i < 7; i++) {
    const a = spin + i * 2.39996,
      rad = i === 0 ? 0 : 12 + next() * 9;
    const x = cx + Math.cos(a) * rad,
      z = cz + Math.sin(a) * rad;
    const size = i === 0 ? 25 : 10 + next() * 9,
      h = i === 0 ? 22 + next() * 34 : 3 + next() * 14;
    const c = Math.cos(a),
      s = Math.sin(a);
    const layer = (
      tag: string,
      y: number,
      d: number,
      w: number,
      color: number[],
      material: string,
    ) =>
      orient(
        box(tag + i, [x, base + y, z], [w, d, w * 0.87], color, material),
        c,
        s,
      );
    layer("Beach", 0, 3, size + 9, [0.92, 0.76, 0.48], "Sand");
    layer("Rock", 1.5 + h / 2, h, size, [0.31, 0.38, 0.43], "Rock");
    layer(
      "Grass",
      h + 2.25,
      1.5,
      size + 0.6,
      [0.28, 0.53 + next() * 0.14, 0.33],
      "Grass",
    );
    const model = i === 0 || next() > 0.38 ? "Pine" : "Boulder";
    const scale = 1 + next() * 1.45;
    for (const p of assets[model].parts!)
      box(
        "Wild" + i + model + p.name,
        [
          x + p.offset[0] * scale,
          base + h + 3 + p.offset[1] * scale,
          z + p.offset[2] * scale,
        ],
        p.size.map((v) => v * scale),
        p.color,
        p.material,
      );
  }
}
