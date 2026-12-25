"use client";

import { useLanguage } from "@/lib/use-language";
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
  invalid?: boolean;
  className?: string;
}) {
  const locale = useLanguage();
  const de = locale === "de";
  const [focused, setFocused] = useState(false);
  const empty = value.length === 0;
  const showExamples = empty && !focused && !paused;
  const typed = useTypedExample(examples, showExamples);

  return (
    <div className={cn("input-game composer relative", invalid && "composer-invalid", className)}>
      <div className="relative">
        <textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            // Composer habit: Enter sends, Shift+Enter starts a new line.
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }}
          placeholder={showExamples ? "" : focusHint}
          rows={rows}
          maxLength={maxLength}
          aria-invalid={invalid || undefined}
          className="block min-h-[112px] w-full resize-none bg-transparent px-5 pt-4 pb-2 text-[17px] leading-relaxed text-fg outline-none placeholder:text-subtle"
        />
        {showExamples && (
          <span aria-hidden className="pointer-events-none absolute inset-x-5 top-4 text-[17px] leading-relaxed text-subtle">
            {typed}
            <span className="ml-px inline-block h-[1.1em] w-[2px] translate-y-[3px] bg-accent motion-safe:animate-pulse" />
          </span>
        )}
      </div>
      <div className="flex items-center gap-3 px-3 pb-3 pl-5">
        <span className="mr-auto text-[12.5px] text-subtle tabular-nums">
          {value.length}/{maxLength}
        </span>
        {bar}
      </div>
    </div>
  );
}
