/**
 * Blocky builder character (R6-style proportions: legs, torso, arms, head)
 * with a hard hat and a sledgehammer. Own drawing, no Roblox asset.
 *
 * Units: 1 unit = --u px. Origin (0,0) is between the feet; z goes up
 * (screen y = -z). Depth is drawn obliquely up-right so the right side and
 * top faces are visible. Limbs are separate layers (data-arm, data-arm-l,
 * data-leg) that rotate around their joints.
 */

const DX = 0.42;
const DY = -0.28;

/** Geometry the animation needs (in units). */
export const BUILDER = {
  /** viewBox left/top relative to the feet origin. */
  minX: -2.4,
  minY: -6.1,
  width: 7.8,
  height: 6.5,
  /** Horizontal distance from the feet to where the hammer hits at STRIKE. */
  reach: 3.2,
  /** Arm angles (degrees, counter-clockwise from pointing down). */
  RAISED: 205,
  STRIKE: 25,
  IDLE: 32,
} as const;

interface Faces {
  front: string;
  side: string;
  top: string;
}

function Box({ x0, x1, z0, z1, d = 1, y0 = 0, c, rx = 0 }: { x0: number; x1: number; z0: number; z1: number; d?: number; y0?: number; c: Faces; rx?: number }) {
  const ox = y0 * DX;
  const oy = y0 * DY;
  const p = (x: number, z: number, y: number) => `${(x + ox + y * DX).toFixed(3)},${(-z + oy + y * DY).toFixed(3)}`;
  return (
    <g>
      <polygon points={[p(x0, z1, 0), p(x1, z1, 0), p(x1, z1, d), p(x0, z1, d)].join(" ")} fill={c.top} />
      <polygon points={[p(x1, z1, 0), p(x1, z0, 0), p(x1, z0, d), p(x1, z1, d)].join(" ")} fill={c.side} />
      <rect x={x0 + ox} y={-z1 + oy} width={x1 - x0} height={z1 - z0} rx={rx} fill={c.front} />
    </g>
  );
}

const SKIN: Faces = { front: "#f2c98a", side: "#c49a5c", top: "#ffe1ad" };
const SHIRT: Faces = { front: "#a6ff4d", side: "#68a826", top: "#ccff94" };
const PANTS: Faces = { front: "#3e4b5e", side: "#2a3341", top: "#52627a" };
const HAT: Faces = { front: "#ffc83d", side: "#c8920f", top: "#ffe17f" };
const STEEL: Faces = { front: "#a3aebd", side: "#6c7685", top: "#d3dae3" };
const WOOD: Faces = { front: "#9a6538", side: "#6d4524", top: "#b88156" };

/** Pivots (screen units): hammer shoulder, left shoulder, hips. */
const PIVOT = { x: 1.5, y: -3.85 };
const PIVOT_L = { x: -1.5, y: -3.85 };
const HIP_L = { x: -0.51, y: -2 };
const HIP_R = { x: 0.51, y: -2 };

type Pivot = { x: number; y: number };

/**
 * One layer of the figure. Every moving limb is its own <svg> element so the
 * browser can rotate it on the compositor (CSS transform on an HTML-level
 * box) instead of repainting SVG every frame.
 */
function Layer({ pivot, data, rotate, children }: { pivot?: Pivot; data?: Record<string, string>; rotate?: number; children: React.ReactNode }) {
  const { minX, minY, width, height } = BUILDER;
  return (
    <svg
      viewBox={`${minX} ${minY} ${width} ${height}`}
      aria-hidden
      suppressHydrationWarning
      className="absolute top-0 left-0 block"
      style={{
        width: `calc(var(--u) * ${width})`,
        height: `calc(var(--u) * ${height})`,
        overflow: "visible",
        transformOrigin: pivot ? `calc(var(--u) * ${pivot.x - minX}) calc(var(--u) * ${pivot.y - minY})` : undefined,
        transform: rotate !== undefined ? `rotate(${rotate}deg)` : undefined,
      }}
      {...data}
    >
      {pivot ? <g transform={`translate(${pivot.x} ${pivot.y})`}>{children}</g> : children}
    </svg>
  );
}

export function Builder({ className }: { className?: string }) {
  const { width, height } = BUILDER;
  return (
    <span className={`relative block ${className ?? ""}`} style={{ width: `calc(var(--u) * ${width})`, height: `calc(var(--u) * ${height})` }}>
      {/* Ground shadow + left arm (behind the torso) */}
      <Layer>
        <ellipse cx="0.4" cy="0.05" rx="1.6" ry="0.22" fill="rgb(0 0 0 / 0.45)" />
      </Layer>
      <Layer pivot={PIVOT_L} data={{ "data-arm-l": "" }}>
        <Box x0={-0.5} x1={0.5} z0={-1.8} z1={0.1} c={SKIN} rx={0.08} />
      </Layer>
      <Layer pivot={HIP_L} data={{ "data-leg": "l" }}>
        <Box x0={-0.49} x1={0.49} z0={-2} z1={0} c={PANTS} />
      </Layer>
      <Layer pivot={HIP_R} data={{ "data-leg": "r" }}>
        <Box x0={-0.49} x1={0.49} z0={-2} z1={0} c={PANTS} />
      </Layer>
      <Layer>
        {/* Torso + belt */}
        <Box x0={-1} x1={1} z0={2} z1={4} c={SHIRT} />
        <rect x={-1} y={-2.32} width={2} height={0.22} fill="#4a3a22" />
        <rect x={-0.16} y={-2.34} width={0.32} height={0.26} fill="#ffc83d" />
        {/* Head with face */}
        <Box x0={-0.62} x1={0.62} z0={4} z1={5.15} c={SKIN} rx={0.2} />
        <rect x={-0.3} y={-4.82} width={0.13} height={0.24} rx={0.06} fill="#16181c" />
        <rect x={0.17} y={-4.82} width={0.13} height={0.24} rx={0.06} fill="#16181c" />
        <path d="M-0.3,-4.42 Q0,-4.18 0.3,-4.42" fill="none" stroke="#16181c" strokeWidth="0.075" strokeLinecap="round" />
        {/* Hard hat */}
        <Box x0={-0.82} x1={0.82} z0={5.05} z1={5.2} y0={-0.15} d={1.3} c={HAT} />
        <Box x0={-0.58} x1={0.58} z0={5.2} z1={5.62} c={HAT} rx={0.16} />
        <rect x={-0.07} y={-5.62} width={0.14} height={0.42} fill="#c8920f" />
      </Layer>
      {/* Hammer arm: handle, head (perpendicular to the handle), arm, sleeve */}
      <Layer pivot={PIVOT} data={{ "data-arm": "" }} rotate={-BUILDER.IDLE}>
        <Box x0={-0.11} x1={0.11} z0={-4.05} z1={-1.7} c={WOOD} d={0.3} y0={0.35} />
        <Box x0={-0.72} x1={0.72} z0={-4.42} z1={-3.68} c={STEEL} d={0.9} y0={0.05} rx={0.05} />
        <Box x0={-0.5} x1={0.5} z0={-2.05} z1={0.15} c={SKIN} rx={0.08} />
        <rect x={-0.5} y={-0.15} width={1} height={0.5} fill={SHIRT.front} />
      </Layer>
    </span>
  );
}
