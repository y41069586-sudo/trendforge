import { IconCheck } from "@/components/ui/icons";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { plans } from "@/lib/mock/plans";
import { cn, formatEuro } from "@/lib/utils";
import { PlanCta } from "./PlanCta";
import { SectionHeading } from "./SectionHeading";

function Check({ strong }: { strong?: boolean }) {
  return <IconCheck className={cn("mt-[3px]", strong ? "text-accent" : "text-subtle")} />;
}

export function Pricing() {
  return (
    <section id="preise" className="relative py-24 sm:py-32">
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          title={<>Ein Abo, <span className="text-accent">dein Spiel live</span></>}
          sub="Monatlich kündbar. Als Founding Dev sicherst du dir den Vorverkaufspreis für ein ganzes Jahr."
        />
        <RevealGroup className="grid items-stretch gap-5 lg:grid-cols-3" stagger={0.1}>
          {plans.map((p) => (
            <RevealItem key={p.id} className={cn(p.highlighted && "lg:-my-5")}>
              <div
                className={cn("card-game relative flex h-full flex-col !rounded-[24px] p-7 sm:p-8", p.highlighted && "card-game-accent")}
              >
                  <div className="flex items-center justify-between">
                    <h3 className="text-display text-[19px] font-bold text-fg">{p.name}</h3>
                    {p.badge && <span className="rounded-full bg-accent px-3 py-1 text-[12px] font-bold text-[#0a0f04] shadow-[0_6px_20px_-6px_rgb(166_255_77/0.7)]">{p.badge}</span>}
                  </div>
                  <p className="mt-2 min-h-[3rem] text-[14px] leading-relaxed text-muted">{p.tagline}</p>

                  <p className="mt-6 flex items-baseline gap-2">
                    <span className="text-display text-[3.4rem] leading-none font-bold text-fg">{formatEuro(p.price_eur)}</span>
                    <span className="text-sm text-muted">/ {p.interval === "month" ? "Monat" : "Jahr"}</span>
                  </p>
                  <p className="mt-2 text-[13px] text-subtle">{p.interval === "year" ? "Einmal jährlich, Vorverkauf" : "Monatlich kündbar"}</p>

                  <div className="mt-7">
                    <PlanCta plan={p.id} highlighted={p.highlighted} label={p.id === "founding" ? "Founding Dev werden" : `${p.name} wählen`} />
                  </div>

                  <div className="my-7 h-px bg-white/[0.07]" />

                  <ul className="flex flex-col gap-3.5 text-[14px] text-fg-2">
                    {p.features.map((f, i) => (
                      <li key={f} className="flex items-start gap-3">
                        <Check strong={i === 0} />
                        <span className={cn(i === 0 && "font-medium text-fg")}>{f}</span>
                      </li>
                    ))}
                  </ul>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
        <p className="mt-12 text-center text-[13px] text-subtle">Alle Preise inkl. MwSt. Bezahlung und Abo-Verwaltung über Stripe. Nur für Kunden ab 18 Jahren.</p>
      </div>
    </section>
  );
}
