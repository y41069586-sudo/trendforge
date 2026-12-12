/**
 * Mock "API" for Phase 1. Each function documents the real backend it will call.
 * Nothing is persisted.
 */
import type { PlanId } from "@/lib/types";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Phase 3: insert into a `waitlist` table via a server action. */
export async function joinWaitlist(input: { email: string; plan: PlanId; isAdult: boolean }) {
  if (!input.isAdult) throw new Error("Bestätigung 18+ fehlt");
  await wait(900);
  return { ok: true as const };
}

/** Phase 3: Supabase Auth (email/password + Google). */
export async function mockSignIn() {
  await wait(700);
  return { ok: true as const };
}

/** Phase 8: create a Stripe Checkout session. */
export async function startCheckout(plan: PlanId, isAdult: boolean) {
  if (!isAdult) throw new Error("Bestätigung 18+ fehlt");
  await wait(700);
  return { ok: true as const, plan };
}
