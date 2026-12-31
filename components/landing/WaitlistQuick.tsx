"use client";

import { useLanguage } from "@/lib/use-language";
import { useEffect, useRef, useState } from "react";
import { AgeCheckbox } from "@/components/ui/AgeCheckbox";
import { Honeypot } from "@/components/landing/Honeypot";
import { Button } from "@/components/ui/Button";
import { IconCheck } from "@/components/ui/icons";
import { joinWaitlist, markJoined, useJoined } from "@/lib/waitlist-ui";
import { cn } from "@/lib/utils";

/**
 * Compact waitlist form (e-mail + button in one row, 18+ below). Used in the
 * hero and in the floating dock; the full form with plan choice stays in the
 * closing section.
 */
export function WaitlistQuick({
  id,
  autoFocus,
  className,
}: {
  id: string;
  autoFocus?: boolean;
  className?: string;
}) {
  const locale = useLanguage();
  const de = locale === "de";
  const [email, setEmail] = useState("");
  const [adult, setAdult] = useState(false);
  const [state, setState] = useState<"idle" | "loading">("idle");
  const [error, setError] = useState<string | null>(null);
  const [website, setWebsite] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const joined = useJoined();

  useEffect(() => {
    if (autoFocus) input.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@")) {
      setError((de ? "Bitte gib deine E-Mail-Adresse ein." : "Please enter your email address."));
      input.current?.focus();
      return;
    }
    if (!adult) {
      setError((de ? "Bitte bestätige, dass du 18 oder älter bist." : "Please confirm you’re 18 or older."));
      return;
    }
    setError(null);
    setState("loading");
    try {
      await joinWaitlist({ locale, email, plan: "founding", adult, website });
      markJoined();
    } catch (err) {
      setError(err instanceof Error ? err.message : (de ? "Etwas ist schiefgelaufen." : "Something went wrong."));
      setState("idle");
    }
  }

  if (joined)
    return (
      <div
        role="status"
        className={cn("flex items-center gap-3 text-[15px] text-fg", className)}
      >
        <span className="btn-mini grid size-9 shrink-0 place-items-center !rounded-[10px]">
          <IconCheck className="size-4" />
        </span>
        <span>
          {de ? "Du stehst auf der Warteliste!" : "You’re on the waitlist!"}{" "}
          <span className="text-muted">
            {de ? "Wir melden uns per E-Mail, sobald dein Zugang bereit ist." : "We’ll email you when your access is ready."}
          </span>
        </span>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <label htmlFor={`${id}-email`} className="sr-only">
          {de ? "E-Mail" : "Email"}
        </label>
        <input
          ref={input}
          id={`${id}-email`}
          type="email"
          required
          autoComplete="email"
          placeholder={de ? "deine@email.de" : "you@example.com"}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-[52px] w-full min-w-0 rounded-[14px] sm:flex-1 border-[1.5px] border-line-strong bg-black/50 px-5 text-[15px] text-fg shadow-[inset_0_3px_0_rgb(0_0_0/0.35)] outline-none transition-colors placeholder:text-subtle focus:border-accent/60"
        />
        <Button type="submit" size="lg" disabled={state === "loading"}>
          {state === "loading" ? (de ? "Wird eingetragen …" : "Joining …") : (de ? "Warteliste beitreten" : "Join Waitlist")}
        </Button>
      </div>
      <Honeypot id={`${id}-website`} value={website} onChange={setWebsite} />
      <AgeCheckbox waitlist id={`${id}-age`} checked={adult} onChange={setAdult} />
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
