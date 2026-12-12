import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { LogoMark, Wordmark } from "../components/Logo";
import { clamp, springAt } from "../lib";
import { C, FONT } from "../theme";

/** Scene 5: logo, claim, URL. */
export function EndCard({ claim, url }: { claim: string; url: string }) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const vertical = height > width;
  const logo = springAt(frame, 4, { stiffness: 160, damping: 14 });
  const claimIn = springAt(frame, 12, { damping: 200 });
  const urlIn = springAt(frame, 20, { damping: 200 });
  const glow = interpolate(frame, [0, 60], [0.6, 1], clamp);

  return (
    <AbsoluteFill style={{ background: C.bg, alignItems: "center", justifyContent: "center", fontFamily: FONT, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          backgroundImage: "linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage: "radial-gradient(ellipse 60% 50% at 50% 50%, #000 20%, transparent 70%)",
        }}
      />
      <div style={{ position: "absolute", width: 1200, height: 700, borderRadius: "50%", background: "rgba(166,255,77,0.13)", filter: "blur(140px)", opacity: glow }} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: vertical ? 44 : 36, padding: 60, textAlign: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22, transform: `scale(${0.6 + 0.4 * logo})`, opacity: Math.min(1, logo * 1.4) }}>
          <LogoMark size={vertical ? 112 : 96} />
          <Wordmark size={vertical ? 92 : 80} />
        </div>
        <div
          style={{
            fontSize: vertical ? 64 : 58,
            fontWeight: 600,
            letterSpacing: "-0.045em",
            lineHeight: 1.08,
            maxWidth: vertical ? 900 : 1300,
            background: "linear-gradient(180deg, #fff 30%, rgba(255,255,255,0.6))",
            WebkitBackgroundClip: "text",
            color: "transparent",
            opacity: claimIn,
            transform: `translateY(${(1 - claimIn) * 26}px)`,
          }}
        >
          {claim}
        </div>
        {url && (
          <div
            style={{
              fontSize: vertical ? 40 : 34,
              color: C.accent,
              padding: "12px 30px",
              borderRadius: 99,
              border: "1px solid rgba(166,255,77,0.35)",
              background: "rgba(166,255,77,0.08)",
              opacity: urlIn,
              transform: `translateY(${(1 - urlIn) * 20}px)`,
            }}
          >
            {url}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}
