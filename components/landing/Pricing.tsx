import { GlowCard } from "@/components/ui/GlowCard";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { plans } from "@/lib/mock/plans";
import { cn, formatEuro } from "@/lib/utils";
import { PlanCta } from "./PlanCta";
import { SectionHeading } from "./SectionHeading";

export function Pricing() {
  return (
    <section id="preise" className="relative py-28 sm:py-36">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Preise"
          title="Ein Abo, dein Spiel live"
          sub="Monatlich kündbar. Als Founding Dev sicherst du dir den Vorverkaufspreis für ein ganzes Jahr."
        />
        <RevealGroup className="grid items-stretch gap-5 lg:grid-cols-3" stagger={0.1}>
          {plans.map((p) => (
            <RevealItem key={p.id} className={cn(p.highlighted && "lg:-my-4")}>
              <div className={cn("relative h-full rounded-[18px]", p.highlighted && "p-px")}>
                {p.highlighted && (
                  <>
                    <div aria-hidden className="absolute inset-0 rounded-[18px] bg-gradient-to-b from-accent/70 via-accent/20 to-accent-2/40" />
                    <div aria-hidden className="absolute -inset-6 -z-10 rounded-[40px] bg-accent/10 blur-3xl" />
                  </>
                )}
                <GlowCard className={cn("relative flex h-full flex-col gap-7 p-7", p.highlighted && "border-transparent bg-bg-raised")}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold tracking-[-0.02em] text-fg">{p.name}</h3>
                    {p.badge && (
                      <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0a0f04]">{p.badge}</span>
                    )}
                  </div>
                  <div>
                    <p className="flex items-baseline gap-1.5">
                      <span className="text-5xl font-semibold tracking-[-0.05em] text-fg">{formatEuro(p.price_eur)}</span>
                      <span className="text-sm text-muted">/ {p.interval === "month" ? "Monat" : "Jahr"}</span>
                    </p>
                    <p className="mt-3 text-[15px] leading-relaxed text-muted">{p.tagline}</p>
                  </div>
                  <ul className="flex flex-col gap-3 text-[14.5px] text-fg/85">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-3">
                        <svg viewBox="0 0 16 16" className="mt-1 size-3.5 shrink-0 text-accent" aria-hidden>
                          <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto">
                    <PlanCta plan={p.id} highlighted={p.highlighted} label={p.id === "founding" ? "Founding Dev werden" : `${p.name} wählen`} />
                  </div>
                </GlowCard>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
        <p className="mt-8 text-center text-xs text-subtle">Alle Preise inkl. MwSt. Bezahlung und Abo-Verwaltung über Stripe. Nur für Kunden ab 18 Jahren.</p>
      </div>
    </section>
  );
}
