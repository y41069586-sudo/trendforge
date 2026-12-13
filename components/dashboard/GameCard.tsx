import { ActionPill } from "@/components/ui/ActionPill";
import { AreaChart } from "@/components/ui/AreaChart";
import { ButtonLink } from "@/components/ui/Button";
import type { UserGameOverview, UserGameStatus } from "@/lib/types";
import { cn, formatDate, formatNumber, formatPercent } from "@/lib/utils";

const STATUS: Record<UserGameStatus, { label: string; dot: string; text: string }> = {
  live: { label: "Live", dot: "bg-accent", text: "text-accent" },
  paused: { label: "Pausiert", dot: "bg-warn", text: "text-warn" },
  draft: { label: "Entwurf", dot: "bg-subtle", text: "text-muted" },
};

function Metric({ label, value, tone }: { label: string; value: string; tone?: "up" | "down" }) {
  return (
    <div className="min-w-0">
      <p className="text-[11.5px] text-subtle">{label}</p>
      <p className={cn("mt-0.5 truncate text-lg font-semibold tracking-[-0.02em]", tone === "up" ? "text-accent" : tone === "down" ? "text-danger" : "text-fg")}>{value}</p>
    </div>
  );
}

export function GameCard({ item }: { item: UserGameOverview }) {
  const values = item.snapshots.map((s) => s.playing);
  const last = values[values.length - 1];
  const weekAgo = values[Math.max(0, values.length - 8)];
  const change7 = weekAgo ? last / weekAgo - 1 : 0;
  const visits = item.snapshots[item.snapshots.length - 1].visits;
  const rec = item.recommendation;
  const status = STATUS[item.status];
  const chartTone = rec?.action === "kill" ? "danger" : rec?.action === "keep" ? "info" : "accent";

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[10px] border border-line bg-white/[0.015] transition-colors hover:border-line-strong">
      <div className="flex items-start justify-between gap-4 p-5 sm:p-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h2 className="truncate text-lg font-semibold tracking-[-0.025em] text-fg">{item.generation.theme}</h2>
            <span className={cn("inline-flex items-center gap-1.5 text-[12px] font-medium", status.text)}>
              <span className={cn("size-1.5 rounded-[1.5px]", status.dot)} />
              {status.label}
            </span>
          </div>
          <p className="mt-1 truncate text-[12px] text-muted">
            {item.mechanic_tag} · seit {item.game.published_at ? formatDate(item.game.published_at) : "–"} · Place {item.game.place_id}
          </p>
        </div>
        {rec && <ActionPill action={rec.action} />}
      </div>

      <div className="grid grid-cols-3 gap-4 border-y border-line bg-white/[0.015] px-5 py-4 sm:px-6">
        <Metric label="CCU jetzt" value={formatNumber(last)} />
        <Metric label="7 Tage" value={formatPercent(change7)} tone={change7 >= 0 ? "up" : "down"} />
        <Metric label="Besuche gesamt" value={formatNumber(visits)} />
      </div>

      <div className="px-4 pt-5 pb-2 sm:px-5">
        <AreaChart
          values={values}
          labels={item.snapshots.map((s) => formatDate(s.taken_at))}
          height={150}
          tone={chartTone}
          title={`CCU ${item.generation.theme}, letzte 14 Tage`}
        />
      </div>

      {rec && (
        <div className="mt-auto flex flex-col gap-3 border-t border-line p-5 sm:p-6">
          <p className="text-[12px] font-medium tracking-[0.04em] text-subtle uppercase">Empfehlung · Woche ab {formatDate(rec.week_start)}</p>
          <p className="text-[13.5px] leading-relaxed text-fg/80">{rec.reasoning}</p>
          <ul className="flex flex-col gap-1.5 text-[13.5px] text-fg/90">
            {rec.suggested_changes.map((c) => (
              <li key={c} className="flex gap-2.5">
                <span className={cn("mt-[7px] size-1 shrink-0 rounded-[1.5px]", rec.action === "kill" ? "bg-danger" : rec.action === "keep" ? "bg-info" : "bg-accent")} />
                {c}
              </li>
            ))}
          </ul>
          {rec.action === "update" && (
            <div className="pt-1">
              <ButtonLink href={`/dashboard/generate?theme=${encodeURIComponent(item.generation.theme)}`} size="sm">
                Update generieren <span aria-hidden>→</span>
              </ButtonLink>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
