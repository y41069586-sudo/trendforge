import { ButtonLink } from "@/components/ui/Button";
import { HeroHeadline } from "./HeroHeadline";
import { HeroMedia } from "./HeroMedia";
import { HeroScene } from "./HeroScene";

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-32 pb-24 sm:pt-40 sm:pb-32">
      <HeroScene />

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col items-center text-center">
          <div className="rise-in" style={{ "--d": "0s" } as React.CSSProperties}>
            <a
              href="#preise"
              className="group inline-flex items-center gap-2 rounded-full border border-accent/20 bg-[#0b0f08]/70 py-1 pr-3 pl-1 text-[13px] text-fg/80 backdrop-blur-md transition-colors hover:border-accent/40 hover:text-fg"
            >
              <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-[#0a0f04]">Neu</span>
              Founding-Dev-Vorverkauf läuft
              <span aria-hidden className="text-accent transition-transform duration-300 group-hover:translate-x-0.5">
                →
              </span>
            </a>
          </div>

          <HeroHeadline />

          <div className="rise-in mt-7 max-w-[40rem]" style={{ "--d": "0.3s" } as React.CSSProperties}>
            <p className="text-[17px] leading-relaxed text-fg/70 text-pretty sm:text-lg">
              Trendforge erkennt steigende Mechaniken in den Roblox-Charts, baut daraus ein spielbares Spiel mit deinem Theme und
              veröffentlicht es direkt in dein Universe. Danach entscheidest du nur noch: updaten oder einstellen.
            </p>
          </div>

          <div className="rise-in mt-10 flex flex-col items-center gap-3 sm:flex-row" style={{ "--d": "0.4s" } as React.CSSProperties}>
            <ButtonLink href="#preise" size="lg" className="shadow-[0_0_0_1px_rgb(166_255_77/0.4),0_12px_40px_-8px_rgb(166_255_77/0.55)]">
              Founding Dev werden
              <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5">
                →
              </span>
            </ButtonLink>
            <ButtonLink href="/dashboard" variant="secondary" size="lg">
              Dashboard ansehen
            </ButtonLink>
          </div>
          <p className="rise-in mt-5 flex items-center gap-2 text-xs text-subtle" style={{ "--d": "0.5s" } as React.CSSProperties}>
            <span className="inline-grid size-4 place-items-center rounded-full border border-line-strong text-[9px] font-semibold text-muted">18</span>
            Nur für Entwickler ab 18 Jahren
          </p>
        </div>

        <div className="rise-in relative mx-auto mt-20 max-w-5xl sm:mt-24" style={{ "--d": "0.6s", "--rise": "40px" } as React.CSSProperties}>
          {/* Light pooling under the window */}
          <div aria-hidden className="absolute -inset-x-16 -top-16 bottom-1/2 -z-10 rounded-full bg-accent/[0.08] blur-3xl" />
          <HeroMedia />
        </div>
      </div>
    </section>
  );
}
