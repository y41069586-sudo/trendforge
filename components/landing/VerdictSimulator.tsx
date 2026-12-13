"use client";

import { useState } from "react";
import { IconArrow, IconCheck } from "@/components/ui/icons";
import { Sparkline } from "@/components/ui/Sparkline";
import { cn } from "@/lib/utils";

export interface Scenario {
  id: "update" | "keep" | "kill";
  /** The choice, from the developer's side. */
  choice: string;
  players: string;
  delta: string;
  values: number[];
}

const OUT: Record<Scenario["id"], { word: string; why: string; action: string; tone: "accent" | "info" | "muted"; text: string; button: string }> = {
  update: {
    word: "Updaten",
    why: "Dein Spiel läuft. Jetzt nachlegen, solange der Trend heiß ist.",
    action: "Update bauen",
    tone: "accent",
    text: "text-accent",
    button: "bg-accent text-[#0a0f04] shadow-[0_10px_32px_-10px_rgb(166_255_77/0.7)]",
  },
  keep: {
    word: "Behalten",
    why: "Läuft stabil. Kein Grund, jetzt Zeit reinzustecken.",
    action: "Nächsten Montag wieder",
    tone: "info",
    text: "text-info",
    button: "border border-info/40 bg-info/10 text-info",
  },
  kill: {
    word: "Einstellen",
    why: "Der Trend ist vorbei. Deine Zeit ist im nächsten Spiel besser aufgehoben.",
    action: "Neuen Trend suchen",
    tone: "muted",
    text: "text-[#c9cdd3]",
    button: "border border-white/20 bg-white/[0.06] text-fg",
  },
};

const CHECKS = ["Spielerzahl", "Spielzeit pro Besuch", "Der Trend in den Charts"];

/**
 * Cause and effect: pick how the week went, see what Trendforge checks and
 * which verdict (and next step) you get on Monday. Example numbers.
 */
export function VerdictSimulator({ scenarios }: { scenarios: Scenario[] }) {
  const [active, setActive] = useState(0);
  const s = scenarios[active];
  const o = OUT[s.id];

  return (
    <div className="card-game !rounded-[24px] p-2.5 sm:p-3">
      <div className="grid gap-2.5 sm:gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,0.8fr)_auto_minmax(0,1fr)]">
        {/* 1: your week */}
        <section className="rounded-[18px] bg-white/[0.03] p-5 sm:p-6" aria-labelledby="sim-week">
          <p id="sim-week" className="text-[13px] font-semibold text-muted">
            <span className="text-fg">1</span>&ensp;Deine Woche
          </p>
          <div role="radiogroup" aria-label="Wie lief deine Woche?" className="mt-4 flex flex-col gap-2">
            {scenarios.map((x, i) => (
              <button
                key={x.id}
                type="button"
                role="radio"
                aria-checked={i === active}
                onClick={() => setActive(i)}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-full border px-4 text-left text-[14.5px] font-semibold transition-[color,background-color,border-color,box-shadow] duration-200",
                  i === active ? "border-accent/50 bg-accent/12 text-fg shadow-[0_0_24px_-8px_rgb(166_255_77/0.6)]" : "border-white/10 text-muted hover:border-white/20 hover:text-fg",
                )}
              >
                <span className={cn("grid size-4 place-items-center rounded-full border", i === active ? "border-accent bg-accent" : "border-white/25")}>
                  {i === active && <span className="size-1.5 rounded-full bg-[#0a0f04]" />}
                </span>
                {x.choice}
              </button>
            ))}
          </div>
          <div key={s.id} className="rise-in mt-5">
            <p className="flex items-baseline gap-2">
              <span className="text-display text-[26px] leading-none font-bold text-fg tabular-nums">{s.players}</span>
              <span className="text-[13px] text-muted">Spieler</span>
              <span className={cn("text-[14px] font-semibold tabular-nums", o.text)}>{s.delta}</span>
            </p>
            <Sparkline id={`sim-${s.id}`} values={s.values} tone={o.tone} width={300} height={64} surface="#15181b" className="mt-3 h-16 w-full" />
          </div>
        </section>

        <Connector />

        {/* 2: what Trendforge checks */}
        <section className="flex flex-col rounded-[18px] bg-white/[0.03] p-5 sm:p-6" aria-labelledby="sim-check">
          <p id="sim-check" className="text-[13px] font-semibold text-muted">
            <span className="text-fg">2</span>&ensp;Trendforge prüft
          </p>
          <ul className="mt-4 flex flex-1 flex-col justify-center gap-3">
            {CHECKS.map((c) => (
              <li key={c} className="flex items-center gap-2.5 text-[14.5px] text-fg-2">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white/[0.08] text-fg">
                  <IconCheck className="size-3" />
                </span>
                {c}
              </li>
            ))}
          </ul>
        </section>

        <Connector />

        {/* 3: the Monday verdict */}
        <section className="flex flex-col rounded-[18px] border border-white/10 bg-[#15181b] p-5 sm:p-6" aria-labelledby="sim-out" aria-live="polite">
          <p id="sim-out" className="text-[13px] font-semibold text-muted">
            <span className="text-fg">3</span>&ensp;Deine Ansage am Montag
          </p>
          <div key={s.id} className="rise-in flex flex-1 flex-col">
            <p className={cn("text-display mt-4 text-[40px] leading-none font-bold sm:text-[46px]", o.text)}>{o.word}</p>
            <p className="mt-3 text-[15.5px] leading-relaxed text-fg-2">{o.why}</p>
            <span className={cn("mt-6 inline-flex h-11 items-center self-start rounded-full px-5 text-[14px] font-semibold lg:mt-auto", o.button)}>{o.action}</span>
          </div>
        </section>
      </div>
    </div>
  );
}

/** Arrow between the stages: right on desktop, down on mobile. */
function Connector() {
  return (
    <div aria-hidden className="flex items-center justify-center">
      <span className="grid size-9 place-items-center rounded-full bg-accent text-[#0a0f04] shadow-[0_0_24px_-6px_rgb(166_255_77/0.7)]">
        <IconArrow className="size-4 max-lg:rotate-90" />
      </span>
    </div>
  );
}
