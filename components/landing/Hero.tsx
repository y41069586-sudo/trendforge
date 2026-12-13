import { ButtonLink } from "@/components/ui/Button";
import { HeroHeadline } from "./HeroHeadline";
import { HeroMedia } from "./HeroMedia";
import { HeroScene } from "./HeroScene";

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-24 pb-20 sm:pt-40 sm:pb-28">
      <HeroScene />

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col items-center text-center">
          <HeroHeadline />

          <div className="rise-in mt-6 max-w-[38rem]" style={{ "--d": "0.3s" } as React.CSSProperties}>
            <p className="text-[17px] leading-relaxed text-fg-2 text-pretty sm:text-lg">
              Trendforge findet steigende Mechaniken in den Roblox-Charts, baut daraus ein Spiel mit deinem Theme und veröffentlicht
              es in dein Universe. Jede Woche sagt es dir: updaten oder einstellen.
            </p>
          </div>

          <div className="rise-in mt-8 flex flex-col items-center gap-3 sm:flex-row" style={{ "--d": "0.4s" } as React.CSSProperties}>
            <ButtonLink href="#preise" size="lg">
              Founding Dev werden
            </ButtonLink>
            <ButtonLink href="/dashboard" variant="secondary" size="lg">
              Dashboard ansehen
            </ButtonLink>
          </div>
        </div>

        <div className="rise-in relative mx-auto mt-14 max-w-5xl sm:mt-16" style={{ "--d": "0.6s", "--rise": "40px" } as React.CSSProperties}>
          <HeroMedia />
        </div>
      </div>
    </section>
  );
}
