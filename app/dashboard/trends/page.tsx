import type { Metadata } from "next";
import { BuildSteps } from "@/components/dashboard/BuildSteps";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { TrendsList } from "@/components/dashboard/TrendsList";
import { TRENDS_TAKEN_AT, trendingRisers, trendRisers } from "@/lib/data/trends";
import { formatStand } from "@/lib/utils";

export const metadata: Metadata = { title: "Trend nachbauen" };

export default function TrendsPage() {
  return (
    <>
      <BuildSteps steps={["Trend wählen", "Änderungen", "Nachbauen"]} current={0} className="mb-7" />
      <PageHeader
        title={
          <>
            Welchen Trend baust du <span className="text-accent">nach</span>?
          </>
        }
        sub={
          <>
            Diese Spiele steigen gerade auf Roblox. Du übernimmst nur die Mechanik, nie Name, Bilder oder Code. Echte Roblox-Daten, Stand {formatStand(TRENDS_TAKEN_AT)}.
          </>
        }
      />
      <TrendsList lists={{ "up-and-coming": trendRisers, "top-trending": trendingRisers }} />
    </>
  );
}
