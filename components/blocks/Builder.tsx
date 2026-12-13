/**
 * Blocky builder character (R6-style proportions: legs, torso, arms, head)
 * with a hard hat and a sledgehammer. Own drawing, no Roblox asset.
 *
 * Units: 1 unit = --u px. Origin (0,0) is between the feet; z goes up
 * (screen y = -z). Depth is drawn obliquely up-right so the right side and
 * top faces are visible. The hammer arm is a separate group pivoting at the
 * shoulder, so callers can rotate it (`armRef`).
 */
import type { Ref } from "react";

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

/** Shoulder pivot of the hammer arm (screen units). */
const PIVOT = { x: 1.5, y: -3.85 };

export function Builder({ armRef, bodyRef, className }: { armRef?: Ref<SVGGElement>; bodyRef?: Ref<SVGGElement>; className?: string }) {
  const { minX, minY, width, height } = BUILDER;
  return (
    <svg
      viewBox={`${minX} ${minY} ${width} ${height}`}
      className={className}
      style={{ width: `calc(var(--u) * ${width})`, height: `calc(var(--u) * ${height})`, overflow: "visible" }}
      aria-hidden
    >
      <g ref={bodyRef} style={{ transformBox: "view-box", transformOrigin: `${-minX}px ${-minY}px` }}>
        {/* Ground shadow */}
        <ellipse cx="0.4" cy="0.05" rx="1.6" ry="0.22" fill="rgb(0 0 0 / 0.45)" />
        {/* Left arm (behind the torso), pivots at the shoulder */}
        <g transform="translate(-1.5 -3.85)">
          <g data-arm-l="" suppressHydrationWarning>
            <Box x0={-0.5} x1={0.5} z0={-1.8} z1={0.1} c={SKIN} rx={0.08} />
          </g>
        </g>
        {/* Legs, pivot at the hips */}
        <g transform="translate(-0.51 -2)">
          <g data-leg="l" suppressHydrationWarning>
            <Box x0={-0.49} x1={0.49} z0={-2} z1={0} c={PANTS} />
          </g>
        </g>
        <g transform="translate(0.51 -2)">
          <g data-leg="r" suppressHydrationWarning>
            <Box x0={-0.49} x1={0.49} z0={-2} z1={0} c={PANTS} />
          </g>
        </g>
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

        {/* Hammer arm: pivots at the shoulder */}
        <g transform={`translate(${PIVOT.x} ${PIVOT.y})`}>
          <g data-arm="" ref={armRef} style={{ transform: `rotate(${-BUILDER.IDLE}deg)` }} suppressHydrationWarning>
            {/* Handle + head (head perpendicular to the handle) */}
            <Box x0={-0.11} x1={0.11} z0={-4.05} z1={-1.7} c={WOOD} d={0.3} y0={0.35} />
            <Box x0={-0.72} x1={0.72} z0={-4.42} z1={-3.68} c={STEEL} d={0.9} y0={0.05} rx={0.05} />
            {/* Arm */}
            <Box x0={-0.5} x1={0.5} z0={-2.05} z1={0.15} c={SKIN} rx={0.08} />
            <rect x={-0.5} y={-0.15} width={1} height={0.5} fill={SHIRT.front} />
          </g>
        </g>
      </g>
    </svg>
  );
}
