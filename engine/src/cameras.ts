import type { GameSpec } from "./spec.ts";
import type { World } from "./world.ts";
import { add, unit, type Vec } from "./scene.ts";
import { areaCenter, gatesOf, headingOf } from "./site.ts";

type Room = World["rooms"][number];
export type View = {
  id: string;
  kind: "spawn" | "arrival" | "exit" | "front" | "interior" | "road" | "shot";
  room: string;
  position: Vec;
  lookAt: Vec;
  fov: number;
};
/** Something a player has to find. `part` is its name in the exported room model. */
export type Target = {
  room: string;
  part: string;
  role: "pickup" | "hide" | "lift" | "door" | "station";
  from: { label: string; position: Vec }[];
};
export type Exit = { room: string; to: string; from: Vec; through: Vec };

const EYE = 5;
/** Default Roblox camera field of view, vertical. */
const FOV = 70;
export const sides = [
  ["North", 0, -1],
  ["East", 1, 0],
  ["South", 0, 1],
  ["West", -1, 0],
] as const;

export function centerOfRoom(w: World, r: Room): Vec {
  if (w.site) return areaCenter(w.site, r);
  const step = w.outdoor?.spacing ?? 32;
  return [r.x * step, 16 * (r.floor ?? 0), r.z * step];
}

/** The part people use in an area of a site, by its role. */
const touchables: Partial<Record<string, string>> = {
  finish: "Finish",
  shop: "Counter",
  plot: "Claim",
  collect: "Node1",
  sell: "Sell",
};
/** Rooms on the shortest walk, start excluded. Lifts count as one step. */
export function walk(w: World, from: string, to: string): string[] {
  const back = new Map([[from, ""]]);
  const queue = [from];
  for (const id of queue) {
    if (id === to) break;
    for (const l of w.links) {
      const next = l.from === id ? l.to : l.to === id ? l.from : undefined;
      if (next && !back.has(next)) {
        back.set(next, id);
        queue.push(next);
      }
    }
  }
  const path: string[] = [];
  for (let id = to; id !== from; id = back.get(id)!) {
    if (!back.has(id)) return [];
    path.unshift(id);
  }
  return path;
}

/** First place the game sends a player to, derived from story or world content. */
export function firstGoal(spec: GameSpec): string | undefined {
  const w = spec.world;
  if (!w) return;
  const step = spec.story.find((s) => s.room !== w.spawn);
  if (step) return step.room;
  return w.rooms
    .filter((r) => r.id !== w.spawn && (r.activity || r.building || r.pickup))
    .map((r) => ({ id: r.id, steps: walk(w, w.spawn, r.id).length }))
    .filter((r) => r.steps)
    .sort((a, b) => a.steps - b.steps || (a.id < b.id ? -1 : 1))[0]?.id;
}

/** Quarter turn whose heading leads from the spawn towards the first goal. */
export function goalFacing(spec: GameSpec): number | undefined {
  const w = spec.world;
  const goal = firstGoal(spec);
  if (!w || !goal) return;
  const next = walk(w, w.spawn, goal)[0];
  const a = w.rooms.find((r) => r.id === w.spawn)!;
  const b = w.rooms.find((r) => r.id === next);
  if (!b) return;
  const turn = sides.findIndex(
    ([, dx, dz]) => b.x - a.x === dx && b.z - a.z === dz,
  );
  return turn < 0 ? undefined : turn;
}

/**
 * Where to look from. Every viewpoint follows from the links, story, target
 * parts and cutscenes of this world, so a new genre needs no camera list.
 */
export function planCameras(
  spec: GameSpec,
  spawn?: { position: Vec; look: Vec },
) {
  const w = spec.world;
  const views: View[] = [];
  const targets: Target[] = [];
  const exits: Exit[] = [];
  if (!w) return { views, targets, exits };
  const rooms = new Map(w.rooms.map((r) => [r.id, r]));
  const put = (
    kind: View["kind"],
    room: string,
    name: string,
    position: Vec,
    lookAt: Vec,
    fov = FOV,
  ) =>
    views.push({
      id: [room, kind, name].filter(Boolean).join("-"),
      kind,
      room,
      position,
      lookAt,
      fov,
    });
  if (spawn) {
    const eye = add(spawn.position, [0, EYE, 0]);
    const home = rooms.get(w.spawn)!;
    put("spawn", w.spawn, "", eye, add(eye, spawn.look, 10));
    // Without a neighbor there is no route to face. Check every heading instead.
    if (!w.links.length && !w.site)
      for (const [name, dx, dz] of sides)
        if (dx * spawn.look[0] + dz * spawn.look[2] < 0.9)
          put("spawn", home.id, name, eye, add(eye, [dx, 0, dz], 10));
  }
  if (w.site) {
    for (const r of w.rooms) {
      const mid = centerOfRoom(w, r);
      const area = r.area!;
      const out = headingOf(area.turn);
      const half = (area.turn % 2 ? area.width : area.depth) / 2;
      const door = add(add(mid, [0, EYE, 0]), out, half + 6);
      put("arrival", r.id, "", door, add(mid, [0, 4, 0]));
      const part = touchables[area.role];
      if (part)
        targets.push({
          room: r.id,
          part,
          role: "station",
          from: [
            { label: "entrance", position: door },
            { label: "inside", position: add(door, out, -14) },
          ],
        });
    }
    for (const route of w.site.routes) {
      const gates = gatesOf(w.site, route);
      const flying = route.kind === "rings";
      for (const [i, g] of gates.entries()) {
        if (i % Math.ceil(gates.length / 3)) continue;
        const eye = add(
          add(g.position, [0, flying ? 0 : EYE + 1, 0]),
          unit([g.heading[0], 0, g.heading[2]]),
          i ? -12 : -26,
        );
        put("road", route.id, String(i + 1), eye, add(eye, g.heading, 20));
      }
    }
    return { views, targets, exits };
  }
  for (const r of w.rooms) {
    const mid = centerOfRoom(w, r);
    const eye = add(mid, [0, EYE, 0]);
    const seats: Target["from"] = [{ label: "center", position: eye }];
    for (const l of w.links) {
      if (l.from !== r.id && l.to !== r.id) continue;
      const other = rooms.get(l.from === r.id ? l.to : l.from)!;
      if (l.lift) {
        targets.push({ room: r.id, part: "LiftCall", role: "lift", from: [] });
        continue;
      }
      const out: Vec = [other.x - r.x, 0, other.z - r.z];
      if (w.outdoor) {
        const pad = r.pad ?? 48;
        const gate = add(eye, out, pad / 2 - 3);
        if (r.building) {
          put("front", r.id, "", add(gate, [0, 2, 0]), add(mid, [0, 8, 0]));
          put("interior", r.id, "", add(eye, out, -2), add(eye, out, -30));
          seats.push({ label: "entrance", position: gate });
        } else
          put("road", r.id, other.id, eye, [
            other.x * w.outdoor.spacing,
            16 * (other.floor ?? 0) + EYE,
            other.z * w.outdoor.spacing,
          ]);
        continue;
      }
      const door = add(eye, out, 13.5);
      put("arrival", r.id, "from-" + other.id, door, add(mid, [0, 4, 0]));
      seats.push({ label: "from-" + other.id, position: door });
      exits.push({
        room: r.id,
        to: other.id,
        from: eye,
        through: add(eye, out, 14.8),
      });
      if (l.lock && l.from === r.id)
        targets.push({
          room: r.id,
          part:
            sides.find(([, x, z]) => x === out[0] && z === out[2])![0] + "Door",
          role: "door",
          from: [],
        });
    }
    if (r.pickup && !w.outdoor)
      targets.push({ room: r.id, part: "Card", role: "pickup", from: [] });
    if (r.hide && !w.outdoor)
      targets.push({ room: r.id, part: "Latch", role: "hide", from: [] });
    if (r.activity)
      targets.push({
        room: r.id,
        part: "House_Station",
        role: "station",
        from: [],
      });
    for (const t of targets) if (t.room === r.id) t.from = seats;
  }
  return { views, targets, exits };
}

type Point = { name: string; position: Vec; lookAt: Vec };
type Shot = { from: string; to: string; fov?: number };
/** Camera paths of the authored cutscenes, sampled between their end points. */
export function planShots(spec: GameSpec, samples = 5) {
  const config = spec.systems.find((s) => s.id === "camera/sequence")?.config;
  const points = new Map(
    ((config?.points ?? []) as Point[]).map((p) => [p.name, p]),
  );
  const out: { scene: string; shot: number; views: View[] }[] = [];
  for (const scene of (config?.cutscenes ?? []) as {
    name: string;
    shots: Shot[];
  }[]) {
    let start = FOV;
    for (const [n, shot] of (scene.shots ?? []).entries()) {
      const begin = start;
      const end = (start = shot.fov ?? FOV);
      const a = points.get(shot.from),
        b = points.get(shot.to ?? shot.from);
      if (!a || !b) continue; // Points placed in the map at runtime.
      const views: View[] = [];
      for (let i = 0; i < samples; i++) {
        const k = i / (samples - 1);
        const mix = (p: Vec, q: Vec) =>
          p.map((v, j) => v + (q[j] - v) * k) as Vec;
        views.push({
          id: ["shot", scene.name, n, i].join("-"),
          kind: "shot",
          room: "",
          position: mix(a.position, b.position),
          lookAt: mix(a.lookAt, b.lookAt),
          fov: begin + (end - begin) * k,
        });
      }
      out.push({ scene: scene.name, shot: n, views });
    }
  }
  return out;
}
