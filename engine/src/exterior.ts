import { frontage, bendRoad, headland, type Box } from "./district.ts";
import type { World, assetsFor } from "./world.ts";
type Room = World["rooms"][number];
type Node = Record<string, unknown>;
export const outdoorAssets = ["Pine", "Boulder", "LampPost"];
export function validateExterior(w: World) {
  const d = w.outdoor;
  if (!d) {
    if (
      w.rooms.some((r) => r.pad !== undefined || r.building) ||
      w.links.some((l) => l.bend !== undefined)
    )
      throw Error("Pad requires outdoor world");
    return;
  }
  if (d.natural && d.spacing < 192)
    throw Error("Natural relief requires 192 stud spacing");
  for (const l of w.links) {
    if (!l.bend) continue;
    const a = w.rooms.find((r) => r.id === l.from),
      b = w.rooms.find((r) => r.id === l.to);
    if (
      !a ||
      !b ||
      (a.floor ?? 0) !== (b.floor ?? 0) ||
      d.spacing < 192 ||
      Math.abs(l.bend) > (d.spacing - ((a.pad ?? 48) + (b.pad ?? 48)) / 2) / 7
    )
      throw Error("Curve requires a level link with safe bend radius");
  }
  const used = new Set<string>();
  for (const r of w.rooms) {
    if (
      r.building &&
      (!r.pad || !w.links.some((l) => l.from === r.id || l.to === r.id))
    )
      throw Error("Building requires terminal plot and access");
    if (
      r.pad !== undefined &&
      w.links.filter((l) => l.from === r.id || l.to === r.id).length > 1
    )
      throw Error("Outdoor plot cannot carry through traffic");
    const key = [r.x, r.z].join();
    if (used.has(key)) throw Error("Outdoor footprint overlap");
    used.add(key);
    if (
      r.kind !== "yard" ||
      r.openAir ||
      r.hide ||
      r.prop ||
      r.dressing ||
      r.pickup ||
      r.finish
    )
      throw Error("Outdoor plots require bare yards");
    if (Math.abs(r.floor ?? 0) > 6) throw Error("Outdoor elevation limit");
  }
  if (w.links.some((l) => l.lock || l.lift))
    throw Error("Open roads cannot be locked or lifted");
}
export function checkGrade(a: Room, b: Room, spacing: number) {
  const run = spacing - ((a.pad ?? 48) + (b.pad ?? 48)) / 2;
  if (run < 16 || 16 * Math.abs((a.floor ?? 0) - (b.floor ?? 0)) > run / 4)
    throw Error("Road too steep or short between " + a.id + " and " + b.id);
}

const asphalt = [0.16, 0.19, 0.23],
  white = [0.92, 0.91, 0.77],
  amber = [1, 0.64, 0.18];
export function exterior(
  w: World,
  r: Room,
  assets: ReturnType<typeof assetsFor>,
  box: Box,
) {
  const { spacing, width, style } = w.outdoor!;
  const pad = r.pad ?? 48,
    half = pad / 2;
  const low = Math.min(...w.rooms.map((t) => t.floor ?? 0)) * 16 - 13;
  const height = 16 * (r.floor ?? 0);
  const edge = style === "sky" ? [0.26, 0.34, 0.49] : [0.28, 0.49, 0.32];
  const plot = r.pad !== undefined;
  const directions = w.links
    .filter((l) => l.from === r.id || l.to === r.id)
    .map(
      (l) => w.rooms.find((t) => t.id === (l.from === r.id ? l.to : l.from))!,
    );
  const surface = (
    name: string,
    x: number,
    z: number,
    sx: number,
    sz: number,
    color: number[],
    material = "SmoothPlastic",
    y = 0.025,
  ) => {
    const part = box(name, [x, y, z], [sx, 0.05, sz], color, material);
    (part.$properties as Node).CanCollide = false;
  };
  box(
    "Floor",
    [0, -0.5, 0],
    [pad, 1, pad],
    plot ? [0.42, 0.47, 0.49] : edge,
    plot ? "Concrete" : "Grass",
  );
  const depth = style === "sky" ? 11 : height - low + 3;
  for (let i = 0; i < 3; i++) {
    const h = (depth - 1) / 3;
    const size = pad - i * 4;
    box(
      "Bank" + i,
      [0, -1 - (i + 0.5) * h, 0],
      [size, h, size],
      i === 0 ? edge : [0.25 + i * 0.045, 0.29 + i * 0.045, 0.34 + i * 0.045],
      "Slate",
    );
  }
  if (style === "coast" && r.id === w.spawn) {
    const xs = w.rooms.map((t) => t.x),
      zs = w.rooms.map((t) => t.z);
    const mid = (list: number[]) =>
      0.5 * (Math.min(...list) + Math.max(...list));
    const span = (list: number[]) =>
      spacing * (Math.max(...list) - Math.min(...list) + 2);
    if (Math.max(span(xs), span(zs)) > 2048)
      throw Error("Coast exceeds water plane size");
    const water = box(
      "Lagoon",
      [(mid(xs) - r.x) * spacing, low - height - 1, (mid(zs) - r.z) * spacing],
      [2048, 2, 2048],
      [0.08, 0.54, 0.63],
      "SmoothPlastic",
    );
    (water.$properties as Node).CanCollide = false;
  }
  // Populate the gaps between grid lines only. The largest possible pad
  // extends 48 studs from its centre, so omit relief on tighter grids.
  if (r.building)
    frontage(
      r,
      directions[0],
      assets,
      box,
      (w.seed ?? 0) + Math.abs(13 * r.x + 7 * r.z),
    );
  if (w.outdoor?.natural && !plot) {
    headland(
      box,
      assets,
      spacing / 2,
      spacing / 2,
      style === "sky" ? -12 : low - height,
      ((w.seed ?? 0) ^
        Math.imul(r.x + 69, 378529) ^
        Math.imul(r.z + 19, 761791)) >>>
        0,
    );
  } else if (spacing >= 152 && !plot) {
    let h =
      (Math.imul(r.x + 43, 73856093) ^
        Math.imul(r.z + 19, 19349663) ^
        (w.seed ?? 0)) >>>
      0;
    function roll(n: number) {
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
      return Math.floor((h / 4294967296) * n);
    }
    const x = spacing / 2,
      z = spacing / 2;
    const level = style === "sky" ? -12 : low - height;
    const cliffs = 2 + roll(4);
    const total = 6 + roll(35);
    const radius = 19 + roll(7);
    for (let i = 0; i < cliffs; i++) {
      const size = 2 * radius - i * 4;
      box(
        "Cliff" + i,
        [x, level + ((i + 0.5) * total) / cliffs, z],
        [size, total / cliffs, size - 4],
        i === 0
          ? [0.8, 0.69, 0.46]
          : [0.27 + i * 0.035, 0.35 + i * 0.035, 0.39 + i * 0.035],
        i === 0 ? "Sand" : "Rock",
      );
    }
    const crown = 2 * radius - (cliffs - 1) * 4;
    box(
      "Meadow",
      [x, level + total + 0.5, z],
      [crown, 1, crown - 4],
      [0.32, 0.61, 0.38],
      "Grass",
    );
    for (let i = 0; i < 3; i++) {
      const scale = 1 + roll(10) * 0.1;
      const tx = (i - 1) * 6,
        tz = i === 1 ? -5 : 3;
      for (const part of assets.Pine.parts!)
        box(
          "RidgePine" + i + part.name,
          [
            x + tx + part.offset[0] * scale,
            level + total + 1 + part.offset[1] * scale,
            z + tz + part.offset[2] * scale,
          ],
          part.size.map((n) => n * scale),
          part.color,
          part.material,
        );
    }
  }
  if (!plot) surface("Junction", 0, 0, width, width, asphalt, "Asphalt");
  for (const t of directions) {
    const dx = t.x - r.x,
      dz = t.z - r.z;
    const distance = plot ? 3 : (half - width / 2) / 2;
    const m = half - distance;
    surface(
      "Lane" + t.id,
      dx * m,
      dz * m,
      dx ? 2 * distance : width,
      dz ? 2 * distance : width,
      asphalt,
      "Asphalt",
    );
  }
  let index = 0;
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const x = i * (half - 5),
        z = j * (half - 5);
      const hash =
        ((w.seed ?? 0) ^
          Math.imul(r.x, 3719) ^
          Math.imul(r.z, 1811) ^
          Math.imul(++index, 431)) >>>
        0;
      const name =
        index === 1 ? "LampPost" : hash % 3 === 0 ? "Boulder" : "Pine";
      const scale = plot ? 1 : 1 + ((hash >>> 2) % 4) * 0.12;
      for (const p of assets[name].parts!) {
        box(
          "Scenery" + index + "_" + name + p.name,
          [
            x + p.offset[0] * scale,
            p.offset[1] * scale,
            z + p.offset[2] * scale,
          ],
          p.size.map((v) => v * scale),
          p.color,
          p.material,
        );
      }
      if (plot) {
        const k = half - 10;
        // Below the floor of a side wing that covers the corner.
        surface("CornerX" + index, i * (k - 3), j * k, 6, 0.45, amber, undefined, 0.01);
        surface("CornerZ" + index, i * k, j * (k - 3), 0.45, 6, amber, undefined, 0.01);
      }
    }
  for (const l of w.links.filter((l) => l.from === r.id)) {
    const b = w.rooms.find((t) => t.id === l.to)!;
    const dx = b.x - r.x,
      dz = b.z - r.z;
    const run = spacing - half - (b.pad ?? 48) / 2,
      rise = 16 * (b.floor ?? 0) - height;
    if (l.bend) {
      bendRoad(
        box,
        r,
        b,
        run,
        width,
        l.bend,
        style === "coast" ? height - low : 0,
      );
      continue;
    }
    const length = Math.hypot(run, rise),
      c = run / length,
      s = rise / length;
    // Local X follows the road, Y is its surface normal, Z is lateral.
    const axis = [dx * c, -dx * s, -dz, s, c, 0, dz * c, -dz * s, dx];
    const place = (
      name: string,
      along: number,
      up: number,
      side: number,
      sizes: number[],
      color: number[],
      solid = false,
    ) => {
      const part = box(
        name,
        [
          dx * (half + along * c - up * s) - dz * side,
          along * s + up * c,
          dz * (half + along * c - up * s) + dx * side,
        ],
        sizes,
        color,
        solid ? "Asphalt" : "SmoothPlastic",
      );
      const props = part.$properties as Node;
      props.CFrame = [...(props.CFrame as number[]).slice(0, 3), ...axis];
      props.CanCollide = solid;
    };
    place(
      "Road_" + b.id,
      length / 2,
      -0.5,
      0,
      [length, 1, width],
      asphalt,
      true,
    );
    for (const side of [-1, 1])
      place(
        (side < 0 ? "Left_" : "Right_") + b.id,
        length / 2,
        0.03,
        side * (width / 2 - 0.65),
        [length, 0.06, 0.24],
        white,
      );
    if (style === "coast") {
      const pierHeight = height + rise / 2 - low - 1.6;
      box(
        "Pier_" + b.id,
        [
          dx * (half + run / 2),
          low - height + pierHeight / 2,
          dz * (half + run / 2),
        ],
        [dx ? 5 : width * 0.7, pierHeight, dz ? 5 : width * 0.7],
        [0.32, 0.39, 0.43],
        "Concrete",
      );
      place(
        "Beam_" + b.id,
        length / 2,
        -1.7,
        0,
        [8, 1.4, width - 1],
        [0.49, 0.56, 0.58],
      );
    }
    const n = Math.max(1, Math.floor(length / 13));
    for (let mark = 0; mark < n; mark++)
      place(
        "Dash" + mark + "_" + b.id,
        (length * (mark + 0.5)) / n,
        0.035,
        0,
        [5, 0.07, 0.28],
        amber,
      );
  }
}
