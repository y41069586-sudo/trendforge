import { firstGoal, centerOfRoom } from "./cameras.ts";
import { add, Scene, sub, unit, type Part, type Vec } from "./scene.ts";
import { headingOf, rectOf, siteBounds } from "./site.ts";
import type { Feeling } from "./style.ts";
import { workspaceFor, type World } from "./world.ts";

/**
 * The camera flight that shows a finished world before a player takes over.
 *
 * Every pose is searched in the real geometry: a camera never stands in a wall,
 * never passes through one and sees what the shot is about. A shot for which no
 * such pose exists is left out.
 */
type Node = Record<string, unknown>;
type Pose = { position: Vec; lookAt: Vec };
export type Shot = {
  kind: "overview" | "subject" | "arrival";
  from: Pose;
  to: Pose;
  seconds: number;
  fov: number;
};

/** The parts of a generated world as something rays can be cast through. */
export function sceneOf(world: World, keys: string[] = []) {
  const parts: Part[] = [];
  const nodes = workspaceFor(world, keys) as Node;
  const visit = (node: Node, room: string) => {
    for (const [name, value] of Object.entries(node)) {
      if (name.startsWith("$") || !value || typeof value !== "object") continue;
      const child = value as Node;
      const p = (child.$properties ?? {}) as Record<string, unknown>;
      const size = p.Size as unknown;
      if (
        Array.isArray(size) &&
        Array.isArray(p.CFrame) &&
        ((p.Transparency as number) ?? 0) < 1
      ) {
        const c = p.CFrame as number[];
        const mesh = Object.values(child).some(
          (v) => (v as Node)?.$className === "SpecialMesh",
        );
        parts.push({
          room,
          name,
          size: size as Vec,
          cframe: c.length === 12 ? c : [...c, 1, 0, 0, 0, 1, 0, 0, 0, 1],
          color: [0.5, 0.5, 0.5],
          material: String(p.Material ?? ""),
          collide: p.CanCollide !== false,
          ...(mesh
            ? { shape: "Egg" as const }
            : ["Ball", "Cylinder", "Wedge"].includes(String(p.Shape))
              ? { shape: p.Shape as "Ball" }
              : {}),
        });
      }
      visit(child, room || (name === "Map" ? "" : name));
    }
  };
  visit(nodes, "");
  return new Scene({ parts });
}

const around: Vec[] = [];
for (const x of [-1, 0, 1])
  for (const y of [-1, 0, 1])
    for (const z of [-1, 0, 1]) if (x || y || z) around.push(unit([x, y, z]));
/** Nothing within arm's reach of a camera that is moving past. */
export const free = (scene: Scene, at: Vec, room = 2.5) =>
  around.every((d) => !scene.cast(at, d, room));
const mix = (a: Vec, b: Vec, k: number): Vec => add(a, sub(b, a), k);
/** The whole way between two poses is free, not only its ends. */
export function clear(scene: Scene, a: Vec, b: Vec, room = 2.5) {
  const way = Math.hypot(...sub(b, a));
  const steps = Math.max(1, Math.ceil(way / 5));
  for (let i = 0; i <= steps; i++)
    if (!free(scene, mix(a, b, i / steps), room)) return false;
  return way < 0.01 || !scene.cast(a, unit(sub(b, a)), way);
}
/** How much of the way to a target is unobstructed, 1 when it is seen. */
export function sight(scene: Scene, from: Vec, to: Vec) {
  const way = Math.hypot(...sub(to, from));
  const hit = scene.cast(from, unit(sub(to, from)), way);
  return hit ? hit.distance / way : 1;
}

/** Share of the picture that is not covered by something right at the lens. */
export function open(scene: Scene, pose: Pose, fov: number, near = 9) {
  const ahead = unit(sub(pose.lookAt, pose.position));
  const side = unit([-ahead[2], 0, ahead[0]]);
  const up: Vec = [
    side[1] * ahead[2] - side[2] * ahead[1],
    side[2] * ahead[0] - side[0] * ahead[2],
    side[0] * ahead[1] - side[1] * ahead[0],
  ];
  const high = Math.tan((fov * Math.PI) / 360);
  let seen = 0;
  for (let y = -2; y <= 2; y++)
    for (let x = -4; x <= 4; x++) {
      const way = add(
        add(ahead, side, (x / 4) * high * 1.7),
        up,
        -(y / 2) * high,
      );
      if (!scene.cast(pose.position, unit(way), near)) seen++;
    }
  return seen / 45;
}

/** Where the game happens first, in the order a trailer would show it. */
const roles = [
  "launch",
  "arena",
  "refuge",
  "plot",
  "collect",
  "pen",
  "landmark",
  "finish",
];
export function subjectOf(spec: { world?: World; story?: unknown }) {
  const w = spec.world!;
  if (w.site) {
    const rooms = roles.flatMap((role) =>
      w.rooms.filter((r) => r.area?.role === role && r.id !== w.spawn),
    );
    const area = rooms[0];
    if (area)
      return {
        id: area.id,
        at: add(centerOfRoom(w, area), [0, 5, 0]),
        reach: Math.max(area.area!.width, area.area!.depth) / 2,
      };
    const route = w.site.routes.find((r) => r.gates > 1);
    if (route) {
      const [x, z, y] = route.points[route.closed ? 0 : 1] ?? route.points[0];
      return {
        id: route.id,
        at: [x * w.site.step, y + 5, z * w.site.step] as Vec,
        reach: Math.max(24, route.width * 1.2),
      };
    }
    return;
  }
  const goal = firstGoal({ story: [], ...spec } as never);
  const room = w.rooms.find((r) => r.id === goal);
  return (
    room && {
      id: room.id,
      at: add(centerOfRoom(w, room), [0, 4, 0]),
      reach: 10,
    }
  );
}

export function planOpening(
  spec: { world?: World; story?: unknown },
  mood: Feeling["opening"],
  scene = sceneOf(spec.world!),
): Shot[] {
  const w = spec.world!;
  const home = w.rooms.find((r) => r.id === w.spawn)!;
  const heading = (
    w.site ? headingOf(w.facing ?? home.area!.turn) : headingOf(w.facing ?? 0)
  ) as Vec;
  const base = centerOfRoom(w, home);
  const out = home.area
    ? (headingOf(home.area.turn)[0] ? home.area.width : home.area.depth) / 2 - 8
    : 0;
  const spawn = add(
    base,
    home.area ? headingOf(home.area.turn) : [0, 0, 0],
    out,
  );
  const back = Math.atan2(-heading[2], -heading[0]);
  const shots: Shot[] = [];
  const turned = (angle: number, wide: number, high: number): Vec => [
    Math.cos(angle) * wide,
    high,
    Math.sin(angle) * wide,
  ];
  // From behind the spawn outwards, so the picture and the first step agree.
  const angles = Array.from({ length: 16 }, (_, i) => {
    const step = Math.ceil(i / 2) * (Math.PI / 8);
    return back + (i % 2 ? step : -step);
  });
  const lens = w.site ? 9 : 3.5;
  // From outside, a world is a plate with an edge.
  const edge = w.site && siteBounds(w);
  const inside = (p: Vec) =>
    !edge ||
    (Math.abs(p[0] - edge.x) < edge.w / 2 - 8 &&
      Math.abs(p[2] - edge.z) < edge.d / 2 - 8);
  /** The best pose pair around a point that is free and sees it. */
  const search = (
    at: Vec,
    wides: number[],
    highs: number[],
    slide: number,
    push: number,
    room: number,
  ) => {
    let best: { from: Pose; to: Pose; score: number } | undefined;
    for (const wide of wides)
      for (const high of highs)
        for (const [n, angle] of angles.entries()) {
          const position = add(at, turned(angle, wide, high));
          const end = add(at, turned(angle + slide, wide * push, high * push));
          if (
            ![position, end].every(inside) ||
            !clear(scene, position, end, room)
          )
            continue;
          const seen =
            (sight(scene, position, at) +
              sight(scene, end, at) +
              sight(scene, mix(position, end, 0.5), at)) /
            3;
          if (seen < 0.75) continue;
          const view = Math.min(
            open(scene, { position, lookAt: at }, 60, lens),
            open(scene, { position: end, lookAt: at }, 60, lens),
          );
          if (view < 0.85) continue;
          const score = (seen + view) * 3 - n * 0.05;
          if (!best || score > best.score)
            best = {
              from: { position, lookAt: at },
              to: { position: end, lookAt: at },
              score,
            };
        }
    return best;
  };
  const subject = subjectOf(spec);
  if (w.site && mood.height > 0.5) {
    const b = siteBounds(w);
    const size = Math.min(320, Math.max(b.w, b.d));
    // The middle, or as far towards it as still shows where players arrive.
    const towards = (from: number, to: number) =>
      from + Math.max(-size * 0.36, Math.min(size * 0.36, to - from));
    const middle: Vec = [
      towards(base[0], b.x),
      6 + base[1],
      towards(base[2], b.z),
    ];
    const pose = search(
      middle,
      [0.46, 0.38, 0.3, 0.22].map((k) => size * k),
      [0.34, 0.26, 0.42].map((k) => size * k * mood.height),
      0.32 * mood.sway,
      0.8,
      4,
    );
    if (pose)
      shots.push({
        kind: "overview",
        from: pose.from,
        to: pose.to,
        seconds: mood.seconds,
        fov: 62,
      });
  }
  if (subject) {
    const near = Math.min(44, subject.reach * 0.8 + 10);
    const pose = search(
      subject.at,
      w.site ? [near, near * 0.75, near * 1.3, near * 0.5] : [11, 8, 13],
      w.site ? [5 + 5 * mood.height, 14, 3] : [3, 5, 1.5],
      0.5 * mood.sway + 0.08,
      mood.height < 0.5 ? 0.72 : 0.9,
      1.5,
    );
    if (pose)
      shots.push({
        kind: "subject",
        from: pose.from,
        to: pose.to,
        seconds: mood.seconds,
        fov: mood.height < 0.5 ? 50 : 58,
      });
  }
  // Ends about where the camera of a player starts, so taking over is no jump.
  const eye = add(spawn, [0, 5, 0]);
  const ahead = add(eye, heading, 14);
  const side: Vec = [-heading[2], 0, heading[0]];
  let last: Shot | undefined;
  const tries = [0.98, 0.88].flatMap((free) =>
    [26, 18, 13, 10].map((far) => ({ free, far })),
  );
  for (const { free: least, far } of tries)
    for (const lean of [0, 6 * mood.sway, -6 * mood.sway]) {
      if (last) break;
      const to = add(add(eye, heading, -9), [0, 3, 0]);
      const from = add(add(add(eye, heading, -far), side, lean), [
        0,
        3 + (w.site ? 9 : 2) * mood.height,
        0,
      ]);
      if (
        clear(scene, from, to, 1.2) &&
        sight(scene, to, eye) > 0.9 &&
        open(scene, { position: from, lookAt: ahead }, 70, w.site ? 11 : 3) >
          least
      )
        last = {
          kind: "arrival",
          from: { position: from, lookAt: ahead },
          to: { position: to, lookAt: ahead },
          seconds: Math.max(1.8, mood.seconds * 0.8),
          fov: 70,
        };
    }
  if (last) shots.push(last);
  return shots;
}

/** Shots as config of camera/sequence, played once when somebody joins. */
export function openingConfig(shots: Shot[], line?: string, bars = true) {
  const round = (v: Vec) => v.map((n) => Math.round(n * 100) / 100);
  const points = shots.flatMap((s, i) =>
    (["from", "to"] as const).map((end) => ({
      name: `Opening${i + 1}${end === "from" ? "A" : "B"}`,
      position: round(s[end].position),
      lookAt: round(s[end].lookAt),
    })),
  );
  const seconds = (s: Shot) => Math.round(s.seconds * 10) / 10;
  const subject = shots.findIndex((s) => s.kind === "subject");
  return {
    points,
    playOnJoin: "Opening",
    cutscenes: [
      {
        name: "Opening",
        skippable: true,
        letterbox: bars,
        shots: shots.map((s, i) => ({
          from: `Opening${i + 1}A`,
          to: `Opening${i + 1}B`,
          duration: seconds(s),
          easing: s.kind === "arrival" ? "inOutSine" : "outSine",
          fov: s.fov,
        })),
        subtitles:
          line && subject >= 0
            ? [
                {
                  at:
                    Math.round(
                      10 *
                        shots
                          .slice(0, subject)
                          .reduce((sum, s) => sum + seconds(s), 0.3),
                    ) / 10,
                  text: line,
                  duration: Math.max(1.5, seconds(shots[subject]) - 0.4),
                },
              ]
            : [],
      },
    ],
  };
}
