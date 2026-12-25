import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Island } from "./Island";
import { WORLD } from "./island";
const P = { shirt: "#1d63ff", pants: "#22304f", hat: "#ffc91f" };
export function IslandTest() {
  const f = useCurrentFrame(), t = f / 60, m = Math.floor(f / 100);
  const guys = [{ x: 5.4, y: -3.6, face: -0.7, arms: "mine" as const, swing: 0.6, ...P }, { x: 8, y: 1.5, face: 0, walk: t * 10, ...P, shirt: "#ff5a4d", hat: undefined, bag: 3 }, { x: 4.4, y: 8, face: -1.57, ...P, shirt: "#1fb872", hat: undefined }, { x: 9, y: 0.6, face: 0.8, arms: "up" as const, ...P, shirt: "#8d5bff" }];
  const world = [{ ...WORLD, land: (f % 100) / 100, volcano: 0, crystals: 0, shop: 0, dock: 0, palms: 0 }, { guys }, { guys, erupt: 2.4 }, { guys, sun: 1, sea: "full" as const }, { guys, sea: "full" as const, boat: 0.2 }, { guys }][m];
  const cam = [{}, {}, { yaw: 60 }, { yaw: 35, zoom: 1.2 }, { zoom: 1.5 }, { zoom: 3.4, at: [6, 0, 1] as [number, number, number] }][m];
  return <AbsoluteFill style={{ background: "#fbfbfc" }}><Island t={t} w={1920} h={1080} cam={cam} world={world} /></AbsoluteFill>;
}
