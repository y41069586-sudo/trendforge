import type { Packed } from "./figures.ts";

/**
 * A light version of a mesh for people who stand far away. Points that lie close
 * together and look alike become one. The box stays exactly the same, so the game can
 * swap one for the other in place (library/world/figures).
 */
export const far = {
  /** Meshes below this stay as they are. */
  from: 100,
  /** Share of the triangles that is left, about. */
  share: 0.22,
  /** Models below this get no light version at all. */
  model: 1200,
  /** Coarsest grid along the longest side of the model. On a screen that is about five pixels. */
  cells: 18,
};
type Mesh = Packed["meshes"][number];
const stride = (m: Mesh) => m.points * 12 + m.faces * 6;
function thinned(
  m: Mesh,
  raw: Buffer,
  whole: number,
): { mesh: Mesh; data: Buffer } {
  const own = { mesh: m, data: raw };
  if (m.faces < far.from) return own;
  const span = m.low.map((v, k) => Math.max(1e-6, m.high[k] - v));
  const long = Math.max(...span);
  const index = (i: number) => raw.readUInt16LE(m.points * 12 + i * 2);
  const coarsest = Math.max(5, (far.cells * long) / whole);
  const goal = m.faces * far.share;
  let best:
    | { group: Int32Array; cell: string[]; faces: number[]; count: number }
    | undefined;
  for (let cells = 72; cells >= coarsest; cells = Math.floor(cells * 0.82)) {
    const names = new Map<string, number>();
    const group = new Int32Array(m.points);
    // The cell alone. A face between two sides of one cell has no area.
    const cell: string[] = [];
    for (let v = 0; v < m.points; v++) {
      const o = v * 12;
      const spot = [0, 1, 2].map((k) =>
        Math.round(
          (raw.readUInt16LE(o + k * 2) / 65535) * (span[k] / long) * cells,
        ),
      );
      cell[v] = spot.join();
      const key = spot
        // Front and back of a thin board, and two colours beside each other.
        .concat(
          cells > 24
            ? [0, 1, 2].map((k) => Math.round(raw.readInt8(o + 6 + k) / 100))
            : [0, 1, 2].map((k) => (raw.readInt8(o + 6 + k) < -40 ? 0 : 1)),
        )
        .concat([0, 1, 2].map((k) => raw[o + 9 + k] >> 6))
        .join();
      let g = names.get(key);
      if (g === undefined) names.set(key, (g = names.size));
      group[v] = g;
    }
    const seen = new Set<string>();
    const faces: number[] = [];
    for (let f = 0; f < m.faces; f++) {
      const [a, b, c] = [0, 1, 2].map((k) => cell[index(f * 3 + k)]);
      if (a === b || b === c || a === c) continue;
      const t = [0, 1, 2].map((k) => group[index(f * 3 + k)]);
      const first = t.indexOf(Math.min(...t));
      const key = [t[first], t[(first + 1) % 3], t[(first + 2) % 3]].join();
      if (seen.has(key)) continue;
      seen.add(key);
      faces.push(...t);
    }
    if (faces.length < 12) break;
    best = { group, cell, faces, count: names.size };
    if (faces.length / 3 <= goal) break;
  }
  if (!best || best.faces.length / 3 > m.faces * 0.75) return own;
  // Everything in a cell meets in one place, or the shape would tear open where two
  // colours or two sides touch.
  const place = new Map<string, Float64Array>();
  const home: string[] = [];
  const sum = Array.from({ length: best.count }, () => new Float64Array(10));
  for (let v = 0; v < m.points; v++) {
    const [o, s] = [v * 12, sum[best.group[v]]];
    for (let k = 0; k < 3; k++) {
      s[3 + k] += raw.readInt8(o + 6 + k);
      s[6 + k] += raw[o + 9 + k];
    }
    s[9]++;
    const c = best.cell[v];
    home[best.group[v]] = c;
    const p = place.get(c) ?? new Float64Array(4);
    for (let k = 0; k < 3; k++) p[k] += raw.readUInt16LE(o + k * 2);
    p[3]++;
    place.set(c, p);
  }
  // Only what a face still uses.
  const used = new Map<number, number>();
  for (const g of best.faces) if (!used.has(g)) used.set(g, used.size);
  const at = [...used.keys()].map((g) => {
    const p = place.get(home[g])!;
    return [0, 1, 2].map((k) => p[k] / p[3]);
  });
  // Averages shrink a shape. It fills its old box again, side by side.
  const ends = [0, 1, 2].map((k) => {
    const v = at.map((p) => p[k]);
    return [Math.min(...v), Math.max(...v)];
  });
  const data = Buffer.alloc(at.length * 12 + best.faces.length * 2);
  [...used.keys()].forEach((g, i) => {
    const s = sum[g];
    const n = [3, 4, 5].map((k) => s[k]);
    const size = Math.hypot(...n) || 1;
    for (let k = 0; k < 3; k++) {
      const [a, b] = ends[k];
      const share = b - a > 1 ? (at[i][k] - a) / (b - a) : 0.5;
      data.writeUInt16LE(Math.round(share * 65535), i * 12 + k * 2);
      data.writeInt8(Math.round((n[k] / size) * 127), i * 12 + 6 + k);
      data[i * 12 + 9 + k] = Math.round(s[6 + k] / s[9]);
    }
  });
  best.faces.forEach((g, i) =>
    data.writeUInt16LE(used.get(g)!, at.length * 12 + i * 2),
  );
  return {
    mesh: { ...m, points: at.length, faces: best.faces.length / 3 },
    data,
  };
}
export function light(p: Packed): Packed | undefined {
  const before = p.meshes.reduce((n, m) => n + m.faces, 0);
  if (before < far.model) return undefined;
  const raw = Buffer.from(p.data, "base64");
  const whole = Math.max(
    ...p.meshes.flatMap((m) => m.high.map((h, k) => h - m.low[k])),
  );
  let start = 0;
  const made = p.meshes.map((m) => {
    const out = thinned(m, raw.subarray(start, start + stride(m)), whole);
    start += stride(m);
    return out;
  });
  const after = made.reduce((n, m) => n + m.mesh.faces, 0);
  if (after > before * 0.6) return undefined;
  return {
    ...p,
    meshes: made.map((m) => m.mesh),
    data: Buffer.concat(made.map((m) => m.data)).toString("base64"),
  };
}
/** Every model that is worth it gets its light twin, named after it. */
export function withLight(figures: Record<string, Packed>) {
  const out: Record<string, Packed> = { ...figures };
  for (const [name, p] of Object.entries(figures)) {
    const twin = light(p);
    if (twin) out[name + "_far"] = twin;
  }
  return out;
}
