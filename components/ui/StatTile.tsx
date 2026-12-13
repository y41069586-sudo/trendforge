import { AnimatedNumber } from "./AnimatedNumber";
import { Sparkline, type ChartTone } from "./Sparkline";
import { cn, formatPercent } from "@/lib/utils";

/**
 * Stat tile: label · value · optional delta (signed, vs a named period) ·
 * optional trend sparkline. Value uses proportional figures (no tabular-nums).
 */
export function StatTile({
  label,
  value,
  valueText,
  hint,
  delta,
  deltaLabel,
  trend,
  trendTone = "accent",
  id,
  className,
  surface = "#0b0d10",
}: {
  label: string;
  value: number;
  /** Show this text instead of the animated number. */
  valueText?: string;
  /** Small text under the value (instead of a delta). */
  hint?: string;
  /** Ratio, 0.12 = +12 % */
  delta?: number;
  deltaLabel?: string;
  trend?: number[];
  trendTone?: ChartTone;
  id: string;
  className?: string;
  surface?: string;
}) {
  const up = (delta ?? 0) >= 0;
  return (
    <div className={cn("relative flex flex-col gap-3 overflow-hidden rounded-lg border border-line bg-white/[0.02] p-4", className)}>
      <div className="flex h-[22px] items-start justify-between gap-3">
        <p className="min-w-0 text-[12px] leading-snug text-muted">{label}</p>
        {trend && trend.length > 1 && <Sparkline id={`st-${id}`} values={trend} width={56} height={22} tone={trendTone} surface={surface} className="hidden min-[400px]:block" />}
      </div>
      <div>
        <div className="min-w-0">
          {valueText ? (
            <span className="block truncate text-[26px] font-semibold leading-none tracking-[-0.03em] text-fg">{valueText}</span>
          ) : (
            <AnimatedNumber to={value} className="block text-[26px] font-semibold leading-none tracking-[-0.03em] text-fg" />
          )}
          {hint && <p className="mt-2 truncate text-[11.5px] text-subtle">{hint}</p>}
          {delta !== undefined && (
            <p className="mt-2 flex items-center gap-1.5 text-[11.5px]">
              <span className={cn("inline-flex items-center gap-0.5 font-medium tabular-nums", up ? "text-accent" : "text-danger")}>
                <svg viewBox="0 0 10 10" className={cn("size-2", !up && "rotate-180")} aria-hidden>
                  <path d="M5 1.5 9 8H1Z" fill="currentColor" />
                </svg>
                {formatPercent(Math.abs(delta)).replace("+", "")}
              </span>
              {deltaLabel && <span className="truncate text-subtle">{deltaLabel}</span>}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
