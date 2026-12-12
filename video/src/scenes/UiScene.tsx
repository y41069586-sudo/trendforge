import { CameraMotionBlur } from "@remotion/motion-blur";
import { Audio } from "@remotion/media";
import { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, random, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Camera, type CameraState } from "../components/Camera";
import { Cursor, Ripple } from "../components/Cursor";
import { BUTTON_CENTER, UI, UI_H, UI_W, UiReplica } from "../components/UiReplica";
import { clamp, ease, formatTimer, quad, springAt } from "../lib";
import { T } from "../timeline";

/** `zv` = zoom used in 9:16, where the frame is narrow but tall. */
type Key = Omit<CameraState, "blur"> & { at: number; zv: number; config?: { damping?: number; stiffness?: number; mass?: number } };

const INPUT_CENTER_X = UI.input.x + UI.input.w / 2 - 30;
const INPUT_CENTER_Y = UI.input.y + UI.input.h / 2;

/**
 * Camera keyframes. Each key adds its delta on top of the previous one via a
 * spring starting at `at`, so moves overlap and blend like a real camera op.
 */
const KEYS: Key[] = [
  { at: 0, x: 800, y: 520, zoom: 1, zv: 1.05, rotate: -1.6 },
  // Scene 1: soft push onto the input field (zoom 1 → 1.6)
  { at: 6, x: INPUT_CENTER_X, y: INPUT_CENTER_Y, zoom: 1.6, zv: 2.1, rotate: 0, config: { damping: 200, mass: 1.6 } },
  // Scene 2: push forward towards the button on enter
  { at: 126, x: 960, y: INPUT_CENTER_Y, zoom: 1.9, zv: 2.35, rotate: 0.4, config: { stiffness: 140, damping: 20 } },
  // Scene 3: pull out to the dashboard
  { at: T.zoomOut, x: 800, y: 470, zoom: 1.04, zv: 1.3, rotate: -0.5, config: { stiffness: 90, damping: 22 } },
  // Whip between the pipeline steps
  ...T.steps.map(
    (s, i): Key => ({
      at: s - 7,
      x: 790,
      y: UI.stepY[i] - 30,
      zoom: 1.42,
      zv: 1.75,
      rotate: i % 2 === 0 ? 0.7 : -0.7,
      config: { stiffness: 260, damping: 28 },
    }),
  ),
  // Set up for the zoom through the screen
  { at: T.zoomThrough[0] - 6, x: 770, y: 470, zoom: 1.15, zv: 1.4, rotate: 0, config: { stiffness: 200, damping: 26 } },
];

function cameraAt(frame: number, vertical: boolean): CameraState {
  const z = (k: Key) => (vertical ? k.zv : k.zoom);
  const cam = { x: KEYS[0].x, y: KEYS[0].y, zoom: z(KEYS[0]), rotate: KEYS[0].rotate };
  for (let i = 1; i < KEYS.length; i++) {
    const prev = KEYS[i - 1];
    const k = KEYS[i];
    const p = springAt(frame, k.at, k.config);
    cam.x += (k.x - prev.x) * p;
    cam.y += (k.y - prev.y) * p;
    cam.zoom += (z(k) - z(prev)) * p;
    cam.rotate += (k.rotate - prev.rotate) * p;
  }
  // Handheld drift
  cam.x += Math.sin(frame / 26) * 6;
  cam.y += Math.sin(frame / 33 + 1) * 4;
  cam.rotate += Math.sin(frame / 41) * 0.25;
  // Zoom through the screen: exponential scale + blur
  const zt = interpolate(frame, T.zoomThrough, [0, 1], { ...clamp, easing: Easing.in(Easing.exp) });
  return { ...cam, zoom: cam.zoom * (1 + zt * 11), blur: zt * 30 };
}

/** Irregular, deterministic typing rhythm fitted into the typing window. */
function useCharFrames(prompt: string) {
  return useMemo(() => {
    const raw = [...prompt].map((ch, i) => {
      let d = 0.7 + random(`key-${i}`) * 1.5;
      if (ch === " ") d += 0.6;
      if (ch === ",") d += 4;
      if (random(`pause-${i}`) > 0.93) d += 3; // occasional hesitation
      return d;
    });
    const total = raw.reduce((a, b) => a + b, 0);
    const [start, end] = T.typing;
    const scale = (end - start) / total;
    let acc = start;
    return raw.map((d) => (acc += d * scale));
  }, [prompt]);
}

function SceneContent({ prompt, timerEndSeconds }: { prompt: string; timerEndSeconds: number }) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const charFrames = useCharFrames(prompt);
  const typedCount = charFrames.filter((f) => f <= frame).length;

  // Cursor
  const rest: [number, number] = [1010, 222];
  const inP = ease(frame, T.cursorIn);
  const toBtnP = ease(frame, T.cursorToButton, Easing.bezier(0.45, 0, 0.2, 1));
  let [cx, cy] = quad(inP, [1480, 960], [1420, 330], rest);
  if (frame >= T.cursorToButton[0]) [cx, cy] = quad(toBtnP, rest, [1090, 290], BUTTON_CENTER);
  const press = interpolate(frame, [T.click, T.click + 3, T.click + 9], [0, 1, 0], clamp);
  const cursorOpacity = interpolate(frame, [T.cursorIn[0], T.cursorIn[0] + 6, T.zoomOut, T.zoomOut + 8], [0, 1, 1, 0], clamp);
  const ripple = interpolate(frame, [T.click, T.click + 18], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pulse = interpolate(frame, [T.click + 2, T.click + 24], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });

  const submitted = frame >= T.click;
  const stepsDone = T.steps.filter((s) => frame >= s).length;
  const stepPop = T.steps.map((s) => springAt(frame, s, { stiffness: 380, damping: 16 }));
  const timer = interpolate(frame, T.timer, [0, timerEndSeconds], { ...clamp, easing: Easing.bezier(0.4, 0, 0.6, 1) });
  const pipelineOpacity = interpolate(frame, [T.click + 4, T.click + 16], [0.25, 1], clamp);

  return (
    <Camera state={cameraAt(frame, height > width)} worldWidth={UI_W} worldHeight={UI_H}>
      <UiReplica
        typed={prompt.slice(0, typedCount)}
        caretVisible={!submitted && Math.floor(frame / 15) % 2 === 0}
        buttonPress={press}
        pulse={pulse}
        submitted={submitted}
        stepsDone={stepsDone}
        stepPop={stepPop}
        running={frame >= T.timer[0] && stepsDone < 4}
        frame={frame}
        timerText={formatTimer(timer)}
        pipelineOpacity={pipelineOpacity}
      />
      <Ripple x={BUTTON_CENTER[0]} y={BUTTON_CENTER[1]} progress={ripple} />
      <Cursor x={cx} y={cy} scale={1 - press * 0.16} opacity={cursorOpacity} />
    </Camera>
  );
}

/** Sound design for scenes 1–3. Kept outside the motion blur (no duplicates). */
function SceneSound({ prompt }: { prompt: string }) {
  const charFrames = useCharFrames(prompt);
  return (
    <>
      <Sequence from={T.cursorIn[0]} durationInFrames={30}>
        <Audio src={staticFile("sfx/whoosh.wav")} volume={0.25} />
      </Sequence>
      {charFrames.map((f, i) =>
        prompt[i] === " " && random(`sp-${i}`) > 0.5 ? null : (
          <Sequence key={i} from={Math.round(f)} durationInFrames={4}>
            <Audio src={staticFile(`sfx/key-${1 + Math.floor(random(`k-${i}`) * 4)}.wav`)} volume={0.32 + random(`v-${i}`) * 0.14} />
          </Sequence>
        ),
      )}
      <Sequence from={T.click - 6} durationInFrames={30}>
        <Audio src={staticFile("sfx/whoosh.wav")} volume={0.45} />
      </Sequence>
      <Sequence from={T.click} durationInFrames={6}>
        <Audio src={staticFile("sfx/click.wav")} volume={0.8} />
      </Sequence>
      <Sequence from={T.zoomOut - 2} durationInFrames={30}>
        <Audio src={staticFile("sfx/whoosh.wav")} volume={0.35} />
      </Sequence>
      {T.steps.map((s) => (
        <Sequence key={s} from={s} durationInFrames={14}>
          <Audio src={staticFile("sfx/tick.wav")} volume={0.35} />
        </Sequence>
      ))}
      {T.steps.map((s) => (
        <Sequence key={`w${s}`} from={s - 8} durationInFrames={22}>
          <Audio src={staticFile("sfx/whoosh.wav")} volume={0.18} playbackRate={1.4} />
        </Sequence>
      ))}
      <Sequence from={T.riser} durationInFrames={70}>
        <Audio src={staticFile("sfx/riser.wav")} volume={0.55} />
      </Sequence>
      <Sequence from={T.zoomThrough[0]} durationInFrames={34}>
        <Audio src={staticFile("sfx/whoosh-long.wav")} volume={0.7} />
      </Sequence>
    </>
  );
}

/** Scenes 1–3: Typing, Enter, Loading – one continuous camera over the UI replica. */
export function UiScene({ prompt, timerEndSeconds }: { prompt: string; timerEndSeconds: number }) {
  const frame = useCurrentFrame();
  // Motion blur only where the camera actually moves fast (cuts + zoom through).
  const blur = frame >= T.zoomOut - 2;
  return (
    <AbsoluteFill>
      {blur ? (
        <CameraMotionBlur shutterAngle={200} samples={8}>
          <SceneContent prompt={prompt} timerEndSeconds={timerEndSeconds} />
        </CameraMotionBlur>
      ) : (
        <SceneContent prompt={prompt} timerEndSeconds={timerEndSeconds} />
      )}
      <SceneSound prompt={prompt} />
    </AbsoluteFill>
  );
}
