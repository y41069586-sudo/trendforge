import type { GameSpec } from "./spec.ts";
import type { GateResult } from "./gates.ts";

export function simulate(
  spec: GameSpec,
  evidence: Record<string, number | number[]> = {},
) {
  const findings: string[] = [];
  const w = spec.world;
  const metrics: Record<string, number> = {
    rooms: w?.rooms.length ?? 0,
    chapters: new Set(spec.story.map((s) => s.chapter)).size,
    hidingSpots: w?.rooms.filter((r) => r.hide).length ?? 0,
    systems: spec.systems.length,
  };
  if (w) {
    const keys = new Set<string>(),
      open = new Set<string>();
    const reachable = (start: string, blocked?: string) => {
      const seen = new Set([start]);
      for (let i = 0; i < w.rooms.length; i++) {
        const old = seen.size;
        for (const link of w.links) {
          if (
            (link.lock && !open.has(link.lock)) ||
            link.from === blocked ||
            link.to === blocked
          )
            continue;
          if (seen.has(link.from)) seen.add(link.to);
          if (seen.has(link.to)) seen.add(link.from);
        }
        if (seen.size === old) break;
      }
      return seen;
    };
    if (w.patrol.length) {
      const safe = reachable(w.spawn);
      if (!w.rooms.some((r) => safe.has(r.id) && r.hide))
        findings.push("No hiding spot before unlocking doors");
      if (w.patrol.some((id) => !reachable(w.patrol[0]).has(id)))
        findings.push("Patrol blocked by lock");
      // A pursuing NPC can occupy one approach. A locker in the same room
      // is not a valid escape once the chase has started.
      metrics.escapeRoutesChecked = 0;
      for (const room of new Set(w.patrol)) {
        const exits = w.links
          .filter((l) => !l.lock && (l.from === room || l.to === room))
          .map((l) => (l.from === room ? l.to : l.from));
        for (const blocked of exits) {
          const escape = reachable(room, blocked);
          if (
            !w.rooms.some(
              (r) =>
                r.id !== room &&
                escape.has(r.id) &&
                (r.hide || r.id === w.spawn),
            )
          )
            findings.push(
              "No escape from patrol room " +
                room +
                " with " +
                blocked +
                " blocked",
            );
          metrics.escapeRoutesChecked++;
        }
        if (!exits.length) findings.push("Isolated patrol room " + room);
      }
    }
    let current = w.spawn;
    const visitedChapters = new Set<string>();
    let chapter = "";
    for (const s of spec.story) {
      if (s.chapter !== chapter && visitedChapters.has(s.chapter))
        findings.push("Chapter revisited out of order " + s.key);
      chapter = s.chapter;
      visitedChapters.add(chapter);
      if (!reachable(current).has(s.room))
        findings.push("Unreachable objective " + s.key);
      current = s.room;
      if (s.trigger === "pickup")
        keys.add(w.rooms.find((r) => r.id === s.room)!.pickup!);
      if (s.trigger === "door") {
        const lock = w.links.find((l) => l.from === s.room && l.lock)!.lock!;
        if (!keys.has(lock)) findings.push("Key needed before " + s.key);
        else open.add(lock);
      }
    }
  }
  for (const [k, v] of Object.entries(evidence))
    // Checks report -1 when something never happened. That is not a measurement.
    if (typeof v === "number" && v >= 0) metrics[k] = v;
  const pending: string[] = [];
  for (const test of spec.tests) {
    const { metric, op, value } = test;
    if (!Object.hasOwn(metrics, metric)) {
      pending.push(metric);
      continue;
    }
    const n = metrics[metric];
    if (!(op === "eq" ? n === value : op === "lte" ? n <= value : n >= value))
      findings.push(metric + " " + op + " " + value + " measured " + n);
  }
  const gate: GateResult = {
    gate: "simulation",
    ok: findings.length === 0,
    findings,
  };
  return { gate, metrics, pending };
}
