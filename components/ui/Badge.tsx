import { cn, formatStand } from "@/lib/utils";

type Tone = "neutral" | "accent" | "info" | "danger" | "warn";

const tones: Record<Tone, string> = {
  neutral: "border-line-strong bg-white/[0.04] text-muted",
  accent: "border-accent/25 bg-accent/10 text-accent",
  info: "border-info/25 bg-info/10 text-info",
  danger: "border-danger/25 bg-danger/10 text-danger",
  warn: "border-warn/25 bg-warn/10 text-warn",
};

export function Badge({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-0.5 text-[11.5px] font-medium tracking-[-0.005em]", tones[tone], className)}>
      {children}
    </span>
  );
}

/** Marks numbers/content that come from mock data. */
export function DemoBadge({ className, label = "Demodaten" }: { className?: string; label?: string }) {
  return (
    <Badge tone="warn" className={className}>
      <span className="size-1.5 rounded-[1.5px] bg-warn" />
      {label}
    </Badge>
  );
}

/** Marks content that comes from the real Roblox snapshot. */
export function LiveDataBadge({ takenAt, className, compact = false }: { takenAt: string; className?: string; compact?: boolean }) {
  return (
    <Badge tone="accent" className={className}>
      <span className="relative flex size-1.5">
        <span className="absolute inset-0 animate-ping rounded-[1.5px] bg-accent opacity-60 motion-reduce:animate-none" />
        <span className="relative size-1.5 rounded-[1.5px] bg-accent" />
      </span>
      {compact ? "Echte Roblox-Daten" : <>Echte Roblox-Daten · Stand {formatStand(takenAt)}</>}
    </Badge>
  );
}
