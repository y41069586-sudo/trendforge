"use client";

import { useLanguage } from "@/lib/use-language";
import { AnimatePresence, m } from "framer-motion";
import { useEffect, useState } from "react";
import { AgeCheckbox } from "@/components/ui/AgeCheckbox";
import { Button } from "@/components/ui/Button";
import { YEARLY_DISCOUNT_PERCENT, plans as plansByLanguage } from "@/lib/mock/plans";
import { onPlanSelected } from "@/lib/plan-select";
import { joinWaitlist, markJoined, useJoined } from "@/lib/waitlist-ui";
import { Honeypot } from "@/components/landing/Honeypot";
import type { PlanId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { IconCheck } from "@/components/ui/icons";
import Image from "next/image";
import { art } from "@/lib/config";
import heroWorld from "@/public/hero-world.jpg";

export function Waitlist() {
  const locale = useLanguage();
  const de = locale === "de";
  const plans = plansByLanguage[locale];
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState<PlanId>("founding");
  const [adult, setAdult] = useState(false);
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => onPlanSelected(setPlan), []);
  // Joined here, in the hero or in the floating dock: one shared state.
  const joined = useJoined();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!adult) {
      setError((de ? "Bitte bestätige, dass du 18 oder älter bist." : "Please confirm you’re 18 or older."));
      return;
    }
    setError(null);
    setState("loading");
    try {
      await joinWaitlist({ locale, email, plan, adult, website });
      markJoined();
    } catch (err) {
      setError(err instanceof Error ? err.message : (de ? "Etwas ist schiefgelaufen." : "Something went wrong."));
      setState("error");
    }
  }

  return (
    <section id="warteliste" className="relative px-5 py-16 sm:px-8 sm:py-24">
      <div className="card-game card-game-accent relative mx-auto max-w-6xl overflow-hidden !rounded-[28px]">
        {/* Closing scene: the same blocky world as the hero, so the page ends where it began */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <Image src={art.finale ?? heroWorld} alt="" fill sizes="(min-width: 1152px) 1152px, 100vw" className={cn("object-cover", art.finale ? "object-[60%_40%]" : "object-[70%_60%]")} />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(8_10_12/0.9)_0%,rgb(8_10_12/0.6)_35%,rgb(8_10_12/0.15)_65%,rgb(8_10_12/0.05)_100%)] max-lg:bg-[linear-gradient(180deg,rgb(8_10_12/0.78)_0%,rgb(8_10_12/0.6)_50%,rgb(8_10_12/0.35)_100%)]" />
          <div className="absolute -bottom-32 -left-32 h-[28rem] w-[40rem] bg-[radial-gradient(closest-side,rgb(166_255_77/0.16),transparent)]" />
        </div>

        <div className="relative grid gap-12 p-7 sm:p-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-16 lg:p-16">
          <div className="flex flex-col justify-center">
            <h2 className="text-display text-[2.5rem] leading-[1.04] font-bold text-fg text-balance sm:text-[3.6rem]">{de ? "Sei beim" : "Join us at"} <span className="text-accent">{de ? "Start" : "launch"}</span>{de && " dabei"}</h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-muted sm:text-[17px]">
              {de ? "Trag dich ein. Wir melden uns, sobald dein Zugang bereit ist." : "Sign up and we’ll let you know when your access is ready."}
            </p>
            <ul className="mt-8 flex flex-col gap-3 text-[14.5px] text-fg-2">
              {[(de ? "Kostenlos und unverbindlich" : "Free to join. No commitment."), (de ? `Jährlich zahlen und ${YEARLY_DISCOUNT_PERCENT} % sparen` : `Pay yearly and save ${YEARLY_DISCOUNT_PERCENT}%`), (de ? "Nur für Entwickler ab 18 Jahren" : "For developers aged 18 and up")].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <IconCheck className="text-accent" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

        <div className="rounded-[22px] border border-white/12 bg-[#0d1013]/85 p-6 text-left shadow-[0_30px_80px_-30px_rgb(0_0_0/0.9)] backdrop-blur-xl sm:p-7">
          <AnimatePresence mode="wait" initial={false}>
            {joined ? (
              <m.div
                key="done"
                role="status"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-3 py-6 text-center"
              >
                <m.span
                  initial={{ scale: 0.4 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 18 }}
                  className="btn-mini grid size-12 place-items-center !rounded-[12px]"
                >
                  <svg viewBox="0 0 16 16" className="size-5" aria-hidden>
                    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </m.span>
                <p className="text-lg font-medium text-fg">{de ? "Du stehst auf der Warteliste!" : "You’re on the waitlist!"}</p>
                <p className="max-w-xs text-sm text-muted">{de ? "Wir melden uns per E-Mail, sobald dein Zugang bereit ist." : "We’ll email you when your access is ready."}</p>
              </m.div>
            ) : (
              <m.form key="form" onSubmit={submit} exit={{ opacity: 0, y: -10 }} className="flex flex-col gap-5" noValidate>
                <div className="flex flex-col gap-2">
                  <label htmlFor="wl-email" className="text-sm text-muted">
                    {de ? "E-Mail" : "Email"}
                  </label>
                  <input
                    id="wl-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder={de ? "du@studio.dev" : "you@studio.dev"}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-12 rounded-[12px] border-[1.5px] border-line-strong bg-black/40 px-5 shadow-[inset_0_3px_0_rgb(0_0_0/0.35)] text-[15px] text-fg placeholder:text-subtle outline-none transition-colors focus:border-accent/60"
                  />
                </div>
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-sm text-muted">{de ? "Interesse an" : "Interested in"}</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {plans.map((p) => (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => setPlan(p.id)}
                        aria-pressed={plan === p.id}
                        className={cn(
                          "text-display whitespace-nowrap rounded-[12px] px-1.5 py-2.5 text-[13.5px] font-extrabold",
                          plan === p.id ? "btn-game bg-[linear-gradient(180deg,#b9ff70,#9cf242)] text-[#0a1404]" : "btn-game-dark border-[1.5px] border-white/12 bg-[linear-gradient(180deg,#20252c,#171a20)] text-muted hover:text-fg",
                        )}
                      >
                        {p.id === "founding" ? <><span className="sm:hidden">Founding</span><span className="max-sm:hidden">{p.name}</span></> : p.name}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <Honeypot id="wl-website" value={website} onChange={setWebsite} />
                <AgeCheckbox waitlist id="wl-age" checked={adult} onChange={setAdult} />
                {error && <p className="text-sm text-danger">{error}</p>}
                <Button type="submit" size="lg" disabled={state === "loading" || !email.includes("@")}>
                  {state === "loading" ? (de ? "Wird eingetragen …" : "Joining …") : (de ? "Warteliste beitreten" : "Join Waitlist")}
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
