import { createHmac, timingSafeEqual } from "node:crypto";
import type { PlanId } from "@/lib/types";

/**
 * Stateless double opt-in: the confirm link carries the e-mail and plan,
 * signed with WAITLIST_SECRET. Nothing is stored before the click.
 */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

interface Payload {
  e: string;
  p: PlanId;
  t: number;
}

function secret() {
  const s = process.env.WAITLIST_SECRET;
  if (!s || s.length < 24) throw new Error("WAITLIST_SECRET fehlt oder ist zu kurz");
  return s;
}

const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

export function createConfirmToken(email: string, plan: PlanId) {
  const data = Buffer.from(JSON.stringify({ e: email, p: plan, t: Date.now() } satisfies Payload)).toString("base64url");
  return `${data}.${sign(data)}`;
}

export function readConfirmToken(token: string): { email: string; plan: PlanId } | null {
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const want = Buffer.from(sign(data));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const p = JSON.parse(Buffer.from(data, "base64url").toString()) as Payload;
    if (typeof p.e !== "string" || Date.now() - p.t > MAX_AGE_MS) return null;
    return { email: p.e, plan: p.p };
  } catch {
    return null;
  }
}
