import { type Cam, type Guy, type V3, view } from "./island";
import { CH, CW, GLIDE, clamp01, lerp } from "./kit";

export const MINER = { shirt: "#1d63ff", pants: "#22304f", hat: "#ffc91f" };
export const RED_ = { shirt: "#ff5a4d", pants: "#3a2430", hair: "#5a3520" };
export const GREEN = { shirt: "#1fb872", pants: "#1c3a33", hair: "#2a211c" };
export const VIOLET = { shirt: "#8d5bff", pants: "#2b2350", hair: "#f0c04a" };
export const ORANGE = { shirt: "#ff8a3d", pants: "#4a2b18", hair: "#241d1a" };

/** position and heading after walking `dist` along a polyline */
export function along(pts: [number, number][], dist: number) {
  let d = Math.max(0, dist);
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay);
    if (d <= L || i === pts.length - 1) { const k = Math.min(1, d / L); return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, face: Math.atan2(by - ay, bx - ax), done: i === pts.length - 1 && d >= L }; }
    d -= L;
  }
  return { x: pts[0][0], y: pts[0][1], face: 0, done: false };
}
/** somebody who walks a route from time a on, then stands (or cheers) */
export function walker(t: number, a: number, pts: [number, number][], speed: number, look: Partial<Guy> & { shirt: string; pants: string }, end: "up" | "down" = "down", z?: (x: number, y: number) => number | undefined): Guy {
  const q = along(pts, (t - a) * speed), moving = t > a && !q.done;
  return { ...look, x: q.x, y: q.y, z: z?.(q.x, q.y), face: q.face, walk: moving ? t * (5 + speed * 1.5) : 0, arms: q.done ? end : look.arms ?? "down" };
}
/** height on the jetty and in the boat, undefined = on the island */
export const deck = (x: number, y: number) => (x > 11.1 ? (y > 2.7 ? 0.95 : 0.9) : undefined);

type K = [number, Partial<Cam>, number?];
/** camera that glides from key to key: [time, camera, seconds] */
export function film(t: number, keys: K[]): Cam {
  const base = { yaw: 45, pitch: 33, zoom: 1, at: [0, 0, 1] as V3, cx: CW / 2, cy: CH / 2 };
  let c = { ...base, ...keys[0][1] } as typeof base;
  for (let i = 1; i < keys.length; i++) {
    const [a, q, d = 1.4] = keys[i];
    if (t <= a) break;
    const k = GLIDE(clamp01((t - a) / d)), n = { ...c, ...q } as typeof base;
    // zoom moves in log space so it feels even
    c = { yaw: lerp(c.yaw, n.yaw, k), pitch: lerp(c.pitch, n.pitch, k), zoom: Math.exp(lerp(Math.log(c.zoom), Math.log(n.zoom), k)), at: [0, 1, 2].map((m) => lerp(c.at[m], n.at[m], k)) as V3, cx: lerp(c.cx, n.cx, k), cy: lerp(c.cy, n.cy, k) };
  }
  return c;
}
export const screen = (cam: Cam, p: V3, t = 0) => view(cam, CW, CH, t).P(...p);

let ctx: CanvasRenderingContext2D | null = null;
/** width of heavy Geist text as set by type() */
export function textWidth(s: string, size: number, spacing = -0.055) {
  ctx ??= document.createElement("canvas").getContext("2d");
  ctx!.font = `800 ${size}px Geist`;
  return ctx!.measureText(s).width + s.length * size * spacing;
}
