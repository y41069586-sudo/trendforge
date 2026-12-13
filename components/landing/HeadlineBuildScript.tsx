"use client";

import { useEffect } from "react";
import { buildHeadline } from "./headlineBuild";

/**
 * Inline script that starts the headline build while the HTML is parsed
 * (hard loads), following Next's "preventing flash before hydration" guide:
 * the <script> is `text/javascript` on the server and `text/plain` on the
 * client, so it only runs from the server HTML. On client-side navigations
 * the effect starts the build instead.
 */
export function HeadlineBuildScript({ targetId }: { targetId: string }) {
  useEffect(() => {
    const h = document.getElementById(targetId);
    if (h && !h.dataset.build) buildHeadline(h);
  }, [targetId]);

  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: `(${buildHeadline.toString()})(document.getElementById(${JSON.stringify(targetId)}))` }}
    />
  );
}
