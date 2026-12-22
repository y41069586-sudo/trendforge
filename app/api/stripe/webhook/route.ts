import { connected, rpc, serviceClient } from "@/lib/backend/server";
import { planOf, signed, type StripeSubscription } from "@/lib/backend/stripe";

/** Stripe tells us about every change of a subscription. The database ignores repeats and late messages. */
export async function POST(request: Request) {
  const payload = await request.text();
  if (!connected || !signed(payload, request.headers.get("stripe-signature"))) return Response.json({ error: "Invalid signature" }, { status: 400 });
  const event = JSON.parse(payload) as { id: string; type: string; created: number; data: { object: StripeSubscription } };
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
