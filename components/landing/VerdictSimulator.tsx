"use client";

import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/ui/Logo";
import { cn } from "@/lib/utils";

export interface Scenario {
  id: "update" | "keep" | "kill";
  /** How the week went, from the developer's side. */
  choice: string;
  game: string;
  players: string;
  delta: string;
  values: number[];
}

const OUT: Record<
  Scenario["id"],
  {
    word: string;
    why: string;
    push: (s: Scenario) => string;
    text: string;
    glow: string;
  }
> = {
  update: {
    word: "Updaten",
    why: "Dein Spiel wächst. Jetzt nachlegen, solange der Trend heiß ist.",
    push: (s) =>
      `${s.delta} Spieler diese Woche. Dein Update-Vorschlag liegt bereit.`,
    text: "text-accent",
    glow: "166 255 77",
  },
  keep: {
    word: "Behalten",
    why: "Läuft stabil. Kein Grund, jetzt Zeit reinzustecken.",
    push: (s) =>
      `${s.players} Spieler, kaum Veränderung. Diese Woche musst du nichts tun.`,
    text: "text-info",
    glow: "108 168 255",
  },
  kill: {
    word: "Einstellen",
    why: "Der Trend ist vorbei. Deine Zeit ist im nächsten Spiel besser aufgehoben.",
    push: (s) =>
      `${s.delta} Spieler. Der Trend ist vorbei, such dir den nächsten.`,
    text: "text-[#e4e7eb]",
    glow: "201 205 211",
  },
};

const STEP_MS = 4800;

/**
 * The Monday verdict the way you'd actually get it: one notification on your
 * phone. Beside it the three possible answers as big type; they light up one
 * after the other by themselves while in view (hover/focus pauses).
 * Example numbers.
 */
export function VerdictSimulator({
  scenarios,
  intro,
}: {
  scenarios: Scenario[];
  intro: React.ReactNode;
}) {
  const [active, setActive] = useState(0);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const s = scenarios[active];
  const o = OUT[s.id];

  // Only run while on screen; start from "Updaten" each time it scrolls in.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setRunning(e.isIntersecting);
        if (!e.isIntersecting) setActive(0);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!running || paused) return;
    const t = setTimeout(
      () => setActive((i) => (i + 1) % scenarios.length),
      STEP_MS,
    );
    return () => clearTimeout(t);
  }, [running, paused, active, scenarios.length]);

  return (
    <div
      ref={root}
      className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-y-14"
      onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="lg:col-start-1 lg:row-start-1">{intro}</div>

      {/* Monday morning, 9:00: the phone */}
      <div
        aria-hidden
        className="mx-auto lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center"
      >
        <div className="relative h-[540px] w-[264px] rounded-[46px] border border-white/[0.14] bg-[#060708] p-[9px] shadow-[0_50px_120px_-40px_rgb(0_0_0/0.95),inset_0_1px_0_rgb(255_255_255/0.08)] sm:h-[600px] sm:w-[292px]">
          <div className="relative size-full overflow-hidden rounded-[38px] bg-[#0b0d10]">
            {/* Wallpaper tinted by the verdict: three layers, cross-faded */}
            {scenarios.map((x, i) => (
              <div
                key={x.id}
                className={cn(
                  "absolute inset-0 transition-opacity duration-700",
                  i === active ? "opacity-100" : "opacity-0",
                )}
                style={{
                  background: `radial-gradient(120% 70% at 50% 100%, rgb(${OUT[x.id].glow} / 0.30), rgb(${OUT[x.id].glow} / 0.08) 45%, transparent 75%), radial-gradient(90% 50% at 50% 0%, rgb(${OUT[x.id].glow} / 0.10), transparent 70%)`,
                }}
              />
            ))}
            <div className="absolute top-3 left-1/2 h-[26px] w-[86px] -translate-x-1/2 rounded-full bg-black" />

            <div className="relative pt-16 text-center sm:pt-20">
              <p className="text-[15px] font-medium text-white/75">
                Montag, 15. Dezember
              </p>
              <p className="text-display mt-1 text-[76px] leading-none font-bold tracking-[-0.03em] text-white/95 sm:text-[86px]">
                9:00
              </p>
            </div>

            {/* The one notification */}
            <div
              key={s.id}
              className="notif-in relative mx-2.5 mt-10 rounded-[22px] border border-white/[0.08] bg-[rgb(38_42_48/0.82)] p-3.5 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.9)] sm:mt-14"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid size-[34px] shrink-0 place-items-center rounded-[9px] bg-[#0b0d10]">
                  <LogoMark className="size-6" />
                </span>
                <p className="min-w-0 flex-1 text-[13.5px] leading-tight">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">Trendforge</span>
                    <span className="text-[12px] text-white/50">jetzt</span>
                  </span>
                  <span className="mt-0.5 block text-white">
                    {s.game}:{" "}
                    <span className={cn("font-semibold", o.text)}>
                      {o.word}
                    </span>
                  </span>
                </p>
              </div>
              <p className="mt-2 text-[13px] leading-snug text-white/70">
                {o.push(s)}
              </p>
            </div>

            <div className="absolute bottom-2 left-1/2 h-[5px] w-[110px] -translate-x-1/2 rounded-full bg-white/60" />
          </div>
        </div>
      </div>

      {/* The three possible answers */}
      <ol className="flex flex-col gap-7 sm:gap-8 lg:col-start-1 lg:row-start-2">
        {scenarios.map((x, i) => {
          const c = OUT[x.id];
          const on = i === active;
          return (
            <li
              key={x.id}
              aria-current={on ? "step" : undefined}
              className="relative pl-6 sm:pl-8"
            >
              <span
                aria-hidden
                className="absolute top-1.5 bottom-1.5 left-0 w-[3px] overflow-hidden rounded-full bg-white/[0.08]"
              >
                {on && (
                  <span
                    key={`${active}-${running}`}
                    className={cn(
                      "block size-full origin-top rounded-full",
                      running ? "verdict-progress-y" : "scale-y-0",
                      paused && "verdict-progress-paused",
                    )}
                    style={{
                      background: `rgb(${c.glow})`,
                      animationDuration: `${STEP_MS}ms`,
                    }}
                  />
                )}
              </span>
              <p
                aria-hidden
                className={cn(
                  "text-display text-[44px] leading-none font-extrabold tracking-[-0.04em] transition-colors duration-500 sm:text-[64px]",
                  on ? c.text : "text-white/[0.16]",
                )}
              >
                {c.word}
              </p>
              <p
                className={cn(
                  "mt-3 max-w-md text-[16px] leading-relaxed transition-colors duration-500 sm:text-[17px]",
                  on ? "text-fg-2" : "text-subtle",
                )}
              >
                <span className="sr-only">{c.word}: </span>
                <span
                  className={cn(
                    "font-semibold",
                    on ? "text-fg" : "text-subtle",
                  )}
                >
                  {x.choice}.
                </span>{" "}
                {c.why}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
