import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { Suspense } from "react";
import { BuildSteps } from "@/components/dashboard/BuildSteps";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { TrendsList } from "@/components/dashboard/TrendsList";
import { getTrends } from "@/lib/backend/account";
import { formatStand as formatStandByLanguage } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Aus Trend bauen" : "Build from a trend") };
}

export default function TrendsPage() {
  return (
    <Suspense>
      <Trends />
    </Suspense>
  );
}

async function Trends() {
  const locale = await getLanguage();
  const de = locale === "de";
  const [{ risers: trendRisers, taken_at }, { risers: trendingRisers }] = await Promise.all([getTrends("up-and-coming", locale), getTrends("top-trending", locale)]);
  const formatStand = formatStandByLanguage[locale];
  return (
    <>
      <BuildSteps steps={[(de ? "Trend wählen" : "Choose a trend"), (de ? "Dein Dreh" : "Your twist"), (de ? "Bauen" : "Build")]} current={0} className="mb-7" />
      <PageHeader
        title={
          <>
            {de ? "Welcher Trend wird" : "Which trend will become"} <span className="text-accent">{de ? "dein Spiel" : "your game"}</span>?
          </>
        }
        sub={
          <>
            {de ? "Diese Spiele steigen gerade auf Roblox. Du übernimmst nur die Mechanik und gibst ihr deinen eigenen Dreh. Name, Bilder und Code des Originals bleiben draußen. Echte Roblox-Daten, Stand" : "These games are climbing the Roblox charts. Take the mechanic and give it your own twist. The original name, images and code stay out. Roblox data as of"} {formatStand(taken_at)}.
          </>
        }
      />
      <TrendsList lists={{ "up-and-coming": trendRisers, "top-trending": trendingRisers }} />
    </>
  );
}
