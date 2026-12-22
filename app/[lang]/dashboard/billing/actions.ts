"use server";

import { redirect } from "next/navigation";
import { getAccount } from "@/lib/backend/account";
import { connected, serviceClient, userClient } from "@/lib/backend/server";
import { siteUrl } from "@/lib/backend/site";
import { lookupKey, paymentsOpen, stripe } from "@/lib/backend/stripe";
import type { PlanId } from "@/lib/types";

const subscriptionOf = async (user: string) =>
  (await serviceClient().from("subscriptions").select("stripe_customer_id, status").eq("user_id", user).maybeSingle()).data as { stripe_customer_id: string; status: string } | null;

const portal = async (customer: string, locale: string) =>
  (await stripe<{ url: string }>("POST", "billing_portal/sessions", { customer, locale, return_url: `${siteUrl}/${locale}/dashboard/billing` })).url;

export async function startCheckout(input: { plan: PlanId; yearly: boolean; adult: boolean; de: boolean }): Promise<{ url?: string; error?: string }> {
  const { plan, yearly, de } = input;
  if (!input.adult) return { error: de ? "Risebrick ist nur für Entwickler ab 18 Jahren." : "Risebrick is for developers aged 18 and up." };
  if (!connected || !paymentsOpen) return { error: de ? "Bezahlen ist noch nicht freigeschaltet." : "Payments are not open yet." };
  if (!["solo", "founding", "studio"].includes(plan)) return {};
  const locale = de ? "de" : "en";
  const account = await getAccount(locale);
  const existing = await subscriptionOf(account.id);
  // A second checkout would be a second subscription. Changes go through the portal.
  if (existing && !["canceled", "incomplete_expired", "incomplete"].includes(existing.status)) return { url: await portal(existing.stripe_customer_id, locale) };
  const { data: prices } = await stripe<{ data: { id: string }[] }>("GET", "prices", { "lookup_keys[0]": lookupKey(plan, yearly === true), active: "true" });
  if (!prices[0]) return { error: de ? "Dieser Plan ist noch nicht freigeschaltet." : "This plan is not open yet." };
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

export async function openPortal(form: FormData) {
  const locale = form.get("locale") === "de" ? "de" : "en";
  const account = await getAccount(locale);
  const existing = connected && paymentsOpen ? await subscriptionOf(account.id) : null;
  redirect(existing ? await portal(existing.stripe_customer_id, locale) : `/${locale}/dashboard/billing`);
}
