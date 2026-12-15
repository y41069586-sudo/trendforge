import type { Metadata } from "next";
import { BuildSteps } from "@/components/dashboard/BuildSteps";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { TrendsList } from "@/components/dashboard/TrendsList";
import { TRENDS_TAKEN_AT, trendingRisers, trendRisers } from "@/lib/data/trends";
import { formatStand } from "@/lib/utils";

export const metadata: Metadata = { title: "Aus Trend bauen" };

export default function TrendsPage() {
  return (
    <>
      <BuildSteps steps={["Trend wählen", "Dein Dreh", "Bauen"]} current={0} className="mb-7" />
      <PageHeader
        title={
          <>
            Welcher Trend wird <span className="text-accent">dein Spiel</span>?
          </>
        }
        sub={
          <>
            Diese Spiele steigen gerade auf Roblox. Du übernimmst nur die Mechanik und gibst ihr deinen eigenen Dreh. Name, Bilder und Code des Originals bleiben draußen. Echte Roblox-Daten, Stand {formatStand(TRENDS_TAKEN_AT)}.
          </>
        }
      />
      <TrendsList lists={{ "up-and-coming": trendRisers, "top-trending": trendingRisers }} />
    </>
  );
}
