/** "@stage" for the stickman skit export: 3D plates at PLATE_FPS (FPS=30 node blender/export-monster.mjs). */
import { Scene } from "../src/stickman/StickStage";
import { END, PLATE_FPS } from "../src/stickman/timing";

export const FRAMES = Math.round(END * PLATE_FPS);
export const FrameScene = ({ f }: { f: number }) => <Scene t={f / PLATE_FPS} />;
