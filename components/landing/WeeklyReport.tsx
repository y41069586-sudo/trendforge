"use client";

import { AnimatePresence, m, useInView } from "framer-motion";
import Link from "next/link";
import { useRef, useState } from "react";
import { AreaChart } from "@/components/ui/AreaChart";
import { DemoBadge } from "@/components/ui/Badge";
import { LogoMark } from "@/components/ui/Logo";
import { Sparkline } from "@/components/ui/Sparkline";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import type { RecommendationAction } from "@/lib/types";
import { cn, formatNumber, formatPercent, formatShort } from "@/lib/utils";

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

const VERDICTS: Array<{ id: RecommendationAction; label: string }> = [
  { id: "kill", label: "Einstellen" },
  { id: "keep", label: "Behalten" },
  { id: "update", label: "Updaten" },
];
export const VERDICT_LABEL: Record<RecommendationAction, string> = { update: "Updaten", keep: "Behalten", kill: "Einstellen" };
/** Kill is neutral, not alarm red: a freed slot is a good outcome. */
const TONE: Record<RecommendationAction, "accent" | "info" | "muted"> = { update: "accent", keep: "info", kill: "muted" };
const SOLID: Record<RecommendationAction, string> = { update: "bg-accent", keep: "bg-info", kill: "bg-[#b9bec7]" };
const CTA: Record<RecommendationAction, { label: string; href: string }> = {
  update: { label: "Update generieren", href: "/dashboard/games" },
  keep: { label: "Nächste Woche neu bewerten", href: "/dashboard/games" },
  kill: { label: "Platz für neuen Trend nutzen", href: "/dashboard/trends" },
};
const EASE = [0.22, 1, 0.36, 1] as const;

function signals(g: ReportGame) {
  const n = g.values.length;
  const last = g.values[n - 1];
  const prev = g.values[Math.max(0, n - 8)];
  const wk = g.visits[n - 1] - g.visits[Math.max(0, n - 8)];
  // Previous window has one day less (first snapshot has no "day before").
  const days = Math.max(1, n - 8);
  const wkPrev = ((g.visits[Math.max(0, n - 8)] - g.visits[0]) * 7) / days;
  let peak = 0;
  g.values.forEach((v, i) => {
    if (v > g.values[peak]) peak = i;
  });
  return [
    { label: "CCU vs. Vorwoche", value: formatPercent(prev ? last / prev - 1 : 0), up: last >= prev },
    { label: "Besuche, 7 Tage", value: formatShort(Math.round(wk)), note: formatPercent(wkPrev ? wk / wkPrev - 1 : 0), up: wk >= wkPrev },
    { label: "Hoch in 14 Tagen", value: formatNumber(g.values[peak]), note: g.labels[peak] },
    { label: "Live seit", value: `${g.days_live} Tagen` },
  ];
}

/** Three-segment verdict scale; text always visible, colour is never the only signal. */
function VerdictScale({ action }: { action: RecommendationAction }) {
  return (
    <div className="grid grid-cols-3 gap-1 rounded-[8px] border border-line bg-black/30 p-1" role="img" aria-label={`Urteil: ${VERDICT_LABEL[action]}`}>
      {VERDICTS.map((v) => {
        const on = v.id === action;
        return (
          <span
            key={v.id}
            aria-hidden
            className={cn(
              "relative grid h-9 place-items-center rounded-[5px] text-[12.5px] font-medium transition-colors duration-300",
              on ? cn(SOLID[v.id], "text-[#0a0c0f] shadow-[inset_0_-3px_0_rgb(0_0_0/0.22),inset_0_1px_0_rgb(255_255_255/0.4)]") : "text-subtle",
            )}
          >
            {v.label}
          </span>
        );
      })}
    </div>
  );
}

/** The Monday report as an inbox message: one verdict per game. */
export function WeeklyReport({ games, week, kw }: { games: ReportGame[]; week: string; kw: number }) {
  const reduce = usePrefersReducedMotion();
  const [id, setId] = useState(games[0]?.id);
  const ref = useRef<HTMLDivElement>(null);
  const open = useInView(ref, { once: true, amount: 0.25 });
  const g = games.find((x) => x.id === id) ?? games[0];
  if (!g) return null;
  const last = g.values[g.values.length - 1];
  const sig = signals(g);
  const count = (a: RecommendationAction) => games.filter((x) => x.action === a).length;
  const summary = VERDICTS.slice()
    .reverse()
    .filter((v) => count(v.id) > 0)
    .map((v) => `${count(v.id)}× ${v.label}`)
    .join(" · ");

  return (
    <div ref={ref} className="overflow-hidden rounded-[12px] border border-line-strong bg-[#0d0f12] shadow-[0_60px_160px_-40px_rgb(0_0_0/0.95)]">
      {/* Inbox row */}
      <div className="flex items-start gap-3.5 border-b border-line bg-white/[0.02] px-5 py-4 sm:items-center sm:px-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-[8px] border border-line-strong bg-white/[0.03]">
          <LogoMark className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-2.5 text-[13px]">
            <span className="font-semibold text-fg">Trendforge</span>
            <span className="text-subtle">an dich · Montag, {week}, 09:00</span>
          </p>
          <p className="mt-0.5 text-[14.5px] font-medium tracking-[-0.01em] text-fg">
            Wochenreport KW {kw}: <span className="text-muted">{summary}</span>
          </p>
          <span className="mt-2 block sm:hidden">
            <DemoBadge label="Beispiel-Spiele" />
          </span>
        </div>
        <span className="hidden shrink-0 sm:block">
          <DemoBadge label="Beispiel-Spiele" />
        </span>
      </div>

      <m.div
        initial={false}
        animate={open || reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
        transition={{ duration: reduce ? 0 : 0.6, ease: EASE, delay: reduce ? 0 : 0.15 }}
      >
        {/* Games */}
        <div role="tablist" aria-label="Spiele im Report" className="grid gap-2 border-b border-line p-3 sm:grid-cols-3 sm:p-4">
          {games.map((x) => {
            const active = x.id === g.id;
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
                  "flex items-center gap-3 rounded-[8px] border p-3 text-left transition-[border-color,background-color,transform] duration-200 active:translate-y-px",
                  active
                    ? "border-white/20 bg-white/[0.05] shadow-[inset_0_-3px_0_rgb(255_255_255/0.06)]"
                    : "border-line bg-white/[0.015] shadow-[inset_0_-3px_0_rgb(0_0_0/0.35)] hover:border-line-strong",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium text-fg">{x.theme}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-[12px] text-muted">
                    <span aria-hidden className={cn("size-2 rounded-[2px]", SOLID[x.action])} />
                    {VERDICT_LABEL[x.action]}
                    <span className="truncate text-subtle">· {x.tag}</span>
                  </span>
                </span>
                <Sparkline id={`wr-${x.id}`} values={x.values} width={76} height={26} tone={TONE[x.action]} surface="#111316" />
              </button>
            );
          })}
        </div>

        {/* Selected game */}
        <div id="report-panel" role="tabpanel" aria-labelledby={`tab-${g.id}`}>
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={g.id}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.26, ease: EASE }}
              className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
            >
              {/* Evidence */}
              <div className="min-w-0 p-5 sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-lg font-semibold tracking-[-0.025em] text-fg">{g.theme}</p>
                    <p className="text-[12px] text-muted">{g.tag} · CCU der letzten 14 Tage</p>
                  </div>
                  <p className="ml-auto text-right">
                    <span className="block text-2xl font-semibold tracking-tight text-fg tabular-nums">{formatNumber(last)}</span>
                    <span className="text-[11.5px] text-subtle">spielen gerade</span>
                  </p>
                </div>
                <div className="mt-3">
                  <AreaChart values={g.values} labels={g.labels} height={176} tone={TONE[g.action]} pin={g.pin} title={`CCU ${g.theme}, letzte 14 Tage`} />
                </div>
                <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-line bg-line sm:grid-cols-4">
                  {sig.map((s) => (
                    <div key={s.label} className="bg-[#0d0f12] px-3 py-2.5">
                      <dt className="text-[11px] text-subtle">{s.label}</dt>
                      <dd className="mt-0.5 flex items-baseline gap-1.5 text-[14px] font-medium text-fg tabular-nums">
                        {s.up !== undefined && (
                          <span aria-hidden className={cn("text-[10px]", s.up ? "text-accent" : "text-muted")}>
                            {s.up ? "▲" : "▼"}
                          </span>
                        )}
                        {s.value}
                        {s.note && <span className="text-[11px] font-normal text-subtle">{s.note}</span>}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2.5 text-[11.5px] text-subtle">Basis: 14 Tage CCU und Besuche plus der Verlauf des Ursprungs-Trends · keine Garantie</p>
              </div>

              {/* Verdict */}
              <div className="flex min-w-0 flex-col gap-5 border-t border-line p-5 sm:p-6 lg:border-t-0 lg:border-l">
                <div>
                  <p className="mb-2.5 font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">Urteil diese Woche</p>
                  <VerdictScale action={g.action} />
                </div>
                <div>
                  <p className="mb-1.5 font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">Warum</p>
                  <p className="text-[13.5px] leading-relaxed text-fg/85">{g.reasoning}</p>
                </div>

                {g.action === "kill" ? (
                  <div className="flex items-center gap-4 rounded-[8px] border border-dashed border-white/20 p-3.5">
                    <span aria-hidden className="studs size-12 shrink-0 rounded-[6px] border border-white/15 bg-white/[0.03]" />
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium text-fg">Slot frei für den nächsten Trend</p>
                      {g.learned && <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">Gelernt: {g.learned}</p>}
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="mb-2 font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">Vorschlag</p>
                    <ul className="flex flex-col gap-2 text-[13.5px] text-fg/90">
                      {g.changes.map((c) => (
                        <li key={c} className="flex gap-2.5">
                          <span aria-hidden className={cn("mt-[7px] size-1.5 shrink-0 rounded-[1.5px]", SOLID[g.action])} />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <Link
                  href={CTA[g.action].href}
                  className={cn(
                    "mt-auto inline-flex h-10 w-fit items-center gap-2 rounded-[10px] px-4 text-[13.5px] font-medium transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-px",
                    g.action === "keep"
                      ? "border border-line-strong bg-white/[0.04] text-fg shadow-[inset_0_-3px_0_rgb(0_0_0/0.35)]"
                      : "bg-accent text-[#0a0f04] shadow-[inset_0_-3px_0_rgb(0_0_0/0.24),inset_0_1px_0_rgb(255_255_255/0.5)]",
                  )}
                >
                  {CTA[g.action].label} <span aria-hidden>→</span>
                </Link>
              </div>
            </m.div>
          </AnimatePresence>
        </div>
      </m.div>
    </div>
  );
}
