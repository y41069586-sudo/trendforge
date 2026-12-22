// Box helpers shared by the scenery collection and the room fittings.
/** A decal lies on the floor, blocks nobody and may run under furniture. */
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
export function b(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  t: Tone = "steel",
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
  return { offset: [x, y, z], size: [w, h, d], color, material };
}
export type Parts = ReturnType<typeof b>[];
export const shift = (p: Parts, x: number, y: number, z: number) =>
  p.map((a) => ({ ...a, offset: a.offset.map((v, i) => v + [x, y, z][i]) }));
export const row = (p: Parts, count: number, dx: number, dy = 0, dz = 0) =>
  Array.from({ length: count }, (_, i) =>
    shift(p, dx * i, dy * i, dz * i),
  ).flat();
