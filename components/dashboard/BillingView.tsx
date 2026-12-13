"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import type { PlanDefinition, Subscription } from "@/lib/types";
import { cn, formatDate, formatEuro } from "@/lib/utils";
import { CheckoutDialog } from "./CheckoutDialog";

function Meter({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  const ratio = limit ? Math.min(1, used / limit) : 0;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3 text-[12px]">
        <span className="text-muted">{label}</span>
        <span className="tabular-nums text-fg">
          {used}
          <span className="text-subtle"> / {limit ?? "offen"}</span>
        </span>
      </div>
      <div className="flex gap-1" role="meter" aria-label={label} aria-valuenow={used} aria-valuemin={0} aria-valuemax={limit ?? undefined}>
        {limit ? (
          Array.from({ length: limit }, (_, i) => <span key={i} className={cn("h-1.5 flex-1 rounded-[1.5px]", i < used ? "bg-accent" : "bg-white/[0.07]")} />)
        ) : (
          <span className="h-1.5 flex-1 rounded-[1.5px] bg-white/[0.07]" style={{ opacity: ratio ? 1 : 0.6 }} />
        )}
      </div>
    </div>
  );
}

function Check() {
  return (
    <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-[5px] bg-accent/12 text-accent">
      <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="m2.5 6.2 2.3 2.3 4.7-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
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
  const close = () => setTarget(null);
  const per = (p: PlanDefinition) => (p.interval === "month" ? "Monat" : "Jahr");

  return (
    <div className="flex flex-col gap-10">
      <div className="relative overflow-hidden rounded-[10px] border border-line-strong bg-[#0f1215]">
        <div aria-hidden className="pointer-events-none absolute -top-32 -left-24 h-72 w-96 rounded-full bg-accent/[0.07] blur-[90px]" />
        <div className="relative grid grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-5 p-6 sm:p-7">
            <div className="flex items-center gap-2.5">
              <p className="text-[12px] font-medium tracking-[0.14em] text-muted uppercase">Aktueller Plan</p>
              <Badge tone="accent">{subscription.status === "active" ? "Aktiv" : subscription.status}</Badge>
            </div>
            <div>
              <p className="text-[34px] font-semibold leading-none tracking-[-0.04em] text-fg">{current.name}</p>
              <p className="mt-2.5 text-[15px] text-muted">
                <span className="text-fg">{formatEuro(current.price_eur)}</span> pro {per(current)} · verlängert sich am {formatDate(subscription.current_period_end)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => alert("Demo: Das Stripe-Kundenportal folgt in Phase 8.")}>
                Kundenportal öffnen
              </Button>
              <Button variant="ghost" size="sm" onClick={() => alert("Demo: Rechnungen kommen mit Stripe in Phase 8.")}>
                Rechnungen
              </Button>
            </div>
          </div>
          <div className="flex flex-col justify-center gap-6 border-t border-line bg-white/[0.015] p-6 sm:p-7 lg:border-t-0 lg:border-l">
            <Meter label="Aktive Spiele" used={activeGames} limit={current.active_games} />
            <dl className="grid grid-cols-2 gap-4 text-[12px]">
              <div>
                <dt className="text-muted">Generierungen bisher</dt>
                <dd className="mt-1 text-[20px] font-semibold tracking-[-0.02em] text-fg">{generations}</dd>
              </div>
              <div>
                <dt className="text-muted">Zahlungsmethode</dt>
                <dd className="mt-1.5 text-[13px] text-subtle">Noch keine, Stripe folgt</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <div>
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-fg">Plan wechseln</h2>
          <p className="text-[12px] text-subtle">Nur für Entwickler ab 18 Jahren</p>
        </div>
        <RevealGroup className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-3">
          {plans.map((p) => {
            const isCurrent = p.id === current.id;
            return (
              <RevealItem key={p.id}>
                <div className={cn("relative h-full overflow-hidden rounded-[12px]", p.highlighted ? "p-px" : "border border-line")}>
                  {p.highlighted && (
                    <>
                      <span aria-hidden className="border-beam" />
                      <span aria-hidden className="absolute inset-px rounded-[11px] bg-[#0b0e09]" />
                    </>
                  )}
                  <div
                    className={cn(
                      "relative flex h-full flex-col gap-6 rounded-[11px] p-6",
                      p.highlighted ? "bg-[radial-gradient(120%_60%_at_50%_0%,rgb(166_255_77/0.1),transparent_60%)]" : "bg-white/[0.015]",
                      isCurrent && "bg-white/[0.03]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-[15px] font-semibold text-fg">{p.name}</h3>
                      {isCurrent ? <Badge>Dein Plan</Badge> : p.badge && <Badge tone="accent">{p.badge}</Badge>}
                    </div>
                    <div>
                      <p className="flex items-baseline gap-1.5">
                        <span className="text-[40px] font-semibold leading-none tracking-[-0.045em] text-fg">{formatEuro(p.price_eur)}</span>
                        <span className="text-sm text-muted">/ {per(p)}</span>
                      </p>
                      <p className="mt-2 text-[13px] text-muted">{p.tagline}</p>
                    </div>
                    <Button className="w-full" variant={!isCurrent && p.highlighted ? "primary" : "secondary"} disabled={isCurrent} onClick={() => setTarget(p)}>
                      {isCurrent ? "Aktueller Plan" : `Zu ${p.name} wechseln`}
                    </Button>
                    <ul className="flex flex-col gap-2.5 border-t border-line pt-5 text-[13px] text-muted">
                      {p.features.map((f) => (
                        <li key={f} className="flex gap-2.5">
                          <Check />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </RevealItem>
            );
          })}
        </RevealGroup>
      </div>

      <CheckoutDialog plan={target} onClose={close} />
    </div>
  );
}
