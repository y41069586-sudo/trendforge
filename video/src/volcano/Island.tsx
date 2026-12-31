import type React from "react";
import { useLayoutEffect, useRef } from "react";
import { type Cam, type World, WORLD, drawWorld } from "./island";

/** the block world on a canvas of w x h px */
export function Island({ t, w, h, cam, world, style }: { t: number; w: number; h: number; cam: Cam; world?: Partial<World>; style?: React.CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current?.getContext("2d");
    if (g) drawWorld(g, w, h, cam, { ...WORLD, ...world }, t);
  });
  return <canvas ref={ref} width={w} height={h} style={{ width: w, height: h, display: "block", ...style }} />;
}
