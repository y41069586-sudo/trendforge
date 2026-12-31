import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { PlanId } from "@/lib/types";

const api = "https://api.stripe.com";
/** Invoices changed their shape with this version. The webhook in Stripe needs the same or a newer one. */
const version = "2025-03-31.basil";
export const paymentsOpen = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);

/** Prices are found by name, so no id has to be copied from Stripe into the code. */
export const lookupKey = (plan: PlanId, yearly: boolean) => `risebrick_${plan}_${yearly ? "year" : "month"}`;
export const planOf = (key: string | null | undefined) => (/^risebrick_(solo|founding|studio|starter|creator)_(?:month|year)$/.exec(key ?? "")?.[1] ?? null) as PlanId | null;

export const packKey = (pack: string) => `risebrick_pack_${pack}`;
export const packOf = (key: string | null | undefined) => /^risebrick_pack_([a-z0-9-]{2,30})$/.exec(key ?? "")?.[1] ?? null;

export async function stripe<T>(method: "GET" | "POST", path: string, form: Record<string, string> = {}, idempotency?: string): Promise<T> {
  const body = new URLSearchParams(form);
  const res = await fetch(`${api}/v1/${path}${method === "GET" && body.size ? "?" + body : ""}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Stripe-Version": version,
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

export interface StripeInvoice {
  id: string;
  customer: string | null;
  currency: string;
  metadata: Record<string, string> | null;
  parent: { subscription_details?: { metadata: Record<string, string> | null } | null } | null;
  lines: { data: InvoiceLine[]; has_more: boolean };
}
interface InvoiceLine {
  id: string;
  amount: number;
  period: { start: number; end: number };
  discount_amounts: { amount: number }[] | null;
  taxes: { amount: number; tax_behavior: "inclusive" | "exclusive" }[] | null;
  pricing: { price_details?: { price: string } | null } | null;
  parent: { subscription_item_details?: { proration: boolean } | null; invoice_item_details?: { proration: boolean } | null } | null;
}

const sum = (list: { amount: number }[] | null | undefined) => (list ?? []).reduce((n, x) => n + x.amount, 0);

/**
 * What a paid invoice was for, in the words of the database. A line that is not
 * about us gives nothing. Changing the plan in the middle of a period makes two
 * lines, one that gives money back for the old plan and one for the new.
 */
export async function boughtWith(invoice: StripeInvoice): Promise<Record<string, unknown>[]> {
  const lines = invoice.lines.has_more
    ? (await stripe<{ data: InvoiceLine[] }>("GET", `invoices/${invoice.id}/lines`, { limit: "100" })).data
    : invoice.lines.data;
  const keys = new Map<string, string | null>();
  for (const id of new Set(lines.flatMap((l) => l.pricing?.price_details?.price ?? [])))
    keys.set(id, (await stripe<{ lookup_key: string | null }>("GET", `prices/${id}`)).lookup_key);
  const rows = lines.map((line) => {
    const key = keys.get(line.pricing?.price_details?.price ?? "") ?? null;
    const paid = line.amount - sum(line.discount_amounts);
    const outside = sum(line.taxes?.filter((t) => t.tax_behavior === "exclusive"));
    return {
      line,
      plan: planOf(key),
      pack: packOf(key),
      months: key?.endsWith("_year") ? 12 : 1,
      proration: Boolean(line.parent?.subscription_item_details?.proration || line.parent?.invoice_item_details?.proration),
      total: paid + outside,
      net: paid + outside - sum(line.taxes),
    };
  });
  const common = {
    invoice: invoice.id,
    customer: invoice.customer,
    user_id: invoice.parent?.subscription_details?.metadata?.user_id ?? invoice.metadata?.user_id ?? null,
    currency: invoice.currency,
  };
  const back = rows.filter((r) => r.plan && r.proration && r.line.amount < 0);
  return rows.flatMap((r): Record<string, unknown>[] => {
    // Bought once each, so several of the same are several lines or refused at the checkout.
    if (r.pack) return [{ ...common, id: r.line.id, kind: "pack", pack: r.pack, total_cents: r.total, net_cents: r.net }];
    if (!r.plan || r.line.amount < 0) return [];
    const old = r.proration ? back.find((b) => Math.abs(b.line.period.end - r.line.period.end) <= 86400) : undefined;
    // A rest of a period without the plan before it cannot be judged, and it must not count as a whole month.
    if (r.proration && !old) throw new Error(`Invoice ${invoice.id} has a part of a period and no plan before it`);
    return [{
      ...common,
      id: r.line.id,
      kind: "plan",
      plan: r.plan,
      ...(old && { instead_of: old.plan }),
      months: r.proration ? Math.max(1, Math.ceil((r.line.period.end - r.line.period.start) / 2678400)) : r.months,
      starts_at: new Date(r.line.period.start * 1000).toISOString(),
      ends_at: new Date(r.line.period.end * 1000).toISOString(),
      total_cents: r.total + (old?.total ?? 0),
      net_cents: r.net + (old?.net ?? 0),
    }];
  });
}

/** Since 2025 a payment no longer names its invoice, it has to be looked up. */
export async function invoicesOf(payment: string | null): Promise<string[]> {
  if (!payment) return [];
  const { data } = await stripe<{ data: { invoice: string }[] }>("GET", "invoice_payments", { "payment[type]": "payment_intent", "payment[payment_intent]": payment });
  return [...new Set(data.map((d) => d.invoice))];
}
