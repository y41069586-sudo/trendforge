import { ButtonLink } from "@/components/ui/Button";
import { HeroHeadline } from "./HeroHeadline";
import { HeroMedia } from "./HeroMedia";

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-28 pb-20 sm:pt-36">
      {/* Background: grid + soft glows */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="bg-grid absolute inset-0" />
        <div className="absolute left-1/2 top-[-18rem] h-[38rem] w-[60rem] -translate-x-1/2 rounded-full bg-accent/[0.13] blur-[120px]" />
        <div className="absolute right-[-12rem] top-[20rem] h-[26rem] w-[26rem] rounded-full bg-accent-2/[0.08] blur-[110px]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col items-center text-center">
          <div className="rise-in" style={{ "--d": "0s" } as React.CSSProperties}>
            <a
              href="#preise"
              className="glass group inline-flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-[13px] text-muted transition-colors hover:text-fg"
            >
              <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11.5px] font-medium text-accent">Neu</span>
              Founding-Dev-Vorverkauf läuft
              <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
            </a>
          </div>

          <HeroHeadline />

          <div className="rise-in mt-6 max-w-2xl" style={{ "--d": "0.3s" } as React.CSSProperties}>
            <p className="text-base leading-relaxed text-muted text-pretty sm:text-lg">
              Trendforge erkennt steigende Mechaniken in den Roblox-Charts, generiert daraus ein spielbares Spiel mit deinem eigenen Theme
              und veröffentlicht es direkt in dein Universe. Danach sagst du nur noch: updaten oder einstellen.
            </p>
          </div>

          <div className="rise-in mt-9 flex flex-col items-center gap-3 sm:flex-row" style={{ "--d": "0.4s" } as React.CSSProperties}>
            <ButtonLink href="#preise" size="lg">
              Founding Dev werden
              <span aria-hidden>→</span>
            </ButtonLink>
            <ButtonLink href="/dashboard" variant="secondary" size="lg">
              Dashboard ansehen
            </ButtonLink>
          </div>
          <p className="rise-in mt-4 text-xs text-subtle" style={{ "--d": "0.5s" } as React.CSSProperties}>
            Nur für Entwickler ab 18 Jahren.
          </p>
        </div>

        <div className="rise-in relative mx-auto mt-14 max-w-5xl" style={{ "--d": "0.5s", "--rise": "32px" } as React.CSSProperties}>
          <div aria-hidden className="absolute -inset-x-10 -inset-y-8 -z-10 rounded-[40px] bg-accent/[0.06] blur-3xl" />
          <HeroMedia />
        </div>
      </div>
    </section>
  );
}
