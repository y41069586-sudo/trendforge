import type { PlanId } from "@/lib/types";

/** Tiny client-side bus: pricing CTA → waitlist form preselects the plan. */
const EVENT = "tf:select-plan";

export function selectPlan(plan: PlanId) {
  window.dispatchEvent(new CustomEvent<PlanId>(EVENT, { detail: plan }));
}

export function onPlanSelected(cb: (plan: PlanId) => void) {
  const handler = (e: Event) => cb((e as CustomEvent<PlanId>).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
