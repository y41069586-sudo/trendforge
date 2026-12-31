import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TrendBuilder, type MechanicSource } from "@/components/dashboard/TrendBuilder";
import { getCredits, getTrends } from "@/lib/backend/account";
import { connected, engineAsks } from "@/lib/backend/server";
import { displayName, genreLabel as genreLabelByLanguage } from "@/lib/roblox/format";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Aus Trend bauen" : "Build from a trend") };
}

export default function GeneratePage() {
  return (
    <Suspense fallback={<div className="card-game h-[560px] rounded-[20px]" />}>
      <Generate />
    </Suspense>
  );
}

async function Generate() {
  const locale = await getLanguage();
  const lists = await Promise.all([getTrends("up-and-coming", locale), getTrends("top-trending", locale)]);
  // A game can be in both charts.
  const trendRisers = [...new Map(lists.flatMap((l) => l.risers).reverse().map((r) => [r.game.universe_id, r])).values()].reverse();
  const mechanics = trendRisers.flatMap((r) => r.mechanic ?? []);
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
  return <TrendBuilder mechanics={mechanics} sources={sources} live={connected} asks={engineAsks} credits={await getCredits(locale)} />;
}
