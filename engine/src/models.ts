import { rgb } from "./places.ts";
import {
  forms,
  meantForm,
  meantStuff,
  type Form,
  type Tilt,
} from "./shapes.ts";

/**
 * Small models as text, one line per part: `form|x,y,z|w,h,d|rrggbb|Material`,
 * optionally followed by `|x,y,z` degrees of tilt.
 * The same lines build the statues on the map here and moving things inside the
 * game (library/world/models), so a preview shows what players will see.
 * Front is -z, the ground is y = 0. `Glass70` is glass one sees through, two
 * digits say how clear it is.
 */
export type Line = string;
const n2 = (v: number) => String(Math.round(v * 100) / 100 + 0);
export function line(
  form: Form | "box",
  at: number[],
  size: number[],
  color: string,
  material = "SmoothPlastic",
  tilt?: Tilt,
): Line {
  return [
    form,
    at.map(n2).join(","),
    size.map((v) => n2(Math.max(0.02, v))).join(","),
    color,
    material,
    ...(tilt?.some((v) => Math.round(v) % 360)
      ? [tilt.map((v) => (Math.round(v) % 360) + 0).join(",")]
      : []),
  ].join("|");
}
export const pattern =
  /^(box|round|roundX|roundZ|ball|egg|slope[0-3])\|-?[\d.]+,-?[\d.]+,-?[\d.]+\|[\d.]+,[\d.]+,[\d.]+\|[0-9a-f]{6}\|[A-Za-z]+(\d\d)?(\|-?\d{1,3}(\.\d)?,-?\d{1,3}(\.\d)?,-?\d{1,3}(\.\d)?)?$/;
/** "Glass70" is glass, 0.7 clear. */
export function stuffOf(text: string): [string, number] {
  const digits = /\d\d$/.exec(text)?.[0];
  return digits ? [text.slice(0, -2), Number(digits) / 100] : [text, 0];
}
export function partsOf(lines: readonly Line[]) {
  return lines.map((text, i) => {
    const [written, at, size, color, stuff, tilt] = text.split("|");
    const form = meantForm(written, size.split(",").map(Number));
    const [material, clear] = stuffOf(stuff);
    return {
      name: "P" + i,
      offset: at.split(",").map(Number),
      size: size.split(",").map(Number),
      color: rgb(color),
      material: meantStuff(
        form,
        material,
        size.split(",").map(Number),
        tilt?.split(",").map(Number),
      ),
      form: forms.find((f) => f === form),
      ...(clear ? { clear } : {}),
      ...(tilt ? { tilt: tilt.split(",").map(Number) } : {}),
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

/** How far a turned block reaches along each side, in the order y, x, z. */
function reach(half: number[], tilt?: number[]): number[] {
  if (!tilt?.some(Boolean)) return half;
  const [a, b, c] = tilt.map((v) => (v * Math.PI) / 180);
  const [sa, sb, sc] = [a, b, c].map(Math.sin);
  const [ca, cb, cc] = [a, b, c].map(Math.cos);
  return [
    [cb * cc + sb * sa * sc, -cb * sc + sb * sa * cc, sb * ca],
    [ca * sc, ca * cc, -sa],
    [-sb * cc + cb * sa * sc, sb * sc + cb * sa * cc, cb * ca],
  ].map((row) => row.reduce((sum, v, i) => sum + Math.abs(v) * half[i], 0));
}
/** Parts and size of a model, from the lines it is drawn with. */
export function sizeOfModel(lines: readonly string[]) {
  const [low, high] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  for (const l of lines) {
    const [, at, size, , , tilt] = l
      .split("|")
      .map((v) => v.split(",").map(Number));
    if (!at || !size) continue;
    const halves = reach(
      [0, 1, 2].map((k) => (size[k] ?? size[0] ?? 0) / 2),
      tilt,
    );
    for (const k of [0, 1, 2]) {
      const c = at[k] ?? 0;
      const half = halves[k];
      low[k] = Math.min(low[k], c - half);
      high[k] = Math.max(high[k], c + half);
    }
  }
  const [wide, high_, deep] = high.map(
    (h, k) => Math.round((h - low[k]) * 10) / 10,
  );
  return {
    parts: lines.length,
    wide,
    high: high_,
    deep,
    /** Where its middle is, seen from the point it is placed at. */
    middle: high.map((h, k) => Math.round((h + low[k]) * 5) / 10),
  };
}
