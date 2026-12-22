import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { PublishForm } from "@/components/dashboard/PublishForm";
import { ButtonLink } from "@/components/ui/Button";
import { getAccount, getBuilds } from "@/lib/backend/account";
import { connected } from "@/lib/backend/server";
import { robloxOpen } from "@/lib/roblox/cloud";
import { fetchGameDetails, fetchIcons } from "@/lib/roblox/endpoints";
import { getLanguage } from "@/lib/server-language";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLanguage()) === "de" ? "Veröffentlichen" : "Publish" };
}

export default function PublishPage({ searchParams }: PageProps<"/[lang]/dashboard/publish">) {
  return (
    <Suspense>
      <Publish search={searchParams} />
    </Suspense>
  );
}

async function Publish({ search }: { search: PageProps<"/[lang]/dashboard/publish">["searchParams"] }) {
  const { build: id } = await search;
  const locale = await getLanguage();
  const de = locale === "de";
  if (!connected || !robloxOpen) notFound();
  const [account, builds] = await Promise.all([getAccount(locale), getBuilds(locale)]);
  const build = builds.find((b) => b.id === id && b.has_file);
  if (!build) notFound();
  const ids = account.roblox?.universes ?? [];
  const [games, icons] = ids.length ? await Promise.all([fetchGameDetails(ids), fetchIcons(ids, "150x150")]) : [[], new Map<number, string>()];
  const connect = `/api/roblox/connect?next=/${locale}/dashboard/publish&build=${id}`;
  return (
    <>
      <PageHeader
        title={
          <>
            {de ? "Auf Roblox" : "Publish to"} <span className="text-accent">{de ? "veröffentlichen" : "Roblox"}</span>
          </>
        }
        sub={build.theme}
      />
      {games.length === 0 ? (
        <section className="card-game flex max-w-[640px] flex-col items-start gap-4 rounded-[20px] p-7">
          <h2 className="text-display text-[1.25rem] font-black text-fg">{account.roblox ? (de ? "Noch kein Spiel freigegeben" : "No game shared yet") : de ? "Verbinde zuerst Roblox" : "Connect Roblox first"}</h2>
          <p className="text-[15px] leading-relaxed text-fg-2">
            {de
              ? "Leg auf Roblox ein leeres Spiel an. Danach wählst du bei Roblox aus, welche Spiele Risebrick aktualisieren darf. Auf alle anderen haben wir keinen Zugriff."
              : "Create an empty game on Roblox. Then you choose at Roblox which games Risebrick may update. We have no access to any others."}
          </p>
          <ButtonLink href={connect}>{account.roblox ? (de ? "Spiele auswählen" : "Choose games") : de ? "Roblox verbinden" : "Connect Roblox"}</ButtonLink>
        </section>
      ) : (
        <PublishForm build={build.id} connect={connect} games={games.map((g) => ({ id: g.id, name: g.name, visits: g.visits, place: g.rootPlaceId, icon: icons.get(g.id) ?? null }))} />
      )}
    </>
  );
}
