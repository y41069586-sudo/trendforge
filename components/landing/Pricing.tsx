import { BlockPile, type P3 } from "@/components/blocks/iso";
import { IconCheck } from "@/components/ui/icons";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { plans } from "@/lib/mock/plans";
import { cn, formatEuro } from "@/lib/utils";
import { PlanCta } from "./PlanCta";
import { SectionHeading } from "./SectionHeading";

function Check({ strong }: { strong?: boolean }) {
  return <IconCheck className={cn("mt-[3px]", strong ? "text-accent" : "text-subtle")} />;
}

/** Shop-style plan icon: one brick per active game (Studio: 5). */
const PILES: Record<string, { cubes: P3[]; color: string }> = {
  solo: { cubes: [[0, 0, 0]], color: "#9aa3b2" },
  founding: { cubes: [[0, 0, 0]], color: "#a6ff4d" },
  studio: {
    cubes: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0.5, 0.5, 1]],
    color: "#6ca8ff",
  },
};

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
                className={cn("card-game relative flex h-full flex-col !rounded-[20px] p-7 sm:p-8", p.highlighted && "card-game-accent")}
              >
                  {p.badge && (
                    <span className="btn-mini absolute -top-3.5 right-6 rotate-[4deg] px-3.5 py-1.5 text-[13px]">{p.badge}</span>
                  )}
                  <div className="flex items-end gap-4">
                    {PILES[p.id] && (
                      <BlockPile cubes={PILES[p.id].cubes} color={PILES[p.id].color} size={p.id === "studio" ? 64 : 40} className="shrink-0" />
                    )}
                    <h3 className="text-display text-[22px] font-black text-fg">{p.name}</h3>
                  </div>
                  <p className="mt-2 min-h-[3rem] text-[14px] leading-relaxed text-muted">{p.tagline}</p>

                  <p className="mt-6 flex items-baseline gap-2">
                    <span className="text-display text-[3.4rem] leading-none font-black tracking-[-0.045em] text-fg">{formatEuro(p.price_eur)}</span>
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
