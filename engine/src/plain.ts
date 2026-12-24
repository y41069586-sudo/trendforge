import { partsOf, type Line } from "./models.ts";
import { hull, spin } from "./shapes.ts";
import type { World } from "./world.ts";

/**
 * Finds what makes a map look unfinished although it is full: large walls with
 * nothing on them, and buildings dropped on a lawn that nothing belongs to.
 * It measures, it does not judge taste.
 */
export const limits = {
  /** Side of the largest empty square a wall may show, about two figures. */
  bare: 9,
  /** From this size on a thing is a building. */
  building: { wide: 11, tall: 9 },
  /** Things that have to stand within `near` studs of a building. */
  company: 2,
  near: 9,
};
const sides = ["front", "right", "back", "left"] as const;
type Box = {
  from: number[];
  to: number[];
  /** Undefined for roofs, spokes and round things. They never read as a wall. */
  tone?: string;
  /** Where a line along `depth` through (u, v) first meets a tilted part. */
  tilted?: { middle: number[]; half: number[]; turn: number[] };
};
const boxes = (lines: readonly Line[], k: number): Box[] =>
  partsOf(lines).map((p) => {
    const half = hull(p).map((v) => (v * k) / 2);
    return {
      from: p.offset.map((v, i) => v * k - half[i]),
      to: p.offset.map((v, i) => v * k + half[i]),
      tone:
        p.tilt || p.form === "ball" || p.form === "egg"
          ? undefined
          : p.color.join() + p.material,
      ...(p.tilt
        ? {
            tilted: {
              middle: p.offset.map((v) => v * k),
              half: p.size.map((v) => (v * k) / 2),
              turn: spin(p.tilt),
            },
          }
        : {}),
    };
  });
/** Outermost depth of a box along an axis at a point, undefined if it is missed. */
function face(
  b: Box,
  across: number,
  depth: number,
  near: number,
  u: number,
  v: number,
) {
  if (u < b.from[across] || u > b.to[across] || v < b.from[1] || v > b.to[1])
    return;
  if (!b.tilted) return near < 0 ? -b.from[depth] : b.to[depth];
  const { middle, half, turn } = b.tilted;
  const at = [0, v, 0];
  at[across] = u;
  const start = at.map((x, i) => (i === depth ? 0 : x - middle[i]));
  let [enter, leave] = [-Infinity, Infinity];
  for (let k = 0; k < 3; k++) {
    const way = turn[depth * 3 + k];
    const from = [0, 1, 2].reduce((s, i) => s + start[i] * turn[i * 3 + k], 0);
    if (Math.abs(way) < 1e-6) {
      if (Math.abs(from) > half[k]) return;
      continue;
    }
    const [a, c] = [(-half[k] - from) / way, (half[k] - from) / way];
    enter = Math.max(enter, Math.min(a, c));
    leave = Math.min(leave, Math.max(a, c));
  }
  if (enter > leave) return;
  return near < 0 ? -(middle[depth] + enter) : middle[depth] + leave;
}
/** Stands on a broad foot like a house, a tower or a stall, unlike a tree. */
const footed = (all: Box[]) => {
  const foot = all.filter((b) => b.from[1] < 2 && b.to[1] > 2);
  return [0, 2].every(
    (i) =>
      foot.length &&
      Math.max(...foot.map((b) => b.to[i])) -
        Math.min(...foot.map((b) => b.from[i])) >=
        0.55 *
          (Math.max(...all.map((b) => b.to[i])) -
            Math.min(...all.map((b) => b.from[i]))),
  );
};
/** The largest square of one part that each side of a model shows, in studs. */
export function bareSides(lines: readonly Line[], k = 1) {
  const all = boxes(lines, k);
  return sides.map((side, i) => {
    // Seen along z for front and back, along x for the two others.
    const [across, depth] = i % 2 ? [2, 0] : [0, 2];
    const near = i === 0 || i === 3 ? -1 : 1;
    const low = Math.min(...all.map((b) => b.from[across]));
    const high = Math.max(...all.map((b) => b.to[across]));
    const top = Math.min(90, Math.max(...all.map((b) => b.to[1])));
    const [cols, rows] = [Math.min(160, Math.ceil(high - low)), Math.ceil(top)];
    let most = 0;
    let above = new Int32Array(cols + 1);
    let kept = new Int32Array(cols + 1).fill(-1);
    for (let y = 0; y < rows; y++) {
      const row = new Int32Array(cols + 1);
      const seen = new Int32Array(cols + 1).fill(-1);
      for (let x = 0; x < cols; x++) {
        const [u, v] = [low + x + 0.5, y + 0.5];
        let front = -Infinity;
        for (const [j, b] of all.entries()) {
          const at = face(b, across, depth, near, u, v);
          if (at !== undefined && at > front) [front, seen[x]] = [at, j];
        }
        const same = (a: number) => a >= 0 && all[a].tone === all[seen[x]].tone;
        if (seen[x] < 0 || !all[seen[x]].tone) continue;
        const left = x > 0 ? x - 1 : -1;
        row[x] =
          left >= 0 && same(seen[left]) && same(kept[x]) && same(kept[left])
            ? 1 + Math.min(row[left], above[x], above[left])
            : 1;
        most = Math.max(most, row[x]);
      }
      above = row;
      kept = seen;
    }
    return { side, square: most };
  });
}
/** What to change on the map of a concept, one line per model or building. */
export function plainThings(w: World): string[] {
  const out: string[] = [];
  const models = w.site?.models ?? {};
  const told = new Set<string>();
  // Places on the way of a launch are seen from their open side only, and
  // from further away.
  const grounds = [
    ...w.rooms.map((r) => ({
      id: "Area " + r.id,
      set: r.area?.set ?? [],
      far: false,
    })),
    ...(w.site?.zones ?? []).map((z) => ({
      id: "Zone " + z.name,
      set: (z.place?.set ?? []).filter((s) => s.y < 6),
      far: true,
    })),
  ];
  for (const r of grounds) {
    const set = r.set.filter((s) => models[s.model]);
    const spots = set.map((s) => {
      const all = boxes(models[s.model], s.scale);
      const t = (s.turn * Math.PI) / 180;
      const [lo, hi] = [0, 2].reduce(
        ([a, b], i) => [
          [...a, Math.min(...all.map((x) => x.from[i]))],
          [...b, Math.max(...all.map((x) => x.to[i]))],
        ],
        [[], []] as number[][],
      );
      const corners = [lo[0], hi[0]].flatMap((x) =>
        [lo[1], hi[1]].map((z) => [
          s.at[0] + x * Math.cos(t) - z * Math.sin(t),
          s.at[1] + x * Math.sin(t) + z * Math.cos(t),
        ]),
      );
      const [xs, zs] = [0, 1].map((i) => corners.map((c) => c[i]));
      return {
        box: [
          Math.min(...xs),
          Math.max(...xs),
          Math.min(...zs),
          Math.max(...zs),
        ],
        wide: Math.min(hi[0] - lo[0], hi[1] - lo[1]),
        tall: Math.max(...all.map((b) => b.to[1])),
        footed: footed(all),
      };
    });
    for (const [i, s] of set.entries()) {
      const { box, wide, tall } = spots[i];
      if (!spots[i].footed) continue;
      const built =
        wide >= limits.building.wide && tall >= limits.building.tall;
      if (!told.has(s.model)) {
        const bare = bareSides(models[s.model], s.scale).filter(
          (b) => b.square >= limits.bare && (!r.far || b.side === "front"),
        );
        if (bare.length) {
          told.add(s.model);
          out.push(
            `Model ${s.model}: ${bare.map((b) => `${b.side} shows ${b.square} by ${b.square} studs`).join(", ")} with nothing on it. Break it up with what belongs there: windows with frames, beams, planks, shelves, a sign`,
          );
        }
      }
      if (!built) continue;
      const company = spots.filter(
        ({ box: o }, j) =>
          j !== i &&
          Math.hypot(
            Math.max(0, o[0] - box[1], box[0] - o[1]),
            Math.max(0, o[2] - box[3], box[2] - o[3]),
          ) <=
            limits.near * (r.far ? 2 : 1),
      ).length;
      if (company < limits.company)
        out.push(
          `${r.id}: ${s.model} at ${s.at.join(", ")} stands alone. Give it a path to the door and what the people there use`,
        );
    }
  }
  return out;
}
