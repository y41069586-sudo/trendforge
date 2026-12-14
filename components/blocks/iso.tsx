/**
 * Tiny isometric toolkit for the block visuals (cubes, figures, bricks).
 * Own shapes, no Roblox assets: blocks with studs are the generic visual
 * language of building games.
 */
import { cn } from "@/lib/utils";

export const ISO_C = Math.cos(Math.PI / 6);
export const ISO_N = Math.sin(Math.PI / 6);

export type P3 = [number, number, number];

export const iso = ([x, y, z]: P3, s = 1) => [(x - y) * ISO_C * s, (x + y) * ISO_N * s - z * s] as const;
export const isoPts = (list: P3[], s = 1) => list.map((p) => iso(p, s).map((v) => v.toFixed(2)).join(",")).join(" ");

export interface Faces {
  top: string;
  left: string;
  right: string;
}

/** Axis-aligned box drawn as three visible faces. */
export function IsoBox({ x, y, z, w, d, h, s = 1, faces, className }: { x: number; y: number; z: number; w: number; d: number; h: number; s?: number; faces: Faces; className?: string }) {
  return (
    <g className={className}>
      <polygon points={isoPts([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], s)} fill={faces.left} />
      <polygon points={isoPts([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], s)} fill={faces.right} />
      <polygon points={isoPts([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], s)} fill={faces.top} />
    </g>
  );
}

/** Round studs on the top face of a box (n × m grid). */
export function IsoStuds({ x, y, z, w, d, n, m, s = 1, top, side }: { x: number; y: number; z: number; w: number; d: number; n: number; m: number; s?: number; top: string; side: string }) {
  const [ox, oy] = iso([x, y, z], s);
  const matrix = `matrix(${(ISO_C * s).toFixed(3)} ${(ISO_N * s).toFixed(3)} ${(-ISO_C * s).toFixed(3)} ${(ISO_N * s).toFixed(3)} ${ox.toFixed(2)} ${oy.toFixed(2)})`;
  const r = Math.min(w / n, d / m) * 0.3;
  const lift = s * 0.09;
  const studs: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) studs.push([((i + 0.5) / n) * w, ((j + 0.5) / m) * d]);
  const layer = (dy: number, fill: string) => (
    <g transform={`translate(0 ${dy})`}>
      <g transform={matrix}>
        {studs.map(([u, v], k) => (
          <circle key={k} cx={u} cy={v} r={r} fill={fill} />
        ))}
      </g>
    </g>
  );
  return (
    <g>
      {layer(0, side)}
      {layer(-lift / 2, side)}
      {layer(-lift, top)}
    </g>
  );
}

/** Derives the three face shades from one base colour (hex). */
export function facesFrom(hex: string): Faces {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const mix = (k: number) => `rgb(${ch.map((c) => Math.round(c * k)).join(" ")})`;
  return { top: hex, left: mix(0.72), right: mix(0.55) };
}

/** A single cube with 2×2 studs. */
export function IsoCube({ color, size = 64, className, style }: { color: string; size?: number; className?: string; style?: React.CSSProperties }) {
  const S = 40;
  const f = facesFrom(color);
  const studLift = S * 0.12;
  const vb = [-ISO_C * S, -S - studLift - 2, 2 * ISO_C * S, 2 * S + studLift + 2];
  return (
    <svg viewBox={vb.map((v) => v.toFixed(2)).join(" ")} width={size} height={(size * vb[3]) / vb[2]} className={cn("overflow-visible", className)} style={style} aria-hidden>
      <IsoBox x={0} y={0} z={0} w={1} d={1} h={1} s={S} faces={f} />
      <IsoStuds x={0} y={0} z={1} w={1} d={1} n={2} m={2} s={S} top={f.top} side={f.right} />
      {/* Top-edge highlight */}
      <polyline points={isoPts([[0, 1, 1], [0, 0, 1], [1, 0, 1]], S)} fill="none" stroke="rgb(255 255 255 / 0.35)" strokeWidth="1" />
    </svg>
  );
}

/** Blocky figure (legs, torso, arms, head), own proportions and colours. */
export function BlockFigure({ body = "#a6ff4d", size = 30, className }: { body?: string; size?: number; className?: string }) {
  const S = 20;
  const skin = facesFrom("#f1d3a2");
  const torso = facesFrom(body);
  const legs = facesFrom("#6b7686");
  const corners: P3[] = [[-0.25, 0, 0], [1.25, 0, 0], [0, 0.5, 0], [1, 0.5, 0], [0, 0, 2.6], [1.25, 0.5, 0]];
  const xs = corners.map((c) => iso(c, S)[0]);
  const ys = corners.map((c) => iso(c, S)[1]);
  const vb = [Math.min(...xs) - 2, Math.min(...ys) - 2, Math.max(...xs) - Math.min(...xs) + 4, Math.max(...ys) - Math.min(...ys) + 4];
  return (
    <svg viewBox={vb.map((v) => v.toFixed(2)).join(" ")} width={size} height={(size * vb[3]) / vb[2]} className={cn("overflow-visible", className)} aria-hidden>
      <IsoBox x={0} y={0} z={0} w={0.48} d={0.5} h={0.95} s={S} faces={legs} />
      <IsoBox x={0.52} y={0} z={0} w={0.48} d={0.5} h={0.95} s={S} faces={legs} />
      <IsoBox x={-0.26} y={0.02} z={0.95} w={0.26} d={0.46} h={0.95} s={S} faces={skin} />
      <IsoBox x={0} y={0} z={0.95} w={1} d={0.5} h={0.95} s={S} faces={torso} />
      <IsoBox x={1} y={0.02} z={1.05} w={0.26} d={0.46} h={0.95} s={S} faces={skin} />
      <IsoBox x={0.22} y={0.02} z={1.9} w={0.56} d={0.46} h={0.56} s={S} faces={skin} />
      {/* Face: two eyes on the front-left face */}
      <rect x={iso([0.36, 0.48, 2.25], S)[0] - 1} y={iso([0.36, 0.48, 2.25], S)[1] - 1.6} width="1.8" height="3" fill="#1a1d22" />
      <rect x={iso([0.62, 0.48, 2.25], S)[0] - 1} y={iso([0.62, 0.48, 2.25], S)[1] - 1.6} width="1.8" height="3" fill="#1a1d22" />
    </svg>
  );
}

/** Flat 2×1 brick with two studs, used as an inline icon. */
export function BrickIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 22 14" className={cn("h-3.5 w-[22px]", className)} aria-hidden>
      <rect x="3" y="0.5" width="6" height="3.5" rx="0.6" fill="currentColor" opacity="0.85" />
      <rect x="13" y="0.5" width="6" height="3.5" rx="0.6" fill="currentColor" opacity="0.85" />
      <rect x="0.5" y="4" width="21" height="9.5" rx="1.2" fill="currentColor" />
      <rect x="0.5" y="11" width="21" height="2.5" rx="1" fill="#000" opacity="0.25" />
    </svg>
  );
}

/** A small pile of studded unit cubes (painter-sorted), e.g. plan icons. */
export function BlockPile({
  cubes,
  color,
  size = 72,
  maxHeight,
  className,
}: {
  cubes: P3[];
  color: string;
  size?: number;
  /** Shrinks tall piles so they never grow above this height in px. */
  maxHeight?: number;
  className?: string;
}) {
  const S = 26;
  const f = facesFrom(color);
  const sorted = [...cubes].sort((a, b) => a[2] - b[2] || a[0] + a[1] - (b[0] + b[1]));
  const pts = cubes.flatMap(([x, y, z]) =>
    [[x, y + 1, z], [x + 1, y, z], [x + 1, y + 1, z], [x, y, z + 1.15], [x + 1, y, z + 1.15], [x, y + 1, z + 1.15]].map((p) => iso(p as P3, S)),
  );
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const vb = [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) - Math.min(...xs) + 2, Math.max(...ys) - Math.min(...ys) + 2];
  const w = maxHeight ? Math.min(size, (maxHeight * vb[2]) / vb[3]) : size;
  return (
    <svg viewBox={vb.map((v) => v.toFixed(2)).join(" ")} width={w} height={(w * vb[3]) / vb[2]} className={cn("overflow-visible", className)} aria-hidden>
      {sorted.map(([x, y, z]) => (
        <g key={`${x}-${y}-${z}`}>
          <IsoBox x={x} y={y} z={z} w={1} d={1} h={1} s={S} faces={f} />
          <IsoStuds x={x} y={y} z={z + 1} w={1} d={1} n={2} m={2} s={S} top={f.top} side={f.right} />
          <polyline points={isoPts([[x, y + 1, z + 1], [x, y, z + 1], [x + 1, y, z + 1]], S)} fill="none" stroke="rgb(255 255 255 / 0.35)" strokeWidth="1" />
        </g>
      ))}
    </svg>
  );
}
