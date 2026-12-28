import { existsSync, readFileSync } from "node:fs";

type Part = {
  name: string;
  size: number[];
  cframe: number[];
  clear?: number;
  room?: string;
  thing?: string;
  drawn?: number;
};
type Scene = { camera?: { at: number[]; fov: number }; parts?: Part[] };
/** What is held or stands closer than this lies before the eyes, not in the picture. */
const close = 3.6;
/** How much of the middle of a picture may be covered like that. */
export const most = 0.22;
const grid = { x: 24, y: 14 };

/** Where a ray enters a box, undefined when it misses it or ends before. */
function enter(p: Part, from: number[], way: number[]): number | undefined {
  const c = p.cframe;
  let [near, far] = [0, close];
  for (const k of [0, 1, 2]) {
    let [s, d] = [0, 0];
    for (const i of [0, 1, 2]) {
      s += (from[i] - c[i]) * c[3 + i * 3 + k];
      d += way[i] * c[3 + i * 3 + k];
    }
    const half = p.size[k] / 2;
    if (Math.abs(d) < 1e-9) {
      if (Math.abs(s) > half) return;
      continue;
    }
    const [a, b] = [(-half - s) / d, (half - s) / d];
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near <= far ? near : undefined;
}
/**
 * What covers the middle of the picture from right before the camera: arms that
 * cross it, a lamp in the hand, a post one stands behind. Nobody sees what they
 * do then, however good it is drawn.
 */
export function beforeEyes(scene: Scene): { share: number; what: string[] } {
  const at = scene.camera?.at;
  if (!at || !scene.parts) return { share: 0, what: [] };
  const eye = at.slice(0, 3);
  const near = scene.parts.filter(
    (p) =>
      (p.clear ?? 0) < 0.6 &&
      // The box around a large mesh is mostly air.
      (p.drawn === undefined || Math.max(...p.size) < 3.5) &&
      Math.hypot(...eye.map((v, i) => v - p.cframe[i])) <
        close + Math.hypot(...p.size) / 2,
  );
  const tall = Math.tan(((scene.camera!.fov ?? 70) * Math.PI) / 360);
  const count = new Map<string, number>();
  let hits = 0;
  for (let x = 0; x < grid.x; x++)
    for (let y = 0; y < grid.y; y++) {
      // Only the middle, frames of a cockpit or a door belong to the edge.
      const u = (((x + 0.5) / grid.x) * 2 - 1) * 0.6 * tall * (16 / 9);
      const v = (((y + 0.5) / grid.y) * 2 - 1) * 0.6 * tall;
      const way = [0, 1, 2].map(
        (i) => at[3 + i * 3] * u + at[4 + i * 3] * v - at[5 + i * 3],
      );
      const long = Math.hypot(...way);
      const unit = way.map((w) => w / long);
      let best = Infinity;
      let who = "";
      for (const p of near) {
        const d = enter(p, eye, unit);
        // One is inside of a room or a mist, that does not lie before anything.
        if (d === undefined || d < 0.05 || d >= best) continue;
        best = d;
        who = (p.thing ?? "").replace(/#.*/, "") || p.name;
      }
      if (!who) continue;
      hits++;
      count.set(who, (count.get(who) ?? 0) + 1);
    }
  return {
    share: hits / (grid.x * grid.y),
    what: [...count].sort((a, b) => b[1] - a[1]).map(([name]) => name),
  };
}
/** One line for a picture somebody cannot see past something in. */
export function tooClose(name: string, file?: string): string[] {
  if (!file || !existsSync(file)) return [];
  const { share, what } = beforeEyes(
    JSON.parse(readFileSync(file, "utf8")) as Scene,
  );
  return share > most
    ? [
        `${name}: ${what.slice(0, 3).join(", ")} right before the eyes cover ${Math.round(share * 100)} % of the middle of the picture, at most ${most * 100} %. Hold it lower or to the side, or move the camera`,
      ]
    : [];
}
/**
 * Somebody of a written scene who stands above the floor. Whoever is meant to fly
 * may, everybody else hangs in the air and looks like a puppet.
 */
export function inTheAir(name: string, scene: Scene): string[] {
  const parts = scene.parts ?? [];
  const reach = (p: Part, k: number) =>
    [0, 1, 2].reduce(
      (sum, i) => sum + (Math.abs(p.cframe[3 + k * 3 + i]) * p.size[i]) / 2,
      0,
    );
  const low = new Map<string, Part>();
  for (const p of parts) {
    if (!p.thing?.startsWith("Cast")) continue;
    const old = low.get(p.thing);
    if (!old || p.cframe[1] - reach(p, 1) < old.cframe[1] - reach(old, 1))
      low.set(p.thing, p);
  }
  return [...low].flatMap(([, p]) => {
    const [x, y, z] = p.cframe;
    const foot = y - reach(p, 1);
    const tops = parts
      .filter(
        (f) =>
          !f.thing &&
          (f.clear ?? 0) < 0.6 &&
          f.drawn === undefined &&
          Math.abs(f.cframe[0] - x) < reach(f, 0) &&
          Math.abs(f.cframe[2] - z) < reach(f, 2),
      )
      .map((f) => f.cframe[1] + reach(f, 1))
      .filter((top) => top < foot + 0.6);
    const gap = foot - Math.max(...tops);
    return tops.length && gap > 1.5 && gap < 12
      ? [
          `${name}: somebody hangs ${Math.round(gap * 10) / 10} studs above the floor. Put them down, or say in because that they fly`,
        ]
      : [];
  });
}
/** The same for a picture that was drawn from a file. */
export const hanging = (name: string, file?: string): string[] =>
  file && /scene/.test(name) && existsSync(file)
    ? inTheAir(name, JSON.parse(readFileSync(file, "utf8")) as Scene)
    : [];

/** Who plays in this picture: how much of its height a body fills, and if its face is in it. */
export function whoIsSeen(scene: Scene): { height: number; face: boolean }[] {
  const at = scene.camera?.at;
  if (!at) return [];
  const bodies = new Map<string, Part[]>();
  for (const p of scene.parts ?? [])
    if (p.thing?.startsWith("Cast"))
      bodies.set(p.thing, [...(bodies.get(p.thing) ?? []), p]);
  const tall = Math.tan(((scene.camera!.fov ?? 70) * Math.PI) / 360);
  return [...bodies.values()].map((parts) => {
    const low = [Infinity, Infinity, Infinity];
    const high = low.map((v) => -v);
    for (const p of parts)
      for (const k of [0, 1, 2]) {
        const r = [0, 1, 2].reduce(
          (sum, i) => sum + (Math.abs(p.cframe[3 + k * 3 + i]) * p.size[i]) / 2,
          0,
        );
        low[k] = Math.min(low[k], p.cframe[k] - r);
        high[k] = Math.max(high[k], p.cframe[k] + r);
      }
    // The highest piece knows where the head is, also when somebody bends down.
    const top = parts.reduce((a, b) => (b.cframe[1] > a.cframe[1] ? b : a));
    const d = [0, 1, 2].map((i) => top.cframe[i] - at[i]);
    const [x, y, z] = [0, 1, 2].map((k) =>
      [0, 1, 2].reduce((sum, i) => sum + d[i] * at[3 + i * 3 + k], 0),
    );
    const deep = Math.max(0.1, -z);
    return {
      height: (high[1] - low[1]) / (2 * tall * deep),
      face:
        z < -0.3 &&
        Math.abs(x) < tall * (16 / 9) * deep * 0.95 &&
        Math.abs(y) < tall * deep * 0.95,
    };
  });
}
/**
 * Scenes in which people play and in no picture of which a face can be seen: only
 * an arm, a body without a head, or somebody as small as an ant far away.
 */
export function missesPeople(
  pictures: { name: string; scene: Scene }[],
): string[] {
  const scenes = new Map<string, { height: number; face: boolean }[][]>();
  for (const p of pictures) {
    const name = /^scene-(.+)-\d+$/.exec(p.name)?.[1];
    if (name)
      scenes.set(name, [...(scenes.get(name) ?? []), whoIsSeen(p.scene)]);
  }
  return [...scenes].flatMap(([name, seen]) => {
    const all = seen.flat();
    if (!all.length || all.some((s) => s.face && s.height > 0.16)) return [];
    return [
      `scene-${name}: somebody plays in this scene, and in none of its pictures one sees their face. Point the camera at the head for at least one shot, and close enough that a body fills a sixth of the picture`,
    ];
  });
}
/** The same for pictures that were drawn from files. */
export const faceless = (pictures: { name: string; scene?: string }[]) =>
  missesPeople(
    pictures.flatMap((p) =>
      p.scene && /^scene-/.test(p.name) && existsSync(p.scene)
        ? [{ name: p.name, scene: JSON.parse(readFileSync(p.scene, "utf8")) }]
        : [],
    ),
  );
