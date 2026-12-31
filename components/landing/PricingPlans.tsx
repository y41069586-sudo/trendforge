"use client";

import { localized } from "@/lib/language";
import { useLanguage } from "@/lib/use-language";
import { AnimatePresence, m } from "framer-motion";
import { useState } from "react";
import { BlockPile, type P3 } from "@/components/blocks/iso";
import { IconCheck } from "@/components/ui/icons";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import {
  YEARLY_DISCOUNT_PERCENT,
  plans as plansByLanguage,
  yearlyPerMonth,
  yearlyPrice,
  yearlySaving,
} from "@/lib/mock/plans";
import { cn, formatEuro as formatEuroByLanguage } from "@/lib/utils";
import { PlanCta } from "./PlanCta";

export type Billing = "month" | "year";

function Check({ strong }: { strong?: boolean }) {
  return <IconCheck className={cn("mt-[3px]", strong ? "text-accent" : "text-subtle")} />;
}

/** Shop-style plan icon: one brick per active game (Studio: 5). */
export const PILES: Record<string, { cubes: P3[]; color: string }> = {
  solo: { cubes: [[0, 0, 0]], color: "#9aa3b2" },
  founding: { cubes: [[0, 0, 0]], color: "#a6ff4d" },
  starter: { cubes: [[0, 0, 0]], color: "#9aa3b2" },
  creator: { cubes: [[0, 0, 0]], color: "#a6ff4d" },
  studio: {
    cubes: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0.5, 0.5, 1]],
    color: "#6ca8ff",
  },
};

const percentByLanguage = localized((de) => ((de ? `${YEARLY_DISCOUNT_PERCENT} %` : `${YEARLY_DISCOUNT_PERCENT}%`)));

/** Two-way switch with a sliding lime key, like a toggle in a game menu. */
export function BillingSwitch({
  value,
  onChange,
}: {
  value: Billing;
  onChange: (v: Billing) => void;
}) {
  const locale = useLanguage();
  const de = locale === "de";
  const percent = percentByLanguage[locale];
  const options: { id: Billing; label: string }[] = [
    { id: "month", label: (de ? "Monatlich" : "Monthly") },
    { id: "year", label: (de ? "Jährlich" : "Yearly") },
  ];
  return (
    <div
      role="radiogroup"
      aria-label={de ? "Abrechnung" : "Billing"}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") onChange("month");
        if (e.key === "ArrowRight") onChange("year");
      }}
      className="relative mx-auto grid w-fit grid-cols-2 rounded-[16px] border-[1.5px] border-white/10 bg-[#0c0e12] p-1.5 shadow-[inset_0_3px_0_rgb(0_0_0/0.4),0_4px_0_#050608]"
    >
      {/* The sliding key */}
      <span
        aria-hidden
        className={cn(
          "absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-[11px] bg-[linear-gradient(180deg,#b9ff70,#9cf242)] shadow-[inset_0_1.5px_0_rgb(255_255_255/0.55),0_3px_0_#3f8a12] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
          value === "year" && "translate-x-full",
        )}
      />
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.id)}
            className={cn(
              "text-display relative z-10 flex h-11 items-center justify-center gap-2 rounded-[11px] px-5 text-[14.5px] font-extrabold whitespace-nowrap transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-7",
              on ? "text-[#0a1404]" : "text-muted hover:text-fg",
            )}
          >
            {o.label}
            {o.id === "year" && (
              <span
                className={cn(
                  "rounded-[6px] px-1.5 py-0.5 text-[12px] font-black transition-colors duration-300",
                  on ? "bg-[#0a1404] text-accent" : "bg-accent/15 text-accent",
                )}
              >
                −{percent}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Price that slides when the billing switch changes. */
function Price({ value, still }: { value: number; still: boolean }) {
  const locale = useLanguage();
  const formatEuro = formatEuroByLanguage[locale];
  return (
    <span className="relative inline-flex overflow-hidden py-1">
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span
          key={value}
          initial={still ? { opacity: 0 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={still ? { opacity: 0 } : { opacity: 0, y: -18 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="text-display block text-[2.9rem] leading-none font-black tracking-[-0.045em] text-fg tabular-nums"
        >
          {formatEuro(value)}
        </m.span>
      </AnimatePresence>
    </span>
  );
}

export function PricingPlans() {
  const locale = useLanguage();
  const de = locale === "de";
  const percent = percentByLanguage[locale];
  const plans = plansByLanguage[locale];
  const formatEuro = formatEuroByLanguage[locale];
  // Yearly is preselected (Owner).
  const [billing, setBilling] = useState<Billing>("year");
  const still = usePrefersReducedMotion();
  const yearly = billing === "year";

  return (
    <>
      <div className="mb-14 flex flex-col items-center gap-3">
        <BillingSwitch value={billing} onChange={setBilling} />
        <p className="text-[13.5px] text-muted">
          {de ? "Jährlich zahlen und" : "Pay yearly and save"} {percent}{de ? " sparen." : "."}
        </p>
      </div>

      <RevealGroup className="grid items-stretch gap-5 lg:grid-cols-3" stagger={0.1}>
        {plans.map((p) => {
          // Big: the price per month (round in both modes, Owner).
          const perMonth = yearly ? yearlyPerMonth(p) : p.price_eur;
          const saved = yearlySaving(p);
          return (
            <RevealItem key={p.id} className={cn(p.highlighted && "lg:-my-5")}>
              <div
                className={cn(
                  "card-game relative flex h-full flex-col !rounded-[20px] p-7 sm:p-8",
                  p.highlighted && "card-game-accent",
                )}
              >
                {p.badge && (
                  <span className="btn-mini absolute -top-3.5 right-6 rotate-[4deg] px-3.5 py-1.5 text-[13px]">
                    {p.badge}
                  </span>
                )}
                <div className="flex items-end gap-4">
                  {PILES[p.id] && (
                    <BlockPile
                      cubes={PILES[p.id].cubes}
                      color={PILES[p.id].color}
                      size={p.id === "studio" ? 64 : 40}
                      className="shrink-0"
                    />
                  )}
                  <h3 className="text-display text-[22px] font-black text-fg">{p.name}</h3>
                </div>
                <p className="mt-2 min-h-[3rem] text-[14px] leading-relaxed text-muted">
                  {p.tagline}
                </p>

                <p className="mt-6 flex flex-wrap items-baseline gap-x-2">
                  <Price value={perMonth} still={still} />
                  <span className="text-sm text-muted">{de ? "/ Monat" : "/ month"}</span>
                </p>
                <p className="mt-2 min-h-[2.5rem] text-[13px] leading-snug text-subtle">
                  {yearly ? (
                    <>
                      <span className="block">
                        {formatEuro(yearlyPrice(p))} {de ? "jährlich statt" : "per year instead of"}{" "}
                        <s>{formatEuro(p.price_eur * 12)}</s>
                      </span>
                      <span className="mt-0.5 block font-semibold text-accent">
                        {de ? "Du sparst" : "You save"} {formatEuro(saved)}
                      </span>
                    </>
                  ) : (
                    (de ? "Monatlich kündbar." : "Cancel anytime.")
                  )}
                </p>

                <div className="mt-6">
                  <PlanCta
                    plan={p.id}
                    highlighted={p.highlighted}
                    label={p.id === "founding" ? (de ? "Founding Dev werden" : "Become a Founding Dev") : (de ? `${p.name} wählen` : `Choose ${p.name}`)}
                  />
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
          );
        })}
      </RevealGroup>
    </>
  );
}
