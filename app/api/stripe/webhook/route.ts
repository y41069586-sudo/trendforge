import { connected, rpc, serviceClient } from "@/lib/backend/server";
import { boughtWith, invoicesOf, planOf, signed, stripe, type StripeInvoice, type StripeSubscription } from "@/lib/backend/stripe";

interface Charge { amount_refunded: number; payment_intent: string | null }
interface Dispute { id: string; status: string; payment_intent: string | null }
/** The bank has the money back, or may still get it. An inquiry has not taken anything yet. */
const taken = /^(needs_response|under_review|appeal_needs_response|appeal_under_review|lost)$/;

/**
 * What was paid and what went back. Every step may come twice, late or in the
 * wrong order: a payment exists once, a refund counts as a sum, and a dispute is
 * asked for as it stands now. What cannot be settled is refused, so Stripe
 * repeats it for days and shows it as failed.
 */
async function money(event: { type: string; data: { object: unknown } }) {
  const db = serviceClient();
  if (event.type === "invoice.paid") {
    const invoice = event.data.object as StripeInvoice;
    for (const bought of await boughtWith(invoice)) await rpc(db, "credits_paid", { p: bought });
    return;
  }
  const refund = event.type === "charge.refunded" ? (event.data.object as Charge) : null;
  const dispute = refund ? null : await stripe<Dispute>("GET", `disputes/${(event.data.object as Dispute).id}`);
  for (const invoice of await invoicesOf((refund ?? dispute)!.payment_intent))
    await rpc(db, "credits_returned", { p_invoice: invoice, ...(refund ? { p_refunded: refund.amount_refunded } : { p_disputed: taken.test(dispute!.status) }) });
}

/** Stripe tells us about every change of a subscription. The database ignores repeats and late messages. */
export async function POST(request: Request) {
  const payload = await request.text();
  if (!connected || !signed(payload, request.headers.get("stripe-signature"))) return Response.json({ error: "Invalid signature" }, { status: 400 });
  const any = JSON.parse(payload) as { id: string; type: string; data: { object: unknown } };
  if (/^(invoice\.paid|charge\.refunded|charge\.dispute\.(created|updated|closed))$/.test(any.type))
    try {
      await money(any);
      return Response.json({ received: true });
    } catch (e) {
      console.error("[stripe]", any.id, any.type, (e as Error).message);
      return Response.json({ error: "Try again" }, { status: 500 });
    }
  const event = any as { id: string; type: string; created: number; data: { object: StripeSubscription } };
  if (!/^customer\.subscription\.(created|updated|deleted)$/.test(event.type)) return Response.json({ received: true });
  const sub = event.data.object;
  const item = sub.items.data[0];
  const plan = planOf(item?.price.lookup_key);
  const user = sub.metadata.user_id;
  const end = item?.current_period_end ?? sub.current_period_end;
  if (!user || !plan || !end) {
    console.error("[stripe] subscription without account, plan or end", event.id);
    return Response.json({ received: true });
  }
  try {
    const applied = await rpc<boolean>(serviceClient(), "apply_subscription", {
      p_event: event.id,
      p_at: new Date(event.created * 1000).toISOString(),
      p_user: user,
      p_customer: sub.customer,
      p_subscription: sub.id,
      p_plan: plan,
      p_status: event.type.endsWith("deleted") ? "canceled" : sub.status,
      p_period_end: new Date(end * 1000).toISOString(),
      p_cancels: sub.cancel_at_period_end,
    });
    return Response.json({ received: true, applied });
  } catch (e) {
    // Stripe repeats the message for days, so nothing is lost.
    console.error("[stripe]", event.id, (e as Error).message);
    return Response.json({ error: "Try again" }, { status: 500 });
  }
}
