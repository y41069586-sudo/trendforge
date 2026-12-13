import { ActionPill } from "@/components/ui/ActionPill";
import { AreaChart } from "@/components/ui/AreaChart";
import { DemoBadge } from "@/components/ui/Badge";
import { LogoMark } from "@/components/ui/Logo";
import { StatTile } from "@/components/ui/StatTile";
import { userGames } from "@/lib/mock/games";
import { GameIcon } from "@/components/ui/GameIcon";
import { latest, trendRisers } from "@/lib/data/trends";
import { displayName, genreLabel } from "@/lib/roblox/format";
import { cn, formatDate, formatNumber, formatPercent } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";
import { TiltOnScroll } from "./TiltOnScroll";

const NAV = [
  { l: "Trends", d: "M2 11 6 7l3 3 5-6" },
  { l: "Generieren", d: "M8 1.5c.6 3.3 1.6 4.3 5 5-3.4.7-4.4 1.7-5 5-.6-3.3-1.6-4.3-5-5 3.4-.7 4.4-1.7 5-5Z" },
  { l: "Meine Spiele", d: "M2.5 5.5h11v6h-11zM5 8.5h2M6 7.5v2M10.5 8.5h.01" },
  { l: "Abo", d: "M2 4.5h12v8H2zM2 7h12" },
];

export function DashboardPreview() {
  const game = userGames[0];
  const values = game.snapshots.map((s) => s.playing);
  const labels = game.snapshots.map((s) => formatDate(s.taken_at));
  const last = values[values.length - 1];
  const weekAgo = values[values.length - 8];
  const visits = game.snapshots.map((s) => s.visits);
  const totalCcu = userGames.filter((g) => g.status === "live").map((g) => g.snapshots.map((s) => s.playing));
  const sumSeries = totalCcu[0].map((_, i) => totalCcu.reduce((a, s) => a + s[i], 0));

  return (
    <section id="dashboard" className="relative overflow-hidden py-24 sm:py-32">
      <div aria-hidden className="pointer-events-none absolute top-1/3 left-1/2 h-[36rem] w-[60rem] -translate-x-1/2 rounded-full bg-accent/[0.07] blur-[140px]" />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Dashboard"
          title="Jede Woche weißt du, was zu tun ist"
          sub="Spielerzahlen, Trends und eine klare Empfehlung pro Spiel. Kein Bauchgefühl mehr, ob sich ein Update lohnt."
        />

        <TiltOnScroll>
          <div className="overflow-hidden rounded-[12px] border border-line-strong bg-[#08090b] shadow-[0_60px_160px_-40px_rgb(0_0_0/0.95),0_0_0_1px_rgb(255_255_255/0.02)_inset]">
            {/* Window chrome */}
            <div className="flex h-11 items-center gap-3 border-b border-line bg-white/[0.02] px-4">
              <span className="flex gap-1.5" aria-hidden>
                <span className="size-2.5 rounded-[1.5px] bg-white/10" />
                <span className="size-2.5 rounded-[1.5px] bg-white/10" />
                <span className="size-2.5 rounded-[1.5px] bg-white/10" />
              </span>
              <span className="text-[12.5px] text-muted">
                trendforge <span className="text-subtle">/</span> <span className="text-fg/90">Meine Spiele</span>
              </span>
              <DemoBadge className="ml-auto" />
            </div>

            <div className="grid md:grid-cols-[196px_minmax(0,1fr)]">
              <aside className="hidden flex-col gap-1 border-r border-line p-3 md:flex">
                <div className="mb-3 flex items-center gap-2 px-2 py-1.5">
                  <LogoMark className="size-5" />
                  <span className="text-[13px] font-medium text-fg">trendforge</span>
                </div>
                {NAV.map((n) => (
                  <span
                    key={n.l}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px]",
                      n.l === "Meine Spiele" ? "bg-white/[0.06] text-fg" : "text-muted",
                    )}
                  >
                    <svg viewBox="0 0 16 16" className={cn("size-3.5", n.l === "Meine Spiele" && "text-accent")} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d={n.d} />
                    </svg>
                    {n.l}
                  </span>
                ))}
              </aside>

              <div className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <StatTile id="dp-ccu" label="CCU jetzt · alle Spiele" value={sumSeries[sumSeries.length - 1]} delta={sumSeries[sumSeries.length - 1] / sumSeries[sumSeries.length - 8] - 1} deltaLabel="vs. 7 Tage" trend={sumSeries} surface="#0c0e10" />
                  <StatTile id="dp-visits" label="Besuche · Weltraum-Station" value={visits[visits.length - 1]} trend={visits} surface="#0c0e10" />
                  <StatTile id="dp-live" label="Aktive Spiele" value={userGames.filter((g) => g.status === "live").length} />
                  <StatTile id="dp-risers" label="Roblox-Aufsteiger (echt)" value={trendRisers.length} hint="Up-and-Coming, live" />
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
                  <div className="rounded-lg border border-line bg-white/[0.02] p-4 sm:p-5">
                    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <p className="text-[13.5px] font-medium text-fg">{game.generation.theme}</p>
                        <p className="text-[11.5px] text-muted">CCU · letzte 14 Tage</p>
                      </div>
                      <p className="text-right">
                        <span className="block text-xl font-semibold tracking-tight text-fg">{formatNumber(last)}</span>
                        <span className="text-[11.5px] text-accent tabular-nums">{formatPercent(last / weekAgo - 1)} in 7 Tagen</span>
                      </p>
                    </div>
                    <AreaChart values={values} labels={labels} height={170} title={`CCU ${game.generation.theme}, letzte 14 Tage`} />
                  </div>

                  <div className="flex flex-col gap-3 rounded-lg border border-line bg-white/[0.02] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13.5px] font-medium text-fg">Empfehlung dieser Woche</p>
                      <ActionPill action="update" size="sm" />
                    </div>
                    <p className="text-[12.5px] leading-relaxed text-muted">{game.recommendation?.reasoning}</p>
                    <ul className="mt-auto flex flex-col gap-2 border-t border-line pt-3 text-[12.5px] text-fg/85">
                      {game.recommendation?.suggested_changes.slice(0, 2).map((c) => (
                        <li key={c} className="flex gap-2.5">
                          <span className="mt-[6px] size-1 shrink-0 rounded-[1.5px] bg-accent" />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {trendRisers.slice(0, 3).map((r) => (
                    <div key={r.game.universe_id} className="flex items-center gap-3 rounded-lg border border-line bg-white/[0.02] px-3.5 py-3">
                      <GameIcon src={r.game.icon_url} name={r.game.name} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] text-fg" title={r.game.name}>
                          <span className="font-semibold text-accent tabular-nums">#{r.rank_now}</span> {displayName(r.game.name)}
                        </p>
                        <p className="truncate text-[11.5px] text-muted">{r.mechanic?.mechanic_tag ?? genreLabel(r.game.genre)}</p>
                      </div>
                      <span className="text-right">
                        <span className="block text-[12.5px] font-medium text-fg tabular-nums">{formatNumber(latest(r).playing)}</span>
                        <span className="block text-[10.5px] text-subtle">spielen</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </TiltOnScroll>
      </div>
    </section>
  );
}
