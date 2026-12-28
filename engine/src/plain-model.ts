import { partsOf, type Line } from "./models.ts";
import { blocksOf, craft, craftable } from "./craft.ts";
import { unpack } from "./figures.ts";

export type Model = ReturnType<typeof unpack>;
type V = [number, number, number];
const rad = Math.PI / 180;
/** Degrees x, y, z in the order Roblox turns them: y, then x, then z. */
function turned([x, y, z]: V, [a, b, c]: number[]): V {
  const spin = (p: number, q: number, by: number): [number, number] => [
    p * Math.cos(by) - q * Math.sin(by),
    p * Math.sin(by) + q * Math.cos(by),
  ];
  [x, y] = spin(x, y, c * rad);
  [y, z] = spin(y, z, a * rad);
  [z, x] = spin(z, x, b * rad);
  return [x, y, z];
}
const box: V[][] = [0, 1, 2].flatMap((axis) =>
  [1, -1].map((s) =>
    (
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const
    ).map(([p, q]) => {
      const v: V = [0, 0, 0];
      v[axis] = s;
      v[(axis + 1) % 3] = p * s;
      v[(axis + 2) % 3] = q;
      return v;
    }),
  ),
);
const around = 20;
const can: V[][] = (() => {
  const ring = (y: number) =>
    Array.from({ length: around }, (_, i): V => {
      const a = (-i / around) * Math.PI * 2;
      return [Math.cos(a), y, Math.sin(a)];
    });
  const [low, high] = [ring(-1), ring(1)];
  return [
    high,
    [...low].reverse(),
    ...low.map((v, i) => {
      const n = (i + 1) % around;
      return [v, low[n], high[n], high[i]];
    }),
  ];
})();
const ball: V[][] = (() => {
  const at = (i: number, k: number): V => {
    const [a, b] = [(-i / around) * Math.PI * 2, (k / 10 - 0.5) * Math.PI];
    return [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
  };
  return Array.from({ length: around * 10 }, (_, n) => {
    const [i, k] = [n % around, Math.floor(n / around)];
    return [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
  });
})();
/** Falls towards the front, the high side is at the back. */
const slope: V[][] = [
  [
    [-1, -1, -1],
    [1, -1, -1],
    [1, -1, 1],
    [-1, -1, 1],
  ],
  [
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1],
  ],
  [
    [1, -1, -1],
    [-1, -1, -1],
    [-1, 1, 1],
    [1, 1, 1],
  ],
  [
    [1, -1, -1],
    [1, 1, 1],
    [1, -1, 1],
  ],
  [
    [-1, -1, -1],
    [-1, -1, 1],
    [-1, 1, 1],
  ],
];
/** The mesh of a model made of plain parts, to draw it beside sculpted ones. */
export function plainModel(lines: readonly Line[]): Model {
  const meshes = new Map<string, Model["meshes"][number]>();
  for (const p of partsOf(lines)) {
    const form = p.form ?? "box";
    const lies = form === "roundX" ? 0 : form === "roundZ" ? 2 : 1;
    const quarter = form.startsWith("slope") ? Number(form.at(-1)) : 0;
    const shape = /^round/.test(form)
      ? can
      : /^(ball|egg)$/.test(form)
        ? ball
        : form.startsWith("slope")
          ? slope
          : box;
    const least = Math.min(...p.size);
    const size = form === "ball" ? [least, least, least] : p.size;
    const place = (v: V): V => {
      if (lies === 0) v = [v[1], -v[0], v[2]];
      if (lies === 2) v = [v[0], -v[2], v[1]];
      if (quarter) v = turned(v, [0, -90 * quarter, 0]).map(Math.round) as V;
      const own = v.map((c, i) => (c * size[i]) / 2) as V;
      const out = p.tilt ? turned(own, p.tilt) : own;
      return out.map((c, i) => c + p.offset[i]) as V;
    };
    const clear = "clear" in p ? (p.clear as number) : 0;
    const key = p.material + clear;
    let mesh = meshes.get(key);
    if (!mesh) {
      mesh = {
        bone: "Body",
        material: p.material,
        clear,
        at: [],
        normal: [],
        color: [],
        faces: [],
      };
      meshes.set(key, mesh);
    }
    for (const face of shape) {
      const points = face.map(place);
      // Over all corners: at the pole of a ball two of them are the same point.
      const n = [0, 1, 2].map((i) =>
        points.reduce((sum, v, k) => {
          const next = points[(k + 1) % points.length];
          const [p, q] = [(i + 1) % 3, (i + 2) % 3];
          return sum + (v[p] - next[p]) * (v[q] + next[q]);
        }, 0),
      );
      const long = Math.hypot(...n) || 1;
      const first = mesh.at.length / 3;
      for (const v of points) {
        mesh.at.push(...v);
        mesh.normal.push(...n.map((x) => x / long));
        mesh.color.push(...p.color.map((x) => Math.round(x * 255)));
      }
      // A triangle without a surface draws a dark spot around the pole.
      const flat = (i: number, k: number) =>
        Math.hypot(...points[i].map((v, j) => v - points[k][j])) < 1e-6;
      for (let i = 2; i < points.length; i++)
        if (!flat(0, i - 1) && !flat(i - 1, i) && !flat(0, i))
          mesh.faces.push(first, first + i - 1, first + i);
    }
  }
  return { bones: { Body: { at: [0, 0, 0] } }, meshes: [...meshes.values()] };
}
/** The way it stands in the game: worked by the joiner, only the rest stays plain. */
export function asPlayed(lines: readonly Line[]): Model {
  if (!craftable(lines)) return plainModel(lines);
  const { left = [], ...made } = craft(blocksOf(lines));
  const { bones, meshes } = unpack(made);
  const rest = plainModel(left.map((i) => lines[i - 1]));
  return { bones, meshes: [...meshes, ...rest.meshes] };
}
