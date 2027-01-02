"use client";

import { useEffect, useState } from "react";
import type { Build } from "@/lib/types";

/** Follows a real build until it ends. */
export function useBuild(id: string | undefined) {
  const [last, setBuild] = useState<Build | null>(null);
  // Another run starts empty.
  const build = last?.id === id ? last : null;
  const [now, setNow] = useState(0);
  const over = build !== null && build.status !== "queued" && build.status !== "running";
  useEffect(() => {
    if (!id || over) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const ask = async () => {
      try {
        const res = await fetch(`/api/builds/${id}`, { cache: "no-store" });
        if (res.ok && !stopped) setBuild(await res.json());
      } catch {
        // Offline for a moment. The build does not depend on this page.
      }
      if (!stopped) timer = setTimeout(ask, document.hidden ? 15000 : 2500);
    };
    void ask();
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(clock);
    };
  }, [id, over]);
  const end = build?.finished_at ? Date.parse(build.finished_at) : now;
  return { build, seconds: build ? Math.max(0, Math.round((end - Date.parse(build.created_at)) / 1000)) : 0 };
}
export type Following = ReturnType<typeof useBuild>;
