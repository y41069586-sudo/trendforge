import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { TrendsList } from "@/components/dashboard/TrendsList";
import { LiveDataBadge } from "@/components/ui/Badge";
import { TRENDS_TAKEN_AT, trendingRisers, trendRisers } from "@/lib/data/trends";

export const metadata: Metadata = { title: "Trends" };

export default function TrendsPage() {
  return (
    <>
      <PageHeader
        title="Trends"
        badge={<LiveDataBadge takenAt={TRENDS_TAKEN_AT} />}
        sub="Die aktuellen Roblox-Charts mit Live-Spielerzahlen. Klick auf ein Spiel zeigt Vorschaubilder und die analysierte Mechanik. Wachstum über 24 h und 72 h kommt, sobald der Scanner Verlauf gesammelt hat."
      />
      <TrendsList lists={{ "up-and-coming": trendRisers, "top-trending": trendingRisers }} takenAt={TRENDS_TAKEN_AT} />
    </>
  );
}
