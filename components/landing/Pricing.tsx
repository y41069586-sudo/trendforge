import { getLanguage } from "@/lib/server-language";
import { PricingPlans } from "./PricingPlans";
import { SectionHeading } from "./SectionHeading";

export async function Pricing() {
  const locale = await getLanguage();
  const de = locale === "de";
  return (
    <section id="preise" className="relative py-24 sm:py-32">
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          title={<>{de ? "Ein Abo," : "One plan,"} <span className="text-accent">{de ? "dein Spiel live" : "your game live"}</span></>}
          sub={de ? "Monatlich kündbar oder jährlich günstiger. Als Founding Dev bist du vor dem offiziellen Start dabei." : "Cancel monthly or save with annual billing. Founding Devs get access before the official launch."}
        />
        <PricingPlans />
        <p className="mt-12 text-center text-[13px] text-subtle">{de ? "Alle Preise inkl. MwSt. Bezahlung und Abo-Verwaltung über Stripe. Nur für Kunden ab 18 Jahren." : "All prices include VAT. Payments and subscriptions are managed through Stripe. For ages 18 and up."}</p>
      </div>
    </section>
  );
}
