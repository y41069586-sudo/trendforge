"use client";

import { m } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

export interface HowStep {
  n: string;
  title: string;
  text: string;
  points: string[];
}

/** Client part: sticky step list whose active item follows the visual in view. */
export function HowSteps({ steps, visuals }: { steps: HowStep[]; visuals: React.ReactNode[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const els = refs.current.filter(Boolean) as HTMLDivElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="grid grid-cols-1 gap-16 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
      {/* Sticky step list (desktop) */}
      <div className="hidden lg:block">
        <ol className="sticky top-32 flex flex-col">
          {steps.map((s, i) => {
            const on = active === i;
            return (
              <li key={s.n} className="relative border-l border-line py-6 pl-8">
                {/* Active rail segment */}
                <m.span
                  aria-hidden
                  className="absolute top-0 -left-px h-full w-px origin-top bg-gradient-to-b from-accent to-accent-2"
                  initial={false}
                  animate={{ scaleY: on ? 1 : 0, opacity: on ? 1 : 0 }}
                  transition={{ duration: 0.5, ease: EASE }}
                />
                {/* Inactive steps dim via text colour (stays above 4.5:1), not opacity */}
                <div>
                  <span className={cn("font-mono text-[12px] transition-colors duration-300", on ? "text-accent" : "text-muted")}>{s.n}</span>
                  <h3 className={cn("mt-2 text-2xl font-semibold tracking-[-0.035em] transition-colors duration-300", on ? "text-fg" : "text-muted")}>{s.title}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">{s.text}</p>
                  <ul className={cn("mt-4 flex flex-col gap-2 text-[13.5px] transition-colors duration-300", on ? "text-fg/80" : "text-muted")}>
                    {s.points.map((p) => (
                      <li key={p} className="flex items-center gap-2.5">
                        <span className="size-1 rounded-[1.5px] bg-accent" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Visuals (and step text on mobile) */}
      <div className="flex flex-col gap-20 lg:gap-28 lg:py-6">
        {steps.map((s, i) => (
          <div
            key={s.n}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-index={i}
            className="flex flex-col gap-6"
          >
            <div className="lg:hidden">
              <span className="font-mono text-[12px] text-accent">{s.n}</span>
              <h3 className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-fg">{s.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">{s.text}</p>
            </div>
            <m.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.8, ease: EASE }}
              className="relative"
            >
              <div aria-hidden className="absolute -inset-8 -z-10 rounded-[40px] bg-accent/[0.05] blur-3xl" />
              {visuals[i]}
            </m.div>
          </div>
        ))}
      </div>
    </div>
  );
}
