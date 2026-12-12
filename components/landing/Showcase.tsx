import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { showcase } from "@/lib/mock/showcase";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";
import { ShowcaseCard } from "./ShowcaseCard";

export function Showcase() {
  return (
    <section id="showcase" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          align="left"
          eyebrow="Showcase"
          title="Generiert mit Trendforge"
          sub="Hier laufen bald echte Spiele, die Trendforge generiert und veröffentlicht hat, mit ungeschnittenen Aufnahmen aus Roblox Studio. Keine Renderings, kein KI-Video."
          aside={
            <a href="#warteliste" className="group inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-fg">
              Auf die Warteliste
              <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
            </a>
          }
        />
        <RevealGroup className="grid auto-rows-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {showcase.map((item, i) => (
            <RevealItem key={item.id} className={cn(i === 0 && "sm:col-span-2 lg:row-span-2")}>
              <ShowcaseCard item={item} index={i} featured={i === 0} />
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
