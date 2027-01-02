"use client";

import { useLanguage } from "@/lib/use-language";
import { AnimatePresence, m } from "framer-motion";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { IconClose } from "@/components/ui/icons";
import { LogoMark } from "@/components/ui/Logo";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { onJoined, onWaitlistOpen, useJoined } from "@/lib/waitlist-ui";
import { WaitlistQuick } from "./WaitlistQuick";

/**
 * Floating waitlist bar at the bottom of the screen. Shows up once the hero
 * form has scrolled away, hides again over the closing waitlist section and
 * the footer, and expands into the quick form on click. The nav CTA opens it
 * from anywhere.
 */
export function WaitlistDock() {
  const locale = useLanguage();
  const de = locale === "de";
  const [heroInView, setHeroInView] = useState(true);
  const [endInView, setEndInView] = useState(false);
  /** The controls of a section lie where the bar would be. */
  const [inTheWay, setInTheWay] = useState(false);
  const joined = useJoined();
  // Stay up for a moment after joining so the success message is readable.
  const [linger, setLinger] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const still = usePrefersReducedMotion();

  useEffect(
    () =>
      onJoined(() => {
        setLinger(true);
        setTimeout(() => setLinger(false), 2600);
      }),
    [],
  );

  useEffect(() => {
    const hero = document.querySelector("[data-waitlist-hero]");
    const ends = [
      document.getElementById("warteliste"),
      document.querySelector("footer"),
    ].filter((el): el is HTMLElement => el !== null);
    const seen = new Map<Element, boolean>();

    const heroIo = new IntersectionObserver(([e]) =>
      setHeroInView(e.isIntersecting),
    );
    const endIo = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target, e.isIntersecting);
      setEndInView([...seen.values()].some(Boolean));
    });
    const clear = document.querySelector("[data-dock-clear]");
    const clearIo = new IntersectionObserver(([e]) => setInTheWay(e.isIntersecting), { rootMargin: "-40% 0px 0px 0px" });
    if (clear) clearIo.observe(clear);
    if (hero) heroIo.observe(hero);
    ends.forEach((el) => endIo.observe(el));
    return () => {
      heroIo.disconnect();
      endIo.disconnect();
      clearIo.disconnect();
    };
  }, []);

  // Nav CTA: on the hero, jump into the hero form; anywhere else, open the dock.
  useEffect(
    () =>
      onWaitlistOpen(() => {
        const heroInput = document.getElementById("hero-email");
        const heroForm = document.querySelector("[data-waitlist-hero]");
        const r = heroForm?.getBoundingClientRect();
        if (heroInput && r && r.top < innerHeight && r.bottom > 0) {
          heroInput.focus();
          return;
        }
        const end = document.getElementById("warteliste");
        const er = end?.getBoundingClientRect();
        if (end && er && er.top < innerHeight && er.bottom > 0) {
          document.getElementById("wl-email")?.focus();
          return;
        }
        setDismissed(false);
        setExpanded(true);
      }),
    [],
  );

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  const show =
    (!joined || linger) && (expanded || (!heroInView && !endInView && !inTheWay && !dismissed));

  return (
    <AnimatePresence>
      {show && (
        <m.div
          key="dock"
          role="region"
          aria-label={de ? "Warteliste" : "Waitlist"}
          initial={still ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={still ? { opacity: 0 } : { opacity: 0, y: 24 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 sm:inset-x-5"
        >
          <div className="card-game card-game-accent mx-auto max-w-[48rem] !rounded-[18px] !bg-[linear-gradient(180deg,#1a1f25,#12151a)] p-2.5 sm:p-3">
            {expanded ? (
              <div className="relative p-2 sm:p-3">
                <div className="mb-4 flex items-start justify-between gap-4 pr-1">
                  <div>
                    <p className="text-display text-[19px] font-black tracking-[-0.03em] text-fg">
                      {de ? "Sei beim" : "Join us at"} <span className="text-accent">{de ? "Start" : "launch"}</span>{de && " dabei"}
                    </p>
                    <p className="mt-1 text-[13.5px] text-muted">
                      {de ? "Kostenlos und unverbindlich. Nur ab 18." : "Free to join. Ages 18 and up."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpanded(false)}
                    aria-label={de ? "Schließen" : "Close"}
                    className="grid size-9 shrink-0 place-items-center rounded-[10px] text-muted transition-colors hover:bg-white/5 hover:text-fg"
                  >
                    <IconClose className="size-4" />
                  </button>
                </div>
                <WaitlistQuick id="dock" autoFocus />
              </div>
            ) : (
              <div className="flex items-center gap-3 pl-1.5 sm:gap-4 sm:pl-2">
                <LogoMark className="hidden h-8 sm:block" />
                <p className="min-w-0 flex-1 text-[14px] leading-snug text-fg-2">
                  <span className="text-display font-extrabold text-fg">
                    {de ? "Risebrick startet bald." : "Risebrick is launching soon."}
                  </span>{" "}
                  <span className="max-sm:hidden">
                    {de ? "Trag dich kostenlos ein." : "Join for free."}
                  </span>
                </p>
                <Button
                  size="md"
                  onClick={() => setExpanded(true)}
                  className="shrink-0"
                >
                  {de ? "Warteliste beitreten" : "Join Waitlist"}
                </Button>
                <button
                  type="button"
                  onClick={() => setDismissed(true)}
                  aria-label={de ? "Ausblenden" : "Dismiss"}
                  className="grid size-9 shrink-0 place-items-center rounded-[10px] text-subtle transition-colors hover:bg-white/5 hover:text-fg"
                >
                  <IconClose className="size-4" />
                </button>
              </div>
            )}
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
