import { isDeepStrictEqual } from "node:util";
import { clusters } from "./furnish.ts";
import { functionOf } from "./room-plan.ts";
import { goalFacing } from "./cameras.ts";
import { audit } from "./quality.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import type { Finding, WorldReview } from "./world-review.ts";

type Group = keyof typeof clusters;
export type Measure = (spec: GameSpec) => WorldReview;
export type Attempt = {
  finding: Finding;
  hypothesis: string;
  accepted: boolean;
  reasons: string[];
};

/** A second working area that fits the purpose, used when a room looks unused. */
const companions: Record<Group, Group> = {
  waiting: "lounge",
  study: "storage",
  care: "rest",
  rest: "care",
  sterile: "supplies",
  supplies: "study",
  power: "industrial",
  transit: "storage",
  industrial: "power",
  dispatch: "approach",
  approach: "transit",
  lounge: "waiting",
  storage: "study",
};
const id = (f: Finding) => [f.rule, f.room, f.subject].join("|");

/**
 * Deterministic changes for one finding, most likely first. Only fields of the
 * world plan change. Findings without a known local remedy stay with their role.
 */
export function proposals(
  spec: GameSpec,
  finding: Finding,
): { spec: GameSpec; hypothesis: string }[] {
  const change = (
    hypothesis: string,
    edit: (next: GameSpec) => boolean | void,
  ) => {
    const next = structuredClone(spec);
    return edit(next) === false ? [] : [{ spec: next, hypothesis }];
  };
  const room = (next: GameSpec) =>
    next.world!.rooms.find((r) => r.id === finding.room);
  const rearranged = (hypothesis: string) =>
    [3, 5, 1].flatMap((variant) =>
      change(hypothesis, (next) => {
        const plan = room(next)?.dressing;
        // Authored positions are a design decision. Only shift the groups.
        if (!plan?.groups?.length || plan.emptyReason) return false;
        if (plan.variant !== undefined) return false;
        plan.variant = variant;
      }),
    );
  switch (finding.rule) {
    case "spawn-misses-goal": {
      const facing = goalFacing(spec);
      if (facing === undefined || spec.world!.facing === facing) return [];
      return change("Players see the way to the first goal at once", (next) => {
        next.world!.facing = facing;
      });
    }
    case "hidden-target":
      return [
        ...change("Furniture moves out of the sight lines", (next) => {
          const plan = room(next)?.dressing;
          if (!plan || plan.emptyReason) return false;
          if (finding.subject === "Card") {
            if (plan.clearPickupView) return false;
            plan.clearPickupView = true;
          } else if (finding.subject === "Latch") {
            if (plan.keepClear?.includes("hide")) return false;
            plan.keepClear = [...(plan.keepClear ?? []), "hide"];
          } else return false;
        }),
        // One tall object can hide the card and the hiding place at once.
        ...change("Card and hiding place come into view together", (next) => {
          const target = room(next);
          const plan = target?.dressing;
          if (!target?.pickup || !target.hide || !plan || plan.emptyReason)
            return false;
          if (plan.clearPickupView && plan.keepClear?.includes("hide"))
            return false;
          plan.clearPickupView = true;
          plan.keepClear = [
            ...new Set([...(plan.keepClear ?? []), "hide" as const]),
          ];
        }),
        ...rearranged("Another arrangement leaves the object in view"),
      ];
    case "repeated-room":
      return rearranged("Another arrangement tells both rooms apart");
    case "bare-view":
      return change(
        "A second working area shows what the room is for",
        (next) => {
          const target = room(next);
          const plan = target?.dressing;
          if (!target || !plan || plan.emptyReason) return false;
          const group =
            (plan.groups?.at(-1) as Group | undefined) ??
            functionOf(plan.purpose);
          const extra = group && companions[group];
          if (!extra || plan.groups?.includes(extra)) return false;
          if ((plan.groups?.length ?? 0) >= 5) return false;
          plan.groups = [...(plan.groups ?? []), extra];
        },
      );
    default:
      return [];
  }
}

/** Why a candidate must not replace the current version. Empty means it is better. */
export function regressions(
  finding: Finding,
  before: { spec: GameSpec; review: WorldReview },
  after: { spec: GameSpec; review: WorldReview },
): string[] {
  const reasons: string[] = [];
  const old = new Map(before.review.findings.map((f) => [id(f), f]));
  for (const f of after.review.findings) {
    if (id(f) === id(finding)) reasons.push("Finding remains");
    const prior = old.get(id(f));
    if (!prior) reasons.push("New " + f.rule + " in " + (f.room || f.subject));
    else if (f.measure > prior.measure + 0.01)
      reasons.push("Worse " + f.rule + " in " + (f.room || f.subject));
  }
  for (const t of before.review.targets) {
    const now = after.review.targets.find(
      (o) => o.room === t.room && o.part === t.part && o.from === t.from,
    );
    if (!now) reasons.push("Lost " + t.part + " in " + t.room);
    else if (now.visible < t.visible && now.visible < 7)
      reasons.push(t.part + " in " + t.room + " is harder to see");
  }
  const { world: a, ...fixed } = before.spec;
  const { world: b, ...same } = after.spec;
  // Parsing may reorder keys, so compare values.
  const plain = (v: unknown) => JSON.parse(JSON.stringify(v));
  if (!isDeepStrictEqual(plain(fixed), plain(same)))
    reasons.push("Changed more than the world plan");
  if (
    !isDeepStrictEqual(
      plain([a?.links, a?.spawn, a?.patrol]),
      plain([b?.links, b?.spawn, b?.patrol]),
    )
  )
    reasons.push("Changed the routes");
  const first = audit(before.spec),
    second = audit(after.spec);
  for (const f of second.findings)
    if (!first.findings.includes(f)) reasons.push(f);
  for (const [i, row] of first.rooms.entries()) {
    if (row.composed) {
      // Decor of a composed room may change with the arrangement. Authored
      // objects stay, and the room must remain as full as before.
      const now = second.rooms[i].positions;
      for (const p of row.positions)
        if (!p.decor && !now.some((o) => o.id === p.id))
          reasons.push("Removed " + p.id + " from " + row.id);
      if (now.length < row.positions.length * 0.85)
        reasons.push("Emptied " + row.id);
      continue;
    }
    const left = [...second.rooms[i].models];
    for (const model of row.models) {
      const at = left.indexOf(model);
      if (at < 0) reasons.push("Removed " + model + " from " + row.id);
      else left.splice(at, 1);
    }
  }
  if (second.parts > first.parts + 160) reasons.push("Too many new parts");
  return [...new Set(reasons)];
}

/**
 * Tries one change at a time, rebuilds and compares. A candidate that fails to
 * build, removes something or makes another view worse is dropped.
 */
export function repairWorld(spec: GameSpec, measure: Measure, limit = 8) {
  let current = { spec, review: measure(spec) };
  const before = current.review;
  const attempts: Attempt[] = [];
  const closed = new Set<string>();
  while (attempts.length < limit) {
    const finding = current.review.findings.find((f) => !closed.has(id(f)));
    if (!finding) break;
    closed.add(id(finding));
    for (const option of proposals(current.spec, finding)) {
      if (attempts.length >= limit) break;
      let reasons: string[];
      try {
        const next = parseSpec(option.spec);
        const candidate = { spec: next, review: measure(next) };
        reasons = regressions(finding, current, candidate);
        if (!reasons.length) current = candidate;
      } catch (error) {
        reasons = [error instanceof Error ? error.message : "Build failed"];
      }
      attempts.push({
        finding,
        hypothesis: option.hypothesis,
        accepted: !reasons.length,
        reasons: reasons.slice(0, 6),
      });
      if (!reasons.length) break;
    }
  }
  return {
    spec: current.spec,
    changed: attempts.some((a) => a.accepted),
    before,
    after: current.review,
    attempts,
    open: current.review.findings,
  };
}
