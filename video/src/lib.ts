import { Easing, interpolate, spring, staticFile } from "remotion";
import { FPS } from "./timeline";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Resolve a public-relative path or pass through URLs. */
export const src = (p: string) => (/^https?:\/\//.test(p) ? p : staticFile(p));

/** Spring progress starting at `from` frame (0 before). */
export const springAt = (frame: number, from: number, config: Parameters<typeof spring>[0]["config"] = {}) =>
  spring({ frame: frame - from, fps: FPS, config: { damping: 200, ...config } });

/** Eased 0→1 between two frames, never linear. */
export const ease = (frame: number, [a, b]: readonly [number, number], fn = Easing.bezier(0.33, 0, 0.15, 1)) =>
  interpolate(frame, [a, b], [0, 1], { ...clamp, easing: fn });

/** Point on a quadratic bezier. */
export const quad = (t: number, p0: [number, number], c: [number, number], p1: [number, number]): [number, number] => {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]];
};

export const formatTimer = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const formatNumber = (n: number) => new Intl.NumberFormat("de-DE").format(Math.round(n));
