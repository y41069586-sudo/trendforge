import { DemoBadge } from "@/components/ui/Badge";

export function PageHeader({ title, sub, actions, badge }: { title: string; sub?: string; actions?: React.ReactNode; badge?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-[-0.04em] text-fg">{title}</h1>
          {badge ?? <DemoBadge />}
        </div>
        {sub && <p className="mt-2 max-w-2xl text-[15px] text-muted">{sub}</p>}
      </div>
      {actions}
    </div>
  );
}
