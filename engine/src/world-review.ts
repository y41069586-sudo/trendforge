import type { GameSpec } from "./spec.ts";
import type { Role } from "./agents.ts";
import type { audit } from "./quality.ts";
import { conceptOf } from "./interiors.ts";
import {
  goalFacing,
  planCameras,
  planShots,
  sides,
  type View,
} from "./cameras.ts";
import {
  add,
  axisOf,
  centerOf,
  dot,
  reach,
  unit,
  sub,
  type Part,
  type Scene,
  type Vec,
} from "./scene.ts";

export type Finding = {
  rule:
    | "spawn-misses-goal"
    | "hidden-target"
    | "missing-target"
    | "hidden-exit"
    | "blocked-view"
    | "bare-view"
    | "empty-surroundings"
    | "repeated-room"
    | "floating"
    | "flicker"
    | "camera-in-wall"
    | "hidden-subject";
  room: string;
  /** Names the affected part, view or partner. Stable across rebuilds. */
  subject: string;
  owner: Role;
  /** 0 to 1, larger is worse. Only comparable within one rule. */
  measure: number;
  evidence: string;
  suggestion: string;
};
export type ViewStats = {
  id: string;
  kind: View["kind"];
  room: string;
  /** Share of rays that end on something smaller than walls, floors and roofs. */
  detail: number;
  objects: number;
  sky: number;
  close: number;
};
type Layout = ReturnType<typeof audit>;

const WIDTH = 48,
  HEIGHT = 27;
/** Parts at least this long form the shell of a place. */
const SHELL = 11;
/** Largest gap that still reads as touching. */
const CONTACT = 0.2;
const small = (p: Part) => Math.max(...p.size) < SHELL;
/** One furnishing or prop instead of each of its parts. */
export const objectOf = (p: Part) =>
  p.room +
  "/" +
  (p.name.match(/^Item_(.+)_\d+$/)?.[1] ??
    p.name.match(/^House_Use_\d+/)?.[0] ??
    p.name.replace(/^Prop.*$/, "Prop").replace(/P?\d+$/, ""));

export function look(scene: Scene, view: View): ViewStats {
  const objects = new Map<string, number>();
  let sky = 0,
    detail = 0,
    close = 0;
  for (const dir of scene.rays(view, WIDTH, HEIGHT)) {
    const hit = scene.cast(view.position, dir);
    if (!hit) {
      sky++;
      continue;
    }
    const p = scene.parts[hit.index];
    if (hit.distance < 2.5) close++;
    if (small(p)) {
      detail++;
      const key = objectOf(p);
      objects.set(key, (objects.get(key) ?? 0) + 1);
    }
  }
  const total = WIDTH * HEIGHT;
  return {
    id: view.id,
    kind: view.kind,
    room: view.room,
    detail: detail / total,
    // A handful of pixels in the distance does not register with a player.
    objects: [...objects.values()].filter((n) => n >= 3).length,
    sky: sky / total,
    close: close / total,
  };
}

/** Nine points across the two longest axes of a part, tested for a free line of sight. */
export function sight(scene: Scene, eye: Vec, index: number) {
  const p = scene.parts[index];
  const [a, b] = [0, 1, 2].sort((i, j) => p.size[j] - p.size[i]);
  const blockers: Record<string, number> = {};
  let visible = 0;
  for (const u of [-0.4, 0, 0.4])
    for (const v of [-0.4, 0, 0.4]) {
      const aim = add(
        add(centerOf(p), axisOf(p, a), u * p.size[a]),
        axisOf(p, b),
        v * p.size[b],
      );
      const hit = scene.cast(
        eye,
        unit(sub(aim, eye)),
        Math.hypot(...sub(aim, eye)) + 0.01,
      );
      if (!hit || hit.index === index) visible++;
      else {
        const name = scene.parts[hit.index].name;
        blockers[name] = (blockers[name] ?? 0) + 1;
      }
    }
  return { visible, blockers };
}

const furniture = (blockers: Record<string, number>) =>
  Object.keys(blockers).filter((k) => /^(Item_|House_Use_)/.test(k));
const list = (names: string[]) => [...new Set(names)].slice(0, 4).join(", ");

/** Parts that touch neither the building nor anything standing on it. */
export function floating(scene: Scene) {
  const parts = scene.parts;
  const boxes = parts.map((p) => ({ c: centerOf(p), h: reach(p) }));
  const parent = parts.map((_, i) => i);
  const root = (i: number): number =>
    parent[i] === i ? i : (parent[i] = root(parent[i]));
  const order = parts
    .map((_, i) => i)
    .sort(
      (i, j) => boxes[i].c[0] - boxes[i].h[0] - boxes[j].c[0] + boxes[j].h[0],
    );
  let live: number[] = [];
  for (const i of order) {
    const a = boxes[i];
    live = live.filter(
      (j) => boxes[j].c[0] + boxes[j].h[0] >= a.c[0] - a.h[0] - CONTACT,
    );
    for (const j of live) {
      const b = boxes[j];
      if (
        Math.abs(a.c[1] - b.c[1]) <= a.h[1] + b.h[1] + CONTACT &&
        Math.abs(a.c[2] - b.c[2]) <= a.h[2] + b.h[2] + CONTACT
      )
        parent[root(i)] = root(j);
    }
    live.push(i);
  }
  const held = new Set(parts.flatMap((p, i) => (small(p) ? [] : [root(i)])));
  const groups = new Map<string, Part>();
  parts.forEach((p, i) => {
    if (!held.has(root(i))) groups.set(objectOf(p), p);
  });
  return groups;
}

/** Visible surfaces in the same plane with different colors. They flicker in game. */
export function flicker(scene: Scene) {
  const planes = new Map<string, number[]>();
  scene.parts.forEach((p, i) => {
    // Round surfaces share a point with a plane, never a face.
    if (p.shape === "Ball" || p.shape === "Egg") return;
    if (
      p.cframe.slice(3).some((v) => Math.abs(v) > 1e-4 && Math.abs(v) < 0.9999)
    )
      return;
    const c = centerOf(p),
      h = reach(p);
    for (let k = 0; k < 3; k++) {
      // Only the ends of a cylinder are flat, and the top of a wedge slopes.
      if (p.shape === "Cylinder" && Math.abs(axisOf(p, 0)[k]) < 0.9) continue;
      if (p.shape === "Wedge" && k === 1) continue;
      for (const s of k === 1 ? [1] : [-1, 1]) {
        const key = [k, s, Math.round((c[k] + s * h[k]) * 200)].join();
        const row = planes.get(key);
        if (row) row.push(i);
        else planes.set(key, [i]);
      }
    }
  });
  const found = new Map<string, { a: Part; b: Part; area: number }>();
  for (const [key, rows] of planes) {
    if (rows.length < 2) continue;
    const [k, s] = key.split(",").map(Number);
    const [u, v] = [0, 1, 2].filter((n) => n !== k);
    rows.sort(
      (i, j) => centerOf(scene.parts[i])[u] - centerOf(scene.parts[j])[u],
    );
    for (let n = 0; n < rows.length; n++)
      for (let m = n + 1; m < rows.length; m++) {
        const a = scene.parts[rows[n]],
          b = scene.parts[rows[m]];
        if (a.color.every((x, i) => Math.abs(x - b.color[i]) < 0.02)) continue;
        const ca = centerOf(a),
          cb = centerOf(b),
          ha = reach(a),
          hb = reach(b);
        const span = [u, v].map((i) => [
          Math.max(ca[i] - ha[i], cb[i] - hb[i]),
          Math.min(ca[i] + ha[i], cb[i] + hb[i]),
        ]);
        const [w, d] = span.map(([lo, hi]) => hi - lo);
        if (w < 0.05 || d < 0.05 || w * d < 0.25) continue;
        const at: Vec = [0, 0, 0];
        at[k] = ca[k] + s * (ha[k] + 0.5);
        at[u] = (span[0][0] + span[0][1]) / 2;
        at[v] = (span[1][0] + span[1][1]) / 2;
        const back: Vec = [0, 0, 0];
        back[k] = -s;
        const hit = scene.cast(at, back, 0.6);
        if (!hit || Math.abs(hit.distance - 0.5) > 0.02) continue;
        if (hit.index !== rows[n] && hit.index !== rows[m]) continue;
        const kinds = [a, b].map((p) => p.name.replace(/\d+/g, "#")).sort();
        const id = a.room + "/" + kinds.join("+");
        const old = found.get(id);
        if (!old || old.area < w * d) found.set(id, { a, b, area: w * d });
      }
  }
  return found;
}

/** Share of furnishings that match in kind and place under one of eight room symmetries. */
export function similarity(
  a: Layout["rooms"][number],
  b: Layout["rooms"][number],
) {
  const rows = (r: Layout["rooms"][number]) =>
    r.positions.map(({ box }, i) => ({
      model: r.models[i],
      x: box.x,
      z: box.z,
    }));
  const first = rows(a),
    second = rows(b);
  const most = Math.max(first.length, second.length);
  if (Math.min(first.length, second.length) < 4) return 0;
  let best = 0;
  for (let s = 0; s < 8; s++) {
    const free = [...second];
    let same = 0;
    for (const row of first) {
      let { x, z } = row;
      if (s & 4) x = -x;
      for (let i = 0; i < (s & 3); i++) [x, z] = [-z, x];
      const match = free.findIndex(
        (o) => o.model === row.model && Math.hypot(o.x - x, o.z - z) < 3,
      );
      if (match >= 0) {
        same++;
        free.splice(match, 1);
      }
    }
    best = Math.max(best, same / most);
  }
  return best;
}

/**
 * Measures the exported world from the places a player will stand. The result
 * describes geometry. It says nothing about Roblox lighting, taste or fun.
 */
export function reviewWorld(spec: GameSpec, scene: Scene, layout: Layout) {
  const findings: Finding[] = [];
  const w = spec.world;
  const { views, targets, exits } = planCameras(spec, scene.spawn);
  const stats = views.map((v) => look(scene, v));
  const measured: {
    room: string;
    part: string;
    from: string;
    visible: number;
  }[] = [];
  if (!w) return { findings, views, stats, targets: measured, shots: [] };
  const rooms = new Map(w.rooms.map((r) => [r.id, r]));

  const facing = goalFacing(spec);
  if (facing !== undefined && scene.spawn) {
    const [name, dx, dz] = sides[facing];
    // 50 degrees is half the horizontal view at 16:9.
    const angle = dot(unit(scene.spawn.look), [dx, 0, dz]);
    if (angle < Math.cos((50 * Math.PI) / 180))
      findings.push({
        rule: "spawn-misses-goal",
        room: w.spawn,
        subject: "spawn",
        owner: "level-builder",
        measure: (1 - angle) / 2,
        evidence:
          "The way to the first goal leads " +
          name.toLowerCase() +
          ", outside the first view",
        suggestion: "Turn the spawn so the route to the first goal is in view.",
      });
  }

  for (const t of targets) {
    const index = scene.parts.findIndex(
      (p) => p.room === t.room && p.name === t.part,
    );
    if (index < 0) {
      findings.push({
        rule: "missing-target",
        room: t.room,
        subject: t.part,
        owner: "architect",
        measure: 1,
        evidence: "No visible part " + t.part + " in the export",
        suggestion: "Restore the object players interact with.",
      });
      continue;
    }
    const rows = t.from.map((f) => ({
      from: f.label,
      ...sight(scene, f.position, index),
    }));
    for (const r of rows)
      measured.push({
        room: t.room,
        part: t.part,
        from: r.from,
        visible: r.visible,
      });
    const worst = rows.reduce((a, b) => (b.visible < a.visible ? b : a));
    const best = Math.max(...rows.map((r) => r.visible));
    const items = furniture(worst.blockers);
    // One clear approach is enough unless movable furniture causes the gap.
    // A chair may hide the lower third of a door. Its upper six points still show it.
    const enough = t.role === "door" ? 6 : 7;
    if (worst.visible >= enough || (best >= enough && !items.length)) continue;
    findings.push({
      rule: "hidden-target",
      room: t.room,
      subject: t.part,
      owner: "level-builder",
      measure: 1 - worst.visible / 9,
      evidence:
        worst.visible +
        " of 9 sight lines reach " +
        t.part +
        " from " +
        worst.from +
        ", blocked by " +
        list(Object.keys(worst.blockers)),
      suggestion: "Keep the sight lines from the walkways to this object free.",
    });
  }

  for (const e of exits) {
    const ahead = unit(sub(e.through, e.from));
    const length = Math.hypot(...sub(e.through, e.from));
    const names: string[] = [];
    for (const height of [-2.5, 0, 1.5])
      for (const side of [-2, 0, 2]) {
        const start = add(add(e.from, [0, height, 0]), [
          ahead[2] * side,
          0,
          ahead[0] * side,
        ]);
        const hit = scene.cast(start, ahead, length);
        if (hit) names.push(scene.parts[hit.index].name);
      }
    if (names.length > 3)
      findings.push({
        rule: "hidden-exit",
        room: e.room,
        subject: e.to,
        owner: "level-builder",
        measure: names.length / 9,
        evidence:
          names.length +
          " of 9 rays to the doorway " +
          e.to +
          " are blocked by " +
          list(names),
        suggestion: "Clear the walkway between the room center and this door.",
      });
  }

  for (const s of stats)
    if (s.close > 0.35)
      findings.push({
        rule: "blocked-view",
        room: s.room,
        subject: s.id,
        owner: "level-builder",
        measure: s.close,
        evidence:
          Math.round(s.close * 100) + "% of the view ends within 2.5 studs",
        suggestion: "Move the object away from this viewpoint.",
      });

  for (const r of w.rooms) {
    if (r.dressing?.emptyReason) continue;
    const seen = stats.filter(
      (s) =>
        s.room === r.id &&
        ["arrival", "interior", "front", "road"].includes(s.kind),
    );
    if (r.kind === "room")
      for (const s of seen)
        // A composed room promises complete working areas, not a few objects.
        if (
          conceptOf(r, w.places)
            ? s.detail < 0.08 || s.objects < 10
            : s.detail < 0.03 || s.objects < 3
        )
          findings.push({
            rule: "bare-view",
            room: r.id,
            subject: s.id,
            owner: "level-builder",
            measure: 1 - s.detail,
            evidence:
              s.objects +
              " objects fill " +
              (s.detail * 100).toFixed(1) +
              "% of the view when entering",
            suggestion:
              "Place a group that explains the purpose of this room where players enter, or state why it is empty.",
          });
    const around = stats.filter((s) => s.room === r.id && s.kind === "spawn");
    if (around.length === 4) {
      const empty = around.filter((s) => s.detail < 0.01);
      if (empty.length >= 2)
        findings.push({
          rule: "empty-surroundings",
          room: r.id,
          subject: "horizon",
          owner: "level-builder",
          measure: empty.length / 4,
          evidence:
            empty.length +
            " of 4 directions from the spawn show almost no object",
          suggestion:
            "Add boundaries, landmarks and working areas. Objects created by scripts at runtime are not part of this measurement.",
        });
    }
  }

  for (let i = 0; i < layout.rooms.length; i++)
    for (let j = i + 1; j < layout.rooms.length; j++) {
      const a = layout.rooms[i],
        b = layout.rooms[j];
      if (
        [a, b].some(
          (r) =>
            rooms.get(r.id)?.kind !== "room" ||
            rooms.get(r.id)?.dressing?.emptyReason,
        )
      )
        continue;
      const same = similarity(a, b);
      if (same >= 0.6)
        findings.push({
          rule: "repeated-room",
          room: b.id,
          subject: a.id,
          owner: "level-builder",
          measure: same,
          evidence:
            Math.round(same * 100) +
            "% of the furnishings match " +
            a.id +
            " in kind and place",
          suggestion:
            "Vary the arrangement or give the room its own landmark, unless the repetition is intended.",
        });
    }

  // Rings and jump courses hang in the air on purpose.
  const airborne = new Set(
    w.site?.routes
      .filter((r) => r.kind === "rings" || r.kind === "course")
      .map((r) => r.id),
  );
  for (const [subject, p] of floating(scene)) {
    if (airborne.has(p.room)) continue;
    findings.push({
      rule: "floating",
      room: p.room,
      subject,
      owner: "asset-curator",
      measure: 1,
      evidence: p.name + " touches neither ground, wall nor another object",
      suggestion: "Connect the object to a surface.",
    });
  }
  for (const [subject, { a, b, area }] of flicker(scene))
    findings.push({
      rule: "flicker",
      room: a.room,
      subject,
      owner: "asset-curator",
      measure: Math.min(1, area / 100),
      evidence:
        a.name +
        " and " +
        b.name +
        " share a visible plane over " +
        area.toFixed(1) +
        " square studs",
      suggestion: "Offset one surface by at least 0.02 studs.",
    });

  const shots = planShots(spec);
  for (const { scene: name, shot, views } of shots) {
    const subject = name + "-" + shot;
    const inside = views.filter((v) => {
      const hit = scene.cast(v.position, unit(sub(v.lookAt, v.position)), 0.6);
      return !!hit;
    });
    if (inside.length)
      findings.push({
        rule: "camera-in-wall",
        room: "",
        subject,
        owner: "architect",
        measure: inside.length / views.length,
        evidence:
          inside.length +
          " of " +
          views.length +
          " camera positions touch " +
          list(
            inside.map(
              (v) =>
                scene.parts[
                  scene.cast(v.position, unit(sub(v.lookAt, v.position)), 0.6)!
                    .index
                ].name,
            ),
          ),
        suggestion: "Move the camera path into free space.",
      });
    const hidden = views.filter((v) => {
      const ray = sub(v.lookAt, v.position);
      const length = Math.hypot(...ray);
      const hit = scene.cast(v.position, unit(ray), length);
      // The subject itself may be hit a few studs before its center.
      return hit && hit.distance > 0.6 && length - hit.distance > 6;
    });
    if (hidden.length > views.length / 2)
      findings.push({
        rule: "hidden-subject",
        room: "",
        subject,
        owner: "architect",
        measure: hidden.length / views.length,
        evidence:
          "Something stands between camera and subject in " +
          hidden.length +
          " of " +
          views.length +
          " positions",
        suggestion: "Aim at a visible subject or change the camera position.",
      });
  }
  return {
    findings,
    views: [...views, ...shots.flatMap((s) => s.views)],
    stats,
    targets: measured,
    shots: shots.map(({ scene, shot }) => scene + "-" + shot),
  };
}
export type WorldReview = ReturnType<typeof reviewWorld>;
