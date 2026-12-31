import { getLanguage } from "@/lib/server-language";
import { latest, trendingRisers as trendingRisersByLanguage } from "@/lib/data/trends";
import { HeroHeadline } from "./HeroHeadline";
import { HeroMark } from "./HeroMark";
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
      <div className="hero-out relative mx-auto w-full max-w-6xl px-5 sm:px-8">
        <HeroMark className="absolute top-0 right-8 w-[180px] max-lg:hidden xl:w-[300px]" />
        <div className="relative max-w-[54rem]">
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
                className="font-semibold text-fg-2 underline decoration-accent/50 underline-offset-4 transition-colors hover:text-fg"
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
