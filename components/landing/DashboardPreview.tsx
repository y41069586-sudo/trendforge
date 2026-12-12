import { AreaChart } from "@/components/ui/AreaChart";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { DemoBadge } from "@/components/ui/Badge";
import { LogoMark } from "@/components/ui/Logo";
import { Reveal } from "@/components/ui/Reveal";
import { Sparkline } from "@/components/ui/Sparkline";
import { userGames } from "@/lib/mock/games";
import { trendRisers } from "@/lib/mock/trends";
import { formatPercent } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";

export function DashboardPreview() {
  const game = userGames[0];
  const values = game.snapshots.map((s) => s.playing);
  const last = values[values.length - 1];
  const totalVisits = game.snapshots[game.snapshots.length - 1].visits;

  return (
    <section id="dashboard" className="relative overflow-hidden py-28 sm:py-36">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/3 h-[30rem] w-[50rem] -translate-x-1/2 rounded-full bg-accent/[0.07] blur-[120px]" />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Dashboard"
          title="Jede Woche weißt du, was zu tun ist"
          sub="Spielerzahlen, Trends und eine klare Empfehlung pro Spiel. Kein Bauchgefühl mehr, ob sich ein Update lohnt."
        />

        <Reveal y={32}>
          <div className="glass overflow-hidden rounded-[22px] shadow-[0_40px_120px_-40px_rgb(0_0_0/0.8)]">
            {/* Window chrome */}
            <div className="flex items-center gap-2 border-b border-line px-4 py-3">
              <LogoMark className="size-5" />
              <span className="text-[13px] text-muted">trendforge / Meine Spiele</span>
              <DemoBadge className="ml-auto" />
            </div>

            <div className="grid md:grid-cols-[200px_1fr]">
              <aside className="hidden flex-col gap-1 border-r border-line p-3 text-sm md:flex">
                {["Trends", "Generieren", "Meine Spiele", "Abo"].map((l) => (
                  <span key={l} className={l === "Meine Spiele" ? "rounded-lg bg-white/[0.06] px-3 py-2 text-fg" : "px-3 py-2 text-muted"}>
                    {l}
                  </span>
                ))}
              </aside>

              <div className="flex flex-col gap-5 p-5 sm:p-7">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {[
                    { k: "CCU jetzt", v: last },
                    { k: "Besuche gesamt", v: totalVisits },
                    { k: "Aktive Spiele", v: userGames.filter((g) => g.status === "live").length },
                    { k: "Trends beobachtet", v: trendRisers.length * 31 },
                  ].map((kpi) => (
                    <div key={kpi.k} className="rounded-xl border border-line bg-black/25 p-4">
                      <p className="text-xs text-muted">{kpi.k}</p>
                      <AnimatedNumber to={kpi.v} className="mt-1 block font-mono text-2xl font-semibold tracking-tight text-fg tabular-nums" />
                    </div>
                  ))}
                </div>

                <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
                  <div className="rounded-xl border border-line bg-black/25 p-4 sm:p-5">
                    <div className="mb-4 flex items-baseline justify-between">
                      <p className="text-sm font-medium text-fg">{game.generation.theme} · CCU 14 Tage</p>
                      <p className="font-mono text-xs text-accent">{formatPercent(values[values.length - 1] / values[0] - 1)}</p>
                    </div>
                    <AreaChart values={values} height={170} />
                  </div>

                  <div className="flex flex-col gap-3 rounded-xl border border-line bg-black/25 p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-fg">Empfehlung dieser Woche</p>
                      <span className="rounded-full border border-accent/25 bg-accent/10 px-2 py-0.5 text-xs text-accent">update</span>
                    </div>
                    <p className="text-[13px] leading-relaxed text-muted">{game.recommendation?.reasoning}</p>
                    <ul className="mt-auto flex flex-col gap-1.5 text-[13px] text-fg/85">
                      {game.recommendation?.suggested_changes.slice(0, 2).map((c) => (
                        <li key={c} className="flex gap-2">
                          <span className="text-accent">+</span>
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {trendRisers.slice(0, 3).map((r) => (
                    <div key={r.game.universe_id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-black/25 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] text-fg">{r.mechanic?.mechanic_tag}</p>
                        <p className="font-mono text-xs text-accent">{formatPercent(r.growth_72h)}</p>
                      </div>
                      <Sparkline id={`dp-${r.game.universe_id}`} values={r.snapshots.map((s) => s.playing)} width={72} height={28} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
