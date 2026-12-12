import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { showcase } from "@/lib/mock/showcase";
import { SectionHeading } from "./SectionHeading";
import { ShowcaseCard } from "./ShowcaseCard";

export function Showcase() {
  return (
    <section id="showcase" className="relative py-28 sm:py-36">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Showcase"
          title="Generiert mit Trendforge"
          sub="Hier landen echte Spiele, die Trendforge generiert und veröffentlicht hat, mit ungeschnittenen Aufnahmen aus Roblox Studio. Die ersten Plätze sind noch frei."
        />
        <RevealGroup className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {showcase.map((item) => (
            <RevealItem key={item.id}>
              <ShowcaseCard item={item} />
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
