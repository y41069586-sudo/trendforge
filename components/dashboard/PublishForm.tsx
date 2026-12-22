"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { publishBuild, publishState } from "@/app/[lang]/dashboard/actions";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useLanguage } from "@/lib/use-language";
import { cn, formatNumber } from "@/lib/utils";

interface Target {
  id: number;
  name: string;
  visits: number;
  place: number;
  icon: string | null;
}

/** Choose a game, confirm that it was played, upload and wait for Roblox. */
export function PublishForm({ build, games, connect }: { build: string; games: Target[]; connect: string }) {
  const locale = useLanguage();
  const de = locale === "de";
  const [target, setTarget] = useState<number | null>(games.length === 1 ? games[0].id : null);
  const [played, setPlayed] = useState(false);
  const [upload, setUpload] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "pending" | "done" | "failed">("idle");
  const [error, setError] = useState<string | null>(null);
  const chosen = games.find((g) => g.id === target);

  useEffect(() => {
    if (!upload || state !== "pending") return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const ask = async () => {
      const next = await publishState(upload).catch(() => "pending" as const);
      if (stopped) return;
      if (next === "pending") timer = setTimeout(ask, 3000);
      else setState(next);
    };
    timer = setTimeout(ask, 1500);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [upload, state]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!target || !played) return;
    setError(null);
    setState("sending");
    const answer = await publishBuild({ build, universe: target, played, de }).catch(() => ({ id: undefined, error: undefined }));
    if (!answer.id) {
      setError(answer.error ?? (de ? "Keine Verbindung. Schau unter Meine Spiele nach, bevor du es noch einmal versuchst." : "No connection. Check My games before you try again."));
      return setState("idle");
    }
    setUpload(answer.id);
    setState("pending");
  }

  if (state === "done" && chosen)
    return (
      <section role="status" className="card-game card-game-accent flex max-w-[640px] flex-col items-start gap-4 rounded-[20px] p-7">
        <h2 className="text-display text-[1.5rem] font-black text-fg">{de ? "Dein Spiel ist auf Roblox" : "Your game is on Roblox"}</h2>
        <p className="text-[15px] leading-relaxed text-fg-2">
          {de
            ? "Ist dein Spiel dort noch privat, stell es im Creator Hub auf öffentlich. Ab jetzt messen wir die Spielerzahl, am Montag kommt die erste Ansage."
            : "If your game is still private there, make it public in the Creator Hub. We count its players from now on, and the first recommendation comes on Monday."}
        </p>
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink href={`https://www.roblox.com/games/${chosen.place}`} target="_blank" rel="noreferrer">
            {de ? "Auf Roblox ansehen" : "View on Roblox"}
          </ButtonLink>
          <ButtonLink href={`/${locale}/dashboard/games`} variant="secondary">
            {de ? "Meine Spiele" : "My games"}
          </ButtonLink>
        </div>
      </section>
    );

  const busy = state === "sending" || state === "pending";
  return (
    <form onSubmit={submit} className="card-game flex max-w-[640px] flex-col gap-6 rounded-[20px] p-6 sm:p-7">
      <fieldset disabled={busy}>
        <legend className="text-display text-[1.15rem] font-black text-fg">{de ? "In welches Spiel?" : "Into which game?"}</legend>
        <div className="mt-4 grid gap-2.5">
          {games.map((g) => (
            <label key={g.id} className={cn("tile-dark flex cursor-pointer items-center gap-4 p-3.5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent", target === g.id && "!border-accent")}>
              <input type="radio" name="target" className="sr-only" checked={target === g.id} onChange={() => setTarget(g.id)} />
              <span className="relative size-12 shrink-0 overflow-hidden rounded-[10px] bg-white/[0.06]">{g.icon && <Image src={g.icon} alt="" fill unoptimized sizes="48px" />}</span>
              <span className="min-w-0">
                <span className="text-display block truncate text-[15px] font-extrabold text-fg">{g.name}</span>
                <span className="block text-[13px] text-muted">{de ? `${formatNumber[locale](g.visits)} Besuche` : `${formatNumber[locale](g.visits)} visits`}</span>
              </span>
            </label>
          ))}
        </div>
        <a href={connect} className="mt-3 inline-block text-[13.5px] text-muted hover:text-fg">
          {de ? "Anderes Spiel freigeben" : "Share another game"}
        </a>
      </fieldset>

      {chosen && (
        <p className="text-[14.5px] leading-relaxed text-fg-2">
          {de
            ? `Alles, was gerade in „${chosen.name}“ steht, wird ersetzt. Ältere Versionen findest du bei Roblox im Versionsverlauf.`
            : `Everything currently in “${chosen.name}” will be replaced. Older versions stay in the version history at Roblox.`}
        </p>
      )}
      <label className="flex cursor-pointer items-start gap-3 text-[14.5px] leading-relaxed text-fg-2">
        <input type="checkbox" checked={played} disabled={busy} onChange={(e) => setPlayed(e.target.checked)} className="mt-1 size-[18px] shrink-0 accent-[#a6ff4d]" />
        {de ? "Ich habe das Spiel in Roblox Studio gespielt und bin damit zufrieden." : "I have played this game in Roblox Studio and I’m happy with it."}
      </label>
      {(error || state === "failed") && (
        <p role="alert" className="text-[14.5px] text-danger">
          {error ?? (de ? "Roblox hat die Datei abgelehnt. Dein bisheriges Spiel ist unverändert." : "Roblox refused the file. Your existing game is unchanged.")}
        </p>
      )}
      <div>
        <Button type="submit" size="lg" disabled={!target || !played || busy}>
          {state === "sending" ? (de ? "Wird hochgeladen" : "Uploading") : state === "pending" ? (de ? "Roblox prüft die Datei" : "Roblox is checking the file") : de ? "Jetzt veröffentlichen" : "Publish now"}
        </Button>
      </div>
    </form>
  );
}
