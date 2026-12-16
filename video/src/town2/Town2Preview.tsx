/** 3D stage only (no captions or sound), for checking shots as stills. */
import { useCurrentFrame } from "remotion";
import { Town2Stage } from "./Town2Stage";
import { END, FPS } from "./timing";

export const TOWN2_FPS = FPS;
export const TOWN2_DURATION = Math.round(END * FPS);
export const Town2Preview = () => <Town2Stage t={useCurrentFrame() / FPS} />;
