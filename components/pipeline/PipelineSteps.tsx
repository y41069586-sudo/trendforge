"use client";

import { AnimatePresence, m } from "framer-motion";
import type { PipelineStepDef } from "@/lib/types";
import { cn } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Pipeline steps that appear one after another and tick off.
 * `done` = number of finished steps; the step at index `done` shows a spinner
 * while `running` is true.
 */
export function PipelineSteps({
  steps,
  done,
  running,
  className,
  revealAll = false,
}: {
  steps: PipelineStepDef[];
  done: number;
  running: boolean;
  className?: string;
  /** Show not-yet-started steps dimmed instead of hiding them. */
  revealAll?: boolean;
}) {
  return (
    <ol className={cn("flex flex-col gap-2", className)}>
      {steps.map((step, i) => {
        const isDone = i < done;
        const isActive = running && i === done;
        const visible = revealAll || isDone || isActive;
        return (
          <m.li
            key={step.id}
            initial={false}
            animate={{ opacity: visible ? (isDone || isActive ? 1 : 0.35) : 0, y: visible ? 0 : 8 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="flex items-center gap-3"
          >
            <span className="relative grid size-6 shrink-0 place-items-center">
              <span className={cn("absolute inset-0 rounded-full border transition-colors duration-300", isDone ? "border-accent/50 bg-accent/15" : "border-line-strong")} />
              <AnimatePresence initial={false}>
                {isDone ? (
                  <m.svg
                    key="check"
                    viewBox="0 0 16 16"
                    className="relative size-3.5 text-accent"
                    initial={{ scale: 0.3, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 520, damping: 24 }}
                  >
                    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </m.svg>
                ) : isActive ? (
                  <m.span
                    key="spin"
                    className="relative size-3.5 rounded-full border-2 border-accent/25 border-t-accent"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, rotate: 360 }}
                    exit={{ opacity: 0 }}
                    transition={{ rotate: { duration: 0.8, repeat: Infinity, ease: "linear" }, opacity: { duration: 0.2 } }}
                  />
                ) : null}
              </AnimatePresence>
            </span>
            <span className={cn("text-sm tracking-[-0.01em] transition-colors duration-300 sm:text-[15px]", isDone ? "text-fg" : "text-muted")}>
              {step.label}
            </span>
            {i < steps.length - 1 && (
              <span aria-hidden className="hidden text-subtle sm:inline">
                →
              </span>
            )}
          </m.li>
        );
      })}
    </ol>
  );
}
