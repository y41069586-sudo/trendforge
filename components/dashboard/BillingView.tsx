"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { GlowCard } from "@/components/ui/GlowCard";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import type { PlanDefinition, Subscription } from "@/lib/types";
import { cn, formatDate, formatEuro } from "@/lib/utils";
import { CheckoutDialog } from "./CheckoutDialog";

export function BillingView({
  subscription,
  plans,
  activeGames,
}: {
  subscription: Subscription;
  plans: PlanDefinition[];
  activeGames: number;
}) {
  const current = plans.find((p) => p.id === subscription.plan)!;
  const [target, setTarget] = useState<PlanDefinition | null>(null);
  const close = () => setTarget(null);
  const limit = current.active_games;
  const usage = limit ? Math.min(1, activeGames / limit) : 0;

  return (
    <div className="flex flex-col gap-8">
      <div className="glass grid gap-6 rounded-2xl p-6 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <div className="flex items-center gap-3">
            <p className="text-sm text-muted">Aktueller Plan</p>
            <Badge tone="accent">{subscription.status === "active" ? "Aktiv" : subscription.status}</Badge>
          </div>
          <p className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-fg">
            {current.name} · {formatEuro(current.price_eur)}
            <span className="text-base font-normal text-muted"> / {current.interval === "month" ? "Monat" : "Jahr"}</span>
          </p>
          <p className="mt-1 text-sm text-muted">Verlängert sich am {formatDate(subscription.current_period_end)}</p>
          {limit && (
            <div className="mt-5 max-w-sm">
              <div className="mb-2 flex justify-between text-xs text-muted">
                <span>Aktive Spiele</span>
                <span className="font-mono tabular-nums">
                  {activeGames} / {limit}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full w-full origin-left rounded-full bg-gradient-to-r from-accent to-accent-2" style={{ transform: `scaleX(${usage})` }} />
              </div>
            </div>
          )}
        </div>
        <Button variant="secondary" onClick={() => alert("Demo: Das Stripe-Kundenportal folgt in Phase 8.")}>
          Kundenportal öffnen
        </Button>
      </div>

      <RevealGroup className="grid gap-5 lg:grid-cols-3">
        {plans.map((p) => {
          const isCurrent = p.id === current.id;
          return (
            <RevealItem key={p.id}>
              <GlowCard className={cn("flex h-full flex-col gap-5 p-6", p.highlighted && "border-accent/30")}>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-fg">{p.name}</h3>
                  {p.badge && <Badge tone="accent">{p.badge}</Badge>}
                </div>
                <p className="flex items-baseline gap-1">
                  <span className="text-3xl font-semibold tracking-[-0.04em] text-fg">{formatEuro(p.price_eur)}</span>
                  <span className="text-sm text-muted">/ {p.interval === "month" ? "Monat" : "Jahr"}</span>
                </p>
                <ul className="flex flex-col gap-2 text-sm text-muted">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <span className="text-accent">✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto">
                  <Button className="w-full" variant={isCurrent ? "secondary" : p.highlighted ? "primary" : "secondary"} disabled={isCurrent} onClick={() => setTarget(p)}>
                    {isCurrent ? "Aktueller Plan" : `Zu ${p.name} wechseln`}
                  </Button>
                </div>
              </GlowCard>
            </RevealItem>
          );
        })}
      </RevealGroup>

      <CheckoutDialog plan={target} onClose={close} />
    </div>
  );
}
