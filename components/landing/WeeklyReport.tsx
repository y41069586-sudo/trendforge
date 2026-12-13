"use client";

import { AnimatePresence, m } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { AreaChart } from "@/components/ui/AreaChart";
import { IconTrend } from "@/components/ui/icons";
import { Sparkline } from "@/components/ui/Sparkline";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import type { RecommendationAction } from "@/lib/types";
import { cn, formatNumber, formatPercent } from "@/lib/utils";

export interface ReportGame {
  id: string;
  theme: string;
  tag: string;
  /** Daily CCU, oldest first (14 values). */
  values: number[];
  /** Cumulative visits per day, same length. */
  visits: number[];
  labels: string[];
  days_live: number;
  action: RecommendationAction;
  reasoning: string;
  changes: string[];
  /** Turning point the reasoning refers to. */
  pin: { index: number; label: string };
  /** Kill only: what the game taught. */
  learned?: string;
}

const ORDER: RecommendationAction[] = ["kill", "keep", "update"];
export const VERDICT_LABEL: Record<RecommendationAction, string> = { update: "Updaten", keep: "Behalten", kill: "Einstellen" };
const VERB: Record<RecommendationAction, string> = { update: "updaten", keep: "behalten", kill: "einstellen" };
/** Kill is neutral, not alarm red: a freed slot is a good outcome. */
const TONE: Record<RecommendationAction, "accent" | "info" | "muted"> = { update: "accent", keep: "info", kill: "muted" };
const TEXT: Record<RecommendationAction, string> = { update: "text-accent", keep: "text-info", kill: "text-[#b9bec7]" };
const BLOCK: Record<RecommendationAction, string> = { update: "bg-accent", keep: "bg-info", kill: "bg-[#b9bec7]" };
const CTA: Record<RecommendationAction, { label: string; href: string }> = {
  update: { label: "Update generieren", href: "/dashboard/games" },
  keep: { label: "Im Dashboard ansehen", href: "/dashboard/games" },
  kill: { label: "Neuen Trend auswählen", href: "/dashboard/trends" },
};
const EASE = [0.22, 1, 0.36, 1] as const;

function weekStats(g: ReportGame) {
  const n = g.values.length;
  const last = g.values[n - 1];
  const prev = g.values[Math.max(0, n - 8)];
  const wk = g.visits[n - 1] - g.visits[Math.max(0, n - 8)];
  // The earlier window has one day less (the first snapshot has no "day before").
  const wkPrev = ((g.visits[Math.max(0, n - 8)] - g.visits[0]) * 7) / Math.max(1, n - 8);
  let peak = 0;
  g.values.forEach((v, i) => {
    if (v > g.values[peak]) peak = i;
  });
  return { last, ccuDelta: prev ? last / prev - 1 : 0, visits: Math.round(wk), visitsDelta: wkPrev ? wk / wkPrev - 1 : 0, peak };
}

/**
 * Verdict scale, the section's one signature: three flat blocks with studs,
 * the chosen one lifted and coloured. The word is always written out.
 */
function VerdictScale({ action }: { action: RecommendationAction }) {
  return (
    <div className="grid grid-cols-3 gap-1.5 pt-1.5" role="img" aria-label={`Urteil: ${VERDICT_LABEL[action]}`}>
      {ORDER.map((a) => {
        const on = a === action;
        return (
          <span key={a} aria-hidden className={cn("relative transition-transform duration-300 ease-out", on && "-translate-y-1")}>
            <span className="absolute -top-[5px] left-[22%] flex w-[56%] justify-between">
              {[0, 1].map((i) => (
                <span key={i} className={cn("h-[5px] w-[30%] rounded-t-[2px]", on ? BLOCK[a] : "bg-[#1c2025]")} />
              ))}
            </span>
            <span
              className={cn(
                "grid h-10 place-items-center rounded-full text-[13px] font-semibold",
                on ? cn(BLOCK[a], "text-[#0a0c0f] shadow-[inset_0_-3px_0_rgb(0_0_0/0.22)]") : "bg-[#1c2025] text-muted shadow-[inset_0_-3px_0_rgb(0_0_0/0.3)]",
              )}
            >
              {VERDICT_LABEL[a]}
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** The Monday report as the email it is: a subject that states the verdicts, then the evidence. */
export function WeeklyReport({ games, week, kw }: { games: ReportGame[]; week: string; kw: number }) {
  const reduce = usePrefersReducedMotion();
  const [id, setId] = useState(games[0]?.id);
  const g = games.find((x) => x.id === id) ?? games[0];
  if (!g) return null;
  const s = weekStats(g);
  const subject = games.map((x) => `${x.theme} ${VERB[x.action]}`).join(", ");

  return (
    <div>
      <div className="card-game overflow-hidden !rounded-[24px] shadow-[inset_0_1px_0_rgb(255_255_255/0.07),0_0_0_1px_rgb(166_255_77/0.06),0_40px_120px_-40px_rgb(166_255_77/0.18)]">
        {/* Mail header */}
        <header className="px-5 pt-5 pb-6 sm:px-8 sm:pt-7">
          <p className="text-[13px] text-muted">
            <span className="font-medium text-fg-2">Trendforge</span> an dich, Montag, {week}, 09:00 Uhr
          </p>
          <h3 className="text-display mt-2 max-w-3xl text-[22px] leading-snug font-bold text-fg text-balance sm:text-[26px]">
            KW {kw}: {subject}.
          </h3>
        </header>

        {/* Games as rows, not cards */}
        <div role="tablist" aria-label="Spiele im Report" className="border-y border-line">
          {games.map((x) => {
            const active = x.id === g.id;
            const xs = weekStats(x);
            return (
              <button
                key={x.id}
                type="button"
                role="tab"
                id={`tab-${x.id}`}
                aria-selected={active}
                aria-controls="report-panel"
                onClick={() => setId(x.id)}
                className={cn(
                  "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 border-b border-line px-5 py-3.5 text-left transition-colors duration-200 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_100px_84px_150px] sm:px-8",
                  active ? "bg-white/[0.035]" : "hover:bg-white/[0.02]",
                )}
              >
                <span className={cn("truncate text-[15px] font-medium", active ? "text-fg" : "text-fg-2")}>{x.theme}</span>
                <span className={cn("text-[14px] font-medium", TEXT[x.action])}>{VERDICT_LABEL[x.action]}</span>
                <Sparkline id={`wr-${x.id}`} values={x.values} width={84} height={18} tone={TONE[x.action]} surface={active ? "#191c20" : "#121417"} className="hidden sm:block" />
                <span className="col-span-2 text-[13px] text-muted tabular-nums sm:col-span-1 sm:text-right">
                  <span className="text-fg-2">{formatNumber(xs.last)}</span> spielen, {formatPercent(xs.ccuDelta)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected game */}
        <div id="report-panel" role="tabpanel" aria-labelledby={`tab-${g.id}`}>
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={g.id}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0 }}
              transition={{ duration: 0.22, ease: EASE }}
              className="grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]"
            >
              {/* Evidence */}
              <div className="min-w-0 px-5 py-6 sm:px-8 sm:py-7">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="text-display text-[18px] font-bold text-fg">
                    {g.theme} <span className="font-normal text-muted">{g.tag}</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-[13px] text-muted tabular-nums">
                    <IconTrend down={s.ccuDelta < 0} className={cn("size-3.5", s.ccuDelta >= 0 ? "text-accent" : "text-muted")} />
                    {formatPercent(s.ccuDelta)} CCU zur Vorwoche
                  </p>
                </div>
                <div className="mt-4">
                  <AreaChart values={g.values} labels={g.labels} height={180} tone={TONE[g.action]} pin={g.pin} title={`CCU ${g.theme}, letzte 14 Tage`} />
                </div>
                <p className="mt-4 max-w-[62ch] text-[13px] leading-relaxed text-muted tabular-nums">
                  Diese Woche {formatNumber(s.visits)} Besuche ({formatPercent(s.visitsDelta)} zur Vorwoche). Höchster Stand {formatNumber(g.values[s.peak])} am{" "}
                  {g.labels[s.peak]}, live seit {g.days_live} Tagen.
                </p>
              </div>

              {/* Verdict */}
              <div className="flex min-w-0 flex-col border-t border-line px-5 py-6 sm:px-8 sm:py-7 lg:border-t-0 lg:border-l">
                <VerdictScale action={g.action} />
                <p className="mt-6 text-[15px] leading-relaxed text-fg-2">{g.reasoning}</p>

                {g.action === "kill" ? (
                  <div className="mt-5 text-[15px] leading-relaxed">
                    <p className="font-semibold text-fg">Dein Slot wird frei für den nächsten Trend.</p>
                    {g.learned && <p className="mt-1 text-fg-2">Gelernt: {g.learned}</p>}
                  </div>
                ) : (
                  <div className="mt-5">
                    <p className="text-[15px] font-semibold text-fg">{g.action === "update" ? "Vorschlag fürs Update" : "Vorschlag"}</p>
                    <ul className="mt-2 flex flex-col gap-1.5 text-[15px] leading-relaxed text-fg-2">
                      {g.changes.map((c) => (
                        <li key={c} className="flex gap-3">
                          <span aria-hidden className="mt-[0.7em] h-[2px] w-2.5 shrink-0 bg-white/30" />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-auto pt-7">
                  <Link
                    href={CTA[g.action].href}
                    className={cn(
                      "inline-flex h-11 items-center rounded-full px-5 text-[14px] font-semibold transition-[background-color,box-shadow] duration-200",
                      g.action === "keep"
                        ? "border border-white/12 bg-white/[0.06] text-fg hover:bg-white/[0.09]"
                        : "bg-accent text-[#0a0f04] shadow-[inset_0_-3px_0_rgb(0_0_0/0.18),inset_0_1px_0_rgb(255_255_255/0.55),0_10px_32px_-10px_rgb(166_255_77/0.7)] hover:bg-[#b4ff66]",
                    )}
                  >
                    {CTA[g.action].label}
                  </Link>
                </div>
              </div>
            </m.div>
          </AnimatePresence>
        </div>
      </div>
      <p className="mt-3 text-[13px] text-subtle">
        <span className="text-warn">Beispiel</span> mit drei erfundenen Spielen. Echte Reports stützen sich auf 14 Tage CCU und Besuche und sind keine Garantie.
      </p>
    </div>
  );
}
