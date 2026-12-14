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
    /** Big word: colour + toy edge. */
    text: string;
    /** Small number in the week chip. */
    num: string;
    /** Indicator key when active (face + edge). */
    key: string;
    glow: string;
    wallpaper: string;
  }
> = {
  update: {
    word: "Updaten",
    why: "Dein Spiel wächst. Jetzt nachlegen, solange der Trend heiß ist.",
    push: (s) =>
      `${s.game}: Updaten. ${s.delta} Spieler diese Woche, dein Update-Vorschlag liegt bereit.`,
    text: "text-accent text-toy",
    num: "text-accent",
    key: "bg-[linear-gradient(180deg,#b9ff70,#9cf242)] text-[#0a1404] shadow-[inset_0_1.5px_0_rgb(255_255_255/0.55),0_3px_0_#3f8a12]",
    glow: "radial-gradient(closest-side, rgb(166 255 77 / 0.2), rgb(166 255 77 / 0.06) 55%, transparent)",
    wallpaper:
      "radial-gradient(120% 70% at 15% 105%, #7be23a 0%, #2f7a17 30%, transparent 62%), radial-gradient(90% 60% at 100% 75%, #1d5c2a 0%, transparent 60%), radial-gradient(110% 60% at 70% -5%, #24402a 0%, transparent 60%), linear-gradient(180deg, #08130b 0%, #0c2410 55%, #164d14 100%)",
  },
  keep: {
    word: "Behalten",
    why: "Läuft stabil. Kein Grund, jetzt Zeit reinzustecken.",
    push: (s) =>
      `${s.game}: Behalten. ${s.players} Spieler, kaum Veränderung. Diese Woche musst du nichts tun.`,
    text: "text-info text-toy-info",
    num: "text-info",
    key: "bg-[linear-gradient(180deg,#9cc6ff,#6ca8ff)] text-[#06142b] shadow-[inset_0_1.5px_0_rgb(255_255_255/0.5),0_3px_0_#2f5fb5]",
    glow: "radial-gradient(closest-side, rgb(108 168 255 / 0.2), rgb(108 168 255 / 0.06) 55%, transparent)",
    wallpaper:
      "radial-gradient(120% 70% at 85% 105%, #4f8dff 0%, #1d3f8a 32%, transparent 62%), radial-gradient(90% 60% at 0% 70%, #1b2f63 0%, transparent 60%), radial-gradient(110% 60% at 30% -5%, #1c2740 0%, transparent 60%), linear-gradient(180deg, #070b16 0%, #0b1730 55%, #13306b 100%)",
  },
  kill: {
    word: "Einstellen",
    why: "Der Trend ist vorbei. Deine Zeit ist im nächsten Spiel besser aufgehoben.",
    push: (s) =>
      `${s.game}: Einstellen. ${s.delta} Spieler. Der Trend ist vorbei, such dir den nächsten.`,
    text: "text-[#e4e7eb] text-toy-grey",
    num: "text-[#e4e7eb]",
    key: "bg-[linear-gradient(180deg,#eef0f3,#c9cdd3)] text-[#111316] shadow-[inset_0_1.5px_0_rgb(255_255_255/0.6),0_3px_0_#6b7079]",
    glow: "radial-gradient(closest-side, rgb(201 205 211 / 0.12), rgb(201 205 211 / 0.04) 55%, transparent)",
    wallpaper:
      "radial-gradient(120% 70% at 50% 108%, #8a8f98 0%, #3b3f46 30%, transparent 62%), radial-gradient(100% 60% at 0% 30%, #24272c 0%, transparent 60%), linear-gradient(180deg, #0b0c0e 0%, #17191c 55%, #2c2f34 100%)",
  },
};

/**
 * Scroll-driven Monday verdict on one pinned stage: the stage (heading,
 * answer, phone) holds still for three screens of scrolling, and the answer
 * and the lock screen switch in place as you pass each third. Nothing to
 * click, no empty stretches. Example numbers.
 */
export function VerdictSimulator({
  scenarios,
  heading,
  note,
}: {
  scenarios: Scenario[];
  heading: React.ReactNode;
  note: React.ReactNode;
}) {
  const [active, setActive] = useState(0);
  const marks = useRef<(HTMLDivElement | null)[]>([]);
  const s = scenarios[active];
  const out = OUT[s.id];
  const n = scenarios.length;

  useEffect(() => {
    const els = marks.current.filter((el): el is HTMLDivElement => el !== null);
    if (!els.length) return;
    // Whichever third of the track holds the middle of the screen is active.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting)
            setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <>
      {/* Screen readers get all three answers at once */}
      <ul className="sr-only">
        {scenarios.map((x) => (
          <li key={x.id}>
            {x.choice}: {OUT[x.id].word}. {OUT[x.id].why}
          </li>
        ))}
      </ul>

      {/* Phones: heading above the stage, so the stage fits the screen */}
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:hidden">{heading}</div>

      {/* Track: three screens tall; the stage sticks while it scrolls by */}
      <div className="relative" style={{ height: `${n * 100}svh` }}>
        {scenarios.map((x, i) => (
          <div
            key={x.id}
            ref={(el) => {
              marks.current[i] = el;
            }}
            data-index={i}
            aria-hidden
            className="pointer-events-none absolute inset-x-0"
            style={{ top: `${(i * 100) / n}%`, height: `${100 / n}%` }}
          />
        ))}

        <div className="sticky top-0 flex h-[100svh] items-center pt-[72px] [transform:translateZ(0)] [backface-visibility:hidden] lg:pt-20">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-x-16 gap-y-6 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto]">
            {/* Answer */}
            <div className="max-lg:order-2 max-lg:text-center">
              <div className="mb-12 hidden lg:block">{heading}</div>

              <div aria-hidden key={s.id}>
                <p
                  className="verdict-in tile-dark inline-flex items-baseline gap-2.5 px-3.5 py-1.5 text-[14px] text-fg-2"
                  style={{ "--d": "0s" } as React.CSSProperties}
                >
                  {s.choice}
                  <span
                    className={cn(
                      "text-display text-[15px] font-black tabular-nums",
                      out.num,
                    )}
                  >
                    {s.id === "keep" ? `${s.players} Spieler` : s.delta}
                  </span>
                </p>
                <p
                  className={cn(
                    "verdict-in text-display mt-4 text-[48px] leading-[1.02] font-black tracking-[-0.045em] sm:text-[64px] lg:mt-5 lg:text-[92px]",
                    out.text,
                  )}
                  style={{ "--d": "0.06s" } as React.CSSProperties}
                >
                  {out.word}
                </p>
                <p
                  className="verdict-in mt-3 min-h-[3.3em] max-w-md text-[16px] leading-relaxed text-fg-2 max-lg:mx-auto sm:text-[18px] lg:mt-5"
                  style={{ "--d": "0.12s" } as React.CSSProperties}
                >
                  {out.why}
                </p>
              </div>

              {/* Where you are: the three possible answers */}
              <div
                aria-hidden
                className="mt-6 flex gap-2 max-lg:justify-center lg:mt-10"
              >
                {scenarios.map((x, i) => (
                  <span
                    key={x.id}
                    className={cn(
                      "text-display rounded-[9px] px-3 py-1.5 text-[13px] font-extrabold transition-[background-color,color,box-shadow] duration-300",
                      i === active
                        ? OUT[x.id].key
                        : "bg-white/[0.04] text-subtle shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.08)]",
                    )}
                  >
                    {OUT[x.id].word}
                  </span>
                ))}
              </div>
              <div className="mt-4 text-[13px] text-subtle max-lg:hidden">
                {note}
              </div>
            </div>

            {/* Phone, with a soft light in the colour of the answer */}
            <div className="relative mx-auto max-lg:order-1">
              {scenarios.map((x) => (
                <div
                  key={x.id}
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute -inset-x-40 -inset-y-24 transition-opacity duration-700",
                    x.id === s.id ? "opacity-100" : "opacity-0",
                  )}
                  style={{ background: OUT[x.id].glow }}
                />
              ))}
              <div
                className={cn(
                  "relative [--s:0.56] sm:[--s:0.62] md:[--s:0.8] lg:[--s:0.95]",
                  "[@media(max-height:760px)]:[--s:0.48] [@media(max-height:660px)]:[--s:0.4] [@media(max-height:560px)]:[--s:0.32]",
                  "lg:[@media(max-height:860px)]:[--s:0.82] lg:[@media(max-height:740px)]:[--s:0.7]",
                )}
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
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-5 text-center text-[13px] text-subtle sm:px-8 lg:hidden">
        {note}
      </div>
    </>
  );
}
