// Box helpers shared by the scenery collection and the room fittings.
/** A decal lies on the floor, blocks nobody and may run under furniture. */
export const materials = [
  "Metal",
  "Wood",
  "Neon",
  "DiamondPlate",
  "Fabric",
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
 * along an axis. A slope falls towards its quarter turn: 0 north, 1 east.
 */
export const forms = [
  "round",
  "roundX",
  "roundZ",
  "ball",
  "slope0",
  "slope1",
  "slope2",
  "slope3",
] as const;
export type Form = (typeof forms)[number];
export function turnForm(form: Form, turn: number): Form {
  if (form.startsWith("slope"))
    return ("slope" + ((Number(form[5]) + turn) % 4)) as Form;
  if (turn % 2 && form === "roundX") return "roundZ";
  if (turn % 2 && form === "roundZ") return "roundX";
  return form;
}
/** Roblox shape, size and rotation for a form with the given world-aligned size. */
export function pose(form: Form | undefined, [w, h, d]: number[]) {
  const quarters = [
    [1, 0, 0, 0, 1, 0, 0, 0, 1],
    [0, 0, -1, 0, 1, 0, 1, 0, 0],
    [-1, 0, 0, 0, 1, 0, 0, 0, -1],
    [0, 0, 1, 0, 1, 0, -1, 0, 0],
  ];
  if (!form) return { size: [w, h, d], rotation: quarters[0] };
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
