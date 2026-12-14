import { PricingPlans } from "./PricingPlans";
import { SectionHeading } from "./SectionHeading";

export function Pricing() {
  return (
    <section id="preise" className="relative py-24 sm:py-32">
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          title={<>Ein Abo, <span className="text-accent">dein Spiel live</span></>}
          sub="Monatlich kündbar oder jährlich günstiger. Als Founding Dev bist du vor dem offiziellen Start dabei."
        />
        <PricingPlans />
        <p className="mt-12 text-center text-[13px] text-subtle">Alle Preise inkl. MwSt. Bezahlung und Abo-Verwaltung über Stripe. Nur für Kunden ab 18 Jahren.</p>
      </div>
    </section>
  );
}
