import { Video } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, formatNumber, src } from "../lib";
import { C, FONT, MONO } from "../theme";

/**
 * Placeholder while no real recording exists. Deliberately abstract (grid
 * flight + big label) so it can never be mistaken for real gameplay.
 */
function Placeholder({ gameTitle }: { gameTitle: string }) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const vertical = height > width;
  return (
    <AbsoluteFill style={{ background: "#07090b", overflow: "hidden" }}>
      {/* "Camera flight" over an abstract grid floor */}
      <div style={{ position: "absolute", inset: 0, perspective: 900 }}>
        <div
          style={{
            position: "absolute",
            left: "-100%",
            right: "-100%",
            top: "45%",
            height: "200%",
            transformOrigin: "50% 0",
            transform: `rotateX(72deg) translateX(${Math.sin(frame / 60) * 120}px)`,
            backgroundImage:
              "linear-gradient(rgba(166,255,77,0.35) 2px, transparent 2px), linear-gradient(90deg, rgba(166,255,77,0.35) 2px, transparent 2px)",
            backgroundSize: "120px 120px",
            backgroundPosition: `0 ${frame * 9}px`,
            maskImage: "linear-gradient(to bottom, transparent, #000 30%, #000 70%, transparent)",
          }}
        />
      </div>
      <div style={{ position: "absolute", left: "50%", top: "38%", width: 1400, height: 500, marginLeft: -700, borderRadius: "50%", background: "rgba(166,255,77,0.10)", filter: "blur(100px)" }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontFamily: FONT }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 18,
            padding: vertical ? "48px 56px" : "44px 72px",
            borderRadius: 28,
            border: "2px dashed rgba(255,255,255,0.22)",
            background: "rgba(6,7,8,0.78)",
            maxWidth: vertical ? 880 : 1100,
            textAlign: "center",
          }}
        >
          <span style={{ fontSize: 22, padding: "6px 16px", borderRadius: 99, border: `1px solid rgba(255,194,77,0.4)`, background: "rgba(255,194,77,0.1)", color: C.warn }}>Platzhalter</span>
          <span style={{ fontSize: vertical ? 84 : 92, fontWeight: 600, letterSpacing: "-0.045em", color: C.fg }}>Gameplay folgt</span>
          <span style={{ fontSize: vertical ? 30 : 30, color: C.muted, lineHeight: 1.35 }}>
            Hier läuft die echte Roblox-Studio-Aufnahme von „{gameTitle}“.
          </span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

/** Scene 4: through the screen into the game, CCU counter rising on top. */
export function GameplayScene({
  gameTitle,
  gameplayClip,
  ccuStart,
  ccuEnd,
  ccuIsExample,
}: {
  gameTitle: string;
  gameplayClip: string;
  ccuStart: number;
  ccuEnd: number;
  ccuIsExample: boolean;
}) {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const vertical = height > width;

  // Arrival from the zoom-through: overscaled + blurred → settle
  const arrive = interpolate(frame, [0, 18], [0, 1], { ...clamp, easing: Easing.out(Easing.exp) });
  const entryScale = 1.5 - 0.5 * arrive;
  const entryBlur = 26 * (1 - arrive);
  // Slow camera flight across the clip
  const flight = interpolate(frame, [0, durationInFrames], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });

  const ccu = interpolate(frame, [22, 190], [ccuStart, ccuEnd], { ...clamp, easing: Easing.bezier(0.2, 0.7, 0.3, 1) });
  const hudIn = interpolate(frame, [12, 30], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const bump = interpolate(frame % 9, [0, 2, 9], [1.03, 1, 1], clamp);

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill style={{ transform: `scale(${entryScale})`, filter: `blur(${entryBlur}px)` }}>
        {gameplayClip ? (
          <AbsoluteFill style={{ transform: `scale(${1.06 + flight * 0.16}) translate(${(flight - 0.5) * -60}px, ${(flight - 0.5) * 20}px)` }}>
            <Video src={src(gameplayClip)} muted objectFit="cover" style={{ width: "100%", height: "100%" }} />
          </AbsoluteFill>
        ) : (
          <Placeholder gameTitle={gameTitle} />
        )}
      </AbsoluteFill>

      {/* Vignette */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55))" }} />

      {/* HUD: title + CCU */}
      <AbsoluteFill
        style={{
          alignItems: "center",
          paddingTop: vertical ? 170 : 56,
          opacity: hudIn,
          transform: `translateY(${(1 - hudIn) * -24}px)`,
          fontFamily: FONT,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: vertical ? "22px 34px" : "18px 30px",
            borderRadius: 999,
            background: "rgba(6,7,8,0.72)",
            border: `1px solid ${C.lineStrong}`,
            backdropFilter: "blur(10px)",
          }}
        >
          <span style={{ width: 14, height: 14, borderRadius: 7, background: C.accent, boxShadow: `0 0 18px ${C.accent}` }} />
          <span style={{ fontSize: vertical ? 30 : 26, color: C.muted }}>{gameTitle}</span>
          <span style={{ width: 1, height: 34, background: C.lineStrong }} />
          <span style={{ fontFamily: MONO, fontSize: vertical ? 56 : 48, fontWeight: 600, color: C.fg, fontVariantNumeric: "tabular-nums", transform: `scale(${bump})` }}>
            {formatNumber(ccu)}
          </span>
          <span style={{ fontSize: vertical ? 30 : 26, color: C.muted }}>Spieler online</span>
        </div>
        {ccuIsExample && (
          <span style={{ marginTop: 14, fontSize: vertical ? 24 : 20, padding: "5px 14px", borderRadius: 99, border: "1px solid rgba(255,194,77,0.4)", background: "rgba(255,194,77,0.12)", color: C.warn }}>
            Beispielwert
          </span>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
