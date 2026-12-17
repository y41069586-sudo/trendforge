/** Page title in the display face; one phrase can be wrapped in `.text-accent`. */
export function PageHeader({ title, sub, actions, badge }: { title: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode; badge?: React.ReactNode }) {
  return (
    <div className="mb-9 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {badge && <div className="mb-3">{badge}</div>}
        <h1 className="text-display text-[2rem] leading-[1.08] font-extrabold text-fg sm:text-[2.6rem]">{title}</h1>
        {sub && <p className="mt-3 max-w-[38rem] text-[15.5px] leading-relaxed text-fg-2">{sub}</p>}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  );
}
