import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/utils";

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-[12px] font-medium uppercase tracking-[0.18em] text-muted", className)}>
      <span className="relative flex size-1.5">
        <span className="absolute inset-0 rounded-[1.5px] bg-accent shadow-[0_0_10px_2px_rgb(166_255_77/0.6)]" />
      </span>
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  sub,
  className,
  align = "center",
  aside,
}: {
  eyebrow: string;
  title: React.ReactNode;
  sub?: React.ReactNode;
  className?: string;
  align?: "center" | "left";
  /** Right-hand content for left-aligned headings (e.g. a link or badge). */
  aside?: React.ReactNode;
}) {
  if (align === "left") {
    return (
      <Reveal className={cn("mb-14 flex flex-col gap-6 md:flex-row md:items-end md:justify-between", className)}>
        <div className="flex max-w-2xl flex-col gap-5">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h2 className="text-gradient text-4xl font-semibold leading-[1.02] tracking-[-0.045em] text-balance sm:text-[3.25rem]">{title}</h2>
          {sub && <p className="max-w-xl text-base leading-relaxed text-muted text-pretty sm:text-[17px]">{sub}</p>}
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </Reveal>
    );
  }
  return (
    <Reveal className={cn("mb-16 flex flex-col items-center gap-5 text-center", className)}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="text-gradient max-w-3xl text-4xl font-semibold leading-[1.02] tracking-[-0.045em] text-balance sm:text-[3.25rem]">{title}</h2>
      {sub && <p className="max-w-2xl text-base leading-relaxed text-muted text-pretty sm:text-[17px]">{sub}</p>}
    </Reveal>
  );
}
