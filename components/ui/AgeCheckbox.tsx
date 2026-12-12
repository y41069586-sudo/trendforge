import { cn } from "@/lib/utils";

/** Mandatory "18+" confirmation (waitlist, signup, checkout). */
export function AgeCheckbox({
  checked,
  onChange,
  className,
  id = "age-confirm",
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  className?: string;
  id?: string;
}) {
  return (
    <label htmlFor={id} className={cn("flex cursor-pointer items-start gap-3 text-sm text-muted", className)}>
      <span className="relative mt-0.5 inline-flex">
        <input
          id={id}
          type="checkbox"
          required
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer size-[18px] cursor-pointer appearance-none rounded-[5px] border border-line-strong bg-white/[0.03] transition-colors checked:border-accent checked:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
        <svg viewBox="0 0 16 16" className="pointer-events-none absolute inset-0 m-auto size-3 scale-50 text-[#0a0f04] opacity-0 transition-[transform,opacity] duration-200 peer-checked:scale-100 peer-checked:opacity-100" aria-hidden>
          <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span>
        Ich bin 18 oder älter. <span className="text-subtle">(Pflicht)</span>
      </span>
    </label>
  );
}
