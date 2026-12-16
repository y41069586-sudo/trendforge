/** "@stage" for the how-to video export. */
import { Scene } from "../src/howto/HowToStage";
import { DURATION, FPS } from "../src/howto/timing";

export const FRAMES = DURATION;
export const FrameScene = ({ f }: { f: number }) => <Scene t={f / FPS} />;
