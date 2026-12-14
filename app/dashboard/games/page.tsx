import type { Metadata } from "next";
import { GameCard } from "@/components/dashboard/GameCard";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { userGames } from "@/lib/mock/games";

export const metadata: Metadata = { title: "Meine Spiele" };

export default function GamesPage() {
  const live = userGames.filter((g) => g.status === "live").length;

  return (
    <>
      <PageHeader
        title={
          <>
            Deine <span className="text-accent">Spiele</span>
          </>
        }
        sub={`${live} live, ${userGames.length - live} pausiert. Jeden Tag gemessen, jeden Montag um 9 Uhr eine klare Ansage. Gespeichert werden nur Gesamtzahlen, keine Spielerdaten.`}
        actions={<ButtonLink href="/dashboard">Neues Spiel</ButtonLink>}
      />
      <RevealGroup className="flex flex-col gap-6">
        {userGames.map((g) => (
          <RevealItem key={g.game.id}>
            <GameCard item={g} />
          </RevealItem>
        ))}
      </RevealGroup>
      <p className="mt-4 text-[13px] text-subtle">Beispiel mit drei erfundenen Spielen. Bilder sind Illustrationen.</p>
    </>
  );
}
