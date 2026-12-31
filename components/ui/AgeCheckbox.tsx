"use client";

import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";

/** Mandatory "18+" confirmation (waitlist, signup, checkout). */
export function AgeCheckbox({
  checked,
  onChange,
  className,
  id = "age-confirm",
  waitlist = false,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  className?: string;
  id?: string;
  waitlist?: boolean;
}) {
  const locale = useLanguage();
  const de = locale === "de";
  return (
    <label htmlFor={id} className={cn("flex cursor-pointer items-start gap-3 text-sm text-muted", className)}>
      <span className="relative mt-0.5 inline-flex">
        <input
          id={id}
          type="checkbox"
          required
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer size-[20px] cursor-pointer appearance-none rounded-[6px] border-[1.5px] border-line-strong bg-black/40 shadow-[inset_0_2px_0_rgb(0_0_0/0.12)] transition-colors checked:border-[#3f8a12] checked:bg-accent checked:shadow-[inset_0_1.5px_0_rgb(255_255_255/0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
        <svg viewBox="0 0 16 16" className="pointer-events-none absolute inset-0 m-auto size-3 scale-50 text-[#0a0f04] opacity-0 transition-[transform,opacity] duration-200 peer-checked:scale-100 peer-checked:opacity-100" aria-hidden>
          <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span>
        {waitlist
          ? (de ? "Ich bin mindestens 18 und möchte per E-Mail über meinen Risebrick-Zugang informiert werden." : "I’m 18 or older and want email updates about my Risebrick access.")
          : (de ? "Ich bin 18 oder älter." : "I am 18 or older.")} <span className="text-subtle">{de ? "(Pflicht)" : "(required)"}</span>
      </span>
    </label>
  );
}
