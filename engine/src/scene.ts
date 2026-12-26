import { readFileSync } from "node:fs";
import { z } from "zod";
import sharp from "sharp";

const triple = z.tuple([z.number(), z.number(), z.number()]);
export const geometry = z.object({
  spawn: z.object({ position: triple, look: triple }).optional(),
  parts: z.array(
    z.object({
      room: z.string(),
      name: z.string(),
      size: triple,
      cframe: z.array(z.number()).length(12),
      color: triple,
      material: z.string(),
      collide: z.boolean(),
      sign: z.string().optional(),
      shape: z.enum(["Ball", "Cylinder", "Wedge", "Egg"]).optional(),
    }),
  ),
});
export type Geometry = z.infer<typeof geometry>;
export type Part = Geometry["parts"][number];
export type Vec = [number, number, number];
export type Hit = { index: number; distance: number; normal: Vec };
export type Eye = { position: Vec; lookAt: Vec; fov?: number };

export const add = (a: Vec, b: Vec, k = 1): Vec => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];
export const sub = (a: Vec, b: Vec): Vec => add(a, b, -1);
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: Vec): Vec => {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const centerOf = (p: Part): Vec => [
  p.cframe[0],
  p.cframe[1],
  p.cframe[2],
];
/** Local axis i (right, up, back) of a part in world space. */
export const axisOf = (p: Part, i: number): Vec => [
  p.cframe[3 + i],
  p.cframe[6 + i],
  p.cframe[9 + i],
];
/** Half extents of the world-aligned bounds. */
export function reach(p: Part): Vec {
  const out: Vec = [0, 0, 0];
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 3; i++)
      out[k] += (Math.abs(p.cframe[3 + k * 3 + i]) * p.size[i]) / 2;
  return out;
}

/**
 * Narrows the ray through a part's box to its real shape, in the part's own
 * axes. Without a normal the ray enters through a flat side of the box.
 */
function carve(
  p: Part,
  at: Vec,
  rate: Vec,
  enter: number,
  leave: number,
): { enter: number; normal?: Vec } | undefined {
  const [w, h, d] = p.size;
  if (p.shape === "Wedge") {
    // The tall side is at the back (+Z), the slope faces up and to the front.
    const n = unit([0, d, -h]);
    const start = dot(at, n),
      speed = dot(rate, n);
    if (start + speed * enter <= 1e-9) return { enter };
    if (speed >= 0) return;
    const t = -start / speed;
    return t > leave ? undefined : { enter: t, normal: n };
  }
  if (p.shape === "Egg") {
    // The same ray against a unit ball, distances along it stay the same.
    const half = p.size.map((v) => v / 2);
    const cut = carve(
      { ...p, shape: "Ball", size: [2, 2, 2] },
      at.map((v, k) => v / half[k]) as Vec,
      rate.map((v, k) => v / half[k]) as Vec,
      enter,
      leave,
    );
    return (
      cut && {
        enter: cut.enter,
        normal: cut.normal && unit(cut.normal.map((v, k) => v / half[k]) as Vec),
      }
    );
  }
  const axes = p.shape === "Ball" ? [0, 1, 2] : [1, 2];
  const r = Math.min(...axes.map((k) => p.size[k])) / 2;
  let a = 0,
    b = 0,
    c = -r * r;
  for (const k of axes) {
    a += rate[k] * rate[k];
    b += at[k] * rate[k];
    c += at[k] * at[k];
  }
  if (a < 1e-12) return c > 0 ? undefined : { enter };
  const root = b * b - a * c;
  if (root < 0) return;
  const t = (-b - Math.sqrt(root)) / a,
    out = (-b + Math.sqrt(root)) / a;
  if (t > leave || out < enter) return;
  if (t <= enter) return { enter };
  const normal: Vec = [0, 0, 0];
  for (const k of axes) normal[k] = (at[k] + rate[k] * t) / r;
  return { enter: t, normal };
}

/**
 * Ray caster over the exported parts: boxes, cylinders, balls,
 * stretched balls and wedges. A bounding volume tree keeps thousands of rays cheap
 * enough to review a whole world without Blender.
 */
export class Scene {
  readonly parts: Part[];
  readonly spawn: Geometry["spawn"];
  private readonly boxes: Float64Array;
  private readonly order: number[];
  private readonly nodes: number[] = [];
  private readonly bounds: number[] = [];

  constructor(data: Geometry) {
    this.parts = data.parts;
    this.spawn = data.spawn;
    this.boxes = new Float64Array(this.parts.length * 6);
    this.parts.forEach((p, i) => {
      const c = centerOf(p),
        h = reach(p);
      for (let k = 0; k < 3; k++) {
        this.boxes[i * 6 + k] = c[k] - h[k];
        this.boxes[i * 6 + 3 + k] = c[k] + h[k];
      }
    });
    this.order = this.parts.map((_, i) => i);
    if (this.order.length) this.split(0, this.order.length);
  }

  static read(file: string) {
    return new Scene(geometry.parse(JSON.parse(readFileSync(file, "utf8"))));
  }

  private split(from: number, to: number): number {
    const node = this.nodes.length / 3;
    const lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity];
    for (let n = from; n < to; n++)
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], this.boxes[this.order[n] * 6 + k]);
        hi[k] = Math.max(hi[k], this.boxes[this.order[n] * 6 + 3 + k]);
      }
    this.bounds.push(...lo, ...hi);
    // Leaf: [-1 - first, count, 0]. Inner node: [left, right, split axis].
    this.nodes.push(-1 - from, to - from, 0);
    if (to - from <= 4) return node;
    const k = [0, 1, 2].sort((a, b) => hi[b] - lo[b] - (hi[a] - lo[a]))[0];
    const mid = (i: number) =>
      this.boxes[i * 6 + k] + this.boxes[i * 6 + 3 + k];
    const part = this.order.slice(from, to).sort((a, b) => mid(a) - mid(b));
    for (let n = from; n < to; n++) this.order[n] = part[n - from];
    const half = (from + to) >> 1;
    const left = this.split(from, half);
    const right = this.split(half, to);
    this.nodes[node * 3] = left;
    this.nodes[node * 3 + 1] = right;
    this.nodes[node * 3 + 2] = k;
    return node;
  }

  /** Nearest part along a normalized direction. Rays starting inside a part hit it at 0. */
  cast(origin: Vec, dir: Vec, max = 4096, ignore?: (i: number) => boolean) {
    let best = max;
    let found = -1;
    let face = 0;
    let bent: Vec | undefined;
    const stack = this.parts.length ? [0] : [];
    while (stack.length) {
      const node = stack.pop()!;
      let near = 0,
        far = best;
      for (let k = 0; k < 3; k++) {
        const lo = this.bounds[node * 6 + k] - origin[k],
          hi = this.bounds[node * 6 + 3 + k] - origin[k];
        if (Math.abs(dir[k]) < 1e-12) {
          if (lo > 0 || hi < 0) near = Infinity;
          continue;
        }
        const a = lo / dir[k],
          b = hi / dir[k];
        near = Math.max(near, Math.min(a, b));
        far = Math.min(far, Math.max(a, b));
      }
      if (near > far) continue;
      const first = this.nodes[node * 3];
      if (first >= 0) {
        // Visit the nearer half first so its hit rules out most of the other.
        const second = this.nodes[node * 3 + 1];
        if (dir[this.nodes[node * 3 + 2]] > 0) stack.push(second, first);
        else stack.push(first, second);
        continue;
      }
      const start = -1 - first;
      for (let n = start; n < start + this.nodes[node * 3 + 1]; n++) {
        const i = this.order[n];
        if (ignore?.(i)) continue;
        const p = this.parts[i],
          cf = p.cframe;
        const dx = origin[0] - cf[0],
          dy = origin[1] - cf[1],
          dz = origin[2] - cf[2];
        let enter = 0,
          leave = best,
          side = 0;
        for (let k = 0; k < 3; k++) {
          const at = dx * cf[3 + k] + dy * cf[6 + k] + dz * cf[9 + k];
          const rate =
            dir[0] * cf[3 + k] + dir[1] * cf[6 + k] + dir[2] * cf[9 + k];
          const half = p.size[k] / 2;
          if (Math.abs(rate) < 1e-12) {
            if (Math.abs(at) > half) enter = Infinity;
            continue;
          }
          const a = (-half - at) / rate,
            b = (half - at) / rate;
          if (Math.min(a, b) > enter) {
            enter = Math.min(a, b);
            side = (k + 1) * (rate > 0 ? -1 : 1);
          }
          leave = Math.min(leave, Math.max(a, b));
        }
        if (enter > leave || enter >= best) continue;
        let local: Vec | undefined;
        if (p.shape) {
          const at: Vec = [0, 0, 0],
            rate: Vec = [0, 0, 0];
          for (let k = 0; k < 3; k++) {
            at[k] = dx * cf[3 + k] + dy * cf[6 + k] + dz * cf[9 + k];
            rate[k] =
              dir[0] * cf[3 + k] + dir[1] * cf[6 + k] + dir[2] * cf[9 + k];
          }
          const cut = carve(p, at, rate, enter, leave);
          if (!cut || cut.enter >= best) continue;
          enter = cut.enter;
          local = cut.normal;
        }
        best = enter;
        found = i;
        face = side;
        bent = local;
      }
    }
    if (found < 0) return;
    if (bent) {
      const p = this.parts[found];
      const normal: Vec = [0, 0, 0];
      for (let k = 0; k < 3; k++)
        for (let i = 0; i < 3; i++)
          normal[k] += p.cframe[3 + k * 3 + i] * bent[i];
      return { index: found, distance: best, normal } as Hit;
    }
    const axis = axisOf(this.parts[found], Math.abs(face || 2) - 1);
    const s = Math.sign(face || 1);
    return {
      index: found,
      distance: best,
      normal: [axis[0] * s, axis[1] * s, axis[2] * s],
    } as Hit;
  }

  /** Rays through the pixel centers of a pinhole camera, row by row. */
  *rays(eye: Eye, width: number, height: number) {
    const ahead = unit(sub(eye.lookAt, eye.position));
    const side = unit(
      cross(ahead, Math.abs(ahead[1]) > 0.999 ? [0, 0, 1] : [0, 1, 0]),
    );
    const up = cross(side, ahead);
    const tan = Math.tan((((eye.fov ?? 70) / 2) * Math.PI) / 180);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const u = (((x + 0.5) / width) * 2 - 1) * tan * (width / height);
        const v = (1 - ((y + 0.5) / height) * 2) * tan;
        yield unit(add(add(ahead, side, u), up, v));
      }
  }

  /**
   * Diagnostic picture of the exported geometry. Neutral light and part edges,
   * no textures, shadows or Roblox lighting. Label it as a geometry preview.
   */
  async picture(eye: Eye, width = 640, height = 360): Promise<Buffer> {
    const pixels = Buffer.alloc(width * height * 3);
    const seen = new Int32Array(width * height).fill(-1);
    const key = unit([0.45, 0.8, 0.35]);
    let n = 0;
    for (const dir of this.rays(eye, width, height)) {
      const hit = this.cast(eye.position, dir);
      let rgb: Vec = [
        0.5 + 0.18 * dir[1],
        0.62 + 0.18 * dir[1],
        0.74 + 0.16 * dir[1],
      ];
      if (hit) {
        seen[n] =
          hit.index * 7 +
          (this.parts[hit.index].shape ? 1 : Math.round(hit.normal[1]) + 1);
        const p = this.parts[hit.index];
        const at = add(eye.position, dir, hit.distance);
        const glow = p.material === "Neon";
        let light = glow ? 1.15 : 0.5 + 0.5 * Math.max(0, dot(hit.normal, key));
        if (!glow) light += 0.16 * Math.abs(hit.normal[0]);
        // Short contact rays separate furniture from the floor and walls.
        if (!glow)
          for (const lean of [
            [0.5, 0.6, 0.3],
            [-0.4, 0.6, -0.5],
          ] as Vec[]) {
            const probe = unit(add(hit.normal, lean, 0.8));
            const near = this.cast(add(at, hit.normal, 0.02), probe, 3);
            if (near) light *= 0.78 + 0.07 * near.distance;
          }
        rgb = p.color.map((c) => c * light * 1.12) as Vec;
      }
      for (let k = 0; k < 3; k++)
        pixels[n * 3 + k] =
          255 * Math.pow(Math.min(1, Math.max(0, rgb[k])), 0.82);
      n++;
    }
    for (let i = 0; i < seen.length; i++) {
      const right = (i + 1) % width ? seen[i + 1] : seen[i];
      const below = i + width < seen.length ? seen[i + width] : seen[i];
      if (seen[i] !== right || seen[i] !== below)
        for (let k = 0; k < 3; k++) pixels[i * 3 + k] *= 0.72;
    }
    return sharp(pixels, { raw: { width, height, channels: 3 } })
      .png()
      .toBuffer();
  }

  /**
   * Preview with sun, shadows, haze and a sky, for people instead of checks.
   * Colors follow the exported parts. It is still not a Roblox screenshot.
   */
  async preview(
    eye: Eye,
    width = 1280,
    height = 720,
    look: {
      sky?: Vec;
      horizon?: Vec;
      haze?: number;
      smooth?: number;
      sun?: Vec;
    } = {},
  ): Promise<Buffer> {
    const { smooth = 2, haze = 900 } = look;
    const sky = look.sky ?? [0.2, 0.47, 0.86],
      horizon = look.horizon ?? [0.76, 0.88, 0.97];
    const sun = unit(look.sun ?? [0.52, 0.78, 0.42]);
    const [w, h] = [width * smooth, height * smooth];
    const pixels = Buffer.alloc(w * h * 3);
    const tilts: Vec[] = [
      [0.8, 0.5, 0.2],
      [-0.7, 0.6, 0.4],
      [0.1, 0.5, -0.9],
    ];
    let n = 0;
    for (const dir of this.rays(eye, w, h)) {
      const lift = Math.pow(Math.max(0, Math.min(1, dir[1] * 1.6)), 0.6);
      const behind = horizon.map((v, k) => v + (sky[k] - v) * lift);
      let rgb = behind;
      const hit = this.cast(eye.position, dir);
      if (hit) {
        const p = this.parts[hit.index];
        const at = add(add(eye.position, dir, hit.distance), hit.normal, 0.03);
        const base = p.color.map((c) => c * c);
        const glow = p.material === "Neon";
        const facing = Math.max(0, dot(hit.normal, sun));
        const lit = facing > 0 && !this.cast(at, sun, 700) ? facing : 0;
        let open = 1;
        if (!glow)
          for (const t of tilts) {
            const near = this.cast(at, unit(add(hit.normal, t, 0.9)), 5);
            if (near) open -= 0.2 * (1 - near.distance / 5);
          }
        const up = 0.5 + 0.5 * hit.normal[1];
        const shine =
          p.material === "SmoothPlastic" || p.material === "Glass"
            ? Math.pow(Math.max(0, dot(hit.normal, unit(sub(sun, dir)))), 60) *
              (lit ? 0.35 : 0)
            : 0;
        const far = 1 - Math.exp(-((hit.distance / haze) ** 1.5));
        rgb = base.map((c, k) => {
          const ambient = (0.3 + 0.24 * up) * [0.92, 1, 1.12][k] * open;
          const v = glow
            ? c * 1.15 + 0.08
            : c * (ambient + lit * [1.02, 0.96, 0.86][k]) + shine;
          return Math.sqrt(v) * (1 - far) + behind[k] * far;
        });
      }
      for (let k = 0; k < 3; k++)
        pixels[n * 3 + k] = 255 * Math.min(1, Math.max(0, rgb[k]));
      n++;
    }
    return sharp(pixels, { raw: { width: w, height: h, channels: 3 } })
      .resize(width, height)
      .png()
      .toBuffer();
  }
}
