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
  bar,
  side,
  invalid = false,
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
  /** Action bar inside the field, under the text (composer style). */
  bar?: React.ReactNode;
  /** Quiet choice on the left of that bar. */
  side?: React.ReactNode;
  invalid?: boolean;
  className?: string;
}) {
  const [focused, setFocused] = useState(false);
  const empty = value.length === 0;
  const showExamples = empty && !focused && !paused;
  const typed = useTypedExample(examples, showExamples);

  return (
    <div className={cn("composer relative", invalid && "composer-invalid", className)}>
      <div className="relative">
        <textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={showExamples ? "" : focusHint}
          rows={rows}
          maxLength={maxLength}
          aria-invalid={invalid || undefined}
          className="block min-h-[84px] w-full resize-none bg-transparent px-6 pt-5 pb-1 text-[18px] leading-relaxed text-fg outline-none placeholder:text-subtle"
        />
        {showExamples && (
          <span aria-hidden className="pointer-events-none absolute inset-x-6 top-5 text-[18px] leading-relaxed text-subtle">
            {typed}
            <span className="ml-px inline-block h-[1.1em] w-[2px] translate-y-[3px] bg-accent motion-safe:animate-pulse" />
          </span>
        )}
      </div>
      <div className="flex items-center gap-3 px-3.5 pb-[18px] pl-6">
        <div className="mr-auto flex min-w-0 items-center gap-3">
          {side}
          {/* Only when it starts to matter */}
          {value.length > maxLength * 0.8 && (
            <span className="text-[13px] text-subtle tabular-nums">
              {value.length}/{maxLength}
            </span>
          )}
        </div>
        {bar}
      </div>
    </div>
  );
}
