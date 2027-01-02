import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { Suspense } from "react";
import { IdeaBuilder } from "@/components/dashboard/IdeaBuilder";
import { isDraft } from "@/components/dashboard/buildError";
import { getBuilds, getCredits, getGames } from "@/lib/backend/account";
import { connected, engineAsks } from "@/lib/backend/server";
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
  if (on) return <IdeaBuilder live asks={engineAsks} credits={credits} on={{ id: on.id, title: on.theme, half: on.status !== "done" || isDraft(on) }} />;
  if (typeof update !== "string") return <IdeaBuilder live asks={engineAsks} credits={credits} />;
  const [games, builds] = await Promise.all([getGames(locale), getBuilds(locale)]);
  const item = games.find((g) => g.game.id === update);
  const old = builds.find((b) => b.id === item?.game.generation_id)?.prompt;
  const wishes = item?.recommendation?.suggested_changes ?? [];
  return <IdeaBuilder live asks={engineAsks} credits={credits} update={item && update} initial={[old, ...wishes.map((w) => `${w}.`)].filter(Boolean).join("\n").slice(0, longestIdea)} />;
}

export default function IdeaPage({ searchParams }: PageProps<"/[lang]/dashboard/idea">) {
  return (
    <Suspense fallback={<div className="h-[560px]" />}>
      <Builder search={searchParams} />
    </Suspense>
  );
}
