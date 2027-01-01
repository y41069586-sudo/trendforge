"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAccount, getPlans } from "@/lib/backend/account";
import { connected, rpc, serviceClient, userClient } from "@/lib/backend/server";
import { siteUrl } from "@/lib/backend/site";
import { lookupKey, packKey, paymentsOpen, stripe } from "@/lib/backend/stripe";
import type { Credits, PlanId, Remedy } from "@/lib/types";

const subscriptionOf = async (user: string) =>
  (await serviceClient().from("subscriptions").select("stripe_customer_id, status").eq("user_id", user).maybeSingle()).data as { stripe_customer_id: string; status: string } | null;

const portal = async (customer: string, locale: string) =>
  (await stripe<{ url: string }>("POST", "billing_portal/sessions", { customer, locale, return_url: `${siteUrl}/${locale}/dashboard/billing` })).url;

export async function startCheckout(input: { plan: PlanId; yearly: boolean; adult: boolean; de: boolean }): Promise<{ url?: string; error?: string }> {
  const { plan, yearly, de } = input;
  if (!input.adult) return { error: de ? "Risebrick ist nur für Entwickler ab 18 Jahren." : "Risebrick is for developers aged 18 and up." };
  if (!connected || !paymentsOpen) return { error: de ? "Bezahlen ist noch nicht freigeschaltet." : "Payments are not open yet." };
  const locale = de ? "de" : "en";
  const offered = (await getPlans(locale)).find((p) => p.id === plan);
  if (!offered) return {};
  const account = await getAccount(locale);
  const existing = await subscriptionOf(account.id);
  // A second checkout would be a second subscription. Changes go through the portal.
  if (existing && !["canceled", "incomplete_expired", "incomplete"].includes(existing.status)) return { url: await portal(existing.stripe_customer_id, locale) };
  const { data: prices } = await stripe<{ data: { id: string; unit_amount?: number | null }[] }>("GET", "prices", { "lookup_keys[0]": lookupKey(plan, yearly === true), active: "true" });
  // A plan with credits takes exactly what its page says.
  if (!prices[0] || (offered.price_yearly_eur === null && prices[0].unit_amount !== Math.round(offered.price_eur * 100))) return { error: de ? "Dieser Plan ist noch nicht freigeschaltet." : "This plan is not open yet." };
  const { data } = await (await userClient()).auth.getUser();
  const session = await stripe<{ url: string }>("POST", "checkout/sessions", {
    mode: "subscription",
    locale,
    "line_items[0][price]": prices[0].id,
    "line_items[0][quantity]": "1",
    client_reference_id: account.id,
    "subscription_data[metadata][user_id]": account.id,
    billing_address_collection: "required",
    "tax_id_collection[enabled]": "true",
    ...(existing ? { customer: existing.stripe_customer_id, "customer_update[name]": "auto" } : { customer_email: data.user?.email ?? "" }),
    success_url: `${siteUrl}/${locale}/dashboard/billing?paid=1`,
    cancel_url: `${siteUrl}/${locale}/dashboard/billing`,
  });
  return { url: session.url };
}

/** More credits, once and only on this click. Nothing is ever bought on its own. */
export async function buyCredits(input: { pack: string; de: boolean }): Promise<{ url?: string; error?: string }> {
  const { pack, de } = input;
  const closed = { error: de ? "Dieses Paket gibt es gerade nicht." : "This pack is not available right now." };
  if (!connected || !paymentsOpen || typeof pack !== "string") return closed;
  const locale = de ? "de" : "en";
  const account = await getAccount(locale);
  // Only what the database offers to this customer today.
  const mine = await rpc<Credits | null>(await userClient(), "my_credits");
  const offered = mine?.packs.find((p) => p.id === pack);
  const existing = await subscriptionOf(account.id);
  if (!offered || !existing || !account.plan) return closed;
  const { data: prices } = await stripe<{ data: { id: string; unit_amount: number | null }[] }>("GET", "prices", { "lookup_keys[0]": packKey(pack), active: "true" });
  // What the page says and what Stripe takes have to be the same number.
  if (!prices[0] || prices[0].unit_amount !== offered.price_cents) return closed;
  const session = await stripe<{ url: string }>("POST", "checkout/sessions", {
    mode: "payment",
    locale,
    customer: existing.stripe_customer_id,
    "line_items[0][price]": prices[0].id,
    "line_items[0][quantity]": "1",
    client_reference_id: account.id,
    // The invoice is what gives the credits, and what a refund is found by.
    "invoice_creation[enabled]": "true",
    "invoice_creation[invoice_data][metadata][user_id]": account.id,
    success_url: `${siteUrl}/${locale}/dashboard/billing?paid=credits`,
    cancel_url: `${siteUrl}/${locale}/dashboard/billing`,
  });
  return { url: session.url };
}

/** Their credits for money off, more time or money back. A person looks at it before anything is paid out. */
export async function chooseRemedy(input: { choice: Remedy; de: boolean }): Promise<{ error?: string }> {
  const { choice, de } = input;
  if (!connected || !["credit", "extension", "refund"].includes(choice)) return {};
  try {
    await rpc(await userClient(), "choose_remedy", { p_choice: choice });
  } catch (e) {
    const code = (e as Error).message;
    if (code === "payment_disputed") return { error: de ? "Eine deiner Zahlungen wird gerade angefochten. Das muss zuerst geklärt sein." : "One of your payments is being disputed. That has to be settled first." };
    if (code === "nothing_paid") return { error: de ? "Diese Credits waren geschenkt. Du kannst sie einen Monat länger behalten." : "These credits were a gift. You can keep them for another month." };
    return { error: de ? "Das hat nicht geklappt. Es hat sich nichts geändert." : "That didn’t work. Nothing has changed." };
  }
  revalidatePath("/[lang]/dashboard", "layout");
  return {};
}

export async function openPortal(form: FormData) {
  const locale = form.get("locale") === "de" ? "de" : "en";
  const account = await getAccount(locale);
  const existing = connected && paymentsOpen ? await subscriptionOf(account.id) : null;
  redirect(existing ? await portal(existing.stripe_customer_id, locale) : `/${locale}/dashboard/billing`);
}
