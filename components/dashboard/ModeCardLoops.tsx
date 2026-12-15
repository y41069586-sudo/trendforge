"use client";

import { localized } from "@/lib/language";
import { useLanguage } from "@/lib/use-language";
import { useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { GameIcon } from "@/components/ui/GameIcon";
import { IconCheck, IconUsers } from "@/components/ui/icons";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { cn, formatNumber as formatNumberByLanguage } from "@/lib/utils";

/* Both loops only animate transform and opacity (compositor, 60 fps),
   pause off screen and stand still with reduced motion. */

export interface CarouselTrend {
  id: string;
  icon: string | null;
  name: string;
  tag: string;
  playing: number;
}

const ROW = 60;
const GAP = 10;
const STEP = ROW + GAP;
const SHOWN = 3;

/** Trend rows that move up one place at a time; the middle one is in focus. */
export function TrendCarousel({ items }: { items: CarouselTrend[] }) {
  const locale = useLanguage();
  const de = locale === "de";
  const formatNumber = formatNumberByLanguage[locale];
  const still = usePrefersReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box);
  const [i, setI] = useState(0);
  const [smooth, setSmooth] = useState(true);
  const rows = [...items, ...items.slice(0, SHOWN)];

  useEffect(() => {
    if (still || !inView || items.length <= SHOWN) return;
    const t = setInterval(() => {
      setSmooth(true);
      setI((v) => v + 1);
    }, 1500);
    return () => clearInterval(t);
  }, [still, inView, items.length]);

  // After the copy of the first rows has slid in, jump back without a transition.
  const onEnd = (e: React.TransitionEvent) => {
    if (e.target !== e.currentTarget || i < items.length) return;
    setSmooth(false);
    setI(0);
  };

  return (
    <div
      ref={box}
      className="relative w-full max-w-[380px] overflow-hidden"
      style={{ height: SHOWN * STEP - GAP, maskImage: "linear-gradient(transparent, #000 18%, #000 82%, transparent)" }}
    >
      <ul
        onTransitionEnd={onEnd}
        className={cn("flex flex-col will-change-transform", smooth ? "transition-transform duration-[900ms] ease-[cubic-bezier(0.65,0,0.35,1)]" : "transition-none")}
        style={{ gap: GAP, transform: `translate3d(0, ${-i * STEP}px, 0)` }}
      >
        {rows.map((r, k) => {
          const focus = k === i + 1;
          return (
            <li
              key={`${r.id}-${k}`}
              className={cn(
                "tile-dark relative flex shrink-0 items-center gap-3 p-2 pr-3.5",
                smooth ? "transition-[opacity,transform] duration-[900ms] ease-[cubic-bezier(0.65,0,0.35,1)]" : "transition-none",
              )}
              style={{ height: ROW, opacity: focus ? 1 : 0.45, transform: focus ? "scale(1)" : "scale(0.95)" }}
            >
              {/* Lime frame on the row in focus (fades, no border animation) */}
              <span
                aria-hidden
                className={cn("pointer-events-none absolute inset-0 rounded-[inherit] border-2 border-accent/70", smooth ? "transition-opacity duration-[900ms]" : "transition-none")}
                style={{ opacity: focus ? 1 : 0 }}
              />
              <GameIcon src={r.icon} name={r.name} size={42} eager={k < SHOWN + 1} />
              <span className="min-w-0 flex-1">
                <span className="text-display block truncate text-[14px] font-bold text-fg">{r.tag}</span>
                <span className="block truncate text-[12.5px] text-subtle">{de ? "aus" : "from"} {r.name}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-[13px] font-semibold text-accent tabular-nums">
                <IconUsers className="size-3.5" />
                {formatNumber(r.playing)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const IDEASByLanguage = localized((de) => ([
  { text: (de ? "Horror im Krankenhaus mit Cutscenes" : "Hospital horror with cutscenes"), genre: "Horror" },
  { text: (de ? "Pizza-Tycoon auf dem Mars" : "Pizza tycoon on Mars"), genre: "Tycoon" },
  { text: (de ? "Obby durch einen Vulkan" : "Obby through a volcano"), genre: "Obby" },
  { text: (de ? "Flugzeug-Rennen über Inseln" : "Plane races over islands"), genre: (de ? "Flugzeuge" : "Planes") },
  { text: (de ? "Arena-Kampf mit Klassen" : "Class-based arena combat"), genre: (de ? "Kampf" : "Combat") },
]));
const GENRESByLanguage = localized((de) => (["Horror", "Tycoon", "Obby", (de ? "Flugzeuge" : "Planes"), (de ? "Kampf" : "Combat")]));

type Phase = "type" | "press" | "build" | "done" | "delete";

/** An idea types itself, "Bauen" is pressed, it builds, then it clears for the next one. */
export function IdeaLoop() {
  const locale = useLanguage();
  const de = locale === "de";
  const IDEAS = IDEASByLanguage[locale];
  const GENRES = GENRESByLanguage[locale];
  const still = usePrefersReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box);
  const [k, setK] = useState(0);
  const [n, setN] = useState(0);
  const [phase, setPhase] = useState<Phase>("type");
  const idea = IDEAS[k % IDEAS.length];

  useEffect(() => {
    if (still || !inView) return;
    let t: ReturnType<typeof setTimeout>;
    const full = idea.text.length;
    if (phase === "type") {
      if (n < full) t = setTimeout(() => setN(n + 1), (idea.text[n] === " " ? 85 : 42) + Math.random() * 40);
      else t = setTimeout(() => setPhase("press"), 450);
    } else if (phase === "press") t = setTimeout(() => setPhase("build"), 180);
    else if (phase === "build") t = setTimeout(() => setPhase("done"), 1400);
    else if (phase === "done") t = setTimeout(() => setPhase("delete"), 1100);
    else if (n > 0) t = setTimeout(() => setN(n - 1), 14);
    else
      t = setTimeout(() => {
        setK(k + 1);
        setPhase("type");
      }, 320);
    return () => clearTimeout(t);
  }, [still, inView, phase, n, k, idea.text]);

  const shown = still ? idea.text : idea.text.slice(0, n);
  const building = phase === "build" || phase === "done";
  const active = still || building ? idea.genre : null;

  return (
    <div ref={box} className="flex w-full max-w-[380px] flex-col items-center gap-4">
      <div className="tile-dark flex w-full items-center gap-2 py-2 pr-2 pl-4">
        <span className="min-w-0 flex-1 truncate text-[14px] text-fg">
          {shown}
          <span aria-hidden className={cn("ml-0.5 inline-block h-4 w-[2px] translate-y-[3px] bg-accent", phase === "type" || phase === "delete" ? "opacity-100" : "motion-safe:animate-pulse")} />
        </span>
        <span
          className="btn-mini shrink-0 px-3 py-1.5 text-[12.5px] transition-transform duration-150"
          style={{ transform: phase === "press" ? "translateY(3px)" : "translateY(0)" }}
        >
          {de ? "Bauen" : "Build"}
        </span>
      </div>

      {/* Build progress: fills while building, check when done */}
      <div className="flex w-full items-center gap-3 px-1" aria-hidden>
        <span className="relative h-2 flex-1 overflow-hidden rounded-[3px] bg-white/[0.07]">
          <span
            className="absolute inset-0 origin-left rounded-[3px] bg-[linear-gradient(90deg,#95ec3c,#b8ff6a)]"
            style={{
              transform: `scaleX(${still || building ? 1 : 0})`,
              transition: phase === "build" ? "transform 1.35s cubic-bezier(0.4, 0, 0.2, 1)" : phase === "delete" ? "transform 0.3s ease-out" : "none",
              opacity: phase === "delete" || phase === "type" ? 0 : 1,
            }}
          />
        </span>
        <span className="relative grid size-5 place-items-center">
          <span
            className="absolute inset-0 grid place-items-center rounded-[6px] bg-accent text-[#0a1404] transition-[opacity,transform] duration-300 ease-[var(--ease-out-expo)]"
            style={{ opacity: still || phase === "done" ? 1 : 0, transform: still || phase === "done" ? "scale(1)" : "scale(0.5)" }}
          >
            <IconCheck className="size-3" />
          </span>
        </span>
      </div>

      <ul className="flex flex-wrap justify-center gap-1.5">
        {GENRES.map((g) => {
          const on = active === g;
          return (
            <li key={g} className="relative rounded-[9px] border border-white/10 px-2.5 py-1 text-[13px]">
              <span
                aria-hidden
                className="absolute -inset-px rounded-[9px] border border-accent/60 bg-accent/10 transition-opacity duration-300"
                style={{ opacity: on ? 1 : 0 }}
              />
              <span className={cn("relative transition-colors duration-300", on ? "text-fg" : "text-muted")}>{g}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
