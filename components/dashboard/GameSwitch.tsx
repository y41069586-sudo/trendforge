"use client";

import { useState, useTransition } from "react";
import { setGameLive } from "@/app/[lang]/dashboard/actions";
import { useLanguage } from "@/lib/use-language";

/** Stops or resumes measuring a game. It stays online at Roblox either way. */
export function GameSwitch({ id, live }: { id: string; live: boolean }) {
  const de = useLanguage() === "de";
  const [busy, begin] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <p className="mt-0.5 text-[13px] text-subtle">
      <button type="button" disabled={busy} onClick={() => begin(async () => setError((await setGameLive(id, !live, de)).error))} className="font-semibold text-muted hover:text-fg disabled:text-subtle">
        {live ? (de ? "Pausieren und Platz freimachen" : "Pause and free the slot") : de ? "Wieder messen" : "Resume"}
      </button>
      {error && (
        <span role="alert" className="ml-2 text-danger">
          {error}
        </span>
      )}
    </p>
  );
}
