import type { Metadata } from "next";
import { GameCard } from "@/components/dashboard/GameCard";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { userGames } from "@/lib/mock/games";

export const metadata: Metadata = { title: "Meine Spiele" };

export default function GamesPage() {
  return (
    <>
      <PageHeader
        title="Meine Spiele"
        sub="Spielerzahlen der letzten 14 Tage und die Empfehlung dieser Woche. Gespeichert werden nur aggregierte Zahlen, keine Spielerdaten."
        actions={<ButtonLink href="/dashboard/generate">Neues Spiel</ButtonLink>}
      />
      <RevealGroup className="grid gap-5 xl:grid-cols-2">
        {userGames.map((g) => (
          <RevealItem key={g.game.id}>
            <GameCard item={g} />
          </RevealItem>
        ))}
      </RevealGroup>
    </>
  );
}
