import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { TrendsList } from "@/components/dashboard/TrendsList";
import { trendRisers } from "@/lib/mock/trends";

export const metadata: Metadata = { title: "Trends" };

export default function TrendsPage() {
  return (
    <>
      <PageHeader
        title="Trends"
        sub="Aufsteiger aus den Roblox-Charts, sortiert nach Score aus CCU-Wachstum (24 h/72 h) und Rang-Sprung. Klick auf ein Spiel zeigt die analysierte Mechanik."
      />
      <TrendsList risers={trendRisers} />
    </>
  );
}
