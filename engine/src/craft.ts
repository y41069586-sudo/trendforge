import type { Packed } from "./figures.ts";
import { forms, meantForm, meantStuff, spin, type Form } from "./shapes.ts";

/**
 * The joiner. Models and buildings are written as plain blocks, that is easy to
 * check and to walk against. Nobody should see the blocks: here every one of them
 * is made the way its material is worked. Wood gets boards, panels and broken
 * edges, cloth hangs or is stuffed, stone is chipped, posts are turned, and every
 * corner carries its shadow. It needs no other program, knows no kind of game and
 * adds nothing that was not drawn.
 */
type V = [number, number, number];
export type Block = {
  form?: Form;
  at: number[];
  size: number[];
  color: string;
  material: string;
  tilt?: number[];
  /** Made as it is, without boards or panels. */
  plain?: boolean;
};
/** What a device can draw as one mesh. */
const most = 19_000;
const tau = Math.PI * 2;
const add = (a: V, b: V, k = 1): V => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V): V => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mean = (all: V[]): V => {
  const s = all.reduce((p, q) => add(p, q), [0, 0, 0] as V);
  return s.map((v) => v / all.length) as V;
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const tone = (hex: string): V =>
  [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as V;
/** The same number for the same thing in every build. */
const chance = (...of: number[]) => {
  let h = 2166136261;
  for (const v of of)
    h = Math.imul(h ^ (Math.round(v * 100) | 0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

/** Points, faces and colours of one material. */
type Heap = {
  at: V[];
  normal: V[];
  color: V[];
  own: number[];
  faces: number[];
};
export class Bench {
  heaps = new Map<string, Heap>();
  piece = 0;
  private turn = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  private place: V = [0, 0, 0];
  private heap!: Heap;
  base: V = [1, 1, 1];
  start(material: string, color: string, at: number[], tilt?: number[]) {
    if (!this.heaps.has(material))
      this.heaps.set(material, {
        at: [],
        normal: [],
        color: [],
        own: [],
        faces: [],
      });
    this.heap = this.heaps.get(material)!;
    this.base = tone(color);
    this.turn = tilt ? spin(tilt) : [1, 0, 0, 0, 1, 0, 0, 0, 1];
    this.place = at as V;
  }
  private turned(p: V): V {
    const r = this.turn;
    return [
      r[0] * p[0] + r[1] * p[1] + r[2] * p[2],
      r[3] * p[0] + r[4] * p[1] + r[5] * p[2],
      r[6] * p[0] + r[7] * p[1] + r[8] * p[2],
    ];
  }
  point(p: V, n: V, k = 1): number {
    const h = this.heap;
    h.at.push(add(this.turned(p), this.place));
    h.normal.push(unit(this.turned(n)));
    h.color.push(this.base.map((v) => clamp(v * k, 0, 1)) as V);
    h.own.push(this.piece);
    return h.at.length - 1;
  }
  /** Any flat shape without dents, seen from the side its points look to. */
  face(...ids: number[]) {
    const h = this.heap;
    for (let i = 1; i < ids.length - 1; i++) {
      const [a, b, c] = [ids[0], ids[i], ids[i + 1]];
      const way = cross(sub(h.at[b], h.at[a]), sub(h.at[c], h.at[a]));
      if (Math.hypot(...way) < 1e-7) continue;
      const out = add(add(h.normal[a], h.normal[b]), h.normal[c]);
      if (dot(way, out) < 0) h.faces.push(a, c, b);
      else h.faces.push(a, b, c);
    }
  }
  /** Four corners with one normal of their own. */
  flat(corners: V[], n: V, k: number | number[] = 1) {
    this.face(
      ...corners.map((p, i) => this.point(p, n, Array.isArray(k) ? k[i] : k)),
    );
  }
}

// ------------------------------------------------------------- forms with edges
type Panel = {
  cells: [number, number];
  rim: number;
  deep: number;
  field: number;
};
/**
 * A body with flat sides and broken edges. Each side keeps its own light up to
 * the edge, that reads as solid from every distance and costs few points.
 */
function solid(
  b: Bench,
  verts: V[],
  sides: number[][],
  r: number,
  how: {
    worn?: number;
    chip?: number;
    panel?: (n: V, w: number, h: number) => Panel | undefined;
  } = {},
) {
  const middle = mean(verts);
  type Corner = { side: number; id: number; at: V };
  const corners = verts.map(() => [] as Corner[]);
  const edges = new Map<
    string,
    { a: number; b: number; ids: [number, number][] }
  >();
  const inset = sides.map((loop, s) => {
    let n = unit(
      cross(
        sub(verts[loop[1]], verts[loop[0]]),
        sub(verts[loop[2]], verts[loop[0]]),
      ),
    );
    if (dot(n, sub(mean(loop.map((i) => verts[i])), middle)) < 0)
      n = n.map((v) => -v) as V;
    const at = loop.map((v, i) => {
      const [p, q, o] = [
        verts[loop[(i + loop.length - 1) % loop.length]],
        verts[loop[(i + 1) % loop.length]],
        verts[v],
      ];
      const [e, f] = [unit(sub(p, o)), unit(sub(q, o))];
      const wide = r / Math.max(0.3, Math.hypot(...cross(e, f)));
      const own = how.chip ? 0.5 + how.chip * chance(...o, s, i) * 2 : 1;
      return add(add(o, e, wide * own), f, wide * own);
    });
    const ids = at.map((p) => b.point(p, n));
    loop.forEach((v, i) => {
      corners[v].push({ side: s, id: ids[i], at: at[i] });
      const w = loop[(i + 1) % loop.length];
      const key = v < w ? v + "," + w : w + "," + v;
      if (!edges.has(key))
        edges.set(key, { a: Math.min(v, w), b: Math.max(v, w), ids: [] });
      const next = ids[(i + 1) % ids.length];
      edges.get(key)!.ids.push(v < w ? [ids[i], next] : [next, ids[i]]);
    });
    return { n, at, ids };
  });
  inset.forEach(({ n, at, ids }) => {
    const [w, h] = [
      Math.hypot(...sub(at[1], at[0])),
      Math.hypot(...sub(at[2], at[1])),
    ];
    const p = at.length === 4 ? how.panel?.(n, w, h) : undefined;
    if (!p) return b.face(...ids);
    panelled(b, at, n, p);
  });
  if (r < 0.004) return;
  const normals = inset.map((s) => s.n);
  const worn = how.worn ?? 0;
  const mids = new Map<string, number[]>();
  for (const [key, e] of edges) {
    if (e.ids.length < 2) continue;
    const [[a, c], [d, f]] = e.ids;
    if (!worn) {
      b.face(a, c, f, d);
      continue;
    }
    const mid = [e.a, e.b].map((v) => {
      const near = corners[v].filter((k) => [a, c, d, f].includes(k.id));
      return b.point(
        add(
          mean(near.map((k) => k.at)),
          sub(verts[v], mean(near.map((k) => k.at))),
          0.3,
        ),
        near.map((k) => normals[k.side]).reduce((p, q) => add(p, q)),
        1 + worn * (0.6 + 0.8 * chance(...verts[v], e.a, e.b)),
      );
    });
    mids.set(key, mid);
    b.face(a, c, mid[1], mid[0]);
    b.face(d, f, mid[1], mid[0]);
  }
  corners.forEach((all, v) => {
    if (!worn) return b.face(...all.map((k) => k.id));
    const n = all.map((k) => normals[k.side]).reduce((p, q) => add(p, q));
    const m = mean(all.map((k) => k.at));
    const tip = b.point(add(m, sub(verts[v], m), 0.35), n, 1 + worn * 1.3);
    for (const [key, e] of edges) {
      const at = e.a === v ? 0 : 1;
      const mid = mids.get(key);
      if (!mid || (e.a !== v && e.b !== v)) continue;
      for (const ids of e.ids) b.face(tip, mid[at], ids[at]);
    }
  });
}
/** A side as a joiner makes it: frame, groove and a raised field. */
function panelled(b: Bench, at: V[], n: V, p: Panel) {
  const [o, u, v] = [at[0], sub(at[1], at[0]), sub(at[3], at[0])];
  const [w, h] = [Math.hypot(...u), Math.hypot(...v)];
  const spot = (x: number, y: number, d: number): V =>
    add(add(add(o, u, x / w), v, y / h), n, -d);
  const [nx, ny] = p.cells;
  const [cw, ch] = [w / nx, h / ny];
  const [ux, vy] = [unit(u), unit(v)];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const loop = (k: number, d: number) => {
        const [x0, x1, y0, y1] = [
          i * cw + k,
          (i + 1) * cw - k,
          j * ch + k,
          (j + 1) * ch - k,
        ];
        return [
          spot(x0, y0, d),
          spot(x1, y0, d),
          spot(x1, y1, d),
          spot(x0, y1, d),
        ];
      };
      const levels: [number, number, number][] = [
        [0, 0, 1],
        [p.rim, 0, 1.05],
        [p.rim + p.deep * 0.7, p.deep, 0.62],
        [p.rim + p.deep * 1.5, p.deep, 0.7],
        [p.rim + p.deep * 1.5 + p.field, p.deep * 0.3, 1.02],
      ];
      for (let k = 1; k < levels.length; k++) {
        const [A, B] = [
          loop(levels[k - 1][0], levels[k - 1][1]),
          loop(levels[k][0], levels[k][1]),
        ];
        const down = levels[k][1] - levels[k - 1][1];
        [vy, ux.map((q) => -q) as V, vy.map((q) => -q) as V, ux].forEach(
          (into, s) => {
            const t = (s + 1) % 4;
            const way = unit(add(n, into, down ? Math.sign(down) * 1.1 : 0));
            const [ka, kb] = [levels[k - 1][2], levels[k][2]];
            b.flat([A[s], A[t], B[t], B[s]], way, down ? [ka, ka, kb, kb] : 1);
          },
        );
      }
      const [inset, d, k] = levels.at(-1)!;
      b.flat(loop(inset, d), n, k * (0.97 + 0.06 * chance(i, j, ...o)));
    }
}
const cube = (
  w: number,
  h: number,
  d: number,
  taper = 0,
): [V[], number[][]] => {
  const [x, y, z] = [w / 2, h / 2, d / 2];
  const t = 1 - taper;
  return [
    [
      [-x * t, -y, -z * t],
      [x * t, -y, -z * t],
      [x * t, -y, z * t],
      [-x * t, -y, z * t],
      [-x, y, -z],
      [x, y, -z],
      [x, y, z],
      [-x, y, z],
    ],
    [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [1, 2, 6, 5],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
    ],
  ];
};
/** Rises towards +z, like slope0 of the engine. */
const ramp = (w: number, h: number, d: number): [V[], number[][]] => {
  const [x, y, z] = [w / 2, h / 2, d / 2];
  return [
    [
      [-x, -y, -z],
      [x, -y, -z],
      [x, -y, z],
      [-x, -y, z],
      [-x, y, z],
      [x, y, z],
    ],
    [
      [0, 1, 2, 3],
      [3, 2, 5, 4],
      [0, 1, 5, 4],
      [0, 3, 4],
      [1, 2, 5],
    ],
  ];
};

// ---------------------------------------------------------------- turned forms
type Row = { r: number; y: number; n: [number, number]; k?: number };
/** Turned around y. `wave` changes the radius around it, for flutes and staves. */
function turnedForm(
  b: Bench,
  [w, d]: [number, number],
  rows: Row[],
  sides: number,
  wave: (a: number, y: number) => number = () => 1,
  shade: (i: number) => number = () => 1,
) {
  const ring = (row: Row) =>
    Array.from({ length: sides + 1 }, (_, i) => {
      const a = (i / sides) * tau;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const k = row.r * wave(a, row.y);
      return b.point(
        [(c * k * w) / 2, row.y, (s * k * d) / 2],
        [(c * row.n[0]) / w, row.n[1] / ((w + d) / 2), (s * row.n[0]) / d],
        (row.k ?? 1) * shade(i % sides),
      );
    });
  for (let k = 0; k + 1 < rows.length; k++) {
    if (rows[k].r === rows[k + 1].r && rows[k].y === rows[k + 1].y) continue;
    const [A, B] = [ring(rows[k]), ring(rows[k + 1])];
    for (let i = 0; i < sides; i++) b.face(A[i], A[i + 1], B[i + 1], B[i]);
  }
  const ends: [Row, number][] = [
    [rows[0], -1],
    [rows[rows.length - 1], 1],
  ];
  for (const [row, up] of ends) {
    if (row.r < 0.01) continue;
    const rim = Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * tau;
      const k = row.r * wave(a, row.y);
      return b.point(
        [(Math.cos(a) * k * w) / 2, row.y, (Math.sin(a) * k * d) / 2],
        [0, up, 0],
        row.k,
      );
    });
    const mid = b.point([0, row.y, 0], [0, up, 0], row.k);
    rim.forEach((p, i) => b.face(mid, p, rim[(i + 1) % sides]));
  }
}
const around = (w: number) =>
  w < 0.35 ? 8 : w < 1 ? 12 : w < 3 ? 18 : w < 7 ? 28 : 40;
/** Radius and height as shares, from below, with soft light along the outline. */
function outline(h: number, points: [number, number, number?][]): Row[] {
  const at = points.map(([r, y, k]) => ({ r, y: (y - 0.5) * h, k }));
  const out: Row[] = [];
  for (let i = 0; i + 1 < at.length; i++) {
    const [p, q] = [at[i], at[i + 1]];
    const l = Math.hypot(q.y - p.y, q.r - p.r) || 1;
    const n: [number, number] = [(q.y - p.y) / l, -(q.r - p.r) / l];
    out.push({ ...p, n }, { ...q, n });
  }
  // Points that turn only a little share their light.
  for (let i = 1; i + 1 < out.length; i += 2) {
    const [a, c] = [out[i].n, out[i + 1].n];
    if (a[0] * c[0] + a[1] * c[1] > 0.55)
      out[i].n = out[i + 1].n = [a[0] + c[0], a[1] + c[1]];
  }
  return out;
}
function post(b: Bench, p: Block, [w, h, d]: V) {
  const wide = Math.max(w, d);
  const thin = Math.min(w, d);
  const sides = around(wide);
  const stone =
    /Marble|Concrete|Granite|Slate|Cobblestone|Limestone|Sandstone|Rock|Pavement|Plaster/.test(
      p.material,
    );
  const edge = Math.min(0.14, thin * 0.12, h * 0.3);
  const e = edge / (thin / 2);
  const f = edge / h;
  const plainRows = outline(h, [
    [1 - e, 0],
    [1, f],
    [1, 1 - f],
    [1 - e, 1],
  ]);
  if (p.plain) return turnedForm(b, [w, d], plainRows, sides);
  if (/^Wood$/.test(p.material) && h > thin * 3.4 && thin < 1.3 && h > 1.4) {
    // A turned leg: foot, waist, belly, rings.
    const rows: [number, number, number?][] = [
      [0.62, 0, 0.8],
      [0.8, 0.03],
      [0.8, 0.07],
      [0.5, 0.1, 0.8],
      [0.62, 0.2],
      [0.94, 0.42],
      [1, 0.55, 1.08],
      [0.86, 0.7],
      [0.6, 0.78, 0.85],
      [0.95, 0.8],
      [0.95, 0.84, 1.08],
      [0.66, 0.86, 0.8],
      [1, 0.89],
      [1, 1],
    ];
    return turnedForm(b, [w, d], outline(h, rows), Math.max(10, sides));
  }
  if (stone && h > thin * 3.2 && thin > 1.2) {
    // A column: flutes with rounded ends, and it grows thinner towards the top.
    const flutes = 14;
    const lean = (y: number) => 1 - 0.1 * (y / h + 0.5) ** 2;
    const cut = (y: number) => clamp((h / 2 - Math.abs(y) - 0.25) / 0.3, 0, 1);
    const n = flutes * 4;
    const rows = [0, 0.012, 0.03, 0.5, 0.97, 0.988, 1].map(
      (t) => ({ r: 1, y: (t - 0.5) * h, n: [1, 0.04] }) as Row,
    );
    return turnedForm(
      b,
      [w, d],
      rows,
      n,
      (a, y) =>
        lean(y) *
        (1 - 0.055 * cut(y) * Math.abs(Math.cos((a * flutes) / 2)) ** 0.7),
      (i) => (i % 4 === 0 ? 0.78 : i % 4 === 2 ? 1.05 : 0.95),
    );
  }
  if (p.material === "WoodPlanks" && h > 0.8) {
    // Staves of a barrel, each in a shade of its own.
    const staves = Math.max(8, Math.round((wide * Math.PI) / 1.1));
    const own = (i: number) => 0.9 + 0.2 * chance(Math.floor(i / 3), staves, h);
    return turnedForm(
      b,
      [w, d],
      plainRows,
      staves * 3,
      (a) => (Math.abs(((a / tau) * staves + 1e-6) % 1) < 0.02 ? 0.985 : 1),
      (i) => (i % 3 === 0 ? 0.55 : own(i)),
    );
  }
  if (p.material === "Fabric") {
    if (h < 0.4) {
      // A round rug: border and rings.
      const rings: [number, number, number?][] = [
        [1, 0],
        [1, 0.7, 0.8],
        [0.985, 1, 0.8],
        [0.95, 1, 0.8],
        [0.945, 1, 1.12],
        [0.9, 1, 1.12],
        [0.895, 1],
      ];
      return turnedForm(b, [w, d], outline(h, rings), Math.max(24, sides));
    }
    // A roll of cloth: ends wound up, sides not quite even.
    const wave = (a: number, y: number) =>
      1 + 0.02 * Math.sin(a * 3 + y * 2 + w * 9) - 0.02 * Math.cos(a * 5 + y);
    const turns: [number, number, number?][] = [
      [0.2, 0.012, 0.6],
      [0.45, 0, 0.9],
      [0.5, 0.012, 0.6],
      [0.72, 0, 0.95],
      [0.77, 0.012, 0.65],
      [0.94, 0, 1],
      [1, 0.04],
      [1, 0.96],
      [0.94, 1, 1],
      [0.77, 0.988, 0.65],
      [0.72, 1, 0.95],
      [0.5, 0.988, 0.6],
      [0.45, 1, 0.9],
      [0.2, 0.988, 0.6],
    ];
    if (wide > 0.5)
      return turnedForm(
        b,
        [w, d],
        outline(
          h,
          wide > 1.6
            ? turns
            : [
                turns[1],
                turns[4],
                turns[5],
                ...turns.slice(6, 9),
                turns[9],
                turns[12],
              ],
        ),
        Math.min(16, sides),
        wave,
      );
    return turnedForm(b, [w, d], plainRows, sides, wave);
  }
  if (h < 0.75 && wide > 1.8) {
    // A top or a foot: the edge is moulded.
    const m = Math.min(0.12, wide * 0.03) / (thin / 2);
    const rows: [number, number, number?][] = [
      [1 - m * 1.6, 0, 0.8],
      [1 - m * 0.6, 0.3, 0.85],
      [1 - m * 0.6, 0.42, 0.85],
      [1, 0.55],
      [1, 0.86, 1.06],
      [1 - m * 0.7, 1, 1.06],
    ];
    return turnedForm(b, [w, d], outline(h, rows), sides);
  }
  turnedForm(b, [w, d], plainRows, sides);
}
function globe(b: Bench, [w, h, d]: V) {
  const wide = Math.max(w, h, d);
  const [n, m] = wide < 0.5 ? [8, 5] : wide < 1.6 ? [14, 8] : [22, 12];
  const rows = Array.from({ length: m + 1 }, (_, i) => {
    const t = (i / m) * Math.PI;
    return Array.from({ length: n + 1 }, (_, j) => {
      const a = (j / n) * tau;
      const v: V = [
        Math.sin(t) * Math.cos(a),
        Math.cos(t),
        Math.sin(t) * Math.sin(a),
      ];
      return b.point(
        [(v[0] * w) / 2, (v[1] * h) / 2, (v[2] * d) / 2],
        [v[0] / w, v[1] / h, v[2] / d],
      );
    });
  });
  for (let i = 0; i < m; i++)
    for (let j = 0; j < n; j++)
      b.face(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
}

// ----------------------------------------------------------------------- cloth
/** A net of points whose light follows its shape. */
function net(b: Bench, rows: { at: V; k?: number }[][], out: (p: V) => V) {
  const last = rows.length - 1;
  const n = rows[0].length;
  const ids = rows.map((row, i) =>
    row.map(({ at, k }, j) => {
      const u = sub(row[Math.min(n - 1, j + 1)].at, row[Math.max(0, j - 1)].at);
      const v = sub(
        rows[Math.min(last, i + 1)][j].at,
        rows[Math.max(0, i - 1)][j].at,
      );
      let way = unit(cross(u, v));
      if (!Math.hypot(...cross(u, v))) way = unit(out(at));
      if (dot(way, out(at)) < 0) way = way.map((q) => -q) as V;
      return b.point(at, way, k);
    }),
  );
  for (let i = 0; i < last; i++)
    for (let j = 0; j + 1 < n; j++)
      b.face(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1], ids[i + 1][j]);
}
/** Clothes on a hanger, a sack, a towel: shoulders above, folds below. */
function hanging(b: Bench, [w, h, d]: V, own: number) {
  const thin = Math.min(w, d);
  const sides = Math.max(w, d) > 1.2 ? 20 : 14;
  const folds = 3 + Math.floor(own * 3);
  const rows = [0, 0.03, 0.09, 0.2, 0.45, 0.72, 1].map((t, i) => {
    const wide =
      i === 0 ? 0.3 : i === 1 ? 0.62 : i === 2 ? 0.9 : 0.96 + 0.04 * t;
    return Array.from({ length: sides + 1 }, (_, j) => {
      const a = (j / sides) * tau;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const box = (v: number) => Math.sign(v) * Math.abs(v) ** 0.62;
      const wave = Math.sin(a * folds + own * 9 + t * 0.8);
      const deep = 0.2 * t ** 0.8 * wave;
      const low = i === 6 ? 0.03 * h * Math.sin(a * 2 + own * 20) : 0;
      return {
        at: [
          ((box(c) * w) / 2) * wide * (1 + deep * (w > thin * 1.4 ? 0.12 : 1)),
          h / 2 - t * h + low,
          ((box(s) * d) / 2) * wide * (1 + deep * (d > thin * 1.4 ? 0.12 : 1)),
        ] as V,
        k: 1 + 0.2 * t * wave,
      };
    });
  });
  net(b, rows, (p) => [p[0] / w, 0.1, p[2] / d]);
  // Nobody looks into it from below.
  const rim = rows
    .at(-1)!
    .slice(0, -1)
    .map(({ at }) => b.point(add(at, [0, 0.02, 0]), [0, -1, 0], 0.4));
  const mid = b.point([0, -h / 2 + 0.1, 0], [0, -1, 0], 0.3);
  rim.forEach((p, i) => b.face(mid, p, rim[(i + 1) % rim.length]));
}
/** A curtain, a banner, a cloth over a line. */
function draped(b: Bench, [w, h, d]: V, own: number) {
  const along = w >= d;
  const [wide, thick] = along ? [w, d] : [d, w];
  const n = clamp(Math.round(wide / 0.28), 6, 48);
  const folds = Math.max(2, Math.round(wide / (0.9 + own * 0.5)));
  const deep = clamp(wide * 0.05, 0.06, 0.22);
  for (const side of [-1, 1]) {
    const rows = [0, 0.12, 0.5, 1].map((t) =>
      Array.from({ length: n + 1 }, (_, j) => {
        const u = j / n;
        const wave =
          Math.sin(u * folds * tau + own * 9 + t * 0.5) +
          0.35 * Math.sin(u * folds * 2.3 * tau + own * 5);
        const z = side * (thick / 2) + wave * deep * (0.35 + 0.65 * t);
        const x = (u - 0.5) * wide * (1 - 0.03 * Math.sin(t * 3));
        const y = h / 2 - t * h + (t === 1 ? 0.03 * wave * Math.min(h, 3) : 0);
        return {
          at: (along ? [x, y, z] : [z, y, x]) as V,
          k: 1 + side * 0.16 * wave,
        };
      }),
    );
    net(b, rows, () => (along ? [0, 0, side] : [side, 0, 0]));
  }
}
/** Stuffed: seats, pillows, cushions, bags. */
function stuffed(b: Bench, [w, h, d]: V, own: number) {
  const small = Math.max(w, h, d) < 0.9;
  const n = small ? 2 : 4;
  const hard = clamp(Math.max(w, h, d) / Math.min(w, h, d), 1, 4);
  const power = small ? 4 : 5 + hard * 1.5;
  for (let axis = 0; axis < 3; axis++)
    for (const side of [-1, 1]) {
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
      const rows = Array.from({ length: n + 1 }, (_, i) =>
        Array.from({ length: n + 1 }, (_, j) => {
          const p: V = [0, 0, 0];
          p[axis] = side;
          // Points crowd at the seams.
          const near = (t: number) =>
            Math.sin(((t / n) * 2 - 1) * (Math.PI / 2) * 0.98) /
            Math.sin((Math.PI / 2) * 0.98);
          p[u] = near(i);
          p[v] = near(j);
          const l =
            p.reduce((s, q) => s + Math.abs(q) ** power, 0) ** (1 / power);
          const seam = Math.max(Math.abs(p[u]), Math.abs(p[v])) > 0.99;
          const crease = small
            ? 0
            : 0.025 *
              Math.sin(p[u] * 5 + own * 9) *
              Math.sin(p[v] * 4 + own * 5);
          return {
            at: p.map(
              (q, k) =>
                (((q / l) * [w, h, d][k]) / 2) *
                (1 + crease - (seam ? 0.02 : 0)),
            ) as V,
            k: seam ? 0.72 : 1.02,
          };
        }),
      );
      net(b, rows, (p) => {
        const o: V = [p[0] / w / 5, p[1] / h / 5, p[2] / d / 5];
        o[axis] += side;
        return o;
      });
    }
}

// ---------------------------------------------------------------------- blocks
function boards(b: Bench, p: Block, size: V) {
  const order = [0, 1, 2].sort((x, y) => size[y] - size[x]);
  // Upright bodies are boarded upright, everything else along its length.
  const [long, across] = [order[0], order[1]];
  const n = clamp(Math.round(size[across] / 1.15), 1, 24);
  const wide = size[across] / n;
  const own = b.base;
  for (let i = 0; i < n; i++) {
    const s = [...size] as V;
    s[across] = wide - 0.012;
    const at: V = [0, 0, 0];
    at[across] = (i + 0.5) * wide - size[across] / 2;
    const thin = Math.min(...s);
    const k = 0.86 + 0.24 * chance(i, ...p.at, size[long]);
    b.base = own.map((v) => v * k) as V;
    const [verts, sides] = cube(...s);
    solid(
      b,
      verts.map((v) => add(v, at)),
      sides,
      clamp(thin * 0.16, 0.012, 0.055),
      {
        worn: thin > 0.18 && size[long] > 3 ? 0.16 : 0,
      },
    );
  }
  b.base = own;
}
/** A thick block that leans is broken or stacked wood, no piece of furniture. */
const chunk = (p: Block, thin: number) =>
  thin > 1.1 &&
  [p.tilt?.[0] ?? 0, p.tilt?.[2] ?? 0].some((v) => {
    const off = Math.abs(v) % 90;
    return Math.min(off, 90 - off) > 5;
  });
function box(b: Bench, p: Block, size: V, own: number, low: number) {
  const [w, h, d] = size;
  const thin = Math.min(w, h, d);
  const long = Math.max(w, h, d);
  if (thin < 0.075) {
    const [verts, sides] = cube(w, h, d);
    return solid(b, verts, sides, 0);
  }
  if (!p.plain && p.material === "Fabric") {
    if (
      h > 1.2 &&
      h > Math.max(w, d) * 0.75 &&
      Math.min(w, d) < 0.36 &&
      Math.max(w, d) > 0.9
    )
      return draped(b, size, own);
    if (h > 1.3 && h > Math.max(w, d) * 1.1) return hanging(b, size, own);
    if (thin >= 0.3) return stuffed(b, size, own);
    if (h < 0.3 && Math.min(w, d) > 4) {
      // A carpet: hem and border.
      const [verts, sides] = cube(w, h, d);
      solid(b, verts, sides, h * 0.4);
      const ring = (k: number): V[] => [
        [-w / 2 + k, h / 2 + 0.012, -d / 2 + k],
        [w / 2 - k, h / 2 + 0.012, -d / 2 + k],
        [w / 2 - k, h / 2 + 0.012, d / 2 - k],
        [-w / 2 + k, h / 2 + 0.012, d / 2 - k],
      ];
      for (const [a, c, k] of [
        [0.1, 0.35, 0.7],
        [0.6, 0.72, 1.35],
      ]) {
        const [A, B] = [ring(a), ring(c)];
        A.forEach((v, i) =>
          b.flat([v, A[(i + 1) % 4], B[(i + 1) % 4], B[i]], [0, 1, 0], k),
        );
      }
      return;
    }
  }
  if (!p.plain && p.material === "WoodPlanks" && long > 1.2)
    return boards(b, p, size);
  const wood = /^Wood/.test(p.material);
  const metal = /Metal|DiamondPlate/.test(p.material);
  const stone =
    /Marble|Concrete|Granite|Slate|Cobblestone|Brick|Sand|Ice|Snow|Limestone|Rock|Pavement|Plaster/.test(
      p.material,
    );
  const r = clamp(
    thin * (wood ? 0.13 : metal ? 0.12 : stone ? 0.14 : 0.18),
    0.015,
    stone ? 0.16 : metal ? 0.07 : 0.11,
  );
  // Legs grow thinner towards the floor.
  const leg = !p.plain && wood && h > 1.1 && Math.max(w, d) < 0.8 && low < 0.45;
  const [verts, sides] = cube(w, h, d, leg ? 0.28 : 0);
  solid(b, verts, sides, r, {
    worn:
      thin > 0.2 && long > 1.8 && !p.plain
        ? wood
          ? 0.2
          : metal
            ? 0.28
            : stone
              ? 0.1
              : 0.07
        : 0,
    chip: stone && long > 1 ? 0.6 : 0,
    panel:
      // A joiner frames doors and chests, no beam of a house and nothing giant.
      p.plain ||
      leg ||
      (wood && chunk(p, thin)) ||
      !(wood || metal) ||
      thin < 0.09 ||
      (wood && (long > 24 || thin > 5.5))
        ? undefined
        : (n, fw, fh) => {
            if (Math.abs(n[1]) > 0.5) return;
            const least = metal ? 1.3 : 1.25;
            if (fw < least || fh < least) return;
            const cells: [number, number] = metal
              ? [
                  Math.max(1, Math.round(fw / 5)),
                  Math.max(1, Math.round(fh / 8)),
                ]
              : [
                  Math.max(1, Math.round(fw / 2.6)),
                  Math.max(1, Math.round(fh / 3.6)),
                ];
            const near = Math.min(fw / cells[0], fh / cells[1]);
            // Never deeper than the board is thick.
            const depth = Math.abs(n[0]) > 0.5 ? w : d;
            const deep = Math.min(metal ? 0.05 : 0.09, depth * 0.25);
            return {
              cells,
              rim: Math.min(metal ? 0.16 : 0.32, near * 0.17),
              deep,
              field: metal ? 0.03 : Math.min(0.2, near * 0.1),
            };
          },
  });
}
/** Stone as it lies about outside: no hewn block stands at an angle like that. */
const found = (p: Block, [w, h, d]: V) => {
  const [thin, , long] = [w, h, d].sort((a, b) => a - b);
  const leans = (v = 0) => Math.abs(Math.sin((v * Math.PI) / 90)) > 0.12;
  return (
    /^(Rock|Slate|Granite|Basalt|Limestone|Sandstone|Cobblestone)$/.test(
      p.material,
    ) &&
    !p.plain &&
    long > 0.9 &&
    thin > long * 0.22 &&
    (leans(p.tilt?.[0]) || leans(p.tilt?.[2]))
  );
};
/**
 * A boulder: rounded by weather, split along a few planes. Every split face is
 * flat with a worn ridge, no two have the same outline.
 */
function boulder(b: Bench, [w, h, d]: V, own: number) {
  const seed = own * 977;
  const long = Math.max(w, h, d);
  const n = long < 2 ? 5 : long < 6 ? 8 : 11;
  const splits = Array.from({ length: 11 }, (_, i) => {
    // Spread evenly over the ball, then pushed about.
    const y = 1 - (2 * (i + 0.5)) / 11;
    const a = i * 2.39996 + chance(seed, i, 1) * 0.9;
    const r = Math.sqrt(1 - y * y);
    const way = unit([
      Math.cos(a) * r + (chance(seed, i, 2) - 0.5) * 0.5,
      y + (chance(seed, i, 3) - 0.5) * 0.4,
      Math.sin(a) * r + (chance(seed, i, 4) - 0.5) * 0.5,
    ]);
    return { way, far: 0.74 + 0.24 * chance(seed, i, 5) };
  });
  const bump = (p: V, f: number, k: number) =>
    Math.sin(p[0] * f + seed + k) *
    Math.sin(p[1] * f * 1.13 + seed * 0.7 + k) *
    Math.sin(p[2] * f * 0.91 + seed * 1.3 + k);
  const spot = (way: V) => {
    const u = unit(way);
    const round =
      (Math.abs(u[0]) ** 3.4 + Math.abs(u[1]) ** 3.4 + Math.abs(u[2]) ** 3.4) **
      (-1 / 3.4);
    let [far, next, normal] = [round, 9, u];
    for (const s of splits) {
      const along = dot(u, s.way);
      if (along < 0.05) continue;
      const at = s.far / along;
      if (at < far) [next, far, normal] = [far, at, s.way];
      else next = Math.min(next, at);
    }
    far *= 1 + bump(u, 7, 1) * 0.035 + bump(u, 15, 2) * 0.018;
    // Ridges are worn pale, the flat of a split keeps its grain.
    const ridge = clamp(1 - (next - far) / 0.05, 0, 1);
    return {
      at: [(u[0] * far * w) / 2, (u[1] * far * h) / 2, (u[2] * far * d) / 2],
      normal: unit([
        normal[0] / w + (u[0] * 0.22) / w + bump(u, 11, 3) * 0.12 * (1 / w),
        normal[1] / h + (u[1] * 0.22) / h + bump(u, 13, 4) * 0.12 * (1 / h),
        normal[2] / d + (u[2] * 0.22) / d + bump(u, 12, 5) * 0.12 * (1 / d),
      ]),
      k: 0.93 + ridge * 0.13 + bump(u, 9, 6) * 0.14 + bump(u, 23, 7) * 0.08,
    } as { at: V; normal: V; k: number };
  };
  for (let side = 0; side < 6; side++) {
    const axis = side >> 1;
    const sign = side % 2 ? 1 : -1;
    const ids = Array.from({ length: (n + 1) ** 2 }, (_, i) => {
      const [u, v] = [i % (n + 1), Math.floor(i / (n + 1))].map((q) =>
        Math.tan(((q / n) * 2 - 1) * (Math.PI / 4)),
      );
      const way: V = [0, 0, 0];
      way[axis] = sign;
      way[(axis + 1) % 3] = u;
      way[(axis + 2) % 3] = v;
      const p = spot(way);
      return b.point(p.at, p.normal, p.k);
    });
    for (let v = 0; v < n; v++)
      for (let u = 0; u < n; u++) {
        const i = v * (n + 1) + u;
        b.face(ids[i], ids[i + 1], ids[i + n + 2], ids[i + n + 1]);
      }
  }
}
/** Turns a lying or sloped form into an upright one: its size and its tilt. */
function upright(p: Block): { form: string; size: V; tilt?: number[][] } {
  const [w, h, d] = p.size as V;
  const f = p.form ?? "box";
  if (f === "roundX")
    return { form: "round", size: [h, w, d], tilt: [[0, 0, 90]] };
  if (f === "roundZ")
    return { form: "round", size: [w, d, h], tilt: [[90, 0, 0]] };
  if (f.startsWith("slope")) {
    const q = Number(f[5]);
    return {
      form: "ramp",
      size: q % 2 ? [d, h, w] : [w, h, d],
      tilt: [[0, -90 * q, 0]],
    };
  }
  return { form: f, size: [w, h, d] };
}
const times = (a: number[], b: number[]) =>
  [0, 1, 2].flatMap((r) =>
    [0, 1, 2].map((c) =>
      [0, 1, 2].reduce((s, k) => s + a[r * 3 + k] * b[k * 3 + c], 0),
    ),
  );

/** Parts that stay what they are: light, studs, panes one looks through. */
export const stays = (p: { material: string; size: number[] }) =>
  ["Neon", "ForceField", "Plastic", "Grass", "Snow", "Sand"].includes(
    p.material,
  ) ||
  /^Glass\d\d/.test(p.material) ||
  (p.material === "Glass" && Math.max(...p.size) > 1.6);
const known = new Set<string>(["box", ...forms]);
export function blocksOf(lines: readonly string[]): Block[] {
  return lines.map((text) => {
    const [written, at, size, color, material, tilt] = text.split("|");
    const form = meantForm(written, size.split(",").map(Number));
    if (!known.has(form)) throw Error("Unknown form " + form);
    return {
      ...(form === "box" ? {} : { form: form as Form }),
      at: at.split(",").map(Number),
      size: size.split(",").map(Number),
      color,
      material: meantStuff(
        form,
        material,
        size.split(",").map(Number),
        tilt?.split(",").map(Number),
      ),
      ...(tilt ? { tilt: tilt.split(",").map(Number) } : {}),
    };
  });
}
/**
 * Things are made by the joiner, bodies are not: three balls or more that are the
 * larger half of a model get one skin instead (library/world/skin).
 */
export function craftable(lines: readonly string[]) {
  const balls = lines.filter((l) => /^(ball|egg)\|/.test(l)).length;
  if (balls >= 3 && balls * 2 > lines.length) return false;
  return blocksOf(lines).some((p) => !stays(p));
}

/** Distance from a point to a block, inside of it negative. */
export function gauge(p: Block) {
  const r = p.tilt ? spin(p.tilt) : undefined;
  const [hx, hy, hz] = p.size.map((v) => v / 2);
  const [cx, cy, cz] = p.at;
  const reach = Math.hypot(hx, hy, hz);
  // A boulder does not fill its block, inside is only what is inside of it for sure.
  const stone =
    (p.form ?? "box") === "box" && found(p, [hx * 2, hy * 2, hz * 2]);
  return (x: number, y: number, z: number) => {
    let [a, b, c] = [x - cx, y - cy, z - cz];
    const far = Math.hypot(a, b, c) - reach;
    if (far > 1.2) return far;
    if (r)
      [a, b, c] = [
        r[0] * a + r[3] * b + r[6] * c,
        r[1] * a + r[4] * b + r[7] * c,
        r[2] * a + r[5] * b + r[8] * c,
      ];
    if (stone)
      return (Math.hypot(a / hx, b / hy, c / hz) - 0.68) * Math.min(hx, hy, hz);
    const [qx, qy, qz] = [Math.abs(a) - hx, Math.abs(b) - hy, Math.abs(c) - hz];
    return (
      Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) +
      Math.min(Math.max(qx, qy, qz), 0)
    );
  };
}
/** Shadows where things meet, and dust near the ground. They live in the colours. */
function shadows(b: Bench, blocks: Block[], ground: boolean) {
  const all = blocks.map(gauge);
  const solid_ = blocks.map(
    (p) => p.material !== "Glass" && Math.min(...p.size) > 0.04,
  );
  for (const h of b.heaps.values()) {
    // What sticks in another block or stands on the ground is seen by nobody.
    const within = h.at.map((p, i) => {
      if (ground && p[1] < 0.02 && h.normal[i][1] < -0.7) return -2;
      for (let k = 0; k < all.length; k++)
        if (
          k !== h.own[i] &&
          solid_[k] &&
          !/^(round|ball|egg|slope)/.test(blocks[k].form ?? "") &&
          !(blocks[k].material === "Fabric" && !blocks[k].plain) &&
          all[k](...p) < -0.02
        )
          return k;
      return -1;
    });
    h.faces = h.faces.filter((_, i) => {
      const t = i - (i % 3);
      const [x, y, z] = [0, 1, 2].map((k) => within[h.faces[t + k]]);
      return x === -1 || x !== y || y !== z;
    });
  }
  /** How much light reaches a point, 1 is all of it. */
  const light = (p: V, n: V, own: number) => {
    let open = 1;
    for (const [far, weight] of [
      [0.18, 0.2],
      [0.5, 0.17],
      [1, 0.12],
    ]) {
      const [x, y, z] = add(p, n, far);
      let d = ground ? Math.max(0, y) : far;
      for (let k = 0; k < all.length && d > 0; k++)
        if (k !== own && solid_[k]) d = Math.min(d, all[k](x, y, z));
      open -= clamp(1 - d / far, 0, 1) * weight;
    }
    return open;
  };
  for (const [material, h] of b.heaps) {
    if (material === "Glass") continue;
    const open = h.at.map((p, i) => light(p, h.normal[i], h.own[i]));
    fade(h, open, light);
    for (let i = 0; i < h.at.length; i++) {
      const n = h.normal[i];
      const up = 1 + 0.05 * Math.max(0, n[1]) - 0.12 * Math.max(0, -n[1]);
      const dark = 1 - open[i];
      const c = h.color[i];
      // Shadows keep their colour instead of turning grey.
      h.color[i] = [
        clamp(c[0] * (open[i] * up + dark * 0.06), 0, 1),
        clamp(c[1] * open[i] * up, 0, 1),
        clamp(c[2] * (open[i] * up + dark * 0.02), 0, 1),
      ];
    }
  }
}
/**
 * A shadow reaches one stud. On a long side without points in between it would
 * run to the other end, a mast of 40 studs would be grey up to half its height.
 */
function fade(
  h: Heap,
  open: number[],
  light: (p: V, n: V, own: number) => number,
) {
  const reach = 1.2;
  const cuts = new Map<string, number>();
  // Two dark corners would cut each other's sides for ever, closer and closer to
  // the side between them. A point that came from two cuts makes no more.
  const born: number[] = h.at.map(() => 0);
  /** The point where the shadow of the end i is over, -1 if there is none. */
  const cut = (i: number, j: number) => {
    const key = i + "," + j;
    const known = cuts.get(key);
    if (known !== undefined) return known;
    let id = -1;
    const long = Math.hypot(...sub(h.at[j], h.at[i]));
    const age = Math.max(born[i], born[j]);
    if (long > reach * 3 && age < 2) {
      const t = reach / long;
      const between = (a: V, c: V) => add(a, sub(c, a), t);
      const at = between(h.at[i], h.at[j]);
      const n = unit(between(h.normal[i], h.normal[j]));
      const lit = light(at, n, h.own[i]);
      if (lit - open[i] > 0.05) {
        id = h.at.push(at) - 1;
        h.normal.push(n);
        h.color.push(between(h.color[i], h.color[j]));
        h.own.push(h.own[i]);
        open.push(lit);
        born.push(age + 1);
      }
    }
    cuts.set(key, id);
    return id;
  };
  const todo = h.faces;
  const done: number[] = [];
  while (todo.length) {
    const [c, b, a] = [todo.pop()!, todo.pop()!, todo.pop()!];
    let best: number[] | undefined;
    let longest = 0;
    for (const [i, j, k] of [
      [a, b, c],
      [b, c, a],
      [c, a, b],
    ]) {
      const long = Math.hypot(...sub(h.at[j], h.at[i]));
      if (long <= longest) continue;
      const id = cut(i, j);
      const other = id < 0 ? cut(j, i) : -1;
      if (id < 0 && other < 0) continue;
      longest = long;
      best = [i, j, k, id < 0 ? other : id];
    }
    if (!best) {
      done.push(a, b, c);
      continue;
    }
    const [i, j, k, m] = best;
    todo.push(i, m, k, m, j, k);
  }
  h.faces = done;
}
export type Crafted = Packed & { left?: number[] };
/** Few bytes for the game, in the order library/world/figures reads. */
export function pack(b: Bench, left: number[] = []): Crafted {
  const data: Buffer[] = [];
  const meshes: Packed["meshes"] = [];
  for (const [material, heap] of b.heaps) {
    // Larger ones are cut, every piece with its own points.
    for (let from = 0; from < heap.faces.length; from += most * 3) {
      const faces = heap.faces.slice(from, from + most * 3);
      const of = new Map<number, number>();
      const list: number[] = [];
      const small = faces.map((v) => {
        if (!of.has(v)) of.set(v, list.push(v) - 1);
        return of.get(v)!;
      });
      const low = [0, 1, 2].map((k) =>
        list.reduce((m, v) => Math.min(m, heap.at[v][k]), Infinity),
      );
      const high = [0, 1, 2].map((k) =>
        list.reduce((m, v) => Math.max(m, heap.at[v][k]), -Infinity),
      );
      const wide = high.map((v, k) => Math.max(1e-4, v - low[k]));
      const out = Buffer.alloc(list.length * 12 + small.length * 2);
      let o = 0;
      for (const v of list) {
        for (const k of [0, 1, 2])
          o = out.writeUInt16LE(
            Math.round(((heap.at[v][k] - low[k]) / wide[k]) * 65535),
            o,
          );
        for (const k of [0, 1, 2])
          o = out.writeInt8(Math.round(heap.normal[v][k] * 127), o);
        for (const k of [0, 1, 2])
          o = out.writeUInt8(Math.round(heap.color[v][k] * 255), o);
      }
      for (const v of small) o = out.writeUInt16LE(v, o);
      data.push(out);
      const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
      meshes.push({
        bone: 1,
        material,
        clear: material === "Glass" ? 0.3 : 0,
        low: low.map(r4),
        high: low.map((v, k) => r4(v + wide[k])),
        points: list.length,
        faces: small.length / 3,
      });
    }
  }
  return {
    bones: [["Body", 0, 0, 0, 0]],
    meshes,
    moves: [],
    stiff: true,
    ...(left.length ? { left } : {}),
    data: Buffer.concat(data).toString("base64"),
  };
}
/** What a block is made of afterwards: boards are wood that shows its own gaps. */
const stuff = (m: string) => (m === "WoodPlanks" ? "Wood" : m);
export function make(b: Bench, p: Block) {
  const { form, size, tilt } = upright(p);
  const own = chance(...p.at, ...p.size);
  let turn = p.tilt;
  if (tilt) {
    // Both turns as one: the bench takes a matrix through its angles.
    const m = times(p.tilt ? spin(p.tilt) : spin([0, 0, 0]), spin(tilt[0]));
    const x = Math.asin(clamp(-m[5], -1, 1));
    const flatly = Math.abs(m[5]) > 0.9999;
    turn = [
      x,
      flatly ? Math.atan2(-m[6], m[0]) : Math.atan2(m[2], m[8]),
      flatly ? 0 : Math.atan2(m[3], m[4]),
    ].map((v) => (v * 180) / Math.PI);
  }
  b.start(stuff(p.material), p.color, p.at, turn);
  const k = 0.96 + 0.08 * own;
  b.base = b.base.map((v) => v * k) as V;
  if (form === "ball" || form === "egg") globe(b, size);
  else if (form === "round") post(b, p, size);
  else if (form === "ramp") {
    const [verts, sides] = ramp(...size);
    solid(b, verts, sides, clamp(Math.min(...size) * 0.1, 0.01, 0.08));
  } else if (found(p, size)) boulder(b, size, own);
  else box(b, p, size, own, p.at[1] - p.size[1] / 2);
}
/** A model from its lines, as a mesh for each material. */
export function craft(blocks: Block[]): Crafted {
  const b = new Bench();
  const left: number[] = [];
  blocks.forEach((p, i) => {
    b.piece = i;
    if (stays(p)) left.push(i + 1);
    else make(b, p);
  });
  const low = Math.min(...blocks.map((p) => p.at[1] - p.size[1] / 2));
  shadows(b, blocks, low > -0.6 && low < 0.5);
  return pack(b, left);
}

/**
 * Something with limbs is made limb by limb. In one piece no leg could ever move:
 * every bone here is a part of the draft (P7) or the first one of a limb, and
 * whoever drives the limbs moves these meshes the way it moved the parts.
 */
export function craftLimbs(
  blocks: Block[],
  limbs: readonly { name: string; from: number; to: number }[],
): Crafted {
  const groups = new Map<number, number[]>();
  blocks.forEach((_, i) => {
    const limb = limbs.find((l) => i + 1 >= l.from && i + 1 <= l.to);
    // Legs and arms bend at the knee, so their pieces stay apart.
    const tag = !limb ? 0 : /^(Leg|Arm)/.test(limb.name) ? i + 1 : limb.from;
    groups.set(tag, [...(groups.get(tag) ?? []), i]);
  });
  return assembled(
    blocks,
    [...groups].map(([tag, of]) => ({ name: tag ? `P${tag}` : "", of })),
  );
}
type Group = { name: string; of: number[]; at?: number[] };
/** Groups of blocks, each a mesh on a bone of its own. Without a name it is the body. */
function assembled(blocks: Block[], groups: Group[], more: Block[][] = []) {
  const whole: Crafted = {
    bones: [["Body", 0, 0, 0, 0]],
    meshes: [],
    moves: [],
    stiff: true,
    data: "",
  };
  const data: Buffer[] = [];
  const left: number[] = [];
  groups.forEach(({ name, of, at = [0, 0, 0] }, g) => {
    if (!of.length) return;
    // A mesh counts from its bone, around which it turns.
    const home = (p: Block) => ({ ...p, at: p.at.map((v, k) => v - at[k]) });
    const made = craft(
      [...of.map((i) => blocks[i]), ...(more[g] ?? [])].map(home),
    );
    left.push(
      ...(made.left ?? [])
        .filter((n) => n <= of.length)
        .map((n) => of[n - 1] + 1),
    );
    if (!made.meshes.length) return;
    if (name) whole.bones.push([name, 1, at[0], at[1], at[2]]);
    whole.meshes.push(
      ...made.meshes.map((m) => ({
        ...m,
        bone: name ? whole.bones.length : 1,
      })),
    );
    data.push(Buffer.from(made.data, "base64"));
  });
  return {
    ...whole,
    ...(left.length ? { left } : {}),
    data: Buffer.concat(data).toString("base64"),
  };
}
/**
 * Something that drives keeps its wheels as wheels: they turn around their axle by
 * the way it went (role wheel in library/world/figures). A wheel stands on the ground,
 * is round to the side and has a twin over there. Nothing found, nothing changed.
 */
export function craftRolling(blocks: Block[]): Crafted {
  const near = (a: number, b: number, by: number) => Math.abs(a - b) < by;
  const tyres = blocks.flatMap((p, i) => {
    const [w, h, d] = p.size;
    return p.form === "roundX" &&
      !p.tilt?.some((v) => v) &&
      near(h, d, h * 0.05) &&
      w < h &&
      near(p.at[1], h / 2, h * 0.12)
      ? [{ i, p, r: h / 2 }]
      : [];
  });
  // Rims and caps lie inside of a tyre and are round too.
  const wheels = tyres.filter(
    (a) =>
      Math.abs(a.p.at[0]) > 0.2 &&
      tyres.some(
        (b) =>
          near(a.p.at[0], -b.p.at[0], 0.1) && near(a.p.at[2], b.p.at[2], 0.1),
      ),
  );
  // The front ones, the last ones and what is left between them.
  const rows = [...new Set(wheels.map((x) => Math.round(x.p.at[2] * 10)))].sort(
    (a, b) => a - b,
  );
  if (!rows.length || rows.length > 3) return craft(blocks);
  const own = new Set<number>();
  const extra: Block[][] = [[]];
  const groups: Group[] = wheels.map(({ p, r }) => {
    const inside = blocks.flatMap((q, i) =>
      near(q.at[0], p.at[0], p.size[0] * 0.8) &&
      Math.hypot(q.at[1] - p.at[1], q.at[2] - p.at[2]) < r * 0.9 &&
      Math.max(q.size[1], q.size[2]) <= r * 2.01 &&
      q.size[0] <= p.size[0] * 1.2
        ? [i]
        : [],
    );
    inside.forEach((i) => own.add(i));
    const side = Math.sign(p.at[0]);
    const row =
      ["F", "B", ""][
        rows.length === 1
          ? 0
          : [0, rows.length - 1].indexOf(rows.indexOf(Math.round(p.at[2] * 10)))
      ] ?? "";
    // A plain disc turns without anybody seeing it. Five spokes tell.
    const flat = inside.every((i) => blocks[i].form === "roundX");
    const outer = Math.max(
      ...inside.map((i) => side * blocks[i].at[0] + blocks[i].size[0] / 2),
    );
    extra.push(
      flat
        ? [0, 1, 2, 3, 4].map((k) => {
            const turn = (k * 72 * Math.PI) / 180;
            const out = r * 0.45;
            return {
              at: [
                side * outer,
                p.at[1] + Math.cos(turn) * out,
                p.at[2] + Math.sin(turn) * out,
              ],
              size: [r * 0.07, r * 0.42, r * 0.16],
              color: "8d949b",
              material: "Metal",
              tilt: [k * 72, 0, 0],
            } as Block;
          })
        : [],
    );
    return {
      name: `Wheel${row}${side > 0 ? "L" : "R"}`,
      of: inside,
      at: [...p.at],
    };
  });
  return assembled(
    blocks,
    [
      { name: "", of: blocks.map((_, i) => i).filter((i) => !own.has(i)) },
      ...groups,
    ],
    extra,
  );
}

// ------------------------------------------------------------------- buildings
/** A place on a wall: along it, above the floor, out of it into the room. */
export type Wall = (along: number, y: number, out: number) => V;
export const tint = (hex: string, k: number) =>
  tone(hex)
    .map((v) =>
      Math.round(clamp(v * k, 0, 1) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
/** A strip with an outline of its own, from below to above: skirting, rail, cornice. */
export function moulding(
  b: Bench,
  wall: Wall,
  [from, to]: [number, number],
  outline_: [number, number][],
  color: string,
  material = "Wood",
) {
  if (to - from < 0.05) return;
  b.piece = -1;
  b.start(material, color, [0, 0, 0]);
  const flat = wall(0, 0, 0);
  const way = (y: number, out: number) => sub(wall(0, y, out), flat);
  for (let i = 0; i + 1 < outline_.length; i++) {
    const [[o0, y0], [o1, y1]] = [outline_[i], outline_[i + 1]];
    const l = Math.hypot(o1 - o0, y1 - y0);
    if (l < 1e-6) continue;
    const n = way(-(o1 - o0) / l, (y1 - y0) / l);
    // What looks up catches light, what looks down lies in shade.
    const k = 1 + 0.16 * n[1] - (y1 === y0 ? 0.08 : 0);
    b.flat(
      [
        wall(from, y0, o0),
        wall(to, y0, o0),
        wall(to, y1, o1),
        wall(from, y1, o1),
      ],
      n,
      k,
    );
  }
}
/** A wall of framed panels, as many as fit. */
export function panels(
  b: Bench,
  wall: Wall,
  [from, to]: [number, number],
  [low, high]: [number, number],
  out: number,
  color: string,
  wide = 3,
) {
  const w = to - from;
  if (w < 0.1) return;
  b.piece = -1;
  b.start("Wood", color, [0, 0, 0]);
  const n = sub(wall(0, 0, 1), wall(0, 0, 0));
  const at = [
    wall(from, low, out),
    wall(to, low, out),
    wall(to, high, out),
    wall(from, high, out),
  ];
  if (w < 0.9) return b.flat(at, n);
  const cells = Math.max(1, Math.round(w / wide));
  panelled(b, at, n, {
    cells: [cells, 1],
    rim: Math.min(0.3, (w / cells) * 0.2),
    deep: 0.1,
    field: 0.18,
  });
}
/** A frame of thin moulding that lies on a wall. */
export function framed(
  b: Bench,
  wall: Wall,
  [from, to]: [number, number],
  [low, high]: [number, number],
  out: number,
  color: string,
) {
  b.piece = -1;
  b.start("Wood", color, [0, 0, 0]);
  const n = sub(wall(0, 0, 1), wall(0, 0, 0));
  const loop = (k: number, d: number): V[] => [
    wall(from + k, low + k, out + d),
    wall(to - k, low + k, out + d),
    wall(to - k, high - k, out + d),
    wall(from + k, high - k, out + d),
  ];
  const levels = [
    [0, 0],
    [0.04, 0.1],
    [0.12, 0.13],
    [0.2, 0.07],
    [0.27, 0.07],
    [0.3, 0],
  ];
  for (let i = 0; i + 1 < levels.length; i++) {
    const [A, B] = [
      loop(levels[i][0], levels[i][1]),
      loop(levels[i + 1][0], levels[i + 1][1]),
    ];
    const rise = levels[i + 1][1] - levels[i][1];
    for (let s = 0; s < 4; s++) {
      const t = (s + 1) % 4;
      const into = unit(sub(mean(A), mean([A[s], A[t]])));
      const side = unit(add(n, into, -Math.sign(rise) * 1.2 * (rise ? 1 : 0)));
      b.flat([A[s], A[t], B[t], B[s]], side, rise < 0 ? 0.72 : 1.02);
    }
  }
}
/** Blocks and strips of a building as one mesh. Rooms take their shadows from the floor. */
export function finish(
  b: Bench,
  blocks: Block[] = [],
  ground = false,
): Crafted {
  blocks.forEach((p, i) => {
    b.piece = i;
    make(b, p);
  });
  shadows(b, blocks, ground);
  return pack(b);
}
