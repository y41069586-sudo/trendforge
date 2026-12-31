import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { Suspense } from "react";
import { BuildSteps } from "@/components/dashboard/BuildSteps";
import { IdeaBuilder } from "@/components/dashboard/IdeaBuilder";
import { getBuilds, getCredits, getGames } from "@/lib/backend/account";
import { connected, engineAsks } from "@/lib/backend/server";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { longestIdea } from "@/lib/config";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Eigene Idee" : "Your own idea") };
}

/** "Build update" brings the old idea and Monday's suggestions along, ready to be changed. */
async function Builder({ search }: { search: PageProps<"/[lang]/dashboard/idea">["searchParams"] }) {
  const { update, build } = await search;
  if (!connected) return <IdeaBuilder live={false} asks={engineAsks} />;
  const locale = await getLanguage();
  const credits = await getCredits(locale);
  const on = typeof build === "string" ? (await getBuilds(locale)).find((b) => b.id === build && (b.resumable || b.status === "done")) : undefined;
  if (on) return <IdeaBuilder live asks={engineAsks} credits={credits} on={{ id: on.id, title: on.theme, half: on.status !== "done" }} />;
  if (typeof update !== "string") return <IdeaBuilder live asks={engineAsks} credits={credits} />;
  const [games, builds] = await Promise.all([getGames(locale), getBuilds(locale)]);
  const item = games.find((g) => g.game.id === update);
  const old = builds.find((b) => b.id === item?.game.generation_id)?.prompt;
  const wishes = item?.recommendation?.suggested_changes ?? [];
  return <IdeaBuilder live asks={engineAsks} credits={credits} update={item && update} initial={[old, ...wishes.map((w) => `${w}.`)].filter(Boolean).join("\n").slice(0, longestIdea)} />;
}

export default async function IdeaPage({ searchParams }: PageProps<"/[lang]/dashboard/idea">) {
  const locale = await getLanguage();
  const de = locale === "de";
  return (
    <>
      <BuildSteps steps={[(de ? "Idee beschreiben" : "Describe your idea"), (de ? "Bauen" : "Build")]} current={0} className="mb-7" />
      <PageHeader
        title={
          <>
            {de ? "Ein Satz reicht für" : "One sentence is all it takes to build"} <span className="text-accent">{de ? "dein Spiel" : "your game"}</span>
          </>
        }
        sub={de ? "Horror mit Story, Tycoon, Obby, Flugzeuge oder etwas ganz Neues. Risebrick baut es, testet es und zeigt es dir, bevor es live geht." : "Story-driven horror, a tycoon, an obby, planes or something entirely new. Risebrick builds it, tests it and shows it to you before it goes live."}
      />
      <Suspense fallback={<div className="card-game h-[560px] rounded-[20px]" />}>
        <Builder search={searchParams} />
      </Suspense>
    </>
  );
}
