"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Honeypot } from "@/components/landing/Honeypot";
import { AgeCheckbox } from "@/components/ui/AgeCheckbox";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/lib/use-language";
import { joinWaitlist, markJoined, useJoined } from "@/lib/waitlist-ui";

const FILE = "/skill/roblox-game.zip";

/** Email in, file out. The signup is the normal waitlist signup with a source label (?v=cake -> "skill-cake"). */
export function SkillForm() {
  const de = useLanguage() === "de";
  const video = useSearchParams().get("v")?.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30);
  const [email, setEmail] = useState("");
  const [adult, setAdult] = useState(false);
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fresh, setFresh] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const joined = useJoined();

  // The download starts by itself once, right after the signup.
  useEffect(() => {
    if (joined && fresh) link.current?.click();
  }, [joined, fresh]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@")) {
      setError(de ? "Bitte gib deine E-Mail-Adresse ein." : "Please enter your email address.");
      input.current?.focus();
      return;
    }
    if (!adult) {
      setError(de ? "Bitte bestätige, dass du 18 oder älter bist." : "Please confirm you’re 18 or older.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await joinWaitlist({ locale: de ? "de" : "en", email, plan: "founding", adult, website, source: video ? `skill-${video}` : "skill" });
      setFresh(true);
      markJoined();
    } catch (err) {
      setError(err instanceof Error ? err.message : de ? "Etwas ist schiefgelaufen." : "Something went wrong.");
    }
    setLoading(false);
  }

  if (joined)
    return (
      <div role="status" className="flex flex-col gap-4">
        <p className="text-display text-[22px] font-black text-fg">{de ? "Die Datei gehört dir" : "The file is yours"}</p>
        <p className="text-[15px] leading-relaxed text-fg-2">
          {de ? "Falls der Download nicht von selbst startet, nimm den Knopf. Du stehst außerdem auf der Risebrick-Warteliste." : "If the download doesn’t start by itself, use the button. You’re on the Risebrick waitlist, too."}
        </p>
        <a ref={link} href={FILE} download className="btn-game text-display inline-flex h-[52px] items-center justify-center rounded-[14px] bg-[linear-gradient(180deg,#b9ff70,#9cf242)] px-7 text-[15px] font-extrabold text-[#0a1404] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
          {de ? "roblox-game.zip herunterladen" : "Download roblox-game.zip"}
        </a>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <label htmlFor="skill-email" className="text-[15px] font-medium text-fg">
        {de ? "Wohin sollen wir den Link schicken?" : "Where should we send the link?"}
      </label>
      <input
        ref={input}
        id="skill-email"
        type="email"
        required
        autoComplete="email"
        placeholder={de ? "deine@email.de" : "you@example.com"}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="input-game h-[54px] w-full px-5 text-[16px] text-fg placeholder:text-subtle"
      />
      <Honeypot id="skill-website" value={website} onChange={setWebsite} />
      <AgeCheckbox waitlist id="skill-age" checked={adult} onChange={setAdult} />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" size="lg" disabled={loading}>
        {loading ? (de ? "Moment …" : "One moment …") : de ? "Skill holen" : "Get the skill"}
      </Button>
    </form>
  );
}
