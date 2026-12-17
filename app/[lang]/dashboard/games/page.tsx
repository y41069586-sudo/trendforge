import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { GameCard } from "@/components/dashboard/GameCard";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { userGames as userGamesByLanguage } from "@/lib/mock/games";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Meine Spiele" : "My games") };
}

export default async function GamesPage() {
  const locale = await getLanguage();
  const de = locale === "de";
  const userGames = userGamesByLanguage[locale];
  const live = userGames.filter((g) => g.status === "live").length;

  return (
    <>
      <PageHeader
        title={
          <>
            {de ? "Deine" : "Your"} <span className="text-accent">{de ? "Spiele" : "games"}</span>
          </>
        }
        sub={(de ? `${live} live, ${userGames.length - live} pausiert. Jeden Tag gemessen, jeden Montag um 9 Uhr eine klare Ansage. Gespeichert werden nur Gesamtzahlen, keine Spielerdaten.` : `${live} live, ${userGames.length - live} paused. We track performance daily and send a recommendation every Monday at 9 AM. We only store totals, never individual player data.`)}
        actions={<ButtonLink href={de ? "/de/dashboard" : "/en/dashboard"}>{de ? "Neues Spiel" : "New game"}</ButtonLink>}
      />
      <RevealGroup className="flex flex-col gap-6">
        {userGames.map((g) => (
          <RevealItem key={g.game.id}>
            <GameCard item={g} />
          </RevealItem>
        ))}
      </RevealGroup>
      <p className="mt-4 text-[13px] text-subtle">{de ? "Beispiel mit drei erfundenen Spielen. Bilder sind Illustrationen." : "Demo with three fictional games. Images are illustrations."}</p>
    </>
  );
}
