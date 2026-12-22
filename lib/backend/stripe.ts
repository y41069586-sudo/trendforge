import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { PlanId } from "@/lib/types";

const api = process.env.STRIPE_API ?? "https://api.stripe.com";
export const paymentsOpen = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);

/** Prices are found by name, so no id has to be copied from Stripe into the code. */
export const lookupKey = (plan: PlanId, yearly: boolean) => `risebrick_${plan}_${yearly ? "year" : "month"}`;
export const planOf = (key: string | null | undefined) => (/^risebrick_(solo|founding|studio)_(?:month|year)$/.exec(key ?? "")?.[1] ?? null) as PlanId | null;

export async function stripe<T>(method: "GET" | "POST", path: string, form: Record<string, string> = {}, idempotency?: string): Promise<T> {
  const body = new URLSearchParams(form);
  const res = await fetch(`${api}/v1/${path}${method === "GET" && body.size ? "?" + body : ""}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      ...(method === "POST" && { "Content-Type": "application/x-www-form-urlencoded" }),
      ...(idempotency && { "Idempotency-Key": idempotency }),
    },
    body: method === "POST" ? body : undefined,
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Stripe ${path} answered ${res.status}`);
  return (await res.json()) as T;
}

/** Checks the signature of a webhook. Old messages are refused, so none can be replayed later. */
export function signed(payload: string, header: string | null, now = Date.now()): boolean {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !header) return false;
  const parts = header.split(",").map((p) => p.trim().split("=", 2));
  const time = parts.find(([k]) => k === "t")?.[1] ?? "";
  if (!/^\d+$/.test(time) || Math.abs(now / 1000 - Number(time)) > 300) return false;
  const wanted = createHmac("sha256", secret).update(`${time}.${payload}`).digest();
  return parts.some(([k, v]) => {
    if (k !== "v1" || !/^[\da-f]{64}$/.test(v ?? "")) return false;
    return timingSafeEqual(Buffer.from(v, "hex"), wanted);
  });
}

export interface StripeSubscription {
  id: string;
  customer: string;
  status: string;
  cancel_at_period_end: boolean;
  /** Older API versions. Newer ones keep it on the item. */
  current_period_end?: number;
  metadata: Record<string, string>;
  items: { data: { current_period_end?: number; price: { lookup_key: string | null } }[] };
}
