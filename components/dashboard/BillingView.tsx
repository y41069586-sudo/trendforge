"use client";

import { useLanguage } from "@/lib/use-language";
import { useState } from "react";
import { BlockPile } from "@/components/blocks/iso";
import { BillingSwitch, PILES, type Billing } from "@/components/landing/PricingPlans";
import { Button } from "@/components/ui/Button";
import { IconCheck } from "@/components/ui/icons";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { YEARLY_DISCOUNT_PERCENT, yearlyPerMonth, yearlyPrice } from "@/lib/mock/plans";
import type { PlanDefinition, Subscription } from "@/lib/types";
import { cn, formatDate as formatDateByLanguage, formatEuro as formatEuroByLanguage } from "@/lib/utils";
import { openPortal } from "@/app/[lang]/dashboard/billing/actions";
import { CheckoutDialog } from "./CheckoutDialog";

/** One brick per game slot, filled ones in lime. */
function Slots({ used, limit }: { used: number; limit: number | null }) {
  const locale = useLanguage();
  const de = locale === "de";
  const n = Math.min(limit ?? Math.max(used, 1), 10);
  return (
    <div className="flex gap-2" role="meter" aria-label={de ? "Aktive Spiele" : "Active games"} aria-valuenow={used} aria-valuemin={0} aria-valuemax={limit ?? undefined}>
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
  live = false,
}: {
  subscription: Pick<Subscription, "plan" | "status" | "current_period_end"> & { cancels?: boolean } | null;
  plans: PlanDefinition[];
  activeGames: number;
  generations: number;
  /** Real payments instead of the demo. */
  live?: boolean;
}) {
  const locale = useLanguage();
  const de = locale === "de";
  const formatEuro = formatEuroByLanguage[locale];
  const formatDate = formatDateByLanguage[locale];
  const current = plans.find((p) => p.id === subscription?.plan);
  const [target, setTarget] = useState<PlanDefinition | null>(null);
  const [billing, setBilling] = useState<Billing>("year");
  const close = () => setTarget(null);
  // A plan that is only paid by the month has nothing to switch.
  const both = plans.every((p) => p.price_yearly_eur !== null);
  const yearly = both && billing === "year";
  const pile = current && PILES[current.id];

  return (
    <div className="flex flex-col gap-14">
      {/* Your plan */}
      {current && subscription && <section className="card-game grid overflow-hidden rounded-[20px] lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 p-6 sm:p-8">
          <div className="flex items-end gap-5">
            {pile && <BlockPile cubes={pile.cubes} color={pile.color} size={current.id === "studio" ? 72 : 48} className="shrink-0" />}
            <div>
              <p className="text-[14px] text-muted">{de ? "Dein Plan" : "Your plan"}</p>
              <h2 className="text-display text-[2.4rem] leading-none font-black text-fg">{current.name}</h2>
            </div>
          </div>
          <p className="text-[15px] leading-relaxed text-fg-2">
            {formatEuro(current.price_eur)} {de ? "im Monat." : "per month."} {subscription.status === "active" ? (de ? "Aktiv" : "Active") : (de ? "Nicht aktiv" : "Inactive")}{subscription.cancels ? (de ? ", endet am" : ", ends on") : (de ? ", verlängert sich am" : ", renews on")}{" "}
            {formatDate(subscription.current_period_end)}
          </p>
          <div className="flex flex-wrap gap-3">
            {live ? (
              <form action={openPortal}>
                <input type="hidden" name="locale" value={locale} />
                <Button type="submit" variant="secondary">{de ? "Zahlung und Rechnungen" : "Payments and invoices"}</Button>
              </form>
            ) : (
              <>
                <Button variant="secondary" onClick={() => alert((de ? "Demo: Das Stripe-Kundenportal kommt mit dem Start." : "Demo. The Stripe customer portal will be available at launch."))}>
                  {de ? "Zahlung verwalten" : "Manage payments"}
                </Button>
                <Button variant="ghost" onClick={() => alert((de ? "Demo: Rechnungen kommen mit Stripe." : "Demo. Invoices will be available with Stripe."))}>
                  {de ? "Rechnungen" : "Invoices"}
                </Button>
              </>
            )}
          </div>
        </div>
        <div className="flex flex-col justify-center gap-7 border-t border-white/[0.07] bg-black/25 p-6 sm:p-8 lg:border-t-0 lg:border-l">
          <div>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <span className="text-display text-[15px] font-extrabold text-fg">{de ? "Aktive Spiele" : "Active games"}</span>
              <span className="text-[14px] text-muted tabular-nums">
                {activeGames} {de ? "von" : "of"} {current.active_games ?? (de ? "offen" : "open")}
              </span>
            </div>
            <Slots used={activeGames} limit={current.active_games} />
          </div>
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-[13px] text-subtle">{de ? "Spiele gebaut" : "Games built"}</dt>
              <dd className="text-display mt-0.5 text-[1.6rem] font-black text-fg tabular-nums">{generations}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-subtle">{de ? "Zahlungsmethode" : "Payment method"}</dt>
              <dd className="mt-1.5 text-[14px] text-fg-2">{live ? (de ? "Bei Stripe hinterlegt" : "Stored with Stripe") : (de ? "Kommt mit dem Start" : "Available at launch")}</dd>
            </div>
          </dl>
        </div>
      </section>}

      {/* Change plan */}
      <section>
        <div className="mb-8 flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-display text-[1.6rem] font-black text-fg">
              {de ? "Plan" : current ? "Switch" : "Choose"} <span className="text-accent">{de ? (current ? "wechseln" : "wählen") : current ? "plans" : "a plan"}</span>
            </h2>
            <p className="mt-1 text-[14px] text-muted">{both ? (de ? `Jährlich zahlen und ${YEARLY_DISCOUNT_PERCENT} % sparen. ` : `Pay yearly and save ${YEARLY_DISCOUNT_PERCENT}%. `) : ""}{de ? "Nur für Entwickler ab 18." : "For developers aged 18 and up."}</p>
          </div>
          {both && <BillingSwitch value={billing} onChange={setBilling} />}
        </div>
        <RevealGroup className="grid items-stretch gap-5 lg:grid-cols-3" stagger={0.08}>
          {plans.map((p) => {
            const isCurrent = p.id === current?.id;
            const pp = PILES[p.id];
            return (
              <RevealItem key={p.id}>
                <div className={cn("card-game relative flex h-full flex-col !rounded-[20px] p-6 sm:p-7", p.highlighted && !isCurrent && "card-game-accent")}>
                  {isCurrent ? (
                    <span className="text-display absolute -top-3 right-6 rounded-[9px] bg-[#a9aeb6] px-3 py-1 text-[13px] font-extrabold text-[#15181c] shadow-[inset_0_1.5px_0_rgb(255_255_255/0.5),0_3px_0_#4a4e55]">
                      {de ? "Dein Plan" : "Your plan"}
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
                    <span className="text-sm text-muted">{de ? "/ Monat" : "/ month"}</span>
                  </p>
                  <p className="mt-2 min-h-[1.25rem] text-[13px] text-subtle">{yearly ? (de ? `${formatEuro(yearlyPrice(p))} jährlich` : `${formatEuro(yearlyPrice(p))} annually`) : (de ? "Monatlich kündbar" : "Cancel anytime")}</p>
                  <Button className="mt-5 w-full" variant={!isCurrent && p.highlighted ? "primary" : "secondary"} disabled={isCurrent} onClick={() => setTarget(p)}>
                    {isCurrent ? (de ? "Aktueller Plan" : "Current plan") : current ? (de ? `Zu ${p.name} wechseln` : `Switch to ${p.name}`) : (de ? `${p.name} nehmen` : `Get ${p.name}`)}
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

      <CheckoutDialog plan={target} billing={yearly ? "year" : "month"} onClose={close} live={live} />
    </div>
  );
}
