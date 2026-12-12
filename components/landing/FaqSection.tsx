import { faq } from "@/lib/mock/faq";
import { Faq } from "./Faq";
import { SectionHeading } from "./SectionHeading";

export function FaqSection() {
  return (
    <section id="faq" className="relative py-28 sm:py-36">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading eyebrow="FAQ" title="Häufige Fragen" />
        <Faq items={faq} />
      </div>
    </section>
  );
}
