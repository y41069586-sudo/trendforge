"use client";

import { useLanguage } from "@/lib/use-language";
import { AnimatePresence, m } from "framer-motion";
import { useEffect, useState } from "react";
import { BlockPile } from "@/components/blocks/iso";
import { PILES, type Billing } from "@/components/landing/PricingPlans";
import { AgeCheckbox } from "@/components/ui/AgeCheckbox";
import { Button } from "@/components/ui/Button";
import { IconClose } from "@/components/ui/icons";
import { startCheckout } from "@/lib/mock/api";
import { yearlyPrice } from "@/lib/mock/plans";
import type { PlanDefinition } from "@/lib/types";
import { formatEuro as formatEuroByLanguage } from "@/lib/utils";

export function CheckoutDialog({ plan, billing = "month", onClose }: { plan: PlanDefinition | null; billing?: Billing; onClose: () => void }) {
  const locale = useLanguage();
  const de = locale === "de";
  const formatEuro = formatEuroByLanguage[locale];
  const [adult, setAdult] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");

  useEffect(() => {
    if (!plan) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [plan, onClose]);

  async function confirm() {
    if (!plan || !adult) return;
    setState("loading");
    await startCheckout(plan.id, adult);
    setState("done");
  }

  const pile = plan ? PILES[plan.id] : null;
  const price = plan ? (billing === "year" ? (de ? `${formatEuro(yearlyPrice(plan))} im Jahr` : `${formatEuro(yearlyPrice(plan))} per year`) : (de ? `${formatEuro(plan.price_eur)} im Monat` : `${formatEuro(plan.price_eur)} per month`)) : "";

  return (
    <AnimatePresence
      onExitComplete={() => {
        setAdult(false);
        setState("idle");
      }}
    >
      {plan && (
        <m.div className="fixed inset-0 z-[100] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-lenis-prevent>
          <button aria-label={de ? "Schließen" : "Close"} className="absolute inset-0 bg-black/80" onClick={onClose} />
          <m.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-title"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="card-game relative w-full max-w-md !rounded-[20px] p-7"
          >
            <button type="button" onClick={onClose} aria-label={de ? "Schließen" : "Close"} className="absolute top-4 right-4 grid size-9 place-items-center rounded-[10px] text-muted transition-colors hover:bg-white/[0.06] hover:text-fg">
              <IconClose className="size-4" />
            </button>
            <div className="flex items-end gap-4">
              {pile && <BlockPile cubes={pile.cubes} color={pile.color} size={plan.id === "studio" ? 56 : 36} className="shrink-0" />}
              <div>
                <h2 id="checkout-title" className="text-display text-[1.5rem] leading-tight font-extrabold text-fg">
                  {plan.name}
                </h2>
                <p className="text-[14px] text-muted">{price}</p>
              </div>
            </div>
            {state === "done" ? (
              <div className="mt-7 flex flex-col gap-5">
                <p className="tile-dark p-4 text-[14px] leading-relaxed text-fg-2">{de ? "Demo: Hier öffnet sich später die Zahlung über Stripe. Es wurde nichts berechnet." : "Demo. Stripe checkout will open here in the future. You have not been charged."}</p>
                <Button onClick={onClose}>{de ? "Schließen" : "Close"}</Button>
              </div>
            ) : (
              <div className="mt-7 flex flex-col gap-6">
                <AgeCheckbox id="checkout-age" checked={adult} onChange={setAdult} />
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={onClose}>
                    {de ? "Abbrechen" : "Cancel"}
                  </Button>
                  <Button onClick={confirm} disabled={!adult || state === "loading"}>
                    {state === "loading" ? (de ? "Weiterleiten …" : "Redirecting …") : (de ? "Weiter zur Zahlung" : "Continue to payment")}
                  </Button>
                </div>
              </div>
            )}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
