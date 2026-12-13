import { cn } from "@/lib/utils";

/** App-style window: title bar with dots, optional right-hand meta, body. */
export function Panel({
  title,
  meta,
  className,
  bodyClassName,
  children,
}: {
  title: React.ReactNode;
  meta?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[10px] border border-line-strong bg-[#0a0c0f] shadow-[0_30px_80px_-30px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.04)]",
        className,
      )}
    >
      <div className="flex h-10 items-center gap-3 border-b border-line bg-white/[0.02] px-4">
        <span className="flex gap-1.5" aria-hidden>
          <span className="size-2 rounded-[1.5px] bg-white/10" />
          <span className="size-2 rounded-[1.5px] bg-white/10" />
          <span className="size-2 rounded-[1.5px] bg-white/10" />
        </span>
        <span className="truncate text-[12px] text-muted">{title}</span>
        {meta && <span className="ml-auto flex items-center gap-2">{meta}</span>}
      </div>
      <div className={bodyClassName}>{children}</div>
    </div>
  );
}
