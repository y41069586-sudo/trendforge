"use client";

import { useRef, useState } from "react";
import { requestBuild } from "@/app/[lang]/dashboard/actions";
import { useLanguage } from "@/lib/use-language";
import type { BuildRun } from "./BuildPanel";
import { useBuild } from "./useBuild";

/** Starts the demo or, when a database is connected, a real build. */
export function useBuildRun(live: boolean) {
  const de = useLanguage() === "de";
  const [run, setRun] = useState<BuildRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const follow = useBuild(run?.build);
  // Sent again after a lost connection, so one click never becomes two builds.
  const pending = useRef<{ key: string; text: string } | null>(null);

  async function start(input: { title: string; text: string; mechanic?: string; update?: string }): Promise<boolean> {
    setError(null);
    if (!live) {
      setRun({ id: Date.now(), title: input.title });
      return true;
    }
    const text = input.text + (input.mechanic ?? "");
    if (pending.current?.text !== text) pending.current = { key: crypto.randomUUID(), text };
    setBusy(true);
    try {
      const answer = await requestBuild({ ...input, key: pending.current.key, de });
      if (!answer.id) {
        setError(answer.error ?? null);
        return false;
      }
      pending.current = null;
      setRun({ id: Date.now(), title: input.title, build: answer.id });
      return true;
    } catch {
      setError(de ? "Keine Verbindung. Versuch es gleich noch einmal." : "No connection. Please try again in a moment.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { run, follow, busy, error, start, reset: () => setRun(null) };
}
