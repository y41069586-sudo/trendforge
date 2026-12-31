"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";
import type { Mood, Scene } from "./scene";

/**
 * Where a game begins: no boxes, only the title, the player on the empty plate
 * and the one thing to do right now. The live picture (scene.ts) lies behind
 * the page and is loaded after it, without WebGL the page works the same.
 */
export function Stage({ mood, progress = 0, original, twist = 0, title, lead, above, children }: { mood: Mood; progress?: number; /** Building from a trend: the icon of the original, null if it has none. */ original?: string | null; /** How much of the own twist stands there, 0 to 1. */ twist?: number; title: React.ReactNode; lead?: React.ReactNode; above?: React.ReactNode; children: React.ReactNode }) {
  const ask = mood === "ask";
  const free = useRef<HTMLDivElement>(null);
  return (
    <div className={cn("flex min-h-[calc(100dvh-13.5rem)] flex-col lg:min-h-[calc(100dvh-9rem)]", ask ? "lg:flex-row lg:items-center" : "items-center")}>
      <Live mood={mood} progress={progress} original={original} twist={twist} free={free} />
      <div className={ask ? "sr-only" : "flex flex-col items-center text-center lg:pt-2"}>
        {above && <div className="mb-5">{above}</div>}
        <h1 className="text-display text-[2.2rem] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance text-white sm:text-[2.9rem] xl:text-[3.5rem]">{title}</h1>
        {lead && <p className="mt-3.5 max-w-[42rem] text-[16px] leading-relaxed text-balance text-fg-2 sm:text-[17px]">{lead}</p>}
      </div>
      {/* Nothing but room for the player */}
      <div ref={free} aria-hidden className={ask ? "pointer-events-none hidden self-stretch lg:order-1 lg:ml-6 lg:block lg:flex-1" : "pointer-events-none mt-3 min-h-[230px] w-full flex-1"} />
      <div className={ask ? "w-full lg:w-[min(540px,58%)] lg:shrink-0" : "w-full max-w-[680px]"}>{children}</div>
    </div>
  );
}

/** Tells the scene where the page leaves room, and darkens the side with the words. */
function fit(canvas: HTMLCanvasElement | null, free: HTMLElement | null, dark: HTMLElement | null, scene: Scene | null) {
  if (!canvas || !free || !dark) return;
  const all = canvas.getBoundingClientRect();
  const r = free.getBoundingClientRect();
  if (!r.width) return; // On phones the questions have the screen for themselves.
  const x = r.left - all.left;
  const y = Math.max(r.top + window.scrollY - all.top, 80);
  scene?.place({ x, y, w: r.width, h: Math.min(r.height, all.height - y - 40) });
  if (x > 200) dark.style.backgroundImage = `linear-gradient(90deg,#0a0b0d ${x - 40}px,transparent ${x + 70}px)`;
}

function Live({ mood, progress, original, twist, free }: { mood: Mood; progress: number; original?: string | null; twist: number; free: React.RefObject<HTMLDivElement | null> }) {
  const still = usePrefersReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const dark = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const now = useRef({ mood, progress, original, twist });
  const trend = original !== undefined;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const place = () => fit(canvas.current, free.current, dark.current, scene.current);
    let gone = false;
    // First the page, then the stage: it must not hold up a click or a key.
    const later = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
    later(() => void import("./scene").then(({ createScene }) => {
      if (gone || !canvas.current) return;
      const { mood, progress, original, twist } = now.current;
      try {
        scene.current = createScene(canvas.current, { still, ground: "#0a0b0d", trend, onReady: () => setReady(true) });
      } catch {
        return; // No WebGL here.
      }
      scene.current.set(mood, progress);
      if (original !== undefined) scene.current.original(original, twist);
      place();
    }), { timeout: 1500 });
    const tap = (e: Event) => e.target instanceof HTMLElement && e.target.matches("textarea,input") && scene.current?.tap();
    document.addEventListener("input", tap);
    const watch = new ResizeObserver(place);
    if (free.current) watch.observe(free.current);
    if (canvas.current) watch.observe(canvas.current);
    return () => {
      gone = true;
      watch.disconnect();
      document.removeEventListener("input", tap);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [still, trend, free]);

  useEffect(() => {
    now.current = { mood, progress, original, twist };
  }, [mood, progress, original, twist]);
  useEffect(() => scene.current?.set(mood, progress), [mood, progress]);
  useEffect(() => {
    if (original !== undefined) scene.current?.original(original, twist);
  }, [original, twist]);
  useEffect(() => fit(canvas.current, free.current, dark.current, scene.current), [mood, free]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-[5] bg-[#0a0b0d] lg:left-[264px]">
      <canvas key={`${still}${trend}`} ref={canvas} className={cn("size-full transition-opacity duration-700", !ready ? "opacity-0" : mood === "ask" && "max-lg:opacity-0")} />
      {/* The words stay readable whatever rises behind them. */}
      <div className="absolute inset-x-0 top-0 h-64 bg-[linear-gradient(180deg,#0a0b0d_25%,transparent)]" />
      <div ref={dark} className={cn("absolute inset-0 hidden transition-opacity duration-700 lg:block", mood === "ask" ? "opacity-100" : "opacity-0")} />
    </div>
  );
}

/** Questions stand on the black of the page, nothing is boxed in. */
export const PANEL = "text-fg";
/** What lies on the plate is the same slab as the field it came from. */
export const SLAB = "composer p-5 sm:p-7";
/** A quiet way out next to the one button that matters. */
export const LINK = "rounded-[4px] py-1 text-[15px] font-semibold text-fg-2 underline decoration-white/30 decoration-2 underline-offset-[5px] hover:text-fg hover:decoration-white/60";
