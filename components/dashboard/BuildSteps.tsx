"use client";

import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";

/** "1 Trend wählen  2 Deine Welt  3 Bauen": where you are in the flow. */
export function BuildSteps({ steps, current, className }: { steps: string[]; current: number; className?: string }) {
  const locale = useLanguage();
  const de = locale === "de";
  return (
    <ol className={cn("flex flex-wrap items-center gap-x-3 gap-y-2", className)} aria-label={de ? "Ablauf" : "Progress"}>
      {steps.map((s, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li key={s} className="flex items-center gap-3" aria-current={now ? "step" : undefined}>
            <span className={cn("flex items-center gap-2.5 text-[14px] font-semibold", now ? "text-fg" : done ? "text-fg-2" : "text-subtle")}>
              <span
                className={cn(
                  "text-display grid h-7 min-w-7 place-items-center rounded-[7px] px-1.5 text-[13px] font-extrabold",
                  now || done ? "btn-mini" : "border-2 border-white/12 text-subtle",
                )}
              >
                {i + 1}
              </span>
              {s}
            </span>
            {i < steps.length - 1 && <span aria-hidden className={cn("h-[3px] w-6 rounded-full sm:w-10", done ? "bg-accent/70" : "bg-white/10")} />}
          </li>
        );
      })}
    </ol>
  );
}
