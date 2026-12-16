/** "@stage" for the MonsterTown export. */
import { Scene, sceneTime } from "../src/monster/MonsterStage";
import { END, FPS } from "../src/monster/timing";

export const FRAMES = Math.round(END * FPS);
export const FrameScene = ({ f }: { f: number }) => <Scene t={sceneTime(f / FPS)} raw={f / FPS} />;
