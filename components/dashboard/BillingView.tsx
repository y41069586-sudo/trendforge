"use client";

import { useState } from "react";
import { BlockPile } from "@/components/blocks/iso";
import { BillingSwitch, PILES, type Billing } from "@/components/landing/PricingPlans";
import { Button } from "@/components/ui/Button";
import { IconCheck } from "@/components/ui/icons";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { YEARLY_DISCOUNT_PERCENT, yearlyPerMonth, yearlyPrice } from "@/lib/mock/plans";
import type { PlanDefinition, Subscription } from "@/lib/types";
import { cn, formatDate, formatEuro } from "@/lib/utils";
import { CheckoutDialog } from "./CheckoutDialog";

/** One brick per game slot, filled ones in lime. */
function Slots({ used, limit }: { used: number; limit: number | null }) {
  const n = Math.min(limit ?? Math.max(used, 1), 10);
  return (
    <div className="flex gap-2" role="meter" aria-label="Aktive Spiele" aria-valuenow={used} aria-valuemin={0} aria-valuemax={limit ?? undefined}>
      {Array.from({ length: n }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-6 flex-1 rounded-[5px]",
            i < used ? "bg-[linear-gradient(180deg,#b8ff6a,#95ec3c)] shadow-[inset_0_1.5px_0_rgb(255_255_255/0.5),0_3px_0_#3f8a12]" : "bg-white/[0.06] shadow-[inset_0_2px_0_rgb(0_0_0/0.35),0_3px_0_#050608]",
          )}
        />
      ))}
    </div>
  );
}

export function BillingView({
  subscription,
  plans,
  activeGames,
  generations,
}: {
  subscription: Subscription;
  plans: PlanDefinition[];
  activeGames: number;
  generations: number;
}) {
  const current = plans.find((p) => p.id === subscription.plan)!;
  const [target, setTarget] = useState<PlanDefinition | null>(null);
  const [billing, setBilling] = useState<Billing>("year");
  const close = () => setTarget(null);
  const yearly = billing === "year";
  const pile = PILES[current.id];

  return (
    <div className="flex flex-col gap-14">
      {/* Your plan */}
      <section className="card-game grid overflow-hidden rounded-[20px] lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 p-6 sm:p-8">
          <div className="flex items-end gap-5">
            {pile && <BlockPile cubes={pile.cubes} color={pile.color} size={current.id === "studio" ? 72 : 48} className="shrink-0" />}
            <div>
              <p className="text-[14px] text-muted">Dein Plan</p>
              <h2 className="text-display text-[2.4rem] leading-none font-black text-fg">{current.name}</h2>
            </div>
          </div>
          <p className="text-[15px] leading-relaxed text-fg-2">
            {formatEuro(current.price_eur)} im Monat. {subscription.status === "active" ? "Aktiv" : "Nicht aktiv"}, verlängert sich am{" "}
            {formatDate(subscription.current_period_end)}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => alert("Demo: Das Stripe-Kundenportal kommt mit dem Start.")}>
              Zahlung verwalten
            </Button>
            <Button variant="ghost" onClick={() => alert("Demo: Rechnungen kommen mit Stripe.")}>
              Rechnungen
            </Button>
          </div>
        </div>
        <div className="flex flex-col justify-center gap-7 border-t border-white/[0.07] bg-black/25 p-6 sm:p-8 lg:border-t-0 lg:border-l">
          <div>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <span className="text-display text-[15px] font-extrabold text-fg">Aktive Spiele</span>
              <span className="text-[14px] text-muted tabular-nums">
                {activeGames} von {current.active_games ?? "offen"}
              </span>
            </div>
            <Slots used={activeGames} limit={current.active_games} />
          </div>
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-[13px] text-subtle">Spiele gebaut</dt>
              <dd className="text-display mt-0.5 text-[1.6rem] font-black text-fg tabular-nums">{generations}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-subtle">Zahlungsmethode</dt>
              <dd className="mt-1.5 text-[14px] text-fg-2">Kommt mit dem Start</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Change plan */}
      <section>
        <div className="mb-8 flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-display text-[1.6rem] font-black text-fg">
              Plan <span className="text-accent">wechseln</span>
            </h2>
            <p className="mt-1 text-[14px] text-muted">Jährlich zahlen und {YEARLY_DISCOUNT_PERCENT} % sparen. Nur für Entwickler ab 18.</p>
          </div>
          <BillingSwitch value={billing} onChange={setBilling} />
        </div>
        <RevealGroup className="grid items-stretch gap-5 lg:grid-cols-3" stagger={0.08}>
          {plans.map((p) => {
            const isCurrent = p.id === current.id;
            const pp = PILES[p.id];
            return (
              <RevealItem key={p.id}>
                <div className={cn("card-game relative flex h-full flex-col !rounded-[20px] p-6 sm:p-7", p.highlighted && !isCurrent && "card-game-accent")}>
                  {isCurrent ? (
                    <span className="text-display absolute -top-3 right-6 rounded-[9px] bg-[#a9aeb6] px-3 py-1 text-[13px] font-extrabold text-[#15181c] shadow-[inset_0_1.5px_0_rgb(255_255_255/0.5),0_3px_0_#4a4e55]">
                      Dein Plan
                    </span>
                  ) : (
                    p.badge && <span className="btn-mini absolute -top-3.5 right-6 rotate-[4deg] px-3.5 py-1.5 text-[13px]">{p.badge}</span>
                  )}
                  <div className="flex h-14 items-end gap-4">
                    {pp && <BlockPile cubes={pp.cubes} color={pp.color} size={p.id === "studio" ? 56 : 36} className="shrink-0" />}
                    <h3 className="text-display text-[20px] font-black text-fg">{p.name}</h3>
                  </div>
                  <p className="mt-2 min-h-[3rem] text-[14px] leading-relaxed text-muted">{p.tagline}</p>
                  <p className="mt-5 flex items-baseline gap-2">
                    <span className="text-display text-[2.4rem] leading-none font-black tracking-[-0.045em] text-fg tabular-nums">
                      {formatEuro(yearly ? yearlyPerMonth(p) : p.price_eur)}
                    </span>
                    <span className="text-sm text-muted">/ Monat</span>
                  </p>
                  <p className="mt-2 min-h-[1.25rem] text-[13px] text-subtle">{yearly ? `${formatEuro(yearlyPrice(p))} jährlich` : "Monatlich kündbar"}</p>
                  <Button className="mt-5 w-full" variant={!isCurrent && p.highlighted ? "primary" : "secondary"} disabled={isCurrent} onClick={() => setTarget(p)}>
                    {isCurrent ? "Aktueller Plan" : `Zu ${p.name} wechseln`}
                  </Button>
                  <ul className="mt-6 flex flex-col gap-3 border-t border-white/[0.07] pt-6 text-[14px] text-fg-2">
                    {p.features.map((f, i) => (
                      <li key={f} className="flex items-start gap-3">
                        <IconCheck className={cn("mt-[3px] shrink-0", i === 0 ? "text-accent" : "text-subtle")} />
                        <span className={cn(i === 0 && "font-medium text-fg")}>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </RevealItem>
            );
          })}
        </RevealGroup>
      </section>

      <CheckoutDialog plan={target} billing={billing} onClose={close} />
    </div>
  );
}
