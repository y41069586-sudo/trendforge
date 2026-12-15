"use client";

import { localized } from "@/lib/language";
import { useLanguage } from "@/lib/use-language";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { animate, AnimatePresence, m, useInView, type AnimationPlaybackControls } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DemoBadge } from "@/components/ui/Badge";
import { PIPELINE_STEPS as PIPELINE_STEPSByLanguage } from "@/lib/mock/pipeline";
import { trendRisers } from "@/lib/data/trends";
import { displayName, genreLabel as genreLabelByLanguage } from "@/lib/roblox/format";
import Image from "next/image";
import { cn, formatNumber as formatNumberByLanguage, formatTimer } from "@/lib/utils";
import { PipelineSteps } from "./PipelineSteps";
import { RobloxWindow } from "./RobloxWindow";

const EASE = [0.16, 1, 0.3, 1] as const;

type Phase = "idle" | "typing" | "submit" | "pipeline" | "live" | "reset";

export interface PromptToGameProps {
  prompt: string;
  gameTitle?: string;
  clipSrc?: string | null;
  posterSrc?: string | null;
  timerEndSeconds?: number;
  ccuEnd?: number;
  /** Restart automatically after finishing (hero). */
  loop?: boolean;
  /** Start when scrolled into view (and restart on re-entry) vs. immediately. */
  trigger?: "inView" | "immediate";
  /** The prompt was already typed by the user (dashboard). */
  skipTyping?: boolean;
  /** Mark CCU/timer as example values. */
  exampleLabel?: boolean;
  /** Mechanic shown in the build log. */
  mechanicTag?: string;
  onComplete?: () => void;
  className?: string;
}

class Aborted extends Error {}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Aborted());
    const t = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(new Aborted());
      },
      { once: true },
    );
  });
}

/** Two build-log lines per pipeline step. */
function buildLog(mechanicTag: string, de: boolean) {
  return [
    [
      { k: "ok", t: (de ? "trend_snapshots: 72 h Verlauf geladen" : "trend_snapshots: 72h history loaded") },
      { k: "ok", t: (de ? "Aufsteiger-Score berechnet" : "Trend score calculated") },
    ],
    [
      { k: "ok", t: `mechanic_tag: ${mechanicTag}` },
      { k: "ok", t: (de ? "core_loop + monetization extrahiert" : "core_loop + monetization extracted") },
    ],
    [
      { k: "add", t: "ServerScriptService/TycoonService.server.lua" },
      { k: "add", t: "ReplicatedStorage/Modules/Dropper.lua" },
    ],
    [
      { k: "ok", t: (de ? "luau-analyze: 0 Fehler" : "luau-analyze: 0 errors") },
      { k: "up", t: (de ? "Place-Version veröffentlicht" : "Place version published") },
    ],
  ] as const;
}

const STEP_DETAILSByLanguage = localized((de): Record<string, string> => ({
  trend: (de ? "CCU-Wachstum 24 h / 72 h" : "24h / 72h CCU growth"),
  mechanic: (de ? "Core Loop + Monetarisierung" : "Core loop + monetization"),
  scripts: (de ? "Skripte, Module, Map" : "Scripts, modules, map"),
  publish: "Open Cloud Place Publishing",
}));

/**
 * "Prompt → Spiel" as a complete app window:
 * the prompt types itself (the matching trend card lights up), enter pulses,
 * pipeline steps tick off next to a streaming build log with a running timer,
 * then the prompt field morphs into the game window and CCU counts up in the
 * status bar. Transform/opacity only (the morph is a Framer layout animation).
 */
export function PromptToGame({
  prompt,
  gameTitle: title,
  clipSrc = null,
  posterSrc = null,
  timerEndSeconds = 522,
  ccuEnd = 1284,
  loop = true,
  trigger = "inView",
  skipTyping = false,
  exampleLabel = true,
  mechanicTag: tag,
  onComplete,
  className,
}: PromptToGameProps) {
  const locale = useLanguage();
  const de = locale === "de";
  const STEP_DETAILS = STEP_DETAILSByLanguage[locale];
  const PIPELINE_STEPS = PIPELINE_STEPSByLanguage[locale];
  const formatNumber = formatNumberByLanguage[locale];
  const genreLabel = genreLabelByLanguage[locale];
  const gameTitle = title ?? (de ? "Dein generiertes Spiel" : "Your generated game");
  const mechanicTag = tag ?? (de ? "Dropper-Tycoon" : "Dropper Tycoon");
  const rootRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<HTMLSpanElement>(null);
  const ccuRef = useRef<HTMLSpanElement>(null);
  const anims = useRef<AnimationPlaybackControls[]>([]);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const reduce = usePrefersReducedMotion();
  const inView = useInView(rootRef, { amount: 0.25 });
  const shouldRun = trigger === "immediate" || inView;

  const [phaseState, setPhase] = useState<Phase>(skipTyping ? "submit" : "idle");
  const [typedState, setTyped] = useState(skipTyping ? prompt.length : 0);
  const [stepsState, setStepsDone] = useState(0);
  // Reduced motion: show the finished state, no timeline (derived, not set).
  const phase: Phase = reduce ? "live" : phaseState;
  const typed = reduce ? prompt.length : typedState;
  const stepsDone = reduce ? PIPELINE_STEPS.length : stepsState;

  const log = useMemo(() => buildLog(mechanicTag, de), [mechanicTag, de]);
  const cards = useMemo(
    () => [...trendRisers[locale]].filter((r) => r.rank_now !== null).sort((a, b) => a.rank_now! - b.rank_now!).slice(0, 3),
    [locale],
  );
  // "… auf Platz 3 …" in the prompt lights up the #3 card once it is typed.
  const rankMatch = /(?:Platz |#)(\d+)/.exec(prompt);
  const highlightRank = rankMatch && typed >= rankMatch.index + rankMatch[0].length ? Number(rankMatch[1]) : null;

  const stopAnims = useCallback(() => {
    anims.current.forEach((a) => a.stop());
    anims.current = [];
  }, []);

  const setTimerText = (s: number) => timerRef.current && (timerRef.current.textContent = formatTimer(s));
  const setCcuText = useCallback((n: number) => ccuRef.current && (ccuRef.current.textContent = formatNumber(n)), [formatNumber]);

  useEffect(() => {
    if (!reduce) return;
    stopAnims();
    setTimerText(timerEndSeconds);
    setCcuText(ccuEnd);
    onCompleteRef.current?.();
  }, [reduce, timerEndSeconds, ccuEnd, stopAnims, setCcuText]);

  useEffect(() => {
    if (reduce) return;
    // Out of view: stop. Each run resets its own state, so re-entry restarts cleanly.
    if (!shouldRun) return stopAnims();

    const ctrl = new AbortController();
    const { signal } = ctrl;
    // Deterministic but irregular typing rhythm
    let seed = 7;
    const jitter = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

    async function run() {
      do {
        stopAnims();
        setStepsDone(0);
        setTimerText(0);
        setCcuText(0);

        if (!skipTyping) {
          setPhase("typing");
          setTyped(0);
          await sleep(700, signal);
          for (let i = 1; i <= prompt.length; i++) {
            setTyped(i);
            const ch = prompt[i - 1];
            await sleep(30 + jitter() * 55 + (ch === " " ? 35 : 0) + (ch === "," ? 220 : 0), signal);
          }
          await sleep(650, signal);
        } else {
          setTyped(prompt.length);
        }

        setPhase("submit");
        await sleep(650, signal);

        setPhase("pipeline");
        const stepMs = 900;
        anims.current.push(
          animate(0, timerEndSeconds, {
            duration: (stepMs * PIPELINE_STEPS.length) / 1000,
            ease: [0.3, 0, 0.6, 1],
            onUpdate: setTimerText,
          }),
        );
        for (let s = 1; s <= PIPELINE_STEPS.length; s++) {
          await sleep(stepMs, signal);
          setStepsDone(s);
        }
        await sleep(600, signal);

        setPhase("live");
        await sleep(900, signal);
        anims.current.push(animate(0, ccuEnd, { duration: 3.8, ease: [0.22, 1, 0.36, 1], onUpdate: setCcuText }));
        await sleep(loop ? 5600 : 3800, signal);

        if (!loop) {
          onCompleteRef.current?.();
          return;
        }
        setPhase("reset");
        await sleep(700, signal);
      } while (!signal.aborted);
    }

    run().catch((e) => {
      if (!(e instanceof Aborted)) throw e;
    });
    return () => {
      ctrl.abort();
      stopAnims();
    };
  }, [shouldRun, reduce, prompt, skipTyping, loop, timerEndSeconds, ccuEnd, stopAnims, setCcuText, PIPELINE_STEPS.length]);

  const isLive = phase === "live";
  const building = phase === "pipeline";
  const pressed = phase === "submit";
  const hidden = phase === "reset";
  const showContext = !skipTyping && (phase === "idle" || phase === "typing" || phase === "submit" || phase === "reset");
  const statusLabel = isLive ? "Live" : building ? (de ? "Baut …" : "Building …") : pressed ? (de ? "Startet …" : "Starting …") : (de ? "Bereit" : "Ready");

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <div className="relative overflow-hidden rounded-[12px] border border-line-strong bg-[#090b0e]/90 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9),0_0_0_1px_rgb(255_255_255/0.02)_inset] backdrop-blur-xl">
        {/* Window chrome */}
        <div className="flex h-11 items-center gap-3 border-b border-line bg-white/[0.02] px-4">
          <span className="flex gap-1.5" aria-hidden>
            <span className="size-2.5 rounded-[1.5px] bg-white/10" />
            <span className="size-2.5 rounded-[1.5px] bg-white/10" />
            <span className="size-2.5 rounded-[1.5px] bg-white/10" />
          </span>
          <span className="hidden text-[12.5px] text-muted sm:inline">
            risebrick <span className="text-subtle">{de ? "/de" : "/en"}</span> <span className="text-fg/90">{de ? "Generieren" : "Generate"}</span>
          </span>
          <span className="ml-auto flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[5px] border px-2 py-0.5 text-[12px] font-medium transition-colors duration-300",
                isLive ? "border-accent/30 bg-accent/10 text-accent" : building || pressed ? "border-accent-2/25 bg-accent-2/10 text-accent-2" : "border-line-strong text-muted",
              )}
            >
              <span className={cn("size-1.5 rounded-[1.5px]", isLive ? "bg-accent" : building || pressed ? "bg-accent-2" : "bg-subtle")} />
              {statusLabel}
            </span>
            {exampleLabel && <DemoBadge label={de ? "Beispiel" : "Example"} className="hidden sm:inline-flex" />}
          </span>
        </div>

        {/* Stage */}
        <m.div
          animate={{ opacity: hidden ? 0 : 1 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="relative h-[540px] sm:h-[440px] lg:h-[460px]"
        >
          <div aria-hidden className="bg-dots absolute inset-0 opacity-40" />

          {/* Lower area: trend context → build */}
          <div className="absolute inset-x-4 top-[5.25rem] bottom-4 sm:inset-x-6 sm:top-[6.5rem] sm:bottom-6">
            <AnimatePresence mode="wait" initial={false}>
              {showContext ? (
                <m.div
                  key="context"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.45, ease: EASE }}
                  className="flex h-full flex-col"
                >
                  <p className="mb-3 text-[13px] text-muted">
                    {de ? "Gerade im Aufstieg auf Roblox, echte Daten" : "Rising on Roblox, real data"}
                  </p>
                  <ul className="grid min-h-0 flex-1 content-center gap-2.5 sm:grid-cols-3 sm:content-stretch sm:gap-3">
                    {cards.map((r) => {
                      const hot = highlightRank === r.rank_now;
                      const ccu = r.snapshots[r.snapshots.length - 1].playing;
                      return (
                        <li
                          key={r.game.universe_id}
                          className={cn(
                            "relative flex items-center gap-3 overflow-hidden rounded-lg border p-3 transition-[border-color,background-color,box-shadow] duration-500 sm:flex-col sm:items-stretch sm:gap-0 sm:p-4",
                            hot ? "border-accent/45 bg-accent/[0.05]" : "border-line bg-white/[0.02]",
                          )}
                        >
                          {/* The game's own page image (Roblox CDN) */}
                          <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/[0.03] sm:w-auto">
                            {r.game.thumbnail_urls[0] && (
                              <Image src={r.game.thumbnail_urls[0]} alt={(de ? `Vorschaubild von ${r.game.name}` : `Thumbnail for ${r.game.name}`)} fill unoptimized sizes="(min-width: 640px) 240px, 112px" className="object-cover" />
                            )}
                            <span
                              className={cn(
                                "absolute top-2 left-2 rounded-md px-1.5 py-0.5 text-[12px] font-semibold tabular-nums backdrop-blur-md transition-colors",
                                hot ? "bg-accent text-bg" : "bg-black/60 text-fg",
                              )}
                            >
                              #{r.rank_now}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1 sm:mt-3 sm:flex-none">
                            <p className="truncate text-[13.5px] font-medium text-fg" title={r.game.name}>
                              {displayName(r.game.name)}
                            </p>
                            <p className="truncate text-[12px] text-muted">{r.mechanic?.mechanic_tag ?? genreLabel(r.game.genre)}</p>
                          </div>
                          <div className="flex flex-col items-end sm:mt-2 sm:flex-row sm:items-baseline sm:justify-between">
                            <span className="text-[13px] font-semibold text-fg tabular-nums">{formatNumber(ccu)}</span>
                            <span className="text-[12px] text-subtle">{de ? "spielen" : "playing"}<span className="hidden sm:inline"> {de ? "gerade" : "now"}</span></span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </m.div>
              ) : !isLive ? (
                <m.div
                  key="build"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: EASE }}
                  className="grid h-full gap-3 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] sm:gap-4"
                >
                  {/* Steps + timer */}
                  <div className="flex flex-col rounded-lg border border-line bg-white/[0.02] p-4 sm:p-5">
                    <div className="mb-4 flex items-end justify-between">
                      <span className="text-[13px] font-medium text-fg-2">Pipeline</span>
                      <span className="flex items-baseline gap-1.5">
                        <span ref={timerRef} className="text-2xl font-semibold tracking-tight text-fg tabular-nums">
                          0:00
                        </span>
                        <span className="text-[12px] text-subtle">min</span>
                      </span>
                    </div>
                    <PipelineSteps steps={PIPELINE_STEPS} done={stepsDone} running={building} details={STEP_DETAILS} />
                  </div>

                  {/* Build log */}
                  <div className="hidden min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-black/40 sm:flex">
                    <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
                      <span className="font-mono text-[12px] text-muted">build.log</span>
                      <span className="ml-auto font-mono text-[12px] text-subtle">{Math.min(stepsDone * 2, 8)}/8</span>
                    </div>
                    <ol className="flex flex-col gap-1.5 p-4 font-mono text-[12px] leading-relaxed">
                      {log.slice(0, Math.min(PIPELINE_STEPS.length, stepsDone + (building ? 1 : 0))).flatMap((pair, s) =>
                        pair.map((l, j) => {
                          const pending = s === stepsDone; // lines of the running step
                          return (
                            <m.li
                              key={`${s}-${j}`}
                              initial={{ opacity: 0, x: -6 }}
                              animate={{ opacity: pending ? 0.55 : 1, x: 0 }}
                              transition={{ duration: 0.35, ease: EASE, delay: j * 0.25 }}
                              className="flex gap-2.5 whitespace-nowrap"
                            >
                              <span className={cn("w-3 shrink-0 text-center", l.k === "add" ? "text-accent-2" : l.k === "up" ? "text-info" : "text-accent")}>
                                {l.k === "add" ? "+" : l.k === "up" ? "↑" : "✓"}
                              </span>
                              <span className="truncate text-fg/80">{l.t}</span>
                            </m.li>
                          );
                        }),
                      )}
                      {building && (
                        <li className="flex gap-2.5">
                          <span className="w-3" />
                          <span className="caret inline-block h-[1.1em] w-[7px] translate-y-[0.15em] bg-fg/60" />
                        </li>
                      )}
                    </ol>
                  </div>
                </m.div>
              ) : null}
            </AnimatePresence>
          </div>

          {/* Prompt field → game window (layout morph) */}
          <m.div
            layout
            transition={{ layout: { duration: 0.9, ease: EASE } }}
            style={{ borderRadius: 14 }}
            className={cn(
              "absolute z-10 overflow-hidden border bg-[#0c0f13]",
              isLive
                ? "inset-3 border-line-strong sm:inset-4"
                : cn(
                    "inset-x-4 top-4 h-[3.5rem] sm:inset-x-6 sm:top-6 sm:h-16",
                    pressed || building ? "border-accent/40" : "border-line-strong",
                  ),
            )}
          >
            {/* Input layer */}
            <m.div
              animate={{ opacity: isLive ? 0 : 1 }}
              transition={{ duration: isLive ? 0.15 : 0.4 }}
              className="absolute inset-0 flex items-center gap-3 px-4 sm:px-5"
            >
              <p className="min-w-0 flex-1 truncate text-[13.5px] tracking-[-0.01em] text-fg sm:text-[15.5px]">
                <span className="sr-only">{prompt}</span>
                <span aria-hidden>
                {typed === 0 && phase !== "typing" ? (
                  <span className="text-subtle">{de ? "Beschreibe dein Spiel …" : "Describe your game …"}</span>
                ) : (
                  <>
                    {prompt.slice(0, typed)}
                    {(phase === "typing" || phase === "idle") && <span className="caret ml-px inline-block h-[1.1em] w-[2px] translate-y-[0.2em] bg-accent" />}
                  </>
                )}
                </span>
              </p>
              <m.span
                animate={pressed ? { scale: [1, 0.86, 1] } : { scale: 1 }}
                transition={{ duration: 0.38, ease: EASE }}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors duration-300",
                  pressed || building ? "bg-accent text-[#0a0f04]" : "border border-line-strong bg-white/[0.04] text-muted",
                )}
              >
                <span className="hidden sm:inline">{de ? "Bauen" : "Build"}</span>
                <span aria-hidden>↵</span>
              </m.span>
            </m.div>

            {/* Pulse ring on enter */}
            {pressed && (
              <m.span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[inherit] border-2 border-accent"
                initial={{ opacity: 0.9, scale: 1 }}
                animate={{ opacity: 0, scale: 1.05 }}
                transition={{ duration: 0.6, ease: EASE }}
              />
            )}

            {/* Game window layer */}
            <m.div initial={false} animate={{ opacity: isLive ? 1 : 0 }} transition={{ duration: 0.45, delay: isLive ? 0.65 : 0 }} className="absolute inset-0">
              {isLive && (
                <RobloxWindow title={gameTitle} clipSrc={clipSrc} posterSrc={posterSrc}>
                  <m.span
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 1.1 }}
                    className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-[5px] border border-accent/25 bg-black/60 px-2.5 py-1 text-[12px] text-fg backdrop-blur"
                  >
                    <svg viewBox="0 0 16 16" className="size-3 text-accent" aria-hidden>
                      <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                    </svg>
                    {de ? "Veröffentlicht in" : "Published in"} <span className="tabular-nums">{formatTimer(timerEndSeconds)}</span>
                  </m.span>
                </RobloxWindow>
              )}
            </m.div>
          </m.div>
        </m.div>

        {/* Status bar: live CCU underneath the window */}
        <div className="flex h-14 items-center gap-3 border-t border-line bg-white/[0.015] px-4 sm:px-5" aria-live="polite">
          <span className="relative flex size-2">
            {isLive && <span className="absolute inset-0 animate-ping rounded-[1.5px] bg-accent opacity-60 motion-reduce:animate-none" />}
            <span className={cn("relative size-2 rounded-[1.5px] transition-colors", isLive ? "bg-accent" : "bg-subtle")} />
          </span>
          <span className="text-[13px] text-muted">{de ? "Spieler online" : "Players online"}</span>
          <span ref={ccuRef} className="text-xl font-semibold tracking-tight text-fg tabular-nums">
            0
          </span>
          <span className="text-[13px] text-muted">CCU</span>
          {exampleLabel && <span className="rounded-[5px] border border-warn/30 bg-warn/10 px-2 py-0.5 text-[12px] text-warn">{de ? "Beispielwert" : "Example value"}</span>}
          <span className="ml-auto hidden text-[12px] text-subtle sm:inline">{isLive ? gameTitle : (de ? "Noch nicht veröffentlicht" : "Not published yet")}</span>
        </div>
      </div>
    </div>
  );
}
