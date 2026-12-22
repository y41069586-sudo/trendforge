import { minimumModels } from "./room-plan.ts";
import { z } from "zod";
import { conceptOf } from "./interiors.ts";
import { validateWorld, furnishings, workspaceFor } from "./world.ts";
import type { GameSpec } from "./spec.ts";

const weights = {
  visual: 20,
  gameplay: 20,
  world: 15,
  originality: 10,
  story: 10,
  stability: 10,
  sound: 5,
  ui: 5,
  performance: 5,
};
type Category = keyof typeof weights;
export function rubric(spec: GameSpec) {
  const story =
    spec.story.length > 0 ||
    spec.design.storyBeats.length > 0 ||
    spec.systems.some((s) =>
      ["story/objectives", "npc/dialogue"].includes(s.id),
    );
  const active = Object.entries(weights).filter(
    ([k]) => story || k !== "story",
  );
  const total = active.reduce((a, [, w]) => a + w, 0);
  return Object.fromEntries(
    active.map(([k, w]) => [k, (w * 100) / total]),
  ) as Partial<Record<Category, number>>;
}
const assessment = z.object({
  percent: z.number().min(0).max(100),
  evidence: z.string().trim().min(1),
});
const review = z.object({
  // Independent reviewer input, never a field of an agent-written GameSpec.
  build: z.string().min(1),
  server: z.string().trim().min(1).optional(),
  studio: z.string().trim().min(1).optional(),
  human: z.string().trim().min(1).optional(),
  ratings: z.record(z.string(), assessment).default({}),
});
export function decision(
  build: string,
  profile: ReturnType<typeof rubric>,
  local: boolean,
  blockers: string[],
  input: unknown,
) {
  const r = review.parse(input);
  if (build !== r.build) throw Error("Evidence belongs to another build");
  const missing = Object.keys(profile).filter(
    (k) => !Object.hasOwn(r.ratings, k),
  );
  const low = Object.keys(profile).filter((k) => r.ratings[k]?.percent < 70);
  const score =
    local && r.server && r.studio && r.human && !missing.length
      ? Object.entries(profile).reduce(
          (sum, [k, w]) => sum + (w * r.ratings[k].percent) / 100,
          0,
        )
      : null;
  const ready =
    score !== null && score >= 90 - 1e-10 && !blockers.length && !low.length;
  const stage = !local
    ? "built"
    : !r.server
      ? "local"
      : !r.studio
        ? "server"
        : ready
          ? "eligible"
          : "seen";
  return { stage, ready, score, profile, missing, low, blockers };
}
const countParts = (node: unknown): number => {
  if (typeof node !== "object" || !node) return 0;
  const { $className: kind = "" } = node as { $className?: string };
  return (
    Number(/Part$|^Seat$|^VehicleSeat$/.test(kind)) +
    Object.entries(node)
      .filter(([key]) => !key.startsWith("$"))
      .reduce((n, [, child]) => n + countParts(child), 0)
  );
};
export function audit(spec: GameSpec) {
  const w = spec.world;
  if (!w) return { rooms: [], parts: 0, findings: [] as string[] };
  const assets = validateWorld(w, spec.assets);
  const findings: string[] = [];
  const rooms = w.rooms.map((room) => {
    const plan = furnishings(w, room, assets);
    const models = plan.map((p) => p.model);
    if (room.prop) models.push(room.prop);
    if (
      !room.dressing?.emptyReason &&
      room.kind === "room" &&
      new Set(models).size < minimumModels
    )
      findings.push(
        "Sparse room " +
          room.id +
          ": add functional groups or explain intentional empty space",
      );
    const coverage =
      plan
        .filter((p) => p.box.y === 0)
        .reduce((v, p) => v + p.box.w * p.box.d, 0) / 1024;
    return {
      id: room.id,
      models,
      coverage,
      parts: plan.reduce(
        (sum, p) => sum + p.parts.length,
        room.prop ? assets[room.prop].parts!.length : 0,
      ),
      composed: !!conceptOf(room, w.places),
      positions: plan.map(({ id, box, relocated, decor }) => ({
        id,
        box,
        relocated,
        decor,
      })),
    };
  });
  // Open worlds consist of areas and routes, their furnishing is a small share.
  const parts = w.site
    ? countParts(workspaceFor(w, spec.assets).Map)
    : rooms.reduce((s, r) => s + r.parts, 0);
  return { rooms, parts, findings };
}
