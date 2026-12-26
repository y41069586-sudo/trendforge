import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { IdeaLoop, TrendCarousel, type CarouselTrend } from "@/components/dashboard/ModeCardLoops";
import { EmptyGames } from "@/components/dashboard/EmptyGames";
import { gameArt, VERDICT as VERDICTByLanguage } from "@/components/dashboard/verdict";
import { IconArrow, IconClock, IconFlame, IconPencil } from "@/components/ui/icons";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { Sparkline } from "@/components/ui/Sparkline";
import { getAccount, getGames, getTrends } from "@/lib/backend/account";
import { latest } from "@/lib/data/trends";
import { displayName } from "@/lib/roblox/format";
import { formatNumber as formatNumberByLanguage } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Start" : "Home") };
}

export default function DashboardHome() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const locale = await getLanguage();
  const de = locale === "de";
  const [account, userGames, { risers: trendRisers }] = await Promise.all([getAccount(locale), getGames(locale), getTrends("up-and-coming", locale)]);
  const VERDICT = VERDICTByLanguage[locale];
  const formatNumber = formatNumberByLanguage[locale];
  const carousel: CarouselTrend[] = trendRisers
    .filter((r) => r.mechanic)
    .slice(0, 8)
    .map((r) => ({ id: String(r.game.universe_id), icon: r.game.icon_url, name: displayName(r.game.name), tag: r.mechanic!.mechanic_tag, playing: latest(r).playing }));
  const first = (account.display_name ?? "").split(" ")[0];

  return (
    <>
      <div className="mb-10">
        <p className="text-[15px] text-muted">Hey {first || (de ? "du" : "there")}</p>
        <h1 className="text-display mt-1 text-[2.2rem] leading-[1.05] font-black text-fg sm:text-[3rem]">
          {de ? "Was baust du" : "What are you building"} <span className="text-accent">{de ? "heute" : "today"}</span>?
        </h1>
      </div>

      {/* The two ways in */}
      <RevealGroup className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <RevealItem className="h-full">
          <ModeCard
            href={de ? "/de/dashboard/trends" : "/en/dashboard/trends"}
            icon={<IconFlame className="size-5" />}
            title={de ? "Aus einem Trend bauen" : "Build from a trend"}
            text={de ? "Nimm die Mechanik eines Spiels, das gerade auf Roblox steigt, und gib ihr deinen Dreh. Risebrick baut daraus ein eigenes Spiel, kopiert wird nichts." : "Take a mechanic from a rising Roblox game and give it your own twist. Risebrick builds an original game from scratch."}
            cta={de ? "Trend wählen" : "Choose a trend"}
          >
            <TrendCarousel items={carousel} />
          </ModeCard>
        </RevealItem>
        <RevealItem className="h-full">
          <ModeCard
            href={de ? "/de/dashboard/idea" : "/en/dashboard/idea"}
            icon={<IconPencil className="size-5" />}
            title={de ? "Eigene Idee" : "Your own idea"}
            text={de ? "Beschreib dein Spiel in einem Satz. Jedes Genre geht, von Horror mit Story bis Flugzeug." : "Describe your game in one sentence. Any genre works, from story-driven horror to flight sims."}
            cta={de ? "Idee beschreiben" : "Describe your idea"}
          >
            <IdeaLoop />
          </ModeCard>
        </RevealItem>
      </RevealGroup>

      {/* Your games, one line each */}
      <section className="mt-14">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-display text-[1.45rem] font-black text-fg">{de ? "Deine Spiele" : "Your games"}</h2>
            {userGames.length > 0 && (
              <p className="mt-1 flex items-center gap-1.5 text-[13.5px] text-muted">
                <IconClock className="size-3.5" />
                {de ? "Nächste Ansage am Montag um 9 Uhr" : "Next recommendation on Monday at 9 AM"}
              </p>
            )}
          </div>
          <Link href={de ? "/de/dashboard/games" : "/en/dashboard/games"} className="text-display flex items-center gap-1.5 text-[14px] font-bold text-fg-2 transition-colors hover:text-accent">
            {de ? "Alle ansehen" : "View all"}
            <IconArrow className="size-3.5" />
          </Link>
        </div>
        {userGames.length === 0 && <EmptyGames de={de} />}
        {userGames.length > 0 && <RevealGroup className="card-game divide-y divide-white/[0.06] overflow-hidden rounded-[18px]">
          {userGames.map((g) => {
            const v = g.recommendation ? VERDICT[g.recommendation.action] : null;
            const values = g.snapshots.map((s) => s.playing);
            const a = gameArt(g.generation.theme);
            return (
              <RevealItem key={g.game.id}>
                <Link href={de ? "/de/dashboard/games" : "/en/dashboard/games"} className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-4 px-4 py-3.5 transition-colors hover:bg-white/[0.03] sm:grid-cols-[72px_minmax(0,1fr)_140px_120px] sm:px-5">
                  <span className="relative block aspect-[4/3] overflow-hidden rounded-[10px] border border-white/10 bg-white/[0.04]">
                    {a.src && <Image src={a.src} alt="" fill sizes="72px" className="object-cover" />}
                  </span>
                  <span className="min-w-0">
                    <span className="text-display block truncate text-[15.5px] font-extrabold text-fg">{g.generation.theme}</span>
                    <span className="block truncate text-[13px] text-muted">{g.mechanic_tag}</span>
                  </span>
                  <span className="hidden items-center justify-end gap-3 sm:flex">
                    <Sparkline id={`home-${g.game.id}`} values={values} width={80} height={28} tone={v?.tone ?? "muted"} surface="#15181d" />
                    <span className="w-12 text-right text-[14px] font-semibold text-fg tabular-nums">{values.length ? formatNumber(values[values.length - 1]) : "–"}</span>
                  </span>
                  {v && (
                    <span className="flex justify-end">
                      <span className={`text-display rounded-[9px] px-3 py-1 text-[13px] font-extrabold ${v.key}`}>{v.label}</span>
                    </span>
                  )}
                </Link>
              </RevealItem>
            );
          })}
        </RevealGroup>}
        {userGames.length > 0 && (
          <p className="mt-3 text-[13px] text-subtle">
            {account.demo && (de ? "Beispiel mit drei erfundenen Spielen. " : "Demo with three fictional games. ")}
            {de ? "Bilder sind Illustrationen." : "Images are illustrations."}
          </p>
        )}
      </section>
    </>
  );
}

function ModeCard({ href, icon, title, text, cta, children }: { href: string; icon: React.ReactNode; title: string; text: string; cta: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group card-game card-game-hover flex h-full flex-col overflow-hidden rounded-[20px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
      <div className="flex h-56 items-center justify-center bg-[radial-gradient(70%_85%_at_50%_100%,rgb(166_255_77/0.11),transparent_70%)] px-6 sm:h-60">{children}</div>
      <div className="flex flex-1 flex-col gap-3 border-t border-white/[0.06] px-6 pt-6 pb-7 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-[11px] bg-white/[0.06] text-accent">{icon}</span>
          <h2 className="text-display text-[23px] font-black text-fg">{title}</h2>
        </div>
        <p className="max-w-[420px] text-[15px] leading-relaxed text-fg-2">{text}</p>
        <span className="btn-game text-display mt-auto inline-flex h-11 w-fit items-center gap-2 rounded-[13px] bg-[linear-gradient(180deg,#b9ff70,#9cf242)] px-5 text-[14px] font-extrabold text-[#0a1404]">
          {cta}
        </span>
      </div>
    </Link>
  );
}
