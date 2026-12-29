/** "I Made Claude Opus 5.6 Build Me a Full Roblox Game", 16:9, 60 fps, English, no music. Look and editing of the cake film; scenes in partOne.tsx to partThree.tsx. */
import type React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Stage } from "../cake/kit";
import { loadFonts } from "../fonts";
import { LAST } from "./kit";
import { ONE } from "./partOne";
import { THREE } from "./partThree";
import { TWO } from "./partTwo";

loadFonts();
export const CAT_DURATION = Math.round((LAST + 10) * 60);
export const SHOTS = [...ONE, ...TWO, ...THREE];
/** Every frame is the average of `blur` moments while the shutter is open, like a camera. */
export const Cat: React.FC<{ sound?: boolean; blur?: number }> = ({ sound, blur = 5 }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      {Array.from({ length: blur }, (_, i) => <AbsoluteFill key={i} style={{ opacity: 1 / (i + 1) }}><Stage t={Math.max(0, t + (blur > 1 ? (i / (blur - 1) - 0.5) * (0.6 / 60) : 0))} shots={SHOTS} /></AbsoluteFill>)}
      {sound && <Audio src={staticFile("voiceover/cat.wav")} />}
    </AbsoluteFill>
  );
};
