import type React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFonts } from "../fonts";
import { FONT, INK } from "./kit";
import { Hook, Rise, StepOne, StepTwo } from "./partA";
import { Bug, DURATION, Ending, StepFive, StepFour, StepThree } from "./partB";

loadFonts();
export const DOG_DURATION = DURATION;
export const Dog: React.FC<{ sound?: boolean }> = ({ sound }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = f / fps;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily: FONT }}>
      <Rise t={t} /><Hook t={t} /><StepOne t={t} /><StepTwo t={t} /><StepThree t={t} /><StepFour t={t} /><Bug t={t} /><StepFive t={t} /><Ending t={t} />
      {sound && <Sequence from={0}><Audio src={staticFile("voiceover/dog.wav")} /></Sequence>}
    </AbsoluteFill>
  );
};
