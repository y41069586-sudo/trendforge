import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TrendBuilder, type MechanicSource } from "@/components/dashboard/TrendBuilder";
import { mechanics as mechanicsByLanguage, trendRisers as trendRisersByLanguage } from "@/lib/data/trends";
import { displayName, genreLabel as genreLabelByLanguage } from "@/lib/roblox/format";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Aus Trend bauen" : "Build from a trend") };
}

export default async function GeneratePage() {
  const locale = await getLanguage();
  const trendRisers = trendRisersByLanguage[locale];
  const mechanics = mechanicsByLanguage[locale];
  const genreLabel = genreLabelByLanguage[locale];
  const sources: Record<string, MechanicSource> = {};
  for (const r of trendRisers) {
    if (r.mechanic)
      sources[r.mechanic.id] = {
        name: displayName(r.game.name),
        genre: genreLabel(r.game.genre),
        icon_url: r.game.icon_url,
        playing: r.snapshots[r.snapshots.length - 1].playing,
        rank_now: r.rank_now,
      };
  }
  return (
    <Suspense fallback={<div className="card-game h-[560px] rounded-[20px]" />}>
      <TrendBuilder mechanics={mechanics} sources={sources} />
    </Suspense>
  );
}
