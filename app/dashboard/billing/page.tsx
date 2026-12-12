import type { Metadata } from "next";
import { BillingView } from "@/components/dashboard/BillingView";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { mockSubscription, userGames } from "@/lib/mock/games";
import { plans } from "@/lib/mock/plans";

export const metadata: Metadata = { title: "Abo" };

export default function BillingPage() {
  return (
    <>
      <PageHeader title="Abo" sub="Plan, Nutzung und Upgrade. Bezahlung über Stripe folgt in Phase 8." />
      <BillingView subscription={mockSubscription} plans={plans} activeGames={userGames.filter((g) => g.status === "live").length} generations={userGames.length} />
    </>
  );
}
