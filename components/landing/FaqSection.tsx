import { getLanguage } from "@/lib/server-language";
import { faq as faqByLanguage } from "@/lib/mock/faq";
import { Reveal } from "@/components/ui/Reveal";
import { Faq } from "./Faq";

export async function FaqSection() {
  const locale = await getLanguage();
  const de = locale === "de";
  const faq = faqByLanguage[locale];
  return (
    <section id="faq" className="relative py-24 sm:py-32">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <Reveal className="flex flex-col gap-5 lg:sticky lg:top-32 lg:self-start">
          <h2 className="text-display text-[2.2rem] leading-[1.06] font-bold text-fg sm:text-[3.1rem]">{de ? "Häufige" : "Frequently asked"} <span className="text-accent">{de ? "Fragen" : "questions"}</span></h2>
          <p className="max-w-sm text-base leading-relaxed text-muted">
            {de ? "Was Risebrick macht, was es nicht macht und wem das generierte Spiel gehört." : "What Risebrick does, where its limits are and who owns the game."}
          </p>
        </Reveal>
        <Faq items={faq} />
      </div>
    </section>
  );
}
