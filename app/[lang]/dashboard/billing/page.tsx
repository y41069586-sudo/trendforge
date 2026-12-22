import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { Suspense } from "react";
import { BillingView } from "@/components/dashboard/BillingView";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { getAccount } from "@/lib/backend/account";
import { plans as plansByLanguage } from "@/lib/mock/plans";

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
  const plans = plansByLanguage[locale];
  const a = await getAccount(locale);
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
            : (de ? "Plan, freie Plätze für Spiele und Wechsel." : "Check your plan, see how many game slots you have left or switch plans.")
        }
      />
      {!a.demo && !a.plan && (await search).paid === "1" && (
        <p role="status" className="tile-dark mb-8 p-5 text-[15px] leading-relaxed text-fg">
          {de ? "Danke! Stripe bestätigt deine Zahlung gerade. Lade die Seite in ein paar Sekunden neu." : "Thank you! Stripe is confirming your payment. Reload this page in a few seconds."}
        </p>
      )}
      <BillingView
        subscription={a.plan && a.period_end ? { plan: a.plan, status: a.subscription_status ?? "active", current_period_end: a.period_end, cancels: a.cancels } : null}
        plans={plans}
        activeGames={a.games_live}
        generations={a.builds_used}
        live={!a.demo}
      />
    </>
  );
}
