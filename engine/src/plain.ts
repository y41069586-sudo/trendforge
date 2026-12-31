import { linesOf, type Recipe } from "./figures.ts";
import { partsOf, type Line } from "./models.ts";
import { hull, spin } from "./shapes.ts";
import { worldsApart } from "./site.ts";
import type { World } from "./world.ts";

/**
 * Finds what makes a map look unfinished although it is full: large walls with
 * nothing on them, and buildings dropped on a lawn that nothing belongs to.
 * It measures, it does not judge taste.
 */
export const limits = {
  /** Side of the largest empty square a wall may show, about two figures. */
  bare: 9,
  /** The same for players as small as an ant, and its share of the whole side. */
  giant: { bare: 14, share: 0.4 },
  /** From this size on a thing is a building. */
  building: { wide: 11, tall: 9 },
  /** Things that have to stand within `near` studs of a building. */
  company: 2,
  near: 9,
  /** A flat part this wide and thin over somebody's head is a ceiling. */
  ceiling: { wide: 16, thick: 4, from: 8 },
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
/** How large a side is altogether, as the edge of a square. */
const wholeOf = (all: Box[], side: (typeof sides)[number]) => {
  const across = side === "front" || side === "back" ? 0 : 2;
  const [w, h] = [across, 1].map(
    (i) =>
      Math.max(...all.map((b) => b.to[i])) -
      Math.min(...all.map((b) => b.from[i])),
  );
  return Math.sqrt(w * h);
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
/** Materials that show joints, boards or waves by themselves. */
const lively =
  /Planks|Brick|Shingles|Corroded|Corrugated|Cobble|Diamond|Slate|Tiles/;
/**
 * A smooth model has lines too, but only for collisions: a tower that tapers is
 * one wide can there and hides its windows. So its real pieces are measured.
 * Where one piece ends and another begins is an edge people see.
 */
function sculpted(recipe: Recipe, k: number, open: boolean): Box[] {
  return recipe.pieces.flatMap((p, i) => {
    // One looks into a shell from its open ends, not at them.
    if (open && p.kind === "hull" && p.inside) return [];
    // A tapering body is as wide as it is at each height.
    const parts =
      p.kind === "lathe" && !p.tilt
        ? p.profile.slice(1).flatMap((b, j) => {
            const a = p.profile[j];
            const steps = Math.ceil(Math.abs(b[1] - a[1]) / 3);
            const on = (t: number) =>
              [0, 1].map((i) => a[i] + (b[i] - a[i]) * t);
            return Math.abs(b[1] - a[1]) < 0.02
              ? []
              : Array.from({ length: steps }, (_, n) => ({
                  ...p,
                  profile: [on(n / steps), on((n + 1) / steps)].sort(
                    (x, y) => x[1] - y[1],
                  ) as [number, number][],
                }));
          })
        : [p];
    return parts.flatMap((one) => {
      const lines = linesOf({ ...recipe, pieces: [one] } as Recipe);
      const mid =
        one.kind === "lathe" && lines.length === 1 && !one.tilt
          ? (one.profile[0][0] + one.profile[1][0]) * k
          : undefined;
      return boxes(lines, k).map((b) => {
        if (mid !== undefined)
          for (const at of [0, 2]) {
            const c = (b.from[at] + b.to[at]) / 2;
            [b.from[at], b.to[at]] = [c - mid / 2, c + mid / 2];
          }
        const lives = "material" in p && lively.test(p.material ?? "");
        return { ...b, tone: b.tone && !lives ? `${i} ${b.tone}` : undefined };
      });
    });
  });
}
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
export function bareSides(lines: readonly Line[], k = 1, figure?: Recipe) {
  return sides.map((side, i) => {
    const all = figure ? sculpted(figure, k, i % 2 === 0) : boxes(lines, k);
    if (!all.length) return { side, square: 0 };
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
/** What one walks on by its name. Whatever stands in the middle of it is in the way. */
const ways = /(?:walk|path|bridge|pier|jetty|gangway|ramp)s?(?:[A-Z]|\d+)?$/i;
type Laid = {
  model: string;
  at: readonly number[];
  turn: number;
  scale: number;
  y: number;
};
/** Things that stand in the middle of a boardwalk, a path or a bridge. */
export function blockedWays(
  set: readonly Laid[],
  models: Record<string, readonly Line[]>,
): string[] {
  const out: string[] = [];
  const turned = (x: number, z: number, deg: number) => {
    const t = (deg * Math.PI) / 180;
    return [
      x * Math.cos(t) - z * Math.sin(t),
      x * Math.sin(t) + z * Math.cos(t),
    ];
  };
  for (const w of set) {
    const flat = ways.test(w.model)
      ? boxes(models[w.model], w.scale).filter((b) => b.to[1] < 2.5)
      : [];
    if (!flat.length) continue;
    const lo = [0, 2].map((i) => Math.min(...flat.map((b) => b.from[i])));
    const hi = [0, 2].map((i) => Math.max(...flat.map((b) => b.to[i])));
    const long = hi[0] - lo[0] > hi[1] - lo[1] ? 0 : 1;
    // Only what has a direction is a way, and at its ends a door may stand.
    // What is as wide as a hall is a floor.
    if (hi[1 - long] - lo[1 - long] > 20) continue;
    if (hi[long] - lo[long] < 1.4 * (hi[1 - long] - lo[1 - long])) continue;
    for (const o of set) {
      if (o === w || ways.test(o.model) || o.y > w.y + 3) continue;
      const hit = boxes(models[o.model], o.scale).some((b) => {
        // Between knee and head, so rugs, wires and roofs do not count.
        if (b.to[1] + o.y < w.y + 2 || b.from[1] + o.y > w.y + 5) return false;
        const [x, z] = turned(
          (b.from[0] + b.to[0]) / 2,
          (b.from[2] + b.to[2]) / 2,
          o.turn,
        );
        const at = turned(
          o.at[0] + x - w.at[0],
          o.at[1] + z - w.at[1],
          -w.turn,
        );
        return [0, 1].every((i) => {
          const middle = (lo[i] + hi[i]) / 2;
          const half = (hi[i] - lo[i]) / 2;
          return Math.abs(at[i] - middle) < half * (i === long ? 0.9 : 0.45);
        });
      });
      if (hit)
        out.push(
          `${o.model} at ${o.at.join(", ")} stands in the middle of ${w.model}. Nobody builds a way around a post: put it beside`,
        );
    }
  }
  return out;
}
/**
 * What to change on the map of a concept, one line per model or building. An
 * approved core stays as it is: what was already so there is no finding, also
 * when the engine learned a new rule in the meantime.
 */
export function plainThings(
  w: World,
  approved?: World,
  little = false,
): string[] {
  const known = approved?.site ? plainThings(approved, undefined, little) : [];
  return findPlain(w, little).filter((line) => !known.includes(line));
}
/** What holds a building up or leads from one floor to the next goes through. */
const passes =
  /chimney|pipe|flue|duct|beam|column|pillar|post|pole|rope|cable|cord|chain|ladder|stair|shaft|lift|elevator|tree|trunk|mast|tower|wall|window|curtain|door|ceiling|roof|house/i;
const first = (name: string) => name.match(/^[A-Z]?[a-z0-9]+/)?.[0] ?? name;
/** Things taller than the room they stand in: the ceiling cuts through them. */
export function throughCeilings(
  set: {
    model: string;
    at: number[];
    y: number;
    turn: number;
    scale: number;
  }[],
  models: Record<string, readonly Line[]>,
): string[] {
  const placed = set.map((s) => {
    const t = (s.turn * Math.PI) / 180;
    const [c, n] = [Math.cos(t), Math.sin(t)];
    return boxes(models[s.model], s.scale).map((b) => {
      const [x, z] = [0, 2].map((i) => (b.from[i] + b.to[i]) / 2);
      const [w, d] = [0, 2].map((i) => (b.to[i] - b.from[i]) / 2);
      return {
        at: [s.at[0] + x * c - z * n, s.at[1] + x * n + z * c],
        half: [
          Math.abs(w * c) + Math.abs(d * n),
          Math.abs(w * n) + Math.abs(d * c),
        ],
        low: s.y + b.from[1],
        high: s.y + b.to[1],
      };
    });
  });
  // Only what hangs overhead: a table or a stove is no ceiling.
  const slabs = placed.flatMap((all, i) =>
    (Math.min(...all.map((b) => b.low)) < limits.ceiling.from ? [] : all)
      .filter(
        (b) =>
          Math.min(...b.half) >= limits.ceiling.wide / 2 &&
          b.high - b.low <= limits.ceiling.thick &&
          b.low >= limits.ceiling.from,
      )
      .map((b) => ({ ...b, i })),
  );
  const told = new Map<string, string>();
  for (const [i, s] of set.entries())
    for (const b of passes.test(s.model) ? [] : placed[i])
      for (const c of slabs)
        if (
          c.i !== i &&
          // The leg of a chair goes through the seat of the same chair.
          first(set[c.i].model) !== first(s.model) &&
          b.low < c.low - 1 &&
          b.high > c.high + 1 &&
          [0, 1].every((k) => Math.abs(b.at[k] - c.at[k]) < c.half[k])
        ) {
          const over = Math.ceil(b.high - c.low);
          told.set(
            s.model,
            `${s.model} goes ${over} studs through ${set[c.i].model}. Raise it, or make the thing lower or move it`,
          );
        }
  return [...told.values()];
}
/**
 * Sides of a thing that touch the outer wall of a map with one single room.
 * Nobody ever gets behind them.
 */
function hiddenSides(
  area: { width: number; depth: number },
  box: number[],
  turn: number,
) {
  const t = (turn * Math.PI) / 180;
  const ways = {
    front: [Math.sin(t), -Math.cos(t)],
    right: [Math.cos(t), Math.sin(t)],
    back: [-Math.sin(t), Math.cos(t)],
    left: [-Math.cos(t), -Math.sin(t)],
  };
  return sides.filter((side) => {
    const [x, z] = ways[side];
    return (
      (x > 0.8 && box[1] > area.width / 2 - 5) ||
      (x < -0.8 && box[0] < 5 - area.width / 2) ||
      (z > 0.8 && box[3] > area.depth / 2 - 5) ||
      (z < -0.8 && box[2] < 5 - area.depth / 2)
    );
  });
}
function findPlain(w: World, little: boolean): string[] {
  const out: string[] = [];
  const models = w.site?.models ?? {};
  const told = new Set<string>();
  // Nobody gets behind the outer walls of a place no road leads to.
  const apart =
    w.rooms.some((r) => r.area?.spots?.Arrive) &&
    (w.rooms.length === 1 || (!!w.site && worldsApart(w.site, w.rooms)));
  // Places on the way of a launch are seen from their open side only, and
  // from further away.
  const grounds = [
    ...w.rooms.map((r) => ({
      id: "Area " + r.id,
      set: r.area?.set ?? [],
      far: false,
      only: apart ? r.area : undefined,
    })),
    ...(w.site?.zones ?? []).map((z) => ({
      id: "Zone " + z.name,
      set: (z.place?.set ?? []).filter((s) => s.y < 6),
      far: true,
      only: undefined,
    })),
  ];
  for (const r of grounds) {
    const set = r.set.filter((s) => models[s.model]);
    out.push(...blockedWays(set, models).map((line) => `${r.id}: ${line}`));
    out.push(...throughCeilings(set, models).map((line) => `${r.id}: ${line}`));
    // Whoever stands more than once is seen from the sides any of them shows.
    const shown = new Map<string, Set<string>>();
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
      const box = [
        Math.min(...xs),
        Math.max(...xs),
        Math.min(...zs),
        Math.max(...zs),
      ];
      const hidden = r.only ? hiddenSides(r.only, box, s.turn) : [];
      const seen = shown.get(s.model) ?? new Set();
      for (const side of sides) if (!hidden.includes(side)) seen.add(side);
      shown.set(s.model, seen);
      return {
        box,
        wide: Math.min(hi[0] - lo[0], hi[1] - lo[1]),
        tall: Math.max(...all.map((b) => b.to[1])),
        footed: footed(all),
        all,
      };
    });
    for (const [i, s] of set.entries()) {
      const { box, wide, tall } = spots[i];
      if (!spots[i].footed) continue;
      const built =
        wide >= limits.building.wide && tall >= limits.building.tall;
      if (!told.has(s.model)) {
        const bare = bareSides(
          models[s.model],
          s.scale,
          w.site?.figures?.[s.model],
        ).filter(
          (b) =>
            shown.get(s.model)!.has(b.side) &&
            b.square >=
              (little
                ? Math.max(
                    limits.giant.bare,
                    limits.giant.share * wholeOf(spots[i].all, b.side),
                  )
                : limits.bare) &&
            (!r.far || b.side === "front"),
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
