import type { GameSpec } from "./spec.ts";
import type { GateResult } from "./gates.ts";
import { resolveConfig, loadLibrary } from "./library.ts";

export function simulate(spec: GameSpec) {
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
    const reachable = (start: string) => {
      const seen = new Set([start]);
      for (let i = 0; i < w.rooms.length; i++) {
        const old = seen.size;
        for (const link of w.links) {
          if (link.lock && !open.has(link.lock)) continue;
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
    }
    for (const s of spec.story) {
      if (!reachable(w.spawn).has(s.room))
        findings.push("Unreachable objective " + s.key);
      if (s.trigger === "pickup")
        keys.add(w.rooms.find((r) => r.id === s.room)!.pickup!);
      if (s.trigger === "door") {
        const lock = w.links.find((l) => l.from === s.room && l.lock)!.lock!;
        if (!keys.has(lock)) findings.push("Key needed before " + s.key);
        else open.add(lock);
      }
    }
  }
  const plot = spec.systems.find((s) => s.id === "economy/tycoon");
  if (plot) {
    const lib = loadLibrary();
    const config = (id: string) =>
      resolveConfig(
        lib.get(id)!.config,
        spec.systems.find((s) => s.id === id)?.config ?? {},
        id,
      ) as Record<string, number>;
    const { base, interval, levels } = config(plot.id);
    const { cap } = config("economy/currency");
    let balance = 0,
      level = 1,
      rebirths = 0;
    for (let t = interval; t <= 3600; t += interval) {
      balance = Math.min(cap, balance + base * level * (rebirths + 1));
      const price = base * 5 * 2 ** (level - 1);
      if (balance >= price) {
        metrics.firstUpgradeSeconds ??= t;
        balance -= price;
        if (level === levels) {
          level = 1;
          rebirths++;
        } else level++;
      }
    }
    metrics.rebirthsPerHour = rebirths;
    if (base * 5 * 2 ** (levels - 1) > cap)
      findings.push("Upgrade exceeds currency cap");
  }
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
