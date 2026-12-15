"use client";

import { useLanguage } from "@/lib/use-language";
/**
 * Isometric block illustration of a tycoon plot (baseplate with studs,
 * dropper, conveyor with moving ore, collector, upgrade pads, blocky
 * figures). Pure SVG + CSS transforms. It is an ILLUSTRATION and is always
 * shown with that label: it never stands in as real gameplay.
 */
import { cn } from "@/lib/utils";

const S = 22; // px per tile
const C = Math.cos(Math.PI / 6);
const N = Math.sin(Math.PI / 6);

type P3 = [number, number, number];
const iso = ([x, y, z]: P3) => [(x - y) * C * S, (x + y) * N * S - z * S] as const;
const pts = (list: P3[]) => list.map((p) => iso(p).map((v) => v.toFixed(1)).join(",")).join(" ");

interface Box {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  h: number;
  top: string;
  left: string;
  right: string;
  className?: string;
}

function BoxShape({ x, y, z, w, d, h, top, left, right, className }: Box) {
  return (
    <g className={className}>
      <polygon points={pts([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]])} fill={left} />
      <polygon points={pts([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]])} fill={right} />
      <polygon points={pts([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]])} fill={top} />
    </g>
  );
}

/** Shades one base colour into top/left/right faces. */
function shade(top: string, left: string, right: string) {
  return { top, left, right };
}

const PALETTES = {
  space: { sky: ["#0b1020", "#05070c"], plate: shade("#1c2533", "#121924", "#0e141d"), stud: "rgb(255 255 255 / 0.07)", accent: "#a6ff4d", metal: shade("#5d6b80", "#3a4556", "#2c3543"), glow: "rgb(166 255 77 / 0.25)" },
  ocean: { sky: ["#05202a", "#03090d"], plate: shade("#173039", "#0f2229", "#0b1a20"), stud: "rgb(255 255 255 / 0.07)", accent: "#3df2c9", metal: shade("#4f7480", "#355560", "#284249"), glow: "rgb(61 242 201 / 0.25)" },
  jungle: { sky: ["#0e1a0b", "#050805"], plate: shade("#22331c", "#172513", "#121d0f"), stud: "rgb(255 255 255 / 0.07)", accent: "#ffd166", metal: shade("#6b6a52", "#4b4a38", "#3a392b"), glow: "rgb(255 209 102 / 0.22)" },
} as const;
export type BlockSceneTheme = keyof typeof PALETTES;

export function BlockScene({ theme = "space", className }: { theme?: BlockSceneTheme; className?: string }) {
  const locale = useLanguage();
  const de = locale === "de";
  const p = PALETTES[theme];
  const id = `bs-${theme}`;
  const W = 12;
  const D = 9;

  // Scene bounds → viewBox
  const corners: P3[] = [[0, 0, 0], [W, 0, 0], [0, D, 0], [W, D, 0], [0.9, 1.1, 4.2], [W, D, -0.8]];
  const xs = corners.map((c) => iso(c)[0]);
  const ys = corners.map((c) => iso(c)[1]);
  const pad = 14;
  const vb = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + pad * 2, Math.max(...ys) - Math.min(...ys) + pad * 2];

  // Stud pattern mapped onto the iso plane of the baseplate top (z = 0).
  const [ox, oy] = iso([0, 0, 0]);
  const studTransform = `matrix(${(C * S).toFixed(3)} ${(N * S).toFixed(3)} ${(-C * S).toFixed(3)} ${(N * S).toFixed(3)} ${ox} ${oy})`;

  const ore = [0, 1, 2, 3];
  const [beltDx, beltDy] = iso([5, 0, 0]).map((v, i) => v - iso([0, 0, 0])[i]);

  const figure = (x: number, y: number, body: string, delay: string) => (
    <g className="block-bob" style={{ animationDelay: delay }}>
      <BoxShape x={x} y={y} z={0} w={0.5} d={0.4} h={0.8} {...shade("#2b3340", "#1f252f", "#181d25")} />
      <BoxShape x={x - 0.05} y={y - 0.05} z={0.8} w={0.6} d={0.5} h={0.75} {...shade(body, body, body)} className="block-body" />
      <BoxShape x={x + 0.05} y={y + 0.02} z={1.55} w={0.4} d={0.36} h={0.4} {...shade("#f3d9a4", "#d8bd88", "#c4aa77")} />
    </g>
  );

  return (
    <svg viewBox={vb.join(" ")} preserveAspectRatio="xMidYMid meet" className={cn("h-full w-full", className)} role="img" aria-label={de ? "Illustration eines Tycoon-Grundstücks aus Blöcken" : "Illustration of a tycoon plot built from blocks"}>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sky[0]} />
          <stop offset="1" stopColor={p.sky[1]} />
        </linearGradient>
        <pattern id={`${id}-studs`} width="1" height="1" patternUnits="userSpaceOnUse" patternTransform={studTransform}>
          <circle cx="0.5" cy="0.5" r="0.26" fill={p.stud} />
          <circle cx="0.5" cy="0.44" r="0.2" fill="rgb(255 255 255 / 0.05)" />
        </pattern>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor={p.glow} />
          <stop offset="1" stopColor="transparent" />
        </radialGradient>
      </defs>

      {/* Sky reaches far past the viewBox so "meet" never shows bare edges */}
      <rect x={vb[0] - vb[2] * 3} y={vb[1] - vb[3]} width={vb[2] * 7} height={vb[3] * 3} fill={`url(#${id}-sky)`} />
      {/* Background particles, spread wide for letterboxed layouts */}
      {Array.from({ length: 28 }, (_, i) => {
        const fx = ((i * 0.618) % 1) * 3.4 - 1.2;
        const fy = ((i * 0.377) % 1) * 0.55;
        return <circle key={i} cx={vb[0] + vb[2] * fx} cy={vb[1] + vb[3] * fy} r={i % 3 ? 0.8 : 1.2} fill="rgb(255 255 255 / 0.3)" />;
      })}
      <ellipse cx={iso([W / 2, D / 2, 0])[0]} cy={iso([W / 2, D / 2, 0])[1]} rx={vb[2] * 0.45} ry={vb[3] * 0.32} fill={`url(#${id}-glow)`} opacity="0.5" />

      {/* Baseplate + studs */}
      <BoxShape x={0} y={0} z={-0.5} w={W} d={D} h={0.5} {...p.plate} />
      <polygon points={pts([[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0]])} fill={`url(#${id}-studs)`} />

      {/* Dropper tower */}
      <BoxShape x={0.9} y={1.1} z={0} w={1.8} d={1.8} h={3.2} {...p.metal} />
      <BoxShape x={1.2} y={1.4} z={3.2} w={1.2} d={1.2} h={0.6} {...shade(p.accent, "#6aa630", "#558a25")} />

      {/* Conveyor */}
      <BoxShape x={2.9} y={1.55} z={0} w={6} d={1} h={0.45} {...shade("#2a2f37", "#1d2128", "#171a20")} />
      <polygon points={pts([[2.9, 1.7, 0.46], [8.9, 1.7, 0.46], [8.9, 2.4, 0.46], [2.9, 2.4, 0.46]])} fill="#101318" />

      {/* Ore cubes riding the belt */}
      <g style={{ ["--dx" as string]: `${beltDx}px`, ["--dy" as string]: `${beltDy}px` }}>
        {ore.map((i) => (
          <g key={i} className="block-ore" style={{ animationDelay: `${-i * 0.9}s` }}>
            <BoxShape x={3.3} y={1.8} z={0.46} w={0.45} d={0.45} h={0.45} {...shade(p.accent, "#7cc23a", "#629c2d")} />
          </g>
        ))}
      </g>

      {/* Front items, drawn back to front (x + y) */}
      <BoxShape x={1.5} y={5.6} z={0} w={1.4} d={1.4} h={0.14} {...shade(p.accent, "#5f9a2b", "#4d7f22")} className="block-pulse" />
      <BoxShape x={0.6} y={7.2} z={0} w={2.6} d={1.2} h={0.9} {...p.metal} />

      <BoxShape x={3.6} y={5.6} z={0} w={1.4} d={1.4} h={0.14} {...shade("#ff5d6c", "#b8404c", "#99353f")} />

      {/* Collector */}
      <BoxShape x={9.1} y={1.2} z={0} w={2} d={1.7} h={1.1} {...shade("#e8edf3", "#aeb6c2", "#8d96a3")} />
      <polygon points={pts([[9.4, 1.5, 1.11], [10.8, 1.5, 1.11], [10.8, 2.6, 1.11], [9.4, 2.6, 1.11]])} fill={p.accent} opacity="0.85" />
      {figure(6.2, 4.6, "#4f8cff", "0s")}
      {figure(4.8, 7.2, "#b46cff", "-1.2s")}
      {figure(7.6, 6.3, "#ff8a3d", "-0.6s")}
      <BoxShape x={9.6} y={4.4} z={0} w={1.6} d={1.6} h={1.6} {...p.metal} />
      <BoxShape x={10} y={4.8} z={1.6} w={0.8} d={0.8} h={0.8} {...shade(p.accent, "#6aa630", "#558a25")} />

    </svg>
  );
}
