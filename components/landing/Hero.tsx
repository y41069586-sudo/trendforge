import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { IconExternal } from "@/components/ui/icons";
import { latest, likeRatio, TRENDS_TAKEN_AT, trendingRisers } from "@/lib/data/trends";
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

export function Hero() {
  const top = topTrends();
  return (
    <section className="relative isolate overflow-hidden pt-28 pb-16 sm:pt-36 sm:pb-20">
      {/* Backdrop: blocky world, faded into the page on the left and bottom */}
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[52rem] sm:h-[60rem]">
        <Image
          src={heroWorld}
          alt=""
          data-hero-bg
          priority
          fetchPriority="high"
          placeholder="blur"
          sizes="100vw"
          quality={80}
          className="size-full object-cover object-[68%_30%]"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(10_11_13/0.95)_0%,rgb(10_11_13/0.82)_26%,rgb(10_11_13/0.35)_50%,transparent_68%)] max-lg:bg-[linear-gradient(180deg,rgb(10_11_13/0.45)_0%,rgb(10_11_13/0.8)_50%,#0a0b0d_100%)]" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0a0b0d]/80 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[22rem] bg-gradient-to-t from-[#0a0b0d] via-[#0a0b0d]/80 to-transparent" />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <div className="max-w-[44rem]">
          <HeroHeadline />

          <p className="rise-in mt-6 max-w-[34rem] text-[17px] leading-relaxed text-fg-2 sm:text-lg" style={{ "--d": "0.3s" } as React.CSSProperties}>
            Trendforge findet steigende Spielideen in den Roblox-Charts, baut daraus ein Spiel mit deinem Theme und veröffentlicht es in dein
            Universe. Jede Woche sagt es dir: updaten oder einstellen.
          </p>

          <div className="rise-in mt-8 flex flex-col gap-3 sm:flex-row" style={{ "--d": "0.4s" } as React.CSSProperties}>
            <ButtonLink href="#preise" size="lg">
              Founding Dev werden
            </ButtonLink>
            <ButtonLink href="#so-gehts" variant="secondary" size="lg">
              So funktioniert&apos;s
            </ButtonLink>
          </div>
        </div>

        {/* Top trends, real data */}
        <div className="rise-in mt-16 sm:mt-24" style={{ "--d": "0.55s", "--rise": "24px" } as React.CSSProperties}>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-fg">Gerade ganz oben auf Roblox</h2>
            <p className="text-[13px] text-subtle">
              Echte Daten, Stand {formatStand(TRENDS_TAKEN_AT)}.{" "}
              <Link href="/dashboard/trends" className="text-muted underline decoration-white/20 underline-offset-[3px] hover:text-fg">
                Alle Trends
              </Link>
            </p>
          </div>
          <ol className="grid gap-3 sm:grid-cols-3 sm:gap-4">
            {top.map((r) => {
              const s = latest(r);
              const likes = likeRatio(s);
              return (
                <li key={r.game.universe_id}>
                  <a
                    href={`https://www.roblox.com/games/${r.game.root_place_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex h-full flex-col overflow-hidden rounded-[12px] border border-line bg-[#0e1013]/90 transition-colors hover:border-line-strong"
                  >
                    <div className="relative aspect-[16/8] overflow-hidden bg-white/[0.03]">
                      <Image
                        src={r.game.thumbnail_urls[0]}
                        alt={`Vorschaubild von ${r.game.name}`}
                        fill
                        unoptimized
                        sizes="(min-width: 640px) 360px, 100vw"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                      <span className="absolute top-2.5 left-2.5 grid size-7 place-items-center rounded-[6px] bg-black/70 text-[13px] font-semibold text-fg tabular-nums">
                        {r.rank_now}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-medium text-fg" title={r.game.name}>
                          {displayName(r.game.name)}
                        </p>
                        <p className="text-[13px] text-muted">
                          <span className="text-fg-2 tabular-nums">{formatNumber(s.playing)}</span> spielen gerade
                          {likes !== null && <>, {Math.round(likes * 100)} % Likes</>}
                        </p>
                      </div>
                      <IconExternal className="size-3.5 shrink-0 text-subtle transition-colors group-hover:text-fg" />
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
