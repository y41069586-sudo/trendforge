import type { Metadata } from "next";
import { Suspense } from "react";
import { BuildSteps } from "@/components/dashboard/BuildSteps";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { TrendBuilder, type MechanicSource } from "@/components/dashboard/TrendBuilder";
import { mechanics, trendRisers } from "@/lib/data/trends";
import { displayName, genreLabel } from "@/lib/roblox/format";

export const metadata: Metadata = { title: "Trend nachbauen" };

export default function GeneratePage() {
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
    <>
      <BuildSteps steps={["Trend wählen", "Deine Welt", "Bauen"]} current={1} className="mb-7" />
      <PageHeader
        title={
          <>
            Gib dem Trend <span className="text-accent">deine Welt</span>
          </>
        }
        sub="Die Mechanik bleibt, alles andere wird deins: Welt, Look und Name."
      />
      <Suspense fallback={<div className="card-game h-[560px] rounded-[20px]" />}>
        <TrendBuilder mechanics={mechanics} sources={sources} />
      </Suspense>
    </>
  );
}
