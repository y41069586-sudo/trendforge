import { getLanguage } from "@/lib/server-language";
import Image from "next/image";
import { latest, trendingRisers as trendingRisersByLanguage } from "@/lib/data/trends";
import heroWorld from "@/public/hero-world.jpg";
import { HeroHeadline } from "./HeroHeadline";
import { WaitlistQuick } from "./WaitlistQuick";

const compact = (n: number, de: boolean) =>
  new Intl.NumberFormat((de ? "de-DE" : "en-US"), {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);

export async function Hero() {
  const locale = await getLanguage();
  const de = locale === "de";
  const trendingRisers = trendingRisersByLanguage[locale];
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
            className="rise-in tile-dark mb-7 inline-flex items-center gap-3 py-1.5 pr-4 pl-1.5 text-[13.5px] text-fg-2"
            style={{ "--d": "0.05s" } as React.CSSProperties}
          >
            {/* Live counter, like a game HUD */}
            <span className="btn-mini grid size-7 place-items-center !rounded-[8px]">
              {/* Blocky player */}
              <svg viewBox="0 0 12 14" className="size-3.5" fill="#0a1404" aria-hidden>
                <rect x="3.5" y="0" width="5" height="5" rx="0.8" />
                <rect x="2.5" y="6" width="7" height="4.5" rx="0.6" />
                <rect x="0" y="6" width="2" height="4.5" rx="0.6" />
                <rect x="10" y="6" width="2" height="4.5" rx="0.6" />
                <rect x="2.5" y="11" width="3.2" height="3" rx="0.6" />
                <rect x="6.3" y="11" width="3.2" height="3" rx="0.6" />
              </svg>
            </span>
            <span>
              <span className="text-display text-[15px] font-black text-fg tabular-nums">
                {compact(players, de)}
              </span>{" "}
              {de ? "Spieler in den Top-Trends" : "players in top trending games"}
            </span>
          </p>

          <HeroHeadline />

          <p
            className="rise-in mt-6 max-w-[34rem] text-[17px] leading-relaxed text-fg-2 sm:text-lg"
            style={{ "--d": "0.3s" } as React.CSSProperties}
          >
            {de ? "Risebrick findet steigende Spielideen in den Roblox-Charts, baut daraus ein Spiel mit deinem Theme und veröffentlicht es in dein Universe. Jede Woche sagt es dir: updaten oder einstellen." : "Risebrick spots rising ideas on the Roblox charts, builds a game around your theme and publishes it to your universe. Every week, it tells you whether to update or retire your game."}
          </p>

          <div
            data-waitlist-hero
            className="rise-in mt-8 max-w-[34rem]"
            style={{ "--d": "0.4s" } as React.CSSProperties}
          >
            <WaitlistQuick id="hero" />
            <p className="mt-4 text-[13.5px] text-muted">
              {de ? "Kostenlos und unverbindlich eintragen." : "Free to join. No commitment."}{" "}
              <a
                href="#so-gehts"
                className="font-semibold text-fg-2 underline decoration-white/25 underline-offset-4 transition-colors hover:text-fg"
              >
                {de ? "So funktioniert's" : "How it works"}
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
