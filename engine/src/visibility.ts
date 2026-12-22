import { z } from "zod";
import type { GameSpec } from "./spec.ts";

const view = z
  .object({
    view: z.enum(["center", "across", "along"]),
    visible: z.int().min(0).max(9),
    blockers: z.record(z.string(), z.int().positive()),
  })
  .refine(
    (row) =>
      row.visible + Object.values(row.blockers).reduce((a, b) => a + b, 0) ===
      9,
  );
export const measurements = z
  .array(view)
  .length(3)
  .refine((rows) => new Set(rows.map((r) => r.view)).size === 3);
type Views = z.infer<typeof measurements>;
export function pickupCandidate(spec: GameSpec, room: string, views: Views) {
  const next = structuredClone(spec);
  const target = next.world?.rooms.find((r) => r.id === room);
  if (!target?.pickup || next.world?.outdoor || target.kind !== "room")
    throw Error("Expected an indoor room with a pickup");
  if (
    !target.dressing ||
    target.dressing.clearPickupView ||
    target.dressing.emptyReason
  )
    return;
  if (
    !views.some(
      (v) =>
        v.visible < 7 &&
        Object.keys(v.blockers).some((k) => k.startsWith("Item_")),
    )
  )
    return;
  target.dressing.clearPickupView = true;
  return next;
}
export function improved(before: Views, after: Views) {
  const delta = before.map(
    (v) => after.find((a) => a.view === v.view)!.visible - v.visible,
  );
  return (
    delta.every((d) => d >= 0) &&
    delta.some((d) => d > 0) &&
    after.every((v) => v.visible >= 7)
  );
}
