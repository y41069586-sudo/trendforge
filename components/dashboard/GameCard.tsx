import { AreaChart } from "@/components/ui/AreaChart";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { GlowCard } from "@/components/ui/GlowCard";
import type { RecommendationAction, UserGameOverview, UserGameStatus } from "@/lib/types";
import { cn, formatDate, formatNumber, formatPercent } from "@/lib/utils";

const STATUS: Record<UserGameStatus, { label: string; tone: "accent" | "warn" | "neutral" }> = {
  live: { label: "Live", tone: "accent" },
  paused: { label: "Pausiert", tone: "warn" },
  draft: { label: "Entwurf", tone: "neutral" },
};

const ACTION: Record<RecommendationAction, { label: string; text: string; tone: "accent" | "info" | "danger"; box: string }> = {
  update: { label: "update", text: "Updaten", tone: "accent", box: "border-accent/20 bg-accent/[0.05]" },
  keep: { label: "keep", text: "Behalten", tone: "info", box: "border-info/20 bg-info/[0.05]" },
  kill: { label: "kill", text: "Einstellen", tone: "danger", box: "border-danger/20 bg-danger/[0.05]" },
};

export function GameCard({ item }: { item: UserGameOverview }) {
  const values = item.snapshots.map((s) => s.playing);
  const first = values[0];
  const last = values[values.length - 1];
  const change = first ? last / first - 1 : 0;
  const rec = item.recommendation;
  const action = rec ? ACTION[rec.action] : null;
  const status = STATUS[item.status];
  const chartTone = change < -0.2 ? "danger" : "accent";

  return (
    <GlowCard as="article" className="flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-0 sm:p-6 sm:pb-0">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-fg">{item.generation.theme}</h2>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
          <p className="mt-1 text-xs text-muted">
            {item.mechanic_tag} · veröffentlicht {item.game.published_at ? formatDate(item.game.published_at) : "–"} · Place {item.game.place_id}
          </p>
        </div>
        <div className="flex gap-6 text-right">
          <div>
            <p className="text-xs text-subtle">CCU</p>
            <p className="font-mono text-xl font-semibold text-fg tabular-nums">{formatNumber(last)}</p>
          </div>
          <div>
            <p className="text-xs text-subtle">14 Tage</p>
            <p className={cn("font-mono text-xl font-semibold tabular-nums", change >= 0 ? "text-accent" : "text-danger")}>{formatPercent(change)}</p>
          </div>
        </div>
      </div>

      <div className="px-2 pt-6 sm:px-3">
        <AreaChart values={values} labels={item.snapshots.map((s) => formatDate(s.taken_at))} height={140} tone={chartTone} />
      </div>

      {rec && action && (
        <div className={cn("m-5 mt-4 flex flex-col gap-3 rounded-xl border p-4 sm:m-6 sm:mt-4", action.box)}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-fg">Empfehlung · Woche ab {formatDate(rec.week_start)}</p>
            <Badge tone={action.tone}>
              {action.label} · {action.text}
            </Badge>
          </div>
          <p className="text-[13.5px] leading-relaxed text-muted">{rec.reasoning}</p>
          <ul className="flex flex-col gap-1.5 text-[13.5px] text-fg/85">
            {rec.suggested_changes.map((c) => (
              <li key={c} className="flex gap-2">
                <span className={cn(rec.action === "kill" ? "text-danger" : "text-accent")}>→</span>
                {c}
              </li>
            ))}
          </ul>
          {rec.action === "update" && (
            <div className="pt-1">
              <ButtonLink href={`/dashboard/generate?theme=${encodeURIComponent(item.generation.theme)}`} size="sm">
                Update generieren
              </ButtonLink>
            </div>
          )}
        </div>
      )}
    </GlowCard>
  );
}
