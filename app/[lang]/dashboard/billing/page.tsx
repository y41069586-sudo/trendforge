import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { BillingView } from "@/components/dashboard/BillingView";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { mockSubscription, userGames as userGamesByLanguage } from "@/lib/mock/games";
import { plans as plansByLanguage } from "@/lib/mock/plans";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Abo" : "Subscription") };
}

export default async function BillingPage() {
  const locale = await getLanguage();
  const de = locale === "de";
  const plans = plansByLanguage[locale];
  const userGames = userGamesByLanguage[locale];
  return (
    <>
      <PageHeader
        title={
          <>
            {de ? "Dein" : "Your"} <span className="text-accent">{de ? "Abo" : "Subscription"}</span>
          </>
        }
        sub={de ? "Plan, freie Plätze für Spiele und Wechsel. Bezahlt wird erst zum Start." : "Check your plan, see how many game slots you have left or switch plans. You won’t pay until launch."}
      />
      <BillingView subscription={mockSubscription} plans={plans} activeGames={userGames.filter((g) => g.status === "live").length} generations={userGames.length} />
    </>
  );
}
