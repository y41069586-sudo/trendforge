/**
 * The Risebrick mark: an R from bricks, its stem is an arrow that rises.
 * Same measures as public/brand/risebrick-mark.svg. x, y is the upper left
 * corner, w the width; one stud is 20 wide, one row 23 high.
 */
export const MARK = { x: -20, y: -74, w: 144, h: 196 };
export const STEM = [-23, 0, 23, 46, 69, 92].map((y) => ({ x: 0, y, w: 40, studs: [] as number[] }));
export const SIDE = [
  { x: 40, y: 0, w: 60, studs: [40, 60, 80] },
  { x: 80, y: 23, w: 40, studs: [100] },
  { x: 40, y: 46, w: 60, studs: [40, 60] },
  { x: 60, y: 69, w: 40, studs: [] as number[] },
  { x: 80, y: 92, w: 40, studs: [100] },
];
export const ARROW = "M20 -67 55 -24H-15Z";
