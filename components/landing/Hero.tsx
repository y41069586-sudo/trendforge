import { getLanguage } from "@/lib/server-language";
import Image from "next/image";
import { TRENDS_TAKEN_AT, latest, trendingRisers as trendingRisersByLanguage } from "@/lib/data/trends";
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
  const day = new Intl.DateTimeFormat(de ? "de-DE" : "en-US", { day: "numeric", month: "long" }).format(new Date(TRENDS_TAKEN_AT));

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
      </div>

      <div className="hero-out relative mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="max-w-[54rem]">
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
              {de ? `Am ${day} spielten ${compact(players, de)} Menschen gleichzeitig die 30 Top-Trends auf Roblox.` : `On ${day}, ${compact(players, de)} people were playing Roblox’s 30 top trending games at once.`}{" "}

            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
