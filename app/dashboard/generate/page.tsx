import type { Metadata } from "next";
import { Suspense } from "react";
import { GenerateForm, type MechanicSource } from "@/components/dashboard/GenerateForm";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { LiveDataBadge } from "@/components/ui/Badge";
import { mechanics, TRENDS_TAKEN_AT, trendRisers } from "@/lib/data/trends";
import { displayName, genreLabel } from "@/lib/roblox/format";

export const metadata: Metadata = { title: "Generieren" };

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
      <PageHeader title="Generieren" badge={<LiveDataBadge takenAt={TRENDS_TAKEN_AT} compact />} sub="Mechanik aus den aktuellen Roblox-Charts wählen, eigenes Theme festlegen. Trendforge baut und veröffentlicht das Spiel (Generator ab Phase 5)." />
      <Suspense fallback={<div className="glass h-[520px] rounded-[10px]" />}>
        <GenerateForm mechanics={mechanics} sources={sources} />
      </Suspense>
    </>
  );
}
