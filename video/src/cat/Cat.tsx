import type React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Bg, glide, loadHostFonts, type Stage } from "../host/kit";
import { say } from "./kit";
import { Compare, Connect, DURATION, Ending, Favourite, Free, Honest, Hook, LastMessage, Limits, Map, Message, Mistakes, Rules, Skill, T_CMP, T_END, T_FAV, T_FILE, T_LASTMSG, T_MSG, T_OWN, T_PERF, T_STU, T_TOOL, T_WHAT, Tool, Yours } from "./scenes";

loadHostFonts();
export const CAT_DURATION = Math.round(DURATION * 60);
/** which stage is behind everything, and from when; the 3D pictures cover it */
const STAGES: [number, Stage][] = [
  [0, "blue"], [T_FILE, "blue"], [T_TOOL, "blue"], [T_WHAT, "white"], [say("in claude you go") - 0.3, "blue"], [T_STU, "white"], [say("in studio you open the") - 0.25, "blue"], [T_MSG, "blue"], [say("and thats really all") - 0.2, "white"],
  [T_FAV, "white"], [T_PERF, "white"], [say("claude took a picture") - 0.2, "blue"], [say("and the best mistake") - 0.17, "white"], [T_LASTMSG, "blue"], [T_CMP, "white"], [say("with the file you") - 0.25, "blue"],
  [say("so before you publish it") - 0.15, "white"], [say("when youre both happy") - 0.25, "blue"], [T_OWN, "white"], [T_END, "blue"], [say("and tell me in the comments") - 0.2, "white"],
];
const Film = ({ t }: { t: number }) => {
  let i = 0; while (i + 1 < STAGES.length && t >= STAGES[i + 1][0]) i++;
  const k = i ? glide(t, STAGES[i][0], STAGES[i][0] + 0.36) : 1;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#0a56a4" }}>
      {k < 1 && <Bg s={STAGES[i - 1][1]} />}<div style={{ position: "absolute", inset: 0, opacity: k }}><Bg s={STAGES[i][1]} /></div>
      <Free t={t} /><Tool t={t} /><Skill t={t} /><Connect t={t} /><Message t={t} /><Map t={t} /><Rules t={t} /><Favourite t={t} /><Mistakes t={t} /><LastMessage t={t} /><Compare t={t} /><Limits t={t} /><Yours t={t} /><Ending t={t} />
      <Honest t={t} /><Hook t={t} />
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
