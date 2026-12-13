"use client";

import { AnimatePresence, m } from "framer-motion";
import { useState } from "react";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import type { FaqItem } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Accordion. The height animation is the one deliberate exception to the
 * transform/opacity rule (the spec asks for a smooth height animation);
 * it only runs on click, on a small element.
 */
export function Faq({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <RevealGroup as="ul" className="flex flex-col border-t border-line" stagger={0.06}>
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <RevealItem as="li" key={item.q} className="border-b border-line">
            <h3>
              <button
                className="group flex w-full items-center justify-between gap-6 py-6 text-left outline-none focus-visible:text-accent"
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                aria-controls={`faq-${i}`}
              >
                <span className={cn("text-[17px] font-medium tracking-[-0.02em] transition-colors", isOpen ? "text-fg" : "text-fg/80 group-hover:text-fg")}>
                  {item.q}
                </span>
                <span className={cn("relative grid size-8 shrink-0 place-items-center rounded-[5px] border transition-colors duration-300", isOpen ? "border-accent/40 bg-accent/10" : "border-line-strong group-hover:border-white/25")}>
                  <span className={cn("absolute h-px w-3 transition-colors", isOpen ? "bg-accent" : "bg-fg")} />
                  <span className={cn("absolute h-3 w-px bg-fg transition-transform duration-300 ease-[var(--ease-out-expo)]", isOpen && "scale-y-0")} />
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <m.div
                  id={`faq-${i}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ height: { duration: 0.4, ease: [0.16, 1, 0.3, 1] }, opacity: { duration: 0.25 } }}
                  className="overflow-hidden"
                >
                  <p className="pb-6 pr-12 text-[15px] leading-relaxed text-muted">{item.a}</p>
                </m.div>
              )}
            </AnimatePresence>
          </RevealItem>
        );
      })}
    </RevealGroup>
  );
}
