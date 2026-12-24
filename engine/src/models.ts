import { rgb } from "./places.ts";
import { forms, type Form, type Tilt } from "./shapes.ts";

/**
 * Small models as text, one line per part: `form|x,y,z|w,h,d|rrggbb|Material`,
 * optionally followed by `|x,y,z` degrees of tilt.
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
  /^(box|round|roundX|roundZ|ball|egg|slope[0-3])\|-?[\d.]+,-?[\d.]+,-?[\d.]+\|[\d.]+,[\d.]+,[\d.]+\|[0-9a-f]{6}\|[A-Za-z]+(\|-?\d{1,3},-?\d{1,3},-?\d{1,3})?$/;
export function partsOf(lines: readonly Line[]) {
  return lines.map((text, i) => {
    const [form, at, size, color, material, tilt] = text.split("|");
    return {
      name: "P" + i,
      offset: at.split(",").map(Number),
      size: size.split(",").map(Number),
      color: rgb(color),
      material,
      form: forms.find((f) => f === form),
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
