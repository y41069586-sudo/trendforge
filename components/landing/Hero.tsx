import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { IconArrow, IconFlame, IconPlay, IconThumb, IconTrend, IconUsers } from "@/components/ui/icons";
import { latest, likeRatio, TRENDS_TAKEN_AT, trendingRisers, trendRisers } from "@/lib/data/trends";
import { displayName } from "@/lib/roblox/format";
import { formatNumber, formatStand } from "@/lib/utils";
import heroWorld from "@/public/hero-world.jpg";
import { HeroHeadline } from "./HeroHeadline";

/** The three games at the top of the real Roblox trend chart. */
function topTrends() {
  return [...trendingRisers]
    .filter((r) => r.rank_now !== null && r.game.thumbnail_urls[0])
    .sort((a, b) => a.rank_now! - b.rank_now!)
    .slice(0, 3);
}

const compact = (n: number) =>
  new Intl.NumberFormat("de-DE", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export function Hero() {
  const top = topTrends();
  const players = trendingRisers.reduce((sum, r) => sum + latest(r).playing, 0);

  return (
    <section id="top" className="relative isolate overflow-hidden pt-28 pb-14 sm:pt-36 sm:pb-20">
      {/* Backdrop: blocky world, faded into the page on the left and bottom */}
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[52rem] sm:h-[62rem]">
        <Image
          src={heroWorld}
          alt=""
          data-hero-bg
          priority
          fetchPriority="high"
          placeholder="blur"
          sizes="100vw"
          className="size-full object-cover object-[68%_30%]"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(10_11_13/0.95)_0%,rgb(10_11_13/0.78)_28%,rgb(10_11_13/0.25)_55%,transparent_72%)] max-lg:bg-[linear-gradient(180deg,rgb(10_11_13/0.45)_0%,rgb(10_11_13/0.8)_50%,#0a0b0d_100%)]" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0a0b0d]/80 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[24rem] bg-gradient-to-t from-[#0a0b0d] via-[#0a0b0d]/75 to-transparent" />
        {/* Lime light pooling at the bottom left, like the mockup */}
        <div className="absolute -bottom-40 -left-40 h-[36rem] w-[50rem] bg-[radial-gradient(closest-side,rgb(166_255_77/0.16),rgb(166_255_77/0.05)_55%,transparent)]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <div className="max-w-[54rem]">
          <p className="rise-in pill-glass mb-6 inline-flex items-center gap-2.5 py-1.5 pr-4 pl-3 text-[13px] text-fg-2" style={{ "--d": "0.05s" } as React.CSSProperties}>
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-60 motion-reduce:animate-none" />
              <span className="relative size-2 rounded-full bg-accent" />
            </span>
            <span>
              <span className="font-semibold text-fg tabular-nums">{compact(players)}</span> Spieler in den Top-Trends
            </span>
          </p>

          <HeroHeadline />

          <p className="rise-in mt-6 max-w-[34rem] text-[17px] leading-relaxed text-fg-2 sm:text-lg" style={{ "--d": "0.3s" } as React.CSSProperties}>
            Trendforge findet steigende Spielideen in den Roblox-Charts, baut daraus ein Spiel mit deinem Theme und veröffentlicht es in dein
            Universe. Jede Woche sagt es dir: updaten oder einstellen.
          </p>

          <div className="rise-in mt-8 flex flex-col gap-3 sm:flex-row" style={{ "--d": "0.4s" } as React.CSSProperties}>
            <ButtonLink href="#preise" size="lg">
              <IconPlay className="size-3.5" />
              Founding Dev werden
            </ButtonLink>
            <ButtonLink href="#labor" variant="secondary" size="lg">
              Live-Demo ansehen
            </ButtonLink>
          </div>
        </div>

        {/* Top trends, real data, in one glass panel */}
        <div className="rise-in card-game mt-16 p-4 sm:mt-24 sm:p-5" style={{ "--d": "0.55s", "--rise": "24px" } as React.CSSProperties}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-1">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-[12px] bg-accent/12 text-accent">
                <IconFlame className="size-5" />
              </span>
              <div>
                <h2 className="text-display text-[19px] font-bold text-fg">Top-Trends</h2>
                <p className="text-[13px] text-muted">Echte Roblox-Daten, Stand {formatStand(TRENDS_TAKEN_AT)}</p>
              </div>
            </div>
            <Link href="/dashboard/trends" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-fg-2 transition-colors hover:text-accent">
              Alle ansehen
              <IconArrow className="size-3.5" />
            </Link>
          </div>
          <ol className="grid gap-3 sm:grid-cols-3 sm:gap-4">
            {top.map((r) => {
              const s = latest(r);
              const likes = likeRatio(s);
              const rising = trendRisers.find((x) => x.game.universe_id === r.game.universe_id)?.rank_now ?? null;
              return (
                <li key={r.game.universe_id}>
                  <a
                    href={`https://www.roblox.com/games/${r.game.root_place_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="card-game card-game-hover group block overflow-hidden !rounded-[16px]"
                  >
                    <div className="relative aspect-[16/8] overflow-hidden">
                      <Image
                        src={r.game.thumbnail_urls[0]}
                        alt={`Vorschaubild von ${r.game.name}`}
                        fill
                        unoptimized
                        sizes="(min-width: 640px) 360px, 100vw"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                      <span className="absolute top-2.5 left-2.5 grid size-8 place-items-center rounded-full border border-white/15 bg-black/65 text-[14px] font-bold text-fg tabular-nums backdrop-blur-md">
                        {r.rank_now}
                      </span>
                      {rising !== null && (
                        <span className="pill-glass absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-semibold text-accent">
                          <IconTrend className="size-3.5" />
                          Aufsteiger #{rising}
                        </span>
                      )}
                    </div>
                    <div className="px-4 pt-3 pb-3.5">
                      <p className="truncate text-[15px] font-semibold text-fg" title={r.game.name}>
                        {displayName(r.game.name)}
                      </p>
                      <p className="mt-1.5 flex items-center gap-4 text-[13px] text-fg-2">
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <IconUsers className="size-[15px] text-muted" />
                          {formatNumber(s.playing)}
                        </span>
                        {likes !== null && (
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <IconThumb className="size-[15px] text-muted" />
                            {Math.round(likes * 100)} %
                          </span>
                        )}
                      </p>
                    </div>
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
