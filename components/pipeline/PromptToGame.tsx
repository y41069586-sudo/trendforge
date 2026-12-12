"use client";

import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { animate, m, useInView, type AnimationPlaybackControls } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { PIPELINE_STEPS } from "@/lib/mock/pipeline";
import { cn, formatNumber, formatTimer } from "@/lib/utils";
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
  onComplete?: () => void;
  className?: string;
}

class Aborted extends Error {}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Aborted());
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new Aborted());
    }, { once: true });
  });
}

/**
 * "Prompt → Spiel": types a prompt, presses enter, ticks off the pipeline
 * with a running timer, morphs the input into a game window and counts CCU up.
 * Transform/opacity only (the morph is a Framer layout animation = FLIP transforms).
 */
export function PromptToGame({
  prompt,
  gameTitle = "Dein generiertes Spiel",
  clipSrc = null,
  posterSrc = null,
  timerEndSeconds = 522,
  ccuEnd = 1284,
  loop = true,
  trigger = "inView",
  skipTyping = false,
  exampleLabel = true,
  onComplete,
  className,
}: PromptToGameProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<HTMLSpanElement>(null);
  const ccuRef = useRef<HTMLSpanElement>(null);
  const anims = useRef<AnimationPlaybackControls[]>([]);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const reduce = usePrefersReducedMotion();
  const inView = useInView(rootRef, { amount: 0.2 });
  const shouldRun = trigger === "immediate" || inView;

  const [phaseState, setPhase] = useState<Phase>(skipTyping ? "submit" : "idle");
  const [typedState, setTyped] = useState(skipTyping ? prompt.length : 0);
  const [stepsState, setStepsDone] = useState(0);
  // Reduced motion: show the finished state, no timeline (derived, not set).
  const phase: Phase = reduce ? "live" : phaseState;
  const typed = reduce ? prompt.length : typedState;
  const stepsDone = reduce ? PIPELINE_STEPS.length : stepsState;

  const stopAnims = useCallback(() => {
    anims.current.forEach((a) => a.stop());
    anims.current = [];
  }, []);

  const setTimerText = (s: number) => timerRef.current && (timerRef.current.textContent = formatTimer(s));
  const setCcuText = (n: number) => ccuRef.current && (ccuRef.current.textContent = formatNumber(n));

  useEffect(() => {
    if (!reduce) return;
    stopAnims();
    setTimerText(timerEndSeconds);
    setCcuText(ccuEnd);
    onCompleteRef.current?.();
  }, [reduce, timerEndSeconds, ccuEnd, stopAnims]);

  useEffect(() => {
    if (reduce) return;
    // Out of view: stop. Each run resets its own state, so re-entry restarts cleanly.
    if (!shouldRun) return stopAnims();

    const ctrl = new AbortController();
    const { signal } = ctrl;
    // Deterministic but irregular typing rhythm
    let seed = 7;
    const jitter = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

    async function run() {
      do {
        stopAnims();
        setStepsDone(0);
        setTimerText(0);
        setCcuText(0);

        if (!skipTyping) {
          setPhase("typing");
          setTyped(0);
          await sleep(550, signal);
          for (let i = 1; i <= prompt.length; i++) {
            setTyped(i);
            const ch = prompt[i - 1];
            await sleep(26 + jitter() * 52 + (ch === " " ? 30 : 0) + (ch === "," ? 160 : 0), signal);
          }
          await sleep(380, signal);
        } else {
          setTyped(prompt.length);
        }

        setPhase("submit");
        await sleep(620, signal);

        setPhase("pipeline");
        const stepMs = 720;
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
        await sleep(420, signal);

        setPhase("live");
        await sleep(700, signal);
        anims.current.push(
          animate(0, ccuEnd, { duration: 3.6, ease: [0.22, 1, 0.36, 1], onUpdate: setCcuText }),
        );
        await sleep(loop ? 5200 : 3600, signal);

        if (!loop) {
          onCompleteRef.current?.();
          return;
        }
        setPhase("reset");
        await sleep(650, signal);
      } while (!signal.aborted);
    }

    run().catch((e) => {
      if (!(e instanceof Aborted)) throw e;
    });
    return () => {
      ctrl.abort();
      stopAnims();
    };
  }, [shouldRun, reduce, prompt, skipTyping, loop, timerEndSeconds, ccuEnd, stopAnims]);

  const isLive = phase === "live";
  const showSteps = phase === "pipeline";
  const pressed = phase === "submit";
  const hidden = phase === "reset";

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <m.div
        animate={{ opacity: hidden ? 0 : 1 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="glass relative aspect-square w-full overflow-hidden rounded-[22px] sm:aspect-[16/10]"
      >
        <div aria-hidden className="bg-dots absolute inset-0 opacity-60" />

        {/* Prompt shell → game window (layout morph) */}
        <m.div
          layout
          transition={{ layout: { duration: 0.85, ease: EASE } }}
          style={{ borderRadius: isLive ? 14 : 16 }}
          className={cn(
            "absolute z-10 overflow-hidden border bg-[#0b0e11]",
            isLive
              ? "inset-[3%] border-line-strong"
              : "left-[5%] right-[5%] top-[12%] h-14 border-line-strong sm:left-[12%] sm:right-[12%] sm:top-[20%] sm:h-16",
          )}
        >
          {/* Input layer */}
          <m.div
            animate={{ opacity: isLive ? 0 : 1 }}
            transition={{ duration: isLive ? 0.15 : 0.4 }}
            className="absolute inset-0 flex items-center gap-3 px-4 sm:px-5"
          >
            <svg viewBox="0 0 20 20" className="size-4 shrink-0 text-accent" fill="currentColor" aria-hidden>
              <path d="M10 1.5c.7 4 1.9 5.2 6 6-4.1.8-5.3 2-6 6-.7-4-1.9-5.2-6-6 4.1-.8 5.3-2 6-6Z" />
            </svg>
            <p className="min-w-0 flex-1 truncate text-[13.5px] tracking-[-0.01em] text-fg sm:text-base" aria-label={prompt}>
              {typed === 0 && phase !== "typing" ? (
                <span className="text-subtle">Beschreibe dein Spiel …</span>
              ) : (
                <>
                  {prompt.slice(0, typed)}
                  {(phase === "typing" || phase === "idle") && (
                    <span className="caret ml-px inline-block h-[1.1em] w-[2px] translate-y-[0.2em] bg-accent" />
                  )}
                </>
              )}
            </p>
            <m.span
              animate={pressed ? { scale: [1, 0.86, 1] } : { scale: 1 }}
              transition={{ duration: 0.38, ease: EASE }}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors duration-300",
                pressed || phase === "pipeline" ? "border-accent/40 bg-accent text-[#0a0f04]" : "border-line-strong bg-white/[0.04] text-muted",
              )}
            >
              <span className="hidden sm:inline">Bauen</span>
              <span aria-hidden>↵</span>
            </m.span>
          </m.div>

          {/* Pulse ring on enter */}
          {pressed && (
            <m.span
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-[inherit] border-2 border-accent"
              initial={{ opacity: 0.9, scale: 1 }}
              animate={{ opacity: 0, scale: 1.06 }}
              transition={{ duration: 0.6, ease: EASE }}
            />
          )}

          {/* Game window layer */}
          <m.div
            initial={false}
            animate={{ opacity: isLive ? 1 : 0 }}
            transition={{ duration: 0.45, delay: isLive ? 0.6 : 0 }}
            className="absolute inset-0"
          >
            {isLive && <RobloxWindow title={gameTitle} clipSrc={clipSrc} posterSrc={posterSrc} />}
          </m.div>
        </m.div>

        {/* Pipeline steps + timer */}
        <m.div
          initial={false}
          animate={{ opacity: showSteps ? 1 : 0, y: showSteps ? 0 : 10 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="absolute left-[5%] right-[5%] top-[calc(12%+4.75rem)] sm:left-[12%] sm:right-[12%] sm:top-[calc(20%+5.5rem)]"
          aria-hidden={!showSteps}
        >
          <div className="mb-3 flex items-center justify-between text-xs text-muted">
            <span className="uppercase tracking-[0.14em]">Pipeline</span>
            <span className="inline-flex items-center gap-1.5 font-mono text-fg tabular-nums">
              <span className="size-1.5 rounded-full bg-accent" />
              <span ref={timerRef}>0:00</span>
            </span>
          </div>
          <PipelineSteps steps={PIPELINE_STEPS} done={stepsDone} running={phase === "pipeline"} className="sm:flex-row sm:flex-wrap sm:gap-x-3 sm:gap-y-3" />
        </m.div>

        {/* Published chip on the live window */}
        <m.div
          initial={false}
          animate={{ opacity: isLive ? 1 : 0, y: isLive ? 0 : -6 }}
          transition={{ duration: 0.4, delay: isLive ? 1 : 0 }}
          className="absolute right-[5%] top-[calc(3%+2.75rem)] z-20 sm:top-[calc(3%+3rem)]"
        >
          <span className="glass inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] text-fg">
            <svg viewBox="0 0 16 16" className="size-3 text-accent" aria-hidden>
              <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            Veröffentlicht in <span className="font-mono tabular-nums">{formatTimer(timerEndSeconds)}</span>
          </span>
        </m.div>
      </m.div>

      {/* CCU counter below */}
      <m.div
        initial={false}
        animate={{ opacity: isLive ? 1 : 0, y: isLive ? 0 : 8 }}
        transition={{ duration: 0.5, ease: EASE, delay: isLive ? 0.7 : 0 }}
        className="mt-4 flex items-center justify-center gap-3"
        aria-live="polite"
      >
        <span className="relative flex size-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-60 motion-reduce:animate-none" />
          <span className="relative size-2 rounded-full bg-accent" />
        </span>
        <span className="text-sm text-muted">Spieler online</span>
        <span ref={ccuRef} className="font-mono text-2xl font-semibold tracking-tight text-fg tabular-nums">
          0
        </span>
        <span className="text-sm text-muted">CCU</span>
        {exampleLabel && (
          <span className="rounded-full border border-warn/30 bg-warn/10 px-2 py-0.5 text-[11px] text-warn">Beispielwert</span>
        )}
      </m.div>
    </div>
  );
}
