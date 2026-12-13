"use client";

import { AnimatePresence, m } from "framer-motion";
import { useEffect, useState } from "react";
import { AgeCheckbox } from "@/components/ui/AgeCheckbox";
import { Button } from "@/components/ui/Button";
import { joinWaitlist } from "@/lib/mock/api";
import { getPlan, plans } from "@/lib/mock/plans";
import { onPlanSelected } from "@/lib/plan-select";
import type { PlanId } from "@/lib/types";
import { cn, formatEuro } from "@/lib/utils";
import { Grain } from "@/components/ui/Grain";

export function Waitlist() {
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState<PlanId>("founding");
  const [adult, setAdult] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => onPlanSelected(setPlan), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!adult) {
      setError("Bitte bestätige, dass du 18 oder älter bist.");
      return;
    }
    setError(null);
    setState("loading");
    try {
      await joinWaitlist({ email, plan, isAdult: adult });
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Etwas ist schiefgelaufen.");
      setState("error");
    }
  }

  return (
    <section id="warteliste" className="relative px-5 py-16 sm:px-8 sm:py-24">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[14px] border border-line-strong bg-[#07090a]">
        {/* Forge floor + glow */}
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ "--horizon": "80%" } as React.CSSProperties}>
          <div className="absolute top-[-30%] left-1/2 h-[36rem] w-[56rem] -translate-x-1/2 rounded-full bg-accent/[0.12] blur-[120px]" />
          <div className="hero-floor">
            <div className="hero-floor__plane">
              <div className="hero-floor__grid" />
            </div>
          </div>
          <div className="hero-horizon" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_70%_at_50%_40%,transparent_40%,#07090a_100%)]" />
          <Grain id="grain-waitlist" />
        </div>

        <div className="relative grid gap-12 p-7 sm:p-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-16 lg:p-16">
          <div className="flex flex-col justify-center">
            <h2 className="text-gradient text-4xl font-semibold leading-[1.02] tracking-[-0.045em] text-balance sm:text-[3.5rem]">Sei beim Start dabei</h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-muted sm:text-[17px]">
              Trag dich ein. Wir melden uns, sobald dein Zugang bereit ist.
            </p>
            <ul className="mt-8 flex flex-col gap-3 text-[14.5px] text-fg/85">
              {[`Founding Dev: ${formatEuro(getPlan("founding")?.price_eur ?? 0)} im ersten Jahr`, "Solo und Studio monatlich kündbar", "Nur für Entwickler ab 18 Jahren"].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="grid size-[18px] place-items-center rounded-[5px] bg-accent/15 text-accent">
                    <svg viewBox="0 0 16 16" className="size-2.5" aria-hidden>
                      <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                    </svg>
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>

        <div className="rounded-[10px] border border-line-strong bg-[#101317]/80 p-6 text-left shadow-[0_30px_80px_-30px_rgb(0_0_0/0.9)] backdrop-blur-xl sm:p-7">
          <AnimatePresence mode="wait" initial={false}>
            {state === "done" ? (
              <m.div
                key="done"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-3 py-6 text-center"
              >
                <m.span
                  initial={{ scale: 0.4 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 18 }}
                  className="grid size-12 place-items-center rounded-[5px] bg-accent/15 text-accent"
                >
                  <svg viewBox="0 0 16 16" className="size-5" aria-hidden>
                    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </m.span>
                <p className="text-lg font-medium text-fg">Du stehst auf der Liste.</p>
                <p className="text-sm text-muted">Demo-Modus: In dieser Version wird noch nichts gespeichert.</p>
              </m.div>
            ) : (
              <m.form key="form" onSubmit={submit} exit={{ opacity: 0, y: -10 }} className="flex flex-col gap-5" noValidate>
                <div className="flex flex-col gap-2">
                  <label htmlFor="wl-email" className="text-sm text-muted">
                    E-Mail
                  </label>
                  <input
                    id="wl-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="du@studio.dev"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 rounded-lg border border-line-strong bg-black/30 px-4 text-[15px] text-fg placeholder:text-subtle outline-none transition-colors focus:border-accent/60"
                  />
                </div>
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-sm text-muted">Interesse an</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {plans.map((p) => (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => setPlan(p.id)}
                        aria-pressed={plan === p.id}
                        className={cn(
                          "rounded-lg border px-2 py-2.5 text-[13px] transition-colors",
                          plan === p.id ? "border-accent/50 bg-accent/10 text-fg" : "border-line-strong text-muted hover:text-fg",
                        )}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <AgeCheckbox id="wl-age" checked={adult} onChange={setAdult} />
                {error && <p className="text-sm text-danger">{error}</p>}
                <Button type="submit" size="lg" disabled={state === "loading" || !email.includes("@")}>
                  {state === "loading" ? "Wird eingetragen …" : "Auf die Warteliste"}
                </Button>
              </m.form>
            )}
          </AnimatePresence>
        </div>
        </div>
      </div>
    </section>
  );
}
