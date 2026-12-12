import { faq } from "@/lib/mock/faq";
import { Reveal } from "@/components/ui/Reveal";
import { Faq } from "./Faq";
import { Eyebrow } from "./SectionHeading";

export function FaqSection() {
  return (
    <section id="faq" className="relative py-24 sm:py-32">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <Reveal className="flex flex-col gap-5 lg:sticky lg:top-32 lg:self-start">
          <Eyebrow>FAQ</Eyebrow>
          <h2 className="text-gradient text-4xl font-semibold leading-[1.02] tracking-[-0.045em] sm:text-[3.25rem]">Häufige Fragen</h2>
          <p className="max-w-sm text-base leading-relaxed text-muted">
            Was Trendforge macht, was es nicht macht und wem das generierte Spiel gehört.
          </p>
        </Reveal>
        <Faq items={faq} />
      </div>
    </section>
  );
}
