/**
 * Small inline icons, one stroke style (1.6px, round caps) on a 16px grid.
 * Use these instead of Unicode glyphs (✓ ↻ ▲ ↗ →), see DESIGN.md.
 */
import { cn } from "@/lib/utils";

type P = { className?: string };

function Svg({ className, children }: P & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn("size-4 shrink-0", className)}
    >
      {children}
    </svg>
  );
}

export const IconCheck = ({ className }: P) => (
  <Svg className={className}>
    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
  </Svg>
);

export const IconExternal = ({ className }: P) => (
  <Svg className={className}>
    <path d="M6 4h6v6M12 4 4.5 11.5" />
  </Svg>
);

export const IconRefresh = ({ className }: P) => (
  <Svg className={className}>
    <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.8v2.7h-2.7" />
  </Svg>
);

/** Small trend arrow, up or down. */
export const IconTrend = ({ down = false, className }: P & { down?: boolean }) => (
  <Svg className={className}>
    {down ? <path d="M3 5l4 4 2.5-2.5L13 10M13 6.5V10H9.5" /> : <path d="M3 11l4-4 2.5 2.5L13 6M13 9.5V6H9.5" />}
  </Svg>
);

export const IconLoop = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4.5 6.5A4 4 0 0 1 12 7M11.5 9.5A4 4 0 0 1 4 9M12 4.5V7H9.5M4 11.5V9h2.5" />
  </Svg>
);

/** Plain arrow pointing right (or down with `down`). */
export const IconArrow = ({ down = false, className }: P & { down?: boolean }) => (
  <Svg className={className}>{down ? <path d="M8 3v10M4 9l4 4 4-4" /> : <path d="M3 8h10M9 4l4 4-4 4" />}</Svg>
);
