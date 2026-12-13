"use client";

import { animate, m, useInView, type AnimationPlaybackControls } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { BlockScene } from "@/components/pipeline/BlockScene";
import { IconCheck } from "@/components/ui/icons";
import { HERO_EXAMPLE, HERO_PROMPT } from "@/lib/config";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { PIPELINE_STEPS } from "@/lib/mock/pipeline";
import { cn, formatNumber, formatTimer } from "@/lib/utils";

type Phase = "typing" | "submit" | "build" | "live";
const EASE = [0.22, 1, 0.36, 1] as const;

class Aborted extends Error {}
const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Aborted());
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(new Aborted())), { once: true });
  });

/**
 * "Prompt → Spiel", the calm version: a sentence types itself, four steps
 * tick off in one line with a timer, then the game appears with a rising
 * player count. Time and players are example values and say so.
 * Loops while in view, restarts on re-entry; reduced motion = final state.
 */
export function PromptDemo() {
  const rootRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<HTMLSpanElement>(null);
  const ccuRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(rootRef, { amount: 0.4 });
  const reduce = usePrefersReducedMotion();

  const [phaseState, setPhase] = useState<Phase>("typing");
  const [typedState, setTyped] = useState(0);
  const [doneState, setDone] = useState(0);
  const phase: Phase = reduce ? "live" : phaseState;
  const typed = reduce ? HERO_PROMPT.length : typedState;
  const done = reduce ? PIPELINE_STEPS.length : doneState;

  useEffect(() => {
    const t = timerRef.current;
    const c = ccuRef.current;
    if (reduce) {
      if (t) t.textContent = formatTimer(HERO_EXAMPLE.timerEndSeconds);
      if (c) c.textContent = formatNumber(HERO_EXAMPLE.ccuEnd);
      return;
    }
    if (!inView) return;
    const ctrl = new AbortController();
    const { signal } = ctrl;
    let anims: AnimationPlaybackControls[] = [];
    const stop = () => (anims.forEach((a) => a.stop()), (anims = []));
    const setT = (s: number) => t && (t.textContent = formatTimer(s));
    const setC = (n: number) => c && (c.textContent = formatNumber(n));
    let seed = 7;
    const jitter = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

    (async () => {
      do {
        stop();
        setPhase("typing");
        setTyped(0);
        setDone(0);
        setT(0);
        setC(0);
        await sleep(500, signal);
        for (let i = 1; i <= HERO_PROMPT.length; i++) {
          setTyped(i);
          await sleep(28 + jitter() * 45 + (HERO_PROMPT[i - 1] === " " ? 30 : 0), signal);
        }
        await sleep(500, signal);
        setPhase("submit");
        await sleep(450, signal);
        setPhase("build");
        const stepMs = 750;
        anims.push(animate(0, HERO_EXAMPLE.timerEndSeconds, { duration: (stepMs * PIPELINE_STEPS.length) / 1000, ease: [0.3, 0, 0.6, 1], onUpdate: setT }));
        for (let s = 1; s <= PIPELINE_STEPS.length; s++) {
          await sleep(stepMs, signal);
          setDone(s);
        }
        await sleep(350, signal);
        setPhase("live");
        anims.push(animate(0, HERO_EXAMPLE.ccuEnd, { duration: 3.2, delay: 0.4, ease: [0.22, 1, 0.36, 1], onUpdate: setC }));
        await sleep(6500, signal);
      } while (!signal.aborted);
    })().catch((e) => {
      if (!(e instanceof Aborted)) throw e;
    });
    return () => {
      ctrl.abort();
      stop();
    };
  }, [inView, reduce]);

  const live = phase === "live";

  return (
    <div ref={rootRef} className="mx-auto max-w-[760px]">
      <div className="rounded-[14px] border border-line bg-[#0e1013] p-4 sm:p-5">
        {/* Prompt */}
        <div
          className={cn(
            "flex h-14 items-center gap-3 rounded-[10px] border bg-black/30 pr-2 pl-4 transition-colors duration-300",
            phase === "submit" ? "border-accent/50" : "border-line-strong",
          )}
        >
          <p className="min-w-0 flex-1 truncate text-[15px] text-fg sm:text-[16px]">
            <span className="sr-only">{HERO_PROMPT}</span>
            <span aria-hidden>
              {HERO_PROMPT.slice(0, typed)}
              {phase === "typing" && <span className="caret ml-px inline-block h-[1.1em] w-[2px] translate-y-[0.2em] bg-accent" />}
            </span>
          </p>
          <span
            aria-hidden
            className={cn(
              "inline-flex h-10 shrink-0 items-center rounded-[8px] bg-accent px-4 text-[14px] font-semibold text-[#0a0f04] shadow-[inset_0_-3px_0_rgb(0_0_0/0.24)] transition-transform duration-150",
              phase === "submit" && "translate-y-px scale-[0.97]",
            )}
          >
            Bauen
          </span>
        </div>

        {/* Steps in one line + timer */}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2.5 px-1">
          <ol className="grid flex-1 grid-cols-2 gap-x-5 gap-y-2.5 sm:flex sm:flex-wrap">
            {PIPELINE_STEPS.map((s, i) => {
              const isDone = i < done;
              const running = phase === "build" && i === done;
              return (
                <li key={s.id} className={cn("flex items-center gap-2 text-[13px] transition-colors duration-300", isDone ? "text-fg-2" : "text-subtle")}>
                  <span
                    className={cn(
                      "grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition-colors duration-300",
                      isDone ? "border-accent/40 bg-accent/15 text-accent" : running ? "lab-tick border-white/25" : "border-line-strong",
                    )}
                  >
                    {isDone && <IconCheck className="size-3" />}
                  </span>
                  {s.label}
                </li>
              );
            })}
          </ol>
          <span className="text-[13px] text-subtle tabular-nums">
            <span ref={timerRef} className="text-fg-2">
              0:00
            </span>{" "}
            min
          </span>
        </div>

        {/* Result */}
        <div className="relative mt-4 aspect-[4/3] overflow-hidden sm:aspect-[16/8] rounded-[10px] border border-line bg-[#070a0d]">
          <m.div
            className="absolute inset-0"
            initial={false}
            animate={{ opacity: live ? 1 : 0.12, y: live ? 0 : 10 }}
            transition={{ duration: reduce ? 0 : 0.7, ease: EASE }}
          >
            <BlockScene theme="space" className="size-full" />
          </m.div>
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/75 to-transparent px-4 pt-10 pb-3">
            <div>
              <p className="text-[15px] font-semibold text-fg">Weltraum-Tycoon</p>
              <p className="text-[12px] text-fg-2">Illustration, echte Aufnahme folgt</p>
            </div>
            <m.p
              className="text-right"
              initial={false}
              animate={{ opacity: live ? 1 : 0 }}
              transition={{ duration: reduce ? 0 : 0.4 }}
            >
              <span ref={ccuRef} className="block text-[22px] leading-none font-semibold text-fg tabular-nums">
                0
              </span>
              <span className="text-[12px] text-fg-2">spielen, Beispielwert</span>
            </m.p>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-[13px] text-subtle">Zeit und Spielerzahl sind Beispielwerte. Die Demo läuft beschleunigt.</p>
    </div>
  );
}
