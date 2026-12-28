/**
 * How things stand in a drawn world. People push chairs back and put cups down
 * where their hand is, a program puts everything in rows at right angles. Only
 * loose things count: shelves, fences and seats of a hall stand in line for a
 * reason.
 */
import type { GameSpec } from "./spec.ts";

type Placed = { model: string; at: [number, number]; turn: number };
const sizeOfLines = (lines: string[]) => {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (const l of lines) {
    const [, at, size] = l.split("|");
    const p = at?.split(",").map(Number) ?? [];
    const s = size?.split(",").map(Number) ?? [];
    for (const k of [0, 1, 2])
      if (Number.isFinite(p[k]) && Number.isFinite(s[k])) {
        low[k] = Math.min(low[k], p[k] - s[k] / 2);
        high[k] = Math.max(high[k], p[k] + s[k] / 2);
      }
  }
  return high.map((v, k) => v - low[k]);
};
/** Turned like the walls, as most tools leave it. */
const square = (turn: number) => {
  const off = ((turn % 90) + 90) % 90;
  return Math.min(off, 90 - off) < 2;
};
/** At least five of one kind on a line, with the same gap and a gap at all. */
function rowOf(things: Placed[], wide: number): number {
  let best = 0;
  for (const [i, a] of things.entries())
    for (const b of things.slice(i + 1)) {
      const step = [b.at[0] - a.at[0], b.at[1] - a.at[1]];
      const gap = Math.hypot(step[0], step[1]);
      if (gap < wide * 1.4 || gap > 40) continue;
      let n = 1;
      while (
        things.some(
          (t) =>
            Math.hypot(
              t.at[0] - a.at[0] - step[0] * n,
              t.at[1] - a.at[1] - step[1] * n,
            ) <
              gap * 0.06 && Math.abs(((t.turn - a.turn) % 360) + 360) % 360 < 2,
        )
      )
        n++;
      best = Math.max(best, n);
    }
  return best;
}
export function stiff(spec: GameSpec): string[] {
  const models = spec.world?.site?.models ?? {};
  const sizes = new Map(
    Object.entries(models).map(([k, v]) => [k, sizeOfLines(v)]),
  );
  const out: string[] = [];
  for (const r of spec.world?.rooms ?? []) {
    const loose: Placed[] = [];
    for (const s of r.area?.set ?? []) {
      const size = sizes.get(s.model);
      // Lamps stand in line along a way, that is what they are for.
      if (!size || models[s.model].some((l) => l.split("|")[4] === "Neon"))
        continue;
      // On board everything above the floor is screwed on: wheel, levers, boards.
      if (r.area?.role === "deck" && (s.y ?? 0) > 0.3) continue;
      const scale = s.scale ?? 1;
      const [w, h, d] = size.map((v) => v * scale);
      // What a hand or two people move. Round things have no angle.
      if (h > 5.5 || Math.max(w, d) > 7 || (h < 0.3 && Math.max(w, d) > 4))
        continue;
      loose.push({
        model: s.model,
        at: [s.at[0], s.at[1]],
        turn: s.turn ?? 0,
      });
    }
    const kinds = new Set(loose.map((t) => t.model));
    if (loose.length >= 10 && kinds.size >= 4) {
      const straight = loose.filter((t) => square(t.turn)).length;
      if (straight / loose.length > 0.85)
        out.push(
          `${r.id}: ${straight} of ${loose.length} loose things stand exactly at right angles. Turn what somebody used by 5 to 40 degrees, towards the person who used it, and let what belongs together touch`,
        );
    }
    for (const k of kinds) {
      const size = sizes.get(k)!;
      if (size[1] > 3.4) continue;
      const n = rowOf(
        loose.filter((t) => t.model === k),
        Math.max(size[0], size[2]),
      );
      if (n >= 5)
        out.push(
          `${r.id}: ${n} times ${k} in one line with the same gap. Group them, leave a gap, let one lie somewhere else`,
        );
    }
  }
  return out;
}
