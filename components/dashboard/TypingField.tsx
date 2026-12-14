"use client";

import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

/**
 * Example lines that type themselves into an empty field, pause, delete and
 * make room for the next one. Runs only while the field is empty and not
 * focused; reduced motion shows the first example still.
 */
function useTypedExample(examples: string[], active: boolean) {
  const still = usePrefersReducedMotion();
  const [text, setText] = useState("");

  useEffect(() => {
    if (!active || still || examples.length === 0) return;
    let i = 0;
    let n = 0;
    let deleting = false;
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      const full = examples[i % examples.length];
      if (!deleting) {
        n += 1;
        setText(full.slice(0, n));
        if (n >= full.length) {
          deleting = true;
          t = setTimeout(tick, 1900);
          return;
        }
        // Slightly uneven rhythm, a beat longer after a space.
        t = setTimeout(tick, (full[n - 1] === " " ? 90 : 38) + Math.random() * 45);
      } else {
        n -= 1;
        setText(full.slice(0, n));
        if (n <= 0) {
          deleting = false;
          i += 1;
          t = setTimeout(tick, 420);
          return;
        }
        t = setTimeout(tick, 16);
      }
    };
    t = setTimeout(tick, 500);
    return () => clearTimeout(t);
  }, [active, still, examples]);

  return still ? examples[0] ?? "" : text;
}

export function TypingField({
  id,
  value,
  onChange,
  examples,
  focusHint,
  maxLength = 280,
  rows = 4,
  paused = false,
  className,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  examples: string[];
  /** Placeholder while the field is focused and empty. */
  focusHint: string;
  maxLength?: number;
  rows?: number;
  /** Stop the examples, e.g. while a build runs. */
  paused?: boolean;
  className?: string;
}) {
  const [focused, setFocused] = useState(false);
  const empty = value.length === 0;
  const showExamples = empty && !focused && !paused;
  const typed = useTypedExample(examples, showExamples);

  return (
    <div className={cn("relative", className)}>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={showExamples ? "" : focusHint}
        rows={rows}
        maxLength={maxLength}
        className="input-game block min-h-[148px] w-full resize-none px-5 py-4 text-[16px] leading-relaxed"
      />
      {showExamples && (
        <span aria-hidden className="pointer-events-none absolute inset-x-5 top-4 text-[16px] leading-relaxed text-subtle">
          {typed}
          <span className="ml-px inline-block h-[1.1em] w-[2px] translate-y-[3px] bg-accent motion-safe:animate-pulse" />
        </span>
      )}
      <span className="pointer-events-none absolute right-4 bottom-3 text-[12.5px] text-subtle tabular-nums">
        {value.length}/{maxLength}
      </span>
    </div>
  );
}
