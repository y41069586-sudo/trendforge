import type React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Bg, glide, loadHostFonts, say, type Stage } from "./kit";
import { D1, D2, D3, Five, Hello, Hook, RealSteps, Room2, StepOne, StepTwo, Three, Tool, Two } from "./partA";
import { Bug, D4, D5, DURATION, Ending, FiveStrip, Four, StepFive, StepFour, StepThree } from "./partB";

loadHostFonts();
export const HOST_DURATION = Math.round(DURATION * 60);

/** which stage is behind everything, and from when (the dives through a step hide their own change) */
const STAGES: [number, Stage][] = ([
  [0, "dark"], [say("but the steps") - 0.35, "white"], [say("and by the way") - 0.1, "blue"], [say("today were doing it") - 0.3, "white"],
  [D1[1], "blue"], [say("we made it its") - 0.2, "white"], [say("so you open this") - 0.3, "blue"], [say("and thats already step one") - 0.2, "white"],
  [D2[1], "blue"], [say("you want a game") - 0.2, "white"], [say("just open a new") - 0.25, "blue"], [say("im going with the") - 0.02, "dark"],
  [D3[1], "blue"], [say("you need a computer") - 0.25, "white"], [say("in studio you open") - 0.3, "blue"], [say("i know mcp sounds") - 0.2, "white"], [say("then you pick claude") - 0.25, "blue"], [say("because otherwise claude wont") - 0.3, "white"], [say("just ask claude for") - 0.25, "blue"],
  [D4[1], "blue"], [say("so we do it") - 0.2, "white"], [say("first i only ask") - 0.3, "blue"], [say("now be honest with") - 0.2, "white"], [say("here for example the") - 0.15, "blue"], [say("and honestly thats most") - 0.15, "white"],
  [D5[1], "blue"], [say("and make sure that") - 0.25, "white"], [say("when youre happy with") - 0.25, "blue"], [say("the skill is the") - 0.2, "blue"], [say("and tell me in") - 0.25, "white"], [say("okay i think i") - 0.5, "dark"],
] as [number, Stage][]).sort((a, b) => a[0] - b[0]);

const Film = ({ t }: { t: number }) => {
  let i = 0; while (i + 1 < STAGES.length && t >= STAGES[i + 1][0]) i++;
  const k = i ? glide(t, STAGES[i][0], STAGES[i][0] + 0.36) : 1;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#0b0b0e" }}>
      {k < 1 && <Bg s={STAGES[i - 1][1]} />}<div style={{ position: "absolute", inset: 0, opacity: k }}><Bg s={STAGES[i][1]} /></div>
      <Hook t={t} /><Hello t={t} /><RealSteps t={t} /><Tool t={t} /><StepOne t={t} /><Five t={t} /><StepTwo t={t} /><Two t={t} /><Room2 t={t} />
      <StepThree t={t} /><Three t={t} /><StepFour t={t} /><Four t={t} /><Bug t={t} /><StepFive t={t} /><FiveStrip t={t} /><Ending t={t} />
    </AbsoluteFill>
  );
};
/** Every frame is the average of `blur` moments while the shutter is open (0.75 of a frame), like a camera and like motion blur in After Effects. */
export const Host: React.FC<{ sound?: boolean; blur?: number }> = ({ sound, blur = 5 }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = f / fps;
  return (
    <AbsoluteFill>
      {Array.from({ length: blur }, (_, i) => <AbsoluteFill key={i} style={{ opacity: 1 / (i + 1) }}><Film t={Math.max(0, t + (blur > 1 ? (i / (blur - 1) - 0.5) * (0.75 / 60) : 0))} /></AbsoluteFill>)}
      <AbsoluteFill style={{ backgroundImage: `url(${staticFile("props/host/grain.png")})`, backgroundPosition: `${(f * 137) % 512}px ${(f * 211) % 512}px`, opacity: 0.022 }} />
      {sound && <Audio src={staticFile("voiceover/host.wav")} />}
    </AbsoluteFill>
  );
};
