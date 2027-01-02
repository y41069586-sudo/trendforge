import { test } from "node:test";
import assert from "node:assert/strict";
import { far, light, withLight } from "./far.ts";
import { unpack, type Packed } from "./figures.ts";

/** A ball with two colours, its points double along the seam like in a real model. */
function ball(rings: number): Packed {
  const points: number[][] = [];
  const faces: number[] = [];
  for (const [side, color] of [
    [0, [250, 20, 20]],
    [1, [20, 20, 250]],
  ] as const) {
    const first = points.length;
    for (let i = 0; i <= rings; i++)
      for (let j = 0; j <= rings; j++) {
        const a = Math.PI * (side + i / rings);
        const b = (Math.PI * j) / rings;
        const n = [
          Math.cos(a) * Math.sin(b),
          Math.cos(b),
          Math.sin(a) * Math.sin(b),
        ];
        points.push([...n, ...n, ...color]);
        if (i < rings && j < rings) {
          const at = first + i * (rings + 1) + j;
          faces.push(at, at + 1, at + rings + 1);
          faces.push(at + 1, at + rings + 2, at + rings + 1);
        }
      }
  }
  const data = Buffer.alloc(points.length * 12 + faces.length * 2);
  points.forEach((p, i) => {
    for (let k = 0; k < 3; k++) {
      data.writeUInt16LE(Math.round(((p[k] + 1) / 2) * 65535), i * 12 + k * 2);
      data.writeInt8(Math.round(p[3 + k] * 127), i * 12 + 6 + k);
      data[i * 12 + 9 + k] = p[6 + k];
    }
  });
  faces.forEach((f, i) => data.writeUInt16LE(f, points.length * 12 + i * 2));
  return {
    bones: [["Body", 0, 0, 0, 0]],
    meshes: [
      {
        bone: 1,
        material: "SmoothPlastic",
        clear: 0,
        points: points.length,
        faces: faces.length / 3,
        low: [-1, -1, -1],
        high: [1, 1, 1],
      },
    ],
    data: data.toString("base64"),
  } as unknown as Packed;
}
/** Edges that only one face has, by the place of their ends: holes. */
function holes(p: Packed): number {
  const { at, faces } = unpack(p).meshes[0];
  const spot = (i: number) =>
    [0, 1, 2].map((k) => Math.round(at[i * 3 + k] * 500)).join();
  const edges = new Map<string, number>();
  for (let i = 0; i < faces.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const a = spot(faces[i + k]);
      const b = spot(faces[i + ((k + 1) % 3)]);
      if (a === b) continue;
      const key = [a, b].sort().join("|");
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  return [...edges.values()].filter((n) => n === 1).length;
}

test("a light version is much lighter, fills the same box and has no holes", () => {
  const near = ball(60);
  const small = light(near)!;
  assert.ok(small.meshes[0].faces < near.meshes[0].faces * 0.5);
  assert.deepEqual(small.meshes[0].low, near.meshes[0].low);
  const { at, color } = unpack(small).meshes[0];
  for (let k = 0; k < 3; k++) {
    const v = at.filter((_, i) => i % 3 === k);
    assert.ok(Math.min(...v) < -0.999 && Math.max(...v) > 0.999);
  }
  assert.equal(holes(small), holes(near));
  // Both colours are still there and do not run into each other.
  const reds = color.filter((_, i) => i % 3 === 0);
  assert.ok(reds.every((r) => r < 30 || r > 240));
  assert.ok(reds.some((r) => r < 30) && reds.some((r) => r > 240));
});
test("small models get no second version", () => {
  const tiny = ball(8);
  assert.ok(tiny.meshes[0].faces < far.model);
  assert.equal(light(tiny), undefined);
  assert.deepEqual(Object.keys(withLight({ Tiny: tiny, Big: ball(60) })), [
    "Tiny",
    "Big",
    "Big_far",
  ]);
});
