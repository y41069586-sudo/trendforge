import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { plans } from "@/lib/mock/plans";
import { cn, formatEuro } from "@/lib/utils";
import { PlanCta } from "./PlanCta";
import { SectionHeading } from "./SectionHeading";

function Check({ strong }: { strong?: boolean }) {
  return (
    <span className={cn("mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-[5px]", strong ? "bg-accent/15 text-accent" : "bg-white/[0.06] text-fg/70")}>
      <svg viewBox="0 0 16 16" className="size-2.5" aria-hidden>
        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Pricing() {
  return (
    <section id="preise" className="relative py-24 sm:py-32">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto h-[30rem] max-w-4xl -translate-y-1/2 rounded-full bg-accent/[0.06] blur-[130px]" />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Preise"
          title="Ein Abo, dein Spiel live"
          sub="Monatlich kündbar. Als Founding Dev sicherst du dir den Vorverkaufspreis für ein ganzes Jahr."
        />
        <RevealGroup className="grid items-stretch gap-5 lg:grid-cols-3" stagger={0.1}>
          {plans.map((p) => (
            <RevealItem key={p.id} className={cn(p.highlighted && "lg:-my-5")}>
              <div className={cn("relative h-full overflow-hidden rounded-[12px]", p.highlighted ? "p-px" : "border border-line")}>
                {p.highlighted && (
                  <>
                    {/* Rotating border beam (transform only) */}
                    <span aria-hidden className="border-beam" />
                    <span aria-hidden className="absolute inset-px rounded-[11px] bg-[#0b0e09]" />
                  </>
                )}
                <div
                  className={cn(
                    "relative flex h-full flex-col rounded-[11px] p-7 sm:p-8",
                    p.highlighted ? "bg-[radial-gradient(120%_60%_at_50%_0%,rgb(166_255_77/0.12),transparent_60%)]" : "bg-white/[0.015]",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-fg">{p.name}</h3>
                    {p.badge && <span className="rounded-[5px] bg-accent px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0a0f04]">{p.badge}</span>}
                  </div>
                  <p className="mt-2 min-h-[3rem] text-[14px] leading-relaxed text-muted">{p.tagline}</p>

                  <p className="mt-6 flex items-baseline gap-2">
                    <span className="text-[3.5rem] leading-none font-semibold tracking-[-0.055em] text-fg">{formatEuro(p.price_eur)}</span>
                    <span className="text-sm text-muted">/ {p.interval === "month" ? "Monat" : "Jahr"}</span>
                  </p>
                  <p className="mt-2 text-[12px] text-subtle">{p.interval === "year" ? "Einmal jährlich, Vorverkauf" : "Monatlich kündbar"}</p>

                  <div className="mt-7">
                    <PlanCta plan={p.id} highlighted={p.highlighted} label={p.id === "founding" ? "Founding Dev werden" : `${p.name} wählen`} />
                  </div>

                  <div className="my-7 h-px bg-gradient-to-r from-transparent via-line-strong to-transparent" />

                  <ul className="flex flex-col gap-3.5 text-[14px] text-fg/85">
                    {p.features.map((f, i) => (
                      <li key={f} className="flex items-start gap-3">
                        <Check strong={i === 0} />
                        <span className={cn(i === 0 && "font-medium text-fg")}>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
        <p className="mt-12 text-center text-xs text-subtle">Alle Preise inkl. MwSt. Bezahlung und Abo-Verwaltung über Stripe. Nur für Kunden ab 18 Jahren.</p>
      </div>
    </section>
  );
}
