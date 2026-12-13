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
    <RevealGroup as="ul" className="flex flex-col gap-3" stagger={0.06}>
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <RevealItem as="li" key={item.q} className="card-game !rounded-[18px] px-5 sm:px-6">
            <h3>
              <button
                className="group flex w-full items-center justify-between gap-6 py-5 text-left outline-none focus-visible:text-fg focus-visible:underline"
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                aria-controls={`faq-${i}`}
              >
                <span className={cn("text-[17px] font-semibold tracking-[-0.02em] transition-colors", isOpen ? "text-fg" : "text-fg-2 group-hover:text-fg")}>
                  {item.q}
                </span>
                <span className={cn("relative grid size-9 shrink-0 place-items-center", isOpen ? "btn-mini" : "tile-dark !rounded-[10px] group-hover:border-white/25")}>
                  <span className={cn("absolute h-[3px] w-3.5 rounded-[1px]", isOpen ? "bg-[#0a1404]" : "bg-fg")} />
                  <span className={cn("absolute h-3.5 w-[3px] rounded-[1px] bg-fg transition-transform duration-300 ease-[var(--ease-out-expo)]", isOpen && "scale-y-0")} />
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
                  <p className="pb-5 pr-12 text-[15px] leading-relaxed text-fg-2">{item.a}</p>
                </m.div>
              )}
            </AnimatePresence>
          </RevealItem>
        );
      })}
    </RevealGroup>
  );
}
