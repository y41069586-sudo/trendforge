import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * What a phone has to draw. Roblox names no numbers, so these limits are our own
 * choice until a game was measured on a real phone. They hold for one look, not for
 * the whole map: what stands behind somebody or far away costs next to nothing.
 */
export const phone = {
  /** Triangles in one look. */
  triangles: 400_000,
  /** Parts and meshes in one look. Equal ones share their work in Roblox. */
  things: 4_000,
  /** Lights that reach what is seen. */
  lights: 40,
  /** Studs up to which things count, the haze begins before. */
  reach: 260,
  /** Size by distance below which a thing is left out (library/world/figures). */
  crumb: 0.008,
  /** Below this the light version shows, the default of library/world/figures. */
  light: 0.12,
};
type Part = {
  room?: string;
  size: number[];
  cframe: number[];
  shape?: string;
  drawn?: number;
  lamp?: { range: number; bright: number };
};
/** What scripts/live.luau writes about a running game. */
export type Shot = {
  camera: { at: number[] };
  parts: Part[];
  drawings?: Record<string, { faces: number[] }>;
  /** Name and number of the figure a mesh belongs to. */
  sculpted?: Record<string, string>;
  lights?: { cframe: number[]; lamp: { range: number; bright: number } }[];
};
/** The most of each, and where that is. */
export type Weight = Record<
  "triangles" | "things" | "lights",
  { count: number; place: string }
>;
const sides: Record<string, number> = {
  Ball: 400,
  Egg: 400,
  Cylinder: 140,
  Wedge: 8,
};
/** Triangles of every mesh of a figure, and of its light version. */
export type Counts = Record<string, { long: number; faces: number[] }>;
export function countsIn(projectDir: string): Counts {
  const dir = join(projectDir, "src", "shared", "Figures");
  const out: Counts = {};
  for (const f of existsSync(dir) ? readdirSync(dir) : [])
    if (f.endsWith(".json")) {
      const { meshes } = JSON.parse(readFileSync(join(dir, f), "utf8")) as {
        meshes: { faces: number; low: number[]; high: number[] }[];
      };
      out[f.slice(0, -5)] = {
        long: Math.max(
          ...meshes.flatMap((m) => m.high.map((h, k) => h - m.low[k])),
        ),
        faces: meshes.map((m) => m.faces),
      };
    }
  return out;
}
/** The heaviest look in a game: the start and the middle of every area. */
export function weigh(shot: Shot, counts: Counts = {}): Weight {
  const twin = (drawn: number) => {
    const [name, i] = (shot.sculpted?.[drawn] ?? "").split("/");
    const near = counts[name?.replace(/_far$/, "")];
    const far = counts[name?.replace(/_far$/, "") + "_far"];
    return near && far
      ? { long: near.long, near: near.faces[+i - 1], far: far.faces[+i - 1] }
      : undefined;
  };
  const rows = shot.parts.map((p) => ({
    at: p.cframe,
    long: Math.max(...p.size),
    twin: p.drawn ? twin(p.drawn) : undefined,
    triangles: p.drawn
      ? (shot.drawings?.[p.drawn]?.faces.length ?? 0) / 3
      : (sides[p.shape ?? ""] ?? 12),
  }));
  const lights = [
    ...(Array.isArray(shot.lights) ? shot.lights : []),
    ...shot.parts.filter((p) => p.lamp),
  ].filter((l) => l.lamp!.bright > 0);
  const eyes = new Map<string, number[]>([["start", shot.camera.at]]);
  const rooms = new Map<string, number[][]>();
  for (const p of shot.parts)
    if (p.room) rooms.set(p.room, [...(rooms.get(p.room) ?? []), p.cframe]);
  for (const [room, list] of rooms)
    eyes.set(
      room,
      [0, 1, 2].map((k) => {
        const v = list.map((c) => c[k]).sort((a, b) => a - b);
        return v[v.length >> 1];
      }),
    );
  const worst: Weight = {
    triangles: { count: 0, place: "start" },
    things: { count: 0, place: "start" },
    lights: { count: 0, place: "start" },
  };
  for (const [place, eye] of eyes)
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const look = { triangles: 0, things: 0, lights: 0 };
      const seen = (at: number[], long: number) => {
        const [x, y, z] = [0, 1, 2].map((k) => at[k] - eye[k]);
        const far = Math.hypot(x, y, z);
        if (far - long / 2 > phone.reach) return false;
        if (long / Math.max(1, far) < phone.crumb) return false;
        // 45 degrees to each side, and everything somebody stands in.
        return far < long || (x * dx + z * dz) / far > 0.7;
      };
      for (const r of rows)
        if (seen(r.at, r.long)) {
          look.things++;
          const far = Math.hypot(...eye.map((v, k) => r.at[k] - v));
          look.triangles += !r.twin
            ? r.triangles
            : r.twin.long / Math.max(1, far) < phone.light
              ? r.twin.far
              : r.twin.near;
        }
      for (const l of lights) if (seen(l.cframe, l.lamp!.range)) look.lights++;
      for (const k of ["triangles", "things", "lights"] as const)
        if (look[k] > worst[k].count)
          worst[k] = { count: Math.round(look[k]), place };
    }
  return worst;
}
/** The most of several looks into the same game. */
export const heaviest = (list: Weight[]): Weight =>
  list.reduce((a, b) => ({
    triangles:
      b.triangles.count > a.triangles.count ? b.triangles : a.triangles,
    things: b.things.count > a.things.count ? b.things : a.things,
    lights: b.lights.count > a.lights.count ? b.lights : a.lights,
  }));
/** What is more than a phone gets, one sentence each. */
export function heavy(w: Weight): string[] {
  return (["triangles", "things", "lights"] as const).flatMap((k) =>
    w[k].count > phone[k]
      ? [
          `${w[k].count} ${k} in one look at ${w[k].place}, phones get ${phone[k]}`,
        ]
      : [],
  );
}
