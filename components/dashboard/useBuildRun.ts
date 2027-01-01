"use client";

import { useRef, useState } from "react";
import { requestBuild } from "@/app/[lang]/dashboard/actions";
import { useLanguage } from "@/lib/use-language";
import type { Credits } from "@/lib/types";
import type { BuildRun } from "./BuildPanel";
import { useBuild } from "./useBuild";

/** Starts the demo or, when a database is connected, a real build. */
export function useBuildRun(live: boolean, credits: Credits | null = null, change = false) {
  const de = useLanguage() === "de";
  const [run, setRun] = useState<BuildRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Only what was measured may be suggested. Otherwise the number is theirs.
  const usual = change ? credits?.usual.change : credits?.usual.build;
  const [most, setMost] = useState(credits && usual ? String(Math.max(credits.least, Math.min(usual.high, credits.most ?? Infinity, credits.usable))) : "");
  const follow = useBuild(run?.build);
  // Sent again after a lost connection, so one click never becomes two builds.
  const pending = useRef<{ key: string; text: string } | null>(null);

  async function start(input: { title: string; text: string; mechanic?: string; update?: string; build?: string }): Promise<boolean> {
    setError(null);
    if (!live) {
      setRun({ id: Date.now(), title: input.title });
      return true;
    }
    // The questions stay on the page. A second click there must not buy a second build.
    if (run) return true;
    const text = [input.text, input.mechanic, input.update, input.build, credits && most].join("\n");
    if (pending.current?.text !== text) pending.current = { key: crypto.randomUUID(), text };
    setBusy(true);
    try {
      const answer = await requestBuild({ ...input, credits: credits && most ? Number(most) : undefined, key: pending.current.key, de });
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
  return { run, follow, busy: busy || (live && run !== null), error, start, budget: credits && !run ? { credits, change, value: most, onChange: setMost } : null, reset: () => setRun(null) };
}
