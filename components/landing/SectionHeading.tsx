import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/utils";

/**
 * Section intro: left-aligned display heading plus one sentence. No lime words
 * in headings (only the hero has one).
 */
export function SectionHeading({
  title,
  sub,
  className,
  align = "left",
  aside,
}: {
  title: React.ReactNode;
  sub?: React.ReactNode;
  className?: string;
  align?: "center" | "left";
  /** Right-hand content for left-aligned headings (e.g. a link). */
  aside?: React.ReactNode;
}) {
  if (align === "left") {
    return (
      <Reveal className={cn("mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between", className)}>
        <div className="flex max-w-2xl flex-col gap-4">
          <h2 className="text-display text-[2.2rem] font-extrabold leading-[1.06] text-fg text-balance sm:text-[3.1rem]">{title}</h2>
          {sub && <p className="max-w-xl text-[16px] leading-relaxed text-muted text-pretty sm:text-[17px]">{sub}</p>}
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </Reveal>
    );
  }
  return (
    <Reveal className={cn("mb-14 flex flex-col items-center gap-4 text-center", className)}>
      <h2 className="text-display max-w-3xl text-[2.2rem] font-extrabold leading-[1.06] text-fg text-balance sm:text-[3.1rem]">{title}</h2>
      {sub && <p className="max-w-2xl text-[16px] leading-relaxed text-muted text-pretty sm:text-[17px]">{sub}</p>}
    </Reveal>
  );
}
