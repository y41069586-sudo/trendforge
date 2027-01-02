import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { Suspense } from "react";
import { BillingView } from "@/components/dashboard/BillingView";
import { CreditsPanel } from "@/components/dashboard/CreditsPanel";
import { FaultPanel } from "@/components/dashboard/FaultPanel";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { getAccount, getCredits, getFault, getPlans } from "@/lib/backend/account";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Abo" : "Subscription") };
}

export default function BillingPage({ searchParams }: PageProps<"/[lang]/dashboard/billing">) {
  return (
    <Suspense>
      <Subscription search={searchParams} />
    </Suspense>
  );
}

async function Subscription({ search }: { search: PageProps<"/[lang]/dashboard/billing">["searchParams"] }) {
  const locale = await getLanguage();
  const de = locale === "de";
  const [a, credits, fault, plans, { paid }] = await Promise.all([getAccount(locale), getCredits(locale), getFault(locale), getPlans(locale), search]);
  // Let in by hand (open_test): credits without a plan that anybody could buy. Nothing to pay or to switch here.
  const guest = !!credits && !!a.plan && !plans.some((p) => p.id === a.plan);
  return (
    <>
      <PageHeader
        title={
          <>
            {de ? "Dein" : "Your"} <span className="text-accent">{de ? "Abo" : "Subscription"}</span>
          </>
        }
        sub={
          a.demo
            ? (de ? "Plan, freie Plätze für Spiele und Wechsel. Bezahlt wird erst zum Start." : "Check your plan, see how many game slots you have left or switch plans. You won’t pay until launch.")
            : guest
              ? (de ? "Testzugang mit Credits. Hier gibt es nichts zu bezahlen." : "Test access with credits. There is nothing to pay here.")
              : (de ? "Plan, freie Plätze für Spiele und Wechsel." : "Check your plan, see how many game slots you have left or switch plans.")
        }
      />
      {!a.demo && ((!a.plan && paid === "1") || paid === "credits") && (
        <p role="status" className="tile-dark mb-8 p-5 text-[15px] leading-relaxed text-fg">
          {de ? "Danke! Stripe bestätigt deine Zahlung gerade. Lade die Seite in ein paar Sekunden neu." : "Thank you! Stripe is confirming your payment. Reload this page in a few seconds."}
        </p>
      )}
      {fault && <FaultPanel fault={fault} />}
      {credits && <CreditsPanel credits={credits} renews={a.plan && !guest && !a.cancels ? a.period_end : null} />}
      {a.subscription_status === "past_due" && (
        <p role="alert" className="tile-dark mb-8 p-5 text-[15px] leading-relaxed text-fg">
          {de ? "Deine letzte Zahlung hat nicht geklappt. Deine Spiele und Projekte bleiben gespeichert. Neue Credits kommen, sobald die Zahlung durch ist." : "Your last payment didn’t go through. Your games and projects stay saved. New credits arrive as soon as it is paid."}
        </p>
      )}
      {!guest && <BillingView
        subscription={a.plan && a.period_end ? { plan: a.plan, status: a.subscription_status ?? "active", current_period_end: a.period_end, cancels: a.cancels } : null}
        plans={plans}
        activeGames={a.games_live}
        generations={a.builds_used}
        live={!a.demo}
      />}
    </>
  );
}
