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

export const IconHome = ({ className }: P) => (
  <Svg className={className}>
    <path d="M2.5 7.5 8 3l5.5 4.5V13a.5.5 0 0 1-.5.5H9.5V10h-3v3.5H3a.5.5 0 0 1-.5-.5Z" />
  </Svg>
);
export const IconPlay = ({ className }: P) => (
  <Svg className={className}>
    <path d="M5 3.5v9l7.5-4.5Z" fill="currentColor" />
  </Svg>
);
export const IconChart = ({ className }: P) => (
  <Svg className={className}>
    <path d="M3 13V8M6.5 13V4M10 13V6.5M13.5 13V2.5" />
  </Svg>
);
export const IconTag = ({ className }: P) => (
  <Svg className={className}>
    <path d="M2.5 8.2V3a.5.5 0 0 1 .5-.5h5.2l5.3 5.3a.7.7 0 0 1 0 1l-4.7 4.7a.7.7 0 0 1-1 0Z" />
    <circle cx="5.5" cy="5.5" r="1" />
  </Svg>
);
export const IconHelp = ({ className }: P) => (
  <Svg className={className}>
    <circle cx="8" cy="8" r="5.5" />
    <path d="M6.4 6.3a1.7 1.7 0 0 1 3.2.7c0 1.2-1.6 1.4-1.6 2.5M8 11.3v.2" />
  </Svg>
);
export const IconFlame = ({ className }: P) => (
  <Svg className={className}>
    <path d="M8 14a4 4 0 0 0 4-4c0-2.8-2.5-4-2.5-7C7 4.5 6.5 6.5 6.5 7.5 5.5 7 5.2 6 5.3 5.2 4.6 6 4 7.4 4 10a4 4 0 0 0 4 4Z" />
  </Svg>
);
export const IconUsers = ({ className }: P) => (
  <Svg className={className}>
    <circle cx="6" cy="5.5" r="2.2" />
    <path d="M2 13c.4-2.2 2-3.4 4-3.4s3.6 1.2 4 3.4M10.5 3.6a2.2 2.2 0 0 1 0 4M11.8 9.8c1.2.4 2 1.6 2.2 3.2" />
  </Svg>
);
export const IconThumb = ({ className }: P) => (
  <Svg className={className}>
    <path d="M5 7v6.5H3a.5.5 0 0 1-.5-.5V7.5A.5.5 0 0 1 3 7Zm0 0 2.5-4.5c1 0 1.7.8 1.5 1.8L8.6 6.5h3.6a1.2 1.2 0 0 1 1.2 1.4l-.8 4.5a1.3 1.3 0 0 1-1.3 1.1H5" />
  </Svg>
);
export const IconSparkle = ({ className }: P) => (
  <Svg className={className}>
    <path d="M8 2.5v3M8 10.5v3M2.5 8h3M10.5 8h3M4.2 4.2l1.6 1.6M10.2 10.2l1.6 1.6M11.8 4.2l-1.6 1.6M5.8 10.2l-1.6 1.6" />
  </Svg>
);

export const IconClose = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" />
  </Svg>
);
export const IconGamepad = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4.5 4.5h7a3 3 0 0 1 3 3v1.8a2.4 2.4 0 0 1-4.3 1.5L9.6 10H6.4l-.6.8A2.4 2.4 0 0 1 1.5 9.3V7.5a3 3 0 0 1 3-3ZM5 6.5v2M4 7.5h2M10.5 7h.01M11.8 8.3h.01" />
  </Svg>
);
export const IconCard = ({ className }: P) => (
  <Svg className={className}>
    <path d="M2 6h12M3.5 3.5h9A1.5 1.5 0 0 1 14 5v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11V5a1.5 1.5 0 0 1 1.5-1.5ZM4.5 9.5h2.5" />
  </Svg>
);
export const IconPlug = ({ className }: P) => (
  <Svg className={className}>
    <path d="M6 2v3M10 2v3M4.5 5h7v2.5a3.5 3.5 0 0 1-7 0ZM8 11v3" />
  </Svg>
);
export const IconPencil = ({ className }: P) => (
  <Svg className={className}>
    <path d="M10.5 2.8 13.2 5.5 5.7 13H3v-2.7ZM9 4.3l2.7 2.7" />
  </Svg>
);
export const IconClock = ({ className }: P) => (
  <Svg className={className}>
    <circle cx="8" cy="8" r="5.5" />
    <path d="M8 5v3.2l2 1.3" />
  </Svg>
);


export const IconChevronDown = ({ className }: P) => (
  <Svg className={className}><path d="m4.5 6.2 3.5 3.6 3.5-3.6" /></Svg>
);

export const IconLogOut = ({ className }: P) => (
  <Svg className={className}><path d="M7 3H3.5v10H7M7 8h6m-2.5-2.5L13 8l-2.5 2.5" /></Svg>
);
