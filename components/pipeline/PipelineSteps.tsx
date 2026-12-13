"use client";

import { AnimatePresence, m } from "framer-motion";
import type { PipelineStepDef } from "@/lib/types";
import { cn } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Vertical pipeline with a connector that fills as steps finish.
 * `done` = number of finished steps; the step at index `done` spins while
 * `running`. Pending steps stay visible but dimmed.
 */
export function PipelineSteps({
  steps,
  done,
  running,
  details,
  className,
}: {
  steps: PipelineStepDef[];
  done: number;
  running: boolean;
  /** Optional second line per step id. */
  details?: Record<string, string>;
  className?: string;
}) {
  const progress = steps.length > 1 ? Math.min(1, done / (steps.length - 1)) : 0;
  return (
    <ol className={cn("relative flex flex-col gap-4", className)}>
      {/* Connector (scaleY only) */}
      <span aria-hidden className="absolute top-3 bottom-3 left-[13px] w-px bg-line-strong" />
      <m.span
        aria-hidden
        className="absolute top-3 bottom-3 left-[13px] w-px origin-top bg-gradient-to-b from-accent to-accent-2"
        initial={false}
        animate={{ scaleY: progress }}
        transition={{ duration: 0.6, ease: EASE }}
      />
      {steps.map((step, i) => {
        const isDone = i < done;
        const isActive = running && i === done;
        return (
          <li key={step.id} className="relative flex items-start gap-3.5">
            <span className="relative mt-px grid size-[27px] shrink-0 place-items-center rounded-[5px] bg-bg-raised">
              <span
                className={cn(
                  "absolute inset-0 rounded-[5px] border transition-[border-color,background-color] duration-300",
                  isDone ? "border-accent/60 bg-accent/15" : isActive ? "border-accent/40" : "border-line-strong",
                )}
              />
              <AnimatePresence initial={false} mode="popLayout">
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
                    className="relative size-3.5 rounded-full border-2 border-accent/20 border-t-accent"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, rotate: 360 }}
                    exit={{ opacity: 0 }}
                    transition={{ rotate: { duration: 0.8, repeat: Infinity, ease: "linear" }, opacity: { duration: 0.2 } }}
                  />
                ) : (
                  <m.span key="num" className="relative text-[11px] text-subtle tabular-nums" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    {i + 1}
                  </m.span>
                )}
              </AnimatePresence>
            </span>
            <span className="flex min-w-0 flex-col pt-[3px]">
              <span className={cn("text-[14px] leading-tight tracking-[-0.01em] transition-colors duration-300", isDone || isActive ? "text-fg" : "text-subtle")}>
                {step.label}
              </span>
              {details?.[step.id] && (
                <span className={cn("mt-1 truncate text-[11.5px] transition-colors duration-300", isDone ? "text-muted" : "text-subtle/70")}>
                  {details[step.id]}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
