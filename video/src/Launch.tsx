import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions } from "./components/Captions";
import { clamp, src } from "./lib";
import type { LaunchProps } from "./schema";
import { parseTimer } from "./schema";
import { EndCard } from "./scenes/EndCard";
import { GameplayScene } from "./scenes/GameplayScene";
import { UiScene } from "./scenes/UiScene";
import { C } from "./theme";
import { DURATION, T } from "./timeline";

const FLASH_AT = T.uiSceneDuration;

/** The launch video. 16:9 and 9:16 come from this same composition. */
export function Launch(props: LaunchProps) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const vertical = height > width;
  const hasVoice = Boolean(props.voiceoverAudio);

  const flash = interpolate(frame, [FLASH_AT - 6, FLASH_AT - 1, FLASH_AT + 2, FLASH_AT + 12], [0, 1, 1, 0], clamp);

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      {/* Backdrop (visible around the UI, mostly in 9:16) */}
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)", backgroundSize: "26px 26px", opacity: 0.5 }} />
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: vertical ? "18%" : "-30%",
          width: vertical ? 1400 : 1800,
          height: 900,
          marginLeft: vertical ? -700 : -900,
          borderRadius: "50%",
          background: "rgba(166,255,77,0.1)",
          filter: "blur(140px)",
        }}
      />

      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={T.uiSceneDuration}>
          <UiScene prompt={props.prompt} timerEndSeconds={parseTimer(props.timerEnd)} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Sequence durationInFrames={T.gameplayDuration}>
          <GameplayScene
            gameTitle={props.gameTitle}
            gameplayClip={props.gameplayClip}
            ccuStart={props.ccuStart}
            ccuEnd={props.ccuEnd}
            ccuIsExample={props.ccuIsExample}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: T.endCardTransition })} />
        <TransitionSeries.Sequence durationInFrames={T.endCardDuration}>
          <EndCard claim={props.claim} url={props.url} />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {/* Flash frame between screen and game */}
      <AbsoluteFill style={{ background: "radial-gradient(circle, #ffffff 0%, #e9ffd6 45%, #a6ff4d 100%)", opacity: flash, pointerEvents: "none" }} />

      {props.voiceoverScript && <Captions script={props.voiceoverScript} captionsFile={props.voiceoverCaptions} />}

      {/* Music bed + global hits */}
      <Audio
        src={staticFile("sfx/music.wav")}
        volume={(f) => interpolate(f, [0, 20, DURATION - 30, DURATION], [0, 1, 1, 0], clamp) * (hasVoice ? 0.35 : 0.75)}
      />
      <Sequence from={FLASH_AT - 2} durationInFrames={45}>
        <Audio src={staticFile("sfx/impact.wav")} volume={0.6} />
      </Sequence>
      <Sequence from={T.uiSceneDuration + T.gameplayDuration - T.endCardTransition - 4} durationInFrames={30}>
        <Audio src={staticFile("sfx/whoosh.wav")} volume={0.35} />
      </Sequence>
      {hasVoice && <Audio src={src(props.voiceoverAudio)} volume={1} />}
    </AbsoluteFill>
  );
}
