// Box helpers shared by the scenery collection and the room fittings.
/** A decal lies on the floor, blocks nobody and may run under furniture. */
export const materials = [
  "Metal",
  "Wood",
  "Neon",
  "DiamondPlate",
  "Fabric",
  /** Carries studs, see library/world/studs. */
  "Plastic",
  "SmoothPlastic",
  "Brick",
  "Cobblestone",
  "Concrete",
  "Glass",
  "Grass",
  "Granite",
  "Ice",
  "Marble",
  "Sand",
  "Slate",
  "Snow",
  "WoodPlanks",
  // Checked against Enum.Material of the API dump.
  "Asphalt",
  "Cardboard",
  "Carpet",
  "CeramicTiles",
  "ClayRoofTiles",
  "CorrodedMetal",
  "Ground",
  "LeafyGrass",
  "Leather",
  "Limestone",
  "Mud",
  "Pavement",
  "Pebble",
  "Plaster",
  "Rock",
  "RoofShingles",
  "Rubber",
  "Sandstone",
] as const;
export type Mount = "floor" | "wall" | "ceiling" | "surface" | "decal";
const palette = {
  steel: "758b91",
  black: "182633",
  oak: "9e6441",
  paper: "f5eacb",
  sea: "236563",
  red: "b04538",
  leaf: "427d53",
  lime: "95ae5a",
  rose: "eb9679",
  gold: "eda83f",
  glass: "5898a7",
  cloth: "627995",
  chalk: "c6ddd6",
  ice: "87f4ef",
  amber: "ffba54",
  signal: "fb503a",
};
export type Tone = keyof typeof palette;
/**
 * Round and sloped parts. `round` stands upright, `roundX` and `roundZ` lie
 * along an axis. A slope falls towards its quarter turn: 0 north, 1 east. A
 * `ball` stays a sphere, an `egg` stretches freely along its three sides.
 */
export const forms = [
  "round",
  "roundX",
  "roundZ",
  "ball",
  "egg",
  "slope0",
  "slope1",
  "slope2",
  "slope3",
] as const;
export type Form = (typeof forms)[number];
/**
 * Whoever writes a ball that is 6 wide and half a stud high means a flat cap. A
 * sphere would only be as large as its smallest side, a crumb in its place.
 */
export function meantForm(form: string, size: readonly number[]): string {
  return form === "ball" && Math.max(...size) > Math.min(...size) * 1.1
    ? "egg"
    : form;
}
/**
 * Tiles are laid on floors and walls. A cup, a plate or a vase is glazed: the
 * tile pattern would draw joints across it. Narrow boards that lean are the
 * staves such a cup is bent from.
 */
export function meantStuff(
  form: string,
  material: string,
  size: readonly number[],
  tilt?: readonly number[],
): string {
  if (material !== "CeramicTiles") return material;
  const stave =
    !!tilt &&
    !!(tilt[0] || tilt[2]) &&
    [...size].sort((x, y) => x - y)[1] <= 4;
  return /^(round|ball|egg)/.test(form) || stave ? "SmoothPlastic" : material;
}
export function turnForm(form: Form, turn: number): Form {
  if (form.startsWith("slope"))
    return ("slope" + ((Number(form[5]) + turn) % 4)) as Form;
  if (turn % 2 && form === "roundX") return "roundZ";
  if (turn % 2 && form === "roundZ") return "roundX";
  return form;
}
/** Degrees around x, y and z, applied like CFrame.fromEulerAnglesYXZ. */
export type Tilt = number[];
export function spin([rx, ry, rz]: Tilt) {
  const [a, b, c] = [rx, ry, rz].map((v) => (v * Math.PI) / 180);
  const [sa, ca, sb, cb, sc, cc] = [
    Math.sin(a),
    Math.cos(a),
    Math.sin(b),
    Math.cos(b),
    Math.sin(c),
    Math.cos(c),
  ];
  return [
    cb * cc + sb * sa * sc,
    -cb * sc + sb * sa * cc,
    sb * ca,
    ca * sc,
    ca * cc,
    -sa,
    -sb * cc + cb * sa * sc,
    sb * sc + cb * sa * cc,
    cb * ca,
  ];
}
const times = (a: number[], b: number[]) =>
  [0, 1, 2].flatMap((r) =>
    [0, 1, 2].map((c) =>
      [0, 1, 2].reduce((s, k) => s + a[r * 3 + k] * b[k * 3 + c], 0),
    ),
  );
/** World-aligned size of a tilted part. */
export function hull(p: { size: number[]; form?: Form; tilt?: Tilt }) {
  if (!p.tilt || p.form === "ball") return p.size;
  const r = spin(p.tilt);
  return [0, 1, 2].map((k) => {
    const sides = p.size.map((v, i) => Math.abs(r[k * 3 + i]) * v);
    return p.form === "egg"
      ? Math.hypot(...sides)
      : sides.reduce((s, v) => s + v, 0);
  });
}
/**
 * Roblox shape, size and rotation for a form with the given size. An egg is a
 * block that shows a stretched sphere mesh, see `meshOf`.
 */
export function pose(form: Form | undefined, size: number[], tilt?: Tilt) {
  const plain = upright(form, size);
  return tilt
    ? { ...plain, rotation: times(spin(tilt), plain.rotation) }
    : plain;
}
/** Child instances that a form needs. */
export const meshOf = (form?: Form) =>
  form === "egg"
    ? {
        Mesh: {
          $className: "SpecialMesh",
          $properties: { MeshType: "Sphere" },
        },
      }
    : {};
/** The name of a form in measured geometry. */
export const shapeOf = (form: Form | undefined, shape?: string) =>
  form === "egg" ? "Egg" : shape;
function upright(form: Form | undefined, [w, h, d]: number[]): {
  shape?: string;
  size: number[];
  rotation: number[];
} {
  const quarters = [
    [1, 0, 0, 0, 1, 0, 0, 0, 1],
    [0, 0, -1, 0, 1, 0, 1, 0, 0],
    [-1, 0, 0, 0, 1, 0, 0, 0, -1],
    [0, 0, 1, 0, 1, 0, -1, 0, 0],
  ];
  if (!form || form === "egg") return { size: [w, h, d], rotation: quarters[0] };
  if (form === "ball")
    return { shape: "Ball", size: [w, h, d], rotation: quarters[0] };
  // Cylinders run along their own X axis.
  if (form === "round")
    return {
      shape: "Cylinder",
      size: [h, w, d],
      rotation: [0, -1, 0, 1, 0, 0, 0, 0, 1],
    };
  if (form === "roundX")
    return { shape: "Cylinder", size: [w, h, d], rotation: quarters[0] };
  if (form === "roundZ")
    return { shape: "Cylinder", size: [d, h, w], rotation: quarters[3] };
  const turn = Number(form[5]);
  return {
    shape: "Wedge",
    size: turn % 2 ? [d, h, w] : [w, h, d],
    rotation: quarters[turn],
  };
}
export function b(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  t: Tone = "steel",
  form?: Form,
) {
  const color = palette[t].match(/../g)!.map((k) => parseInt(k, 16) / 255);
  const material =
    t === "oak"
      ? "Wood"
      : t === "cloth"
        ? "Fabric"
        : ["ice", "amber", "signal"].includes(t)
          ? "Neon"
          : ["steel", "black"].includes(t)
            ? "Metal"
            : "SmoothPlastic";
  return {
    offset: [x, y, z],
    size: [w, h, d],
    color,
    material,
    ...(form ? { form } : {}),
  };
}
export type Parts = ReturnType<typeof b>[];
export const shift = (p: Parts, x: number, y: number, z: number) =>
  p.map((a) => ({ ...a, offset: a.offset.map((v, i) => v + [x, y, z][i]) }));
export const row = (p: Parts, count: number, dx: number, dy = 0, dz = 0) =>
  Array.from({ length: count }, (_, i) =>
    shift(p, dx * i, dy * i, dz * i),
  ).flat();
