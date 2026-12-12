import type { Metadata } from "next";
import { Suspense } from "react";
import { GenerateForm, type MechanicSource } from "@/components/dashboard/GenerateForm";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { mechanics, trendRisers } from "@/lib/mock/trends";

export const metadata: Metadata = { title: "Generieren" };

export default function GeneratePage() {
  const sources: Record<string, MechanicSource> = {};
  for (const r of trendRisers) {
    if (r.mechanic) sources[r.mechanic.id] = { name: r.game.name, genre: r.game.genre ?? "Unbekannt", growth_72h: r.growth_72h, rank_now: r.rank_now };
  }
  return (
    <>
      <PageHeader title="Generieren" sub="Mechanik aus den Trends wählen, eigenes Theme festlegen, Trendforge baut und veröffentlicht das Spiel." />
      <Suspense fallback={<div className="glass h-[520px] rounded-2xl" />}>
        <GenerateForm mechanics={mechanics} sources={sources} />
      </Suspense>
    </>
  );
}
