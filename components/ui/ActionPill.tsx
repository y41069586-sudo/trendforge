import type { RecommendationAction } from "@/lib/types";
import { cn } from "@/lib/utils";

export const ACTION_META: Record<RecommendationAction, { label: string; className: string; icon: React.ReactNode }> = {
  update: {
    label: "Updaten",
    className: "border-accent/30 bg-accent/10 text-accent",
    icon: <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />,
  },
  keep: {
    label: "Behalten",
    className: "border-info/30 bg-info/10 text-info",
    icon: <path d="M4 6.5h8M4 9.5h8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />,
  },
  kill: {
    label: "Einstellen",
    className: "border-danger/30 bg-danger/10 text-danger",
    icon: <path d="m5 5 6 6m0-6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />,
  },
};

/** Weekly recommendation (update/keep/kill) with icon + label, never colour alone. */
export function ActionPill({ action, className, size = "md" }: { action: RecommendationAction; className?: string; size?: "sm" | "md" }) {
  const meta = ACTION_META[action];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-[5px] border font-medium",
        size === "sm" ? "px-2 py-px text-[12px]" : "px-2.5 py-0.5 text-[12px]",
        meta.className,
        className,
      )}
    >
      <svg viewBox="0 0 16 16" className="size-3" aria-hidden>
        {meta.icon}
      </svg>
      {meta.label}
    </span>
  );
}
