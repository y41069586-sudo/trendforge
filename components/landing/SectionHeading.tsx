import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  sub,
  className,
  align = "center",
}: {
  eyebrow: string;
  title: React.ReactNode;
  sub?: React.ReactNode;
  className?: string;
  align?: "center" | "left";
}) {
  return (
    <Reveal className={cn("mb-14 flex flex-col gap-4", align === "center" ? "items-center text-center" : "items-start", className)}>
      <span className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-accent">
        <span className="h-px w-6 bg-accent/60" />
        {eyebrow}
      </span>
      <h2 className="text-gradient max-w-3xl text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-balance sm:text-5xl">{title}</h2>
      {sub && <p className="max-w-2xl text-base leading-relaxed text-muted text-pretty sm:text-lg">{sub}</p>}
    </Reveal>
  );
}
