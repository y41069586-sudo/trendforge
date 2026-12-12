import type { Metadata } from "next";
import { GameCard } from "@/components/dashboard/GameCard";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { StatTile } from "@/components/ui/StatTile";
import { userGames } from "@/lib/mock/games";

export const metadata: Metadata = { title: "Meine Spiele" };

export default function GamesPage() {
  const live = userGames.filter((g) => g.status === "live");
  const len = userGames[0].snapshots.length;
  const ccuSeries = Array.from({ length: len }, (_, i) => live.reduce((a, g) => a + g.snapshots[i].playing, 0));
  const visitSeries = Array.from({ length: len }, (_, i) => userGames.reduce((a, g) => a + g.snapshots[i].visits, 0));
  const open = userGames.filter((g) => g.recommendation && g.recommendation.action !== "keep").length;

  return (
    <>
      <PageHeader
        title="Meine Spiele"
        sub="Spielerzahlen der letzten 14 Tage und die Empfehlung dieser Woche. Gespeichert werden nur aggregierte Zahlen, keine Spielerdaten."
        actions={
          <ButtonLink href="/dashboard/generate">
            <span aria-hidden>+</span> Neues Spiel
          </ButtonLink>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile id="g-ccu" label="CCU jetzt · Live-Spiele" value={ccuSeries[len - 1]} delta={ccuSeries[len - 1] / ccuSeries[len - 8] - 1} deltaLabel="vs. 7 Tage" trend={ccuSeries} />
        <StatTile id="g-visits" label="Besuche gesamt" value={visitSeries[len - 1]} trend={visitSeries} />
        <StatTile id="g-live" label="Live-Spiele" value={live.length} hint={`${userGames.length - live.length} pausiert`} />
        <StatTile id="g-open" label="Offene Empfehlungen" value={open} hint="Update oder Einstellen" />
      </div>
      <RevealGroup className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {userGames.map((g) => (
          <RevealItem key={g.game.id}>
            <GameCard item={g} />
          </RevealItem>
        ))}
      </RevealGroup>
    </>
  );
}
