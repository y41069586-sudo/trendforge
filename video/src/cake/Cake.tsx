/** "How to make Roblox games with Claude (free skill)", 16:9, 60 fps, English, no music. Scenes in partOne.tsx to partFour.tsx. */
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { loadFonts } from "../fonts";
import { LAST, Stage, VO } from "./kit";
import { ONE } from "./partOne";
import { TWO } from "./partTwo";
import { THREE } from "./partThree";
import { FOUR } from "./partFour";

loadFonts();
export const CAKE_DURATION = Math.round((LAST + 5.9) * 60);
const SHOTS = [...ONE, ...TWO, ...THREE, ...FOUR];
export function Cake({ sound }: { sound: boolean }) {
  const t = useCurrentFrame() / 60;
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Stage t={t} shots={SHOTS} />
      {sound && <Sequence from={Math.round(VO * 60)}><Audio src={staticFile("voiceover/cake.wav")} /></Sequence>}
    </AbsoluteFill>
  );
}
