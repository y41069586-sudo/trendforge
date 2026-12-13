"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { PhoneLockScreen } from "./PhoneLockScreen";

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
    bar: string;
    wallpaper: string;
  }
> = {
  update: {
    word: "Updaten",
    why: "Dein Spiel wächst. Jetzt nachlegen, solange der Trend heiß ist.",
    push: (s) =>
      `${s.game}: Updaten. ${s.delta} Spieler diese Woche, dein Update-Vorschlag liegt bereit.`,
    text: "text-accent text-toy",
    bar: "bg-accent",
    wallpaper:
      "radial-gradient(120% 70% at 15% 105%, #7be23a 0%, #2f7a17 30%, transparent 62%), radial-gradient(90% 60% at 100% 75%, #1d5c2a 0%, transparent 60%), radial-gradient(110% 60% at 70% -5%, #24402a 0%, transparent 60%), linear-gradient(180deg, #08130b 0%, #0c2410 55%, #164d14 100%)",
  },
  keep: {
    word: "Behalten",
    why: "Läuft stabil. Kein Grund, jetzt Zeit reinzustecken.",
    push: (s) =>
      `${s.game}: Behalten. ${s.players} Spieler, kaum Veränderung. Diese Woche musst du nichts tun.`,
    text: "text-info text-toy-info",
    bar: "bg-info",
    wallpaper:
      "radial-gradient(120% 70% at 85% 105%, #4f8dff 0%, #1d3f8a 32%, transparent 62%), radial-gradient(90% 60% at 0% 70%, #1b2f63 0%, transparent 60%), radial-gradient(110% 60% at 30% -5%, #1c2740 0%, transparent 60%), linear-gradient(180deg, #070b16 0%, #0b1730 55%, #13306b 100%)",
  },
  kill: {
    word: "Einstellen",
    why: "Der Trend ist vorbei. Deine Zeit ist im nächsten Spiel besser aufgehoben.",
    push: (s) =>
      `${s.game}: Einstellen. ${s.delta} Spieler. Der Trend ist vorbei, such dir den nächsten.`,
    text: "text-[#e4e7eb] text-toy-grey",
    bar: "bg-[#c9cdd3]",
    wallpaper:
      "radial-gradient(120% 70% at 50% 108%, #8a8f98 0%, #3b3f46 30%, transparent 62%), radial-gradient(100% 60% at 0% 30%, #24272c 0%, transparent 60%), linear-gradient(180deg, #0b0c0e 0%, #17191c 55%, #2c2f34 100%)",
  },
};

/**
 * Scroll-driven Monday verdict: the phone stays put (sticky) while the three
 * answers scroll past; whichever crosses the reading line becomes active and
 * the lock screen switches to its notification. No clicking, no timer.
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
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const s = scenarios[active];

  useEffect(() => {
    const els = items.current.filter((el): el is HTMLLIElement => el !== null);
    if (!els.length) return;
    // Reading line: middle of the screen on desktop, lower on phones (the phone sits above).
    const wide = matchMedia("(min-width: 1024px)").matches;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting)
            setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { rootMargin: wide ? "-50% 0px -50% 0px" : "-78% 0px -22% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="grid gap-x-16 lg:grid-cols-[minmax(0,1fr)_auto]">
      <div className="lg:col-start-1 lg:row-start-1">{intro}</div>

      {/* Phone + answers share one parent on small screens so the phone can
          stick while the answers scroll; on desktop it dissolves into the grid. */}
      <div className="mt-8 lg:contents">
        {/* The phone: sticky while the answers scroll by */}
        <div
          className={cn(
            "sticky top-[68px] z-10 -mx-5 [backface-visibility:hidden] [transform:translateZ(0)] bg-[linear-gradient(180deg,transparent_0px,var(--color-bg)_14px,var(--color-bg)_84%,transparent)] px-5 pt-3 pb-8 sm:top-[76px] sm:-mx-8 sm:px-8",
            "lg:static lg:[transform:none] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:bg-none lg:p-0",
          )}
        >
          <div className="[--s:0.62] sm:[--s:0.7] lg:sticky lg:top-[calc(50svh-308px)] lg:[--s:1] lg:[backface-visibility:hidden] lg:[transform:translateZ(0)]">
            <div
              className="relative mx-auto"
              style={{
                width: "calc(300px * var(--s))",
                height: "calc(616px * var(--s))",
              }}
            >
              <div
                className="absolute top-0 left-0 origin-top-left"
                style={{
                  transform: "scale(var(--s))",
                  willChange: "transform",
                }}
              >
                <PhoneLockScreen
                  active={s.id}
                  date="Montag, 15. Dezember"
                  time="9:00"
                  wallpapers={scenarios.map((x) => ({
                    key: x.id,
                    background: OUT[x.id].wallpaper,
                  }))}
                  notification={{
                    key: s.id,
                    title: "Trendforge",
                    body: OUT[s.id].push(s),
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* The three possible answers, each gets the reading line once */}
        <ol className="lg:col-start-1 lg:row-start-2">
          {scenarios.map((x, i) => {
            const c = OUT[x.id];
            const on = i === active;
            return (
              <li
                key={x.id}
                ref={(el) => {
                  items.current[i] = el;
                }}
                data-index={i}
                aria-current={on ? "step" : undefined}
                className="relative flex min-h-[62svh] flex-col justify-center pl-6 sm:pl-8 lg:min-h-[78svh]"
              >
                <span
                  aria-hidden
                  className="absolute top-1/2 left-0 h-28 w-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-white/[0.08]"
                >
                  <span
                    className={cn(
                      "block size-full origin-top rounded-full transition-transform duration-500 ease-out",
                      c.bar,
                      on ? "scale-y-100" : "scale-y-0",
                    )}
                  />
                </span>
                <p
                  aria-hidden
                  className={cn(
                    "text-display text-[48px] leading-none font-black tracking-[-0.045em] transition-colors duration-500 sm:text-[76px]",
                    on ? c.text : "text-white/[0.14]",
                  )}
                >
                  {c.word}
                </p>
                <p
                  className={cn(
                    "mt-4 max-w-md text-[17px] leading-relaxed transition-colors duration-500 sm:text-[18px]",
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
    </div>
  );
}
