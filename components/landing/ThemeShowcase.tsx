"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { art } from "@/lib/config";
import { localized } from "@/lib/language";
import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import type { World } from "./world/world";

const THEMESByLanguage = localized((de) => [
  { id: "space", label: de ? "Weltraum" : "Space", prompt: de ? "Tycoon wie Platz 3, aber im Weltraum" : "A tycoon like the #3 trend, but in space", src: art.themeSpace },
  { id: "ocean", label: de ? "Unterwasser" : "Underwater", prompt: de ? "Tycoon wie Platz 3, aber unter Wasser" : "A tycoon like the #3 trend, but underwater", src: art.themeOcean },
  { id: "jungle", label: de ? "Dschungel" : "Jungle", prompt: de ? "Tycoon wie Platz 3, aber im Dschungel" : "A tycoon like the #3 trend, but in the jungle", src: art.themeJungle },
]);

/** Seconds per theme (build included) before the next one is built. */
const DWELL = 9;
/** On its own: first the sentence is typed and "Build" pressed. A click builds at once. */
const TYPED = 950;

const KEYS = [
  { name: "Shop", color: "#4fd63c", path: "M3 4h2.6l2.2 10.2h9.6L20 7.4H7M9.4 19.2h.01M16.4 19.2h.01" },
  { name: "Pets", color: "#38b6ff", path: "M12 11.6c-2.6 0-4.8 2.6-4.8 4.7 0 1.5 1.2 2.3 2.5 2.3.9 0 1.5-.4 2.3-.4s1.4.4 2.3.4c1.3 0 2.5-.8 2.5-2.3 0-2.1-2.2-4.7-4.8-4.7ZM5.2 11.2h.01M9.2 6.6h.01M14.8 6.6h.01M18.8 11.2h.01" },
  { name: "Rebirth", color: "#ff5d9e", path: "M19 12a7 7 0 1 1-2.2-5.1M19 3.6v4h-4" },
];

/** The display of the game. It belongs to the picture, nothing in it can be pressed. */
function Hud({ running }: { running: boolean }) {
  const cash = useRef<HTMLSpanElement>(null);
  const has = useRef(12480);
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      has.current += 60 + Math.round(Math.random() * 9) * 10;
      if (cash.current) cash.current.textContent = `$${has.current.toLocaleString("en-US")}`;
    }, 700);
    return () => clearInterval(t);
  }, [running]);
  return (
    <div aria-hidden className="hud pointer-events-none absolute inset-0 select-none">
      <div className="absolute top-3.5 left-3.5 grid justify-items-start gap-2.5 sm:top-6 sm:left-6 sm:gap-3">
        {KEYS.map(({ name, color, path }) => (
          <span key={name} className="hud-key flex h-9 items-center gap-1.5 pr-2.5 pl-1.5 text-[13px] sm:h-11 sm:gap-2 sm:pr-3.5 sm:pl-2.5 sm:text-[17px]" style={{ "--key": color } as React.CSSProperties}>
            <svg viewBox="0 0 24 24" className="size-6 sm:size-7" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={path} stroke="#0d0f14" strokeWidth={6.5} />
              <path d={path} stroke="#fff" strokeWidth={2.8} />
            </svg>
            <b>{name}</b>
          </span>
        ))}
      </div>
      <b className="absolute top-4 right-4 text-[24px] text-[#7dff4a] tabular-nums sm:top-5 sm:right-7 sm:text-[36px]"><span ref={cash}>$12,480</span></b>
    </div>
  );
}

/**
 * One sentence, one world: a Roblox map that runs live in the page, seen from behind the own
 * player (world/world.ts). "Build" makes the player jump on the button and the next theme runs
 * over the map, while droppers, belt and buttons stay. Without WebGL or with reduced motion
 * the same three maps change as plain pictures.
 */
export function ThemeShowcase() {
  const locale = useLanguage();
  const de = locale === "de";
  const themes = THEMESByLanguage[locale];
  const calm = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  const [live, setLive] = useState(false);
  const [plain, setPlain] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hold, setHold] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const timer = useRef(0);
  const at = useRef(0);

  useEffect(() => {
    const el = root.current;
    if (!el || calm) return;
    let gone = false;
    let seen = false;
    let started = false;
    const start = () => {
      if (!seen || started || !world.current) return;
      started = true;
      setLive(true);
      world.current.show(at.current);
    };
    const load = async () => {
      try {
        const { createWorld } = await import("./world/world");
        if (gone || !canvas.current) return;
        const made = await createWorld(canvas.current, { de, onLost: () => setPlain(true) });
        if (gone) return made.dispose();
        world.current = made;
        made.run(seen);
        start();
      } catch {
        setPlain(true); // No WebGL here.
      }
    };
    // Loaded well before it is needed. Building starts just before the window comes in from below, so
    // the map grows while one scrolls. The clock for the next theme waits until it is in sight.
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      void load();
    }, { rootMargin: "1800px 0px" });
    const comes = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      world.current?.run(seen);
      start();
    }, { rootMargin: "0px 0px 45% 0px" });
    const sight = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "0px 0px -30% 0px" });
    near.observe(el);
    comes.observe(el);
    sight.observe(el);
    return () => {
      gone = true;
      near.disconnect();
      comes.disconnect();
      sight.disconnect();
      clearTimeout(timer.current);
      world.current?.dispose();
      world.current = null;
    };
  }, [calm, de]);

  const go = (i: number, wait: number) => {
    if (i === active) return;
    at.current = i;
    setActive(i);
    if (!world.current) return;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => world.current?.show(i), wait);
  };

  const theme = themes[active];
  const flat = plain || calm;
  const moves = live && !flat;
  return (
    <div ref={root} data-paused={!visible || hold ? "" : undefined} className="relative mx-auto max-w-[1400px] px-3 sm:px-6">
      <div className="game-window relative h-[clamp(520px,142vw,640px)] overflow-hidden rounded-[22px] sm:h-[clamp(480px,min(56vw,100svh-296px),780px)] sm:rounded-[32px]">
        {flat ? (
          themes.map((t, i) => t.src && (
            <Image key={t.id} src={t.src} alt="" fill sizes="(min-width: 1400px) 1352px, (min-width: 640px) 100vw, 1000px" className={cn("object-cover transition-opacity duration-700", i !== active && "opacity-0")} />
          ))
        ) : (
          <canvas key={locale} ref={canvas} aria-hidden className="absolute inset-0 size-full cursor-grab touch-pan-y active:cursor-grabbing" />
        )}
        <Hud running={visible && !calm} />
      </div>

      <div
        onPointerEnter={(e) => e.pointerType !== "touch" && setHold(true)}
        onPointerLeave={() => setHold(false)}
        onFocus={(e) => e.target.matches(":focus-visible") && setHold(true)}
        onBlur={() => setHold(false)}
        data-dock-clear
        className="relative z-10 mx-auto -mt-[118px] w-full max-w-[660px] px-2 sm:-mt-[92px] sm:px-4"
      >
        <div className="composer p-2.5 sm:p-3">
          <div className="flex min-h-13 items-center gap-3 pl-3 sm:pl-4">
            <p className="min-w-0 flex-1 text-[15.5px] leading-snug text-balance text-fg sm:text-[18px]">
              <span key={theme.id} className={cn("inline-block", moves && "type-in")}>{theme.prompt}</span>
            </p>
            <span key={`b-${theme.id}`} aria-hidden className={cn("btn-mini shrink-0 px-5 py-2.5 text-[15px]", moves && "press-in")}>
              {de ? "Bauen" : "Build"}
            </span>
          </div>
          <div role="group" aria-label="Theme" className="mt-2.5 grid grid-cols-3 gap-1 rounded-[13px] bg-black/35 p-1">
            {themes.map((t, i) => {
              const on = i === active;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => go(i, 120)}
                  className={cn("relative h-11 overflow-hidden rounded-[10px] text-[14px] font-semibold transition-colors sm:text-[15px]", on ? "bg-[#2a3038] text-white" : "text-muted hover:bg-white/5 hover:text-fg")}
                >
                  {t.label}
                  {/* When it is full, the next world gets built */}
                  {on && moves && (
                    <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px]">
                      <span key={active} className="theme-timer block size-full bg-accent" style={{ "--t": `${DWELL}s` } as React.CSSProperties} onAnimationEnd={() => go((active + 1) % themes.length, TYPED)} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <p className="mt-3 text-center text-[13px] text-subtle">Illustration</p>
      </div>
    </div>
  );
}
