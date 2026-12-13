"use client";

import { AnimatePresence, m } from "framer-motion";
import { useEffect, useState } from "react";
import { AgeCheckbox } from "@/components/ui/AgeCheckbox";
import { Button } from "@/components/ui/Button";
import { startCheckout } from "@/lib/mock/api";
import type { PlanDefinition } from "@/lib/types";
import { formatEuro } from "@/lib/utils";

export function CheckoutDialog({ plan, onClose }: { plan: PlanDefinition | null; onClose: () => void }) {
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

  return (
    <AnimatePresence onExitComplete={() => { setAdult(false); setState("idle"); }}>
      {plan && (
        <m.div
          className="fixed inset-0 z-[100] grid place-items-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          data-lenis-prevent
        >
          <button aria-label="Schließen" className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
          <m.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-title"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="glass relative w-full max-w-md rounded-[10px] bg-bg-raised/95 p-6"
          >
            <h2 id="checkout-title" className="text-lg font-semibold tracking-[-0.02em] text-fg">
              Zu {plan.name} wechseln
            </h2>
            <p className="mt-1 text-sm text-muted">
              {formatEuro(plan.price_eur)} / {plan.interval === "month" ? "Monat" : "Jahr"}
            </p>
            {state === "done" ? (
              <div className="mt-6 flex flex-col gap-4">
                <p className="rounded-lg border border-warn/25 bg-warn/[0.06] p-4 text-sm text-fg/90">
                  Demo: Hier öffnet sich später der Stripe-Checkout (Phase 8). Es wurde nichts berechnet.
                </p>
                <Button onClick={onClose}>Schließen</Button>
              </div>
            ) : (
              <div className="mt-6 flex flex-col gap-5">
                <AgeCheckbox id="checkout-age" checked={adult} onChange={setAdult} />
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={onClose}>
                    Abbrechen
                  </Button>
                  <Button onClick={confirm} disabled={!adult || state === "loading"}>
                    {state === "loading" ? "Weiterleiten …" : "Weiter zur Zahlung"}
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
