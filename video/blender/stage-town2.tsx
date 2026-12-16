/** "@stage" for the Town 2 export: 3D plates at 30 fps (STAGE=town2 FPS=30 node blender/export-monster.mjs). */
import { Scene, sceneTime } from "../src/town2/Town2Stage";
import { END } from "../src/town2/timing";

export const PLATE_FPS = 30;
export const FRAMES = Math.round(END * PLATE_FPS);
export const FrameScene = ({ f }: { f: number }) => <Scene t={sceneTime(f / PLATE_FPS)} raw={f / PLATE_FPS} />;
