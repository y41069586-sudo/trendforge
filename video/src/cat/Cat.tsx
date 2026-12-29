import type React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, lerp, loadHostFonts } from "../host/kit";
import { Ground } from "./kit";
import { DURATION, Scenes, SEGS } from "./scenes";

loadHostFonts();
export const CAT_DURATION = Math.round(DURATION * 60);
const ease = (x: number) => { const u = clamp(x); return u < 0.5 ? 8 * u ** 4 : 1 - 8 * (1 - u) ** 4; }, D = 0.62;
/** the stage of the moment; a new one slides over the old one, which stands still for that half second */
const Film = ({ t }: { t: number }) => {
  let i = 0; while (i + 1 < SEGS.length && t >= SEGS[i + 1].a) i++;
  const q = SEGS[i], k = i ? ease((t - q.a) / D) : 1, s: React.CSSProperties = { position: "absolute", inset: 0, overflow: "hidden" }, u: React.CSSProperties = { position: "absolute", inset: 0 };
  if (k < 1) {
    if (q.tr === "up") { s.transform = `translateY(${(1 - k) * 100}%)`; s.borderRadius = `${90 * (1 - k)}px ${90 * (1 - k)}px 0 0`; u.transform = `translateY(${-k * 20}%)`; }
    if (q.tr === "left") { s.transform = `translateX(${(1 - k) * 100}%)`; s.borderRadius = `${90 * (1 - k)}px 0 0 ${90 * (1 - k)}px`; u.transform = `translateX(${-k * 20}%)`; }
    if (q.tr === "zoom") { s.transform = `scale(${lerp(0.25, 1, k)})`; s.borderRadius = 160 * (1 - k); s.opacity = clamp(k * 12); u.transform = `scale(${1 + 0.08 * k})`; }
    if (q.tr === "iris") s.clipPath = `circle(${(k * 1160).toFixed(1)}px at 960px 540px)`;
  }
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#0a56a4" }}>
      {k < 1 && <div style={u}><Ground s={SEGS[i - 1].s} /><Scenes t={q.a - 0.003} /></div>}
      <div style={s}><Ground s={q.s} /><Scenes t={t} /></div>
    </AbsoluteFill>
  );
};
/** Every frame is the average of `blur` moments while the shutter is open, like a camera (same as Host). */
export const Cat: React.FC<{ sound?: boolean; blur?: number }> = ({ sound, blur = 5 }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = f / fps;
  return (
    <AbsoluteFill>
      {Array.from({ length: blur }, (_, i) => <AbsoluteFill key={i} style={{ opacity: 1 / (i + 1) }}><Film t={Math.max(0, t + (blur > 1 ? (i / (blur - 1) - 0.5) * (0.75 / 60) : 0))} /></AbsoluteFill>)}
      <AbsoluteFill style={{ backgroundImage: `url(${staticFile("props/cat/grain.png")})`, backgroundPosition: `${(f * 137) % 512}px ${(f * 211) % 512}px`, opacity: 0.018 }} />
      {sound && <Audio src={staticFile("voiceover/cat.wav")} />}
    </AbsoluteFill>
  );
};
