"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Honeypot } from "@/components/landing/Honeypot";
import { useLanguage } from "@/lib/use-language";
import { joinWaitlist, markJoined, useJoined } from "@/lib/waitlist-ui";
import s from "./skill.module.css";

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
      <div role="status" className={s.done}>
        <p className={s.doneTitle}>{de ? "Die Datei gehört dir" : "The file is yours"}</p>
        <p>
          {fresh
            ? de
              ? "Wir haben dir den Link auch per E-Mail geschickt, falls du gerade am Handy bist. Du stehst außerdem auf der Risebrick-Warteliste."
              : "We’ve emailed you the link, too, in case you’re on your phone. You’re also on the Risebrick waitlist."
            : de
              ? "Am besten lädst du sie an dem Computer herunter, an dem du dein Spiel baust."
              : "It’s best to download it on the computer you build your game on."}
        </p>
        <a ref={link} href={FILE} download className={s.button}>
          {de ? "roblox-game.zip herunterladen" : "Download roblox-game.zip"}
        </a>
        <a href="#install" className={s.next}>
          {de ? "So kommt sie in Claude" : "How to add it to Claude"}
        </a>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className={s.form}>
      <label htmlFor="skill-email">{de ? "Wohin sollen wir die Datei schicken?" : "Where should we send the file?"}</label>
      <div className={s.row}>
        <input
          ref={input}
          id="skill-email"
          type="email"
          required
          autoComplete="email"
          placeholder={de ? "deine@email.de" : "you@example.com"}
          aria-invalid={!!error}
          aria-describedby={error ? "skill-error" : undefined}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" disabled={loading} className={s.button}>
          {loading ? (de ? "Moment …" : "One moment …") : de ? "Datei holen" : "Get the file"}
        </button>
      </div>
      <Honeypot id="skill-website" value={website} onChange={setWebsite} />
      <label htmlFor="skill-age" className={s.check}>
        <input id="skill-age" type="checkbox" required checked={adult} onChange={(e) => setAdult(e.target.checked)} />
        <span>
          {de
            ? "Ich bin mindestens 18 und möchte die Datei und E-Mails zu meinem Risebrick-Zugang bekommen."
            : "I’m 18 or older and want the file and email updates about my Risebrick access."}
        </span>
      </label>
      {error && <p id="skill-error" role="alert" className={s.error}>{error}</p>}
    </form>
  );
}
