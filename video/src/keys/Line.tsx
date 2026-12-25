import type React from "react";
import { glide, settle } from "./kit";

/** words that slide up out of an invisible edge, each on its spoken time */
export function Line({ t, words, size, out = 1e9, style }: { t: number; words: [string, number][]; size: number; out?: number; style?: React.CSSProperties }) {
  return (
    <div style={{ display: "flex", gap: size * 0.25, fontSize: size, lineHeight: 1.16, fontWeight: 600, letterSpacing: "-0.035em", whiteSpace: "nowrap", ...style }}>
      {words.map(([w, a], i) => {
        const k = settle(t, a - 0.1), o = glide(t, out + i * 0.03, out + 0.5 + i * 0.03);
        return (
          <span key={i} style={{ overflow: "hidden", display: "block", padding: "0 0.05em 0.1em", margin: "0 -0.05em -0.1em" }}>
            <span style={{ display: "block", transform: `translateY(${(1 - k) * 118 - o * 118}%)` }}>{w}</span>
          </span>
        );
      })}
    </div>
  );
}
