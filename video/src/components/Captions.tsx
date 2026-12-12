import type { Caption } from "@remotion/captions";
import { createTikTokStyleCaptions } from "@remotion/captions";
import { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { src } from "../lib";
import { C, FONT } from "../theme";

/** Fallback when no ElevenLabs timings exist: spread words over the video by length. */
function estimateCaptions(script: string, startMs: number, endMs: number): Caption[] {
  const words = script.trim().split(/\s+/).filter(Boolean);
  const weights = words.map((w) => 2 + w.length);
  const total = weights.reduce((a, b) => a + b, 0);
  let t = startMs;
  return words.map((w, i) => {
    const d = ((endMs - startMs) * weights[i]) / total;
    const c: Caption = { text: `${i === 0 ? "" : " "}${w}`, startMs: t, endMs: t + d, timestampMs: t + d / 2, confidence: null };
    t += d;
    return c;
  });
}

/** Large, centred, word-timed captions (TikTok style). */
export function Captions({ script, captionsFile }: { script: string; captionsFile: string }) {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const vertical = height > width;
  const [loaded, setLoaded] = useState<Caption[] | null>(null);
  const [handle] = useState(() => (captionsFile ? delayRender("Loading captions") : null));

  useEffect(() => {
    if (!captionsFile || handle === null) return;
    fetch(src(captionsFile))
      .then((r) => r.json())
      .then((json: Caption[]) => {
        setLoaded(json);
        continueRender(handle);
      })
      .catch((e) => {
        console.error("Captions could not be loaded, falling back to estimated timing", e);
        continueRender(handle);
      });
  }, [captionsFile, handle]);

  const pages = useMemo(() => {
    const captions = loaded ?? estimateCaptions(script, 300, ((durationInFrames - 70) / fps) * 1000);
    return createTikTokStyleCaptions({ captions, combineTokensWithinMilliseconds: 900 }).pages;
  }, [loaded, script, durationInFrames, fps]);

  const ms = (frame / fps) * 1000;
  const page = pages.find((p) => ms >= p.startMs && ms < p.startMs + p.durationMs);
  if (!page) return null;

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: vertical ? 520 : 110, pointerEvents: "none" }}>
      <div
        style={{
          fontFamily: FONT,
          fontSize: vertical ? 84 : 64,
          fontWeight: 700,
          letterSpacing: "-0.03em",
          lineHeight: 1.1,
          textAlign: "center",
          maxWidth: vertical ? 940 : 1500,
          padding: "14px 28px",
          borderRadius: 22,
          background: "rgba(6,7,8,0.55)",
          textShadow: "0 4px 24px rgba(0,0,0,0.8)",
          whiteSpace: "pre-wrap",
        }}
      >
        {page.tokens.map((t, i) => {
          const active = ms >= t.fromMs && ms < t.toMs;
          return (
            <span key={i} style={{ color: active ? C.accent : C.fg }}>
              {t.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
