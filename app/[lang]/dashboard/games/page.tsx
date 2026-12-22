import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { Suspense } from "react";
import { BuildList } from "@/components/dashboard/BuildList";
import { EmptyGames } from "@/components/dashboard/EmptyGames";
import { GameCard } from "@/components/dashboard/GameCard";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { robloxOpen } from "@/lib/roblox/cloud";
import { getAccount, getBuilds, getGames } from "@/lib/backend/account";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Meine Spiele" : "My games") };
}

export default function GamesPage() {
  return (
    <Suspense>
      <Games />
    </Suspense>
  );
}

async function Games() {
  const locale = await getLanguage();
  const de = locale === "de";
  const [account, userGames, builds] = await Promise.all([getAccount(locale), getGames(locale), getBuilds(locale)]);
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
      {builds.length > 0 && <BuildList builds={builds} publish={robloxOpen} />}
      {userGames.length === 0 && builds.length === 0 && <EmptyGames de={de} />}
      <RevealGroup className="flex flex-col gap-6">
        {userGames.map((g) => (
          <RevealItem key={g.game.id}>
            <GameCard live={!account.demo} item={g} />
          </RevealItem>
        ))}
      </RevealGroup>
      {userGames.length > 0 && (
        <p className="mt-4 text-[13px] text-subtle">
          {account.demo && (de ? "Beispiel mit drei erfundenen Spielen. " : "Demo with three fictional games. ")}
          {de ? "Bilder sind Illustrationen." : "Images are illustrations."}
        </p>
      )}
    </>
  );
}
