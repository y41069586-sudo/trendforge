import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { IconPlay } from "@/components/ui/icons";
import { latest, trendingRisers } from "@/lib/data/trends";
import heroWorld from "@/public/hero-world.jpg";
import { HeroHeadline } from "./HeroHeadline";

const compact = (n: number) =>
  new Intl.NumberFormat("de-DE", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);

export function Hero() {
  const players = trendingRisers.reduce((sum, r) => sum + latest(r).playing, 0);

  return (
    <section
      id="top"
      className="relative isolate flex min-h-[100svh] items-start overflow-hidden pt-[max(7rem,calc(50svh-17rem))] pb-20"
    >
      {/* Backdrop: blocky world, faded into the page on the left and bottom */}
      <div aria-hidden className="hero-zoom absolute inset-x-0 top-0 -z-10 h-[100svh]">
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
        <div className="absolute inset-x-0 bottom-0 h-[18rem] bg-gradient-to-t from-[#0a0b0d] via-[#0a0b0d]/60 to-transparent" />
        {/* Lime light pooling at the bottom left, like the mockup */}
        <div className="absolute -bottom-40 -left-40 h-[36rem] w-[50rem] bg-[radial-gradient(closest-side,rgb(166_255_77/0.16),rgb(166_255_77/0.05)_55%,transparent)]" />
      </div>

      <div className="hero-out relative mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="max-w-[54rem]">
          <p
            className="rise-in pill-glass mb-6 inline-flex items-center gap-2.5 py-1.5 pr-4 pl-3 text-[13px] text-fg-2"
            style={{ "--d": "0.05s" } as React.CSSProperties}
          >
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-60 motion-reduce:animate-none" />
              <span className="relative size-2 rounded-full bg-accent" />
            </span>
            <span>
              <span className="font-semibold text-fg tabular-nums">
                {compact(players)}
              </span>{" "}
              Spieler in den Top-Trends
            </span>
          </p>

          <HeroHeadline />

          <p
            className="rise-in mt-6 max-w-[34rem] text-[17px] leading-relaxed text-fg-2 sm:text-lg"
            style={{ "--d": "0.3s" } as React.CSSProperties}
          >
            Trendforge findet steigende Spielideen in den Roblox-Charts, baut
            daraus ein Spiel mit deinem Theme und veröffentlicht es in dein
            Universe. Jede Woche sagt es dir: updaten oder einstellen.
          </p>

          <div
            className="rise-in mt-8 flex flex-col gap-3 sm:flex-row"
            style={{ "--d": "0.4s" } as React.CSSProperties}
          >
            <ButtonLink href="#preise" size="lg">
              <IconPlay className="size-3.5" />
              Founding Dev werden
            </ButtonLink>
            <ButtonLink href="#so-gehts" variant="secondary" size="lg">
              So funktioniert&apos;s
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
