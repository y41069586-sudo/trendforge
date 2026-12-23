import { blend } from "./models.ts";
import { sculptor } from "./creatures.ts";

/**
 * "Every step makes you faster" as a plan of data: stages whose gaps need more
 * and more speed, what a step on them is worth, and machines to train on. The
 * walking speeds follow from the same curve the running game uses, so a stage
 * opens exactly when its sign says so.
 */
export const curve = { soft: 8, power: 0.138, top: 90 };
/** Studs per second of a strength, as in library/player/stride. */
export const walkOf = (power: number) =>
  Math.min(curve.top, 16 * (1 + power / curve.soft) ** curve.power);

export type Stage = {
  route: string;
  need: number;
  gain: number;
  coins: number;
  /** Walking speed its gaps are made for. */
  speed: number;
  /** Studs from pad to pad. */
  length: number;
};
export type StridePlan = {
  stages: Stage[];
  machines: { name: string; gain: number; price: number }[];
  rebirth: { need: number; growth: number; bonus: number };
};
const words =
  /(?:every|each|per|with (?:every|each)|jede[rmn]?|pro|mit jedem)\s+(?:single )?(?:step|schritt)|\+\s?1 (?:speed|tempo|geschwindigkeit)|(?:steps?|walking|running|laufen|rennen) (?:makes?|macht?) (?:you|players|dich|spieler|einen)?\s*(?:faster|schneller)|speed (?:simulator|escape|run simulator)/u;
export const readStride = (text: string) =>
  words.test(text.normalize("NFKC").toLowerCase());

const needs = [0, 40, 280, 1700, 10000, 60000, 350000, 2000000];
const gains = [1, 1, 2, 4, 10, 25, 60, 150];
export function planStride(level: number, count = 6): StridePlan {
  const stages = needs.slice(0, count).map((need, i): Stage => {
    const speed = Math.max(16, Math.floor(walkOf(need)));
    return {
      route: "Stage" + (i + 1),
      need,
      gain: gains[i],
      coins: 10 * 3 ** i,
      speed,
      // About eight seconds at the speed it asks for, shorter when easy.
      length: Math.round(speed * (6.5 + level * 0.6)),
    };
  });
  const machines = (
    [
      ["Old belt", 3, 0],
      ["Garage runner", 8, 60],
      ["Club runner", 20, 300],
      ["Turbo runner", 50, 1500],
      ["Rocket belt", 130, 7500],
      ["Comet belt", 350, 40000],
      ["Warp belt", 900, 200000],
      ["Endless belt", 2500, 1000000],
    ] as const
  ).map(([name, gain, price]) => ({ name, gain, price }));
  return { stages, machines, rebirth: { need: 2000, growth: 4, bonus: 1 } };
}
/** Pads and lanes in grid steps. The way swings from side to side, away from the plaza. */
export function mapStride(plan: StridePlan, step: number, roll: () => number) {
  type Point = [number, number, number];
  let side = roll() > 0.5 ? 1 : -1;
  let [x, z, y] = [0, -5, 0];
  const pads = [{ x, z, y }];
  const lanes: { stage: Stage; points: Point[] }[] = [];
  plan.stages.forEach((stage, i) => {
    // Seven steps lie between the rows, the rest of the length goes sideways.
    const deep = 13;
    const wide = Math.round(
      Math.sqrt(Math.max(36, (stage.length / step) ** 2 - (deep - 6) ** 2)),
    );
    const nx = Math.max(-58, Math.min(58, x + side * wide));
    const nz = z - deep;
    const ny = i ? y + 4 : 14;
    lanes.push({
      stage,
      points: [
        [x, z - 3, y],
        [x + side * 2, z - 6, Math.round(y + (ny - y) * 0.3)],
        [nx - side * 2, nz + 6, Math.round(y + (ny - y) * 0.75)],
        [nx, nz + 3, ny],
      ],
    });
    pads.push({ x: nx, z: nz, y: ny });
    [x, z, y, side] = [nx, nz, ny, -side];
  });
  return { pads, lanes };
}
/** The way into a stage. The beam comes first, it carries the needed speed. */
export function portal(a: string, b: string) {
  const t = sculptor();
  const steel = "2c3440";
  t.part("box", [0, 17, 0], [24, 4.6, 2.2], steel);
  t.part("box", [0, 19.6, 0], [25.4, 0.7, 3], a, undefined, "Neon");
  t.part("box", [0, 14.5, 0], [24, 0.5, 2.8], b, undefined, "Neon");
  t.both((s) => {
    const x = s * 13;
    t.part("box", [x, 0.8, 0], [5.6, 1.6, 6], steel);
    t.part("box", [x, 9.6, 0], [3.2, 17.6, 3.2], a);
    t.part("box", [x, 9.6, 0], [3.5, 16, 1.1], blend(a, "ffffff", 0.55));
    t.part("box", [x, 18.9, 0], [4.6, 1.6, 4.6], steel);
    t.ball([x, 21.2, 0], 3.2, b, true);
    // Arrows climb the outside, the faster the way the more of them light up.
    for (let i = 0; i < 4; i++)
      for (const k of [-1, 1])
        t.part(
          "box",
          [x + k * 0.72, 4.2 + i * 3.2, -1.8],
          [2, 0.6, 0.4],
          i > 1 ? b : "ffffff",
          [0, 0, k * -38],
          "Neon",
        );
  });
  return t.out;
}
/** Arrows on the floor that point into the stage. */
export function arrows(a: string, b: string) {
  const t = sculptor();
  t.part("round", [0, 0.06, 0], [17, 0.12, 17], blend(a, "ffffff", 0.7));
  t.part("round", [0, 0.1, 0], [15.4, 0.14, 15.4], "2c3440");
  for (let i = 0; i < 3; i++)
    for (const k of [-1, 1])
      t.part(
        "box",
        [k * 1.7, 0.2, 3.6 - i * 3.4],
        [4.6, 0.12, 1.3],
        i === 1 ? b : a,
        [0, k * 38, 0],
        "Neon",
      );
  return t.out;
}
const short = (n: number) =>
  n >= 1e6 ? n / 1e6 + "M" : n >= 1e3 ? n / 1e3 + "K" : String(n);
export const padSign = (plan: StridePlan, i: number) => {
  const next = plan.stages[i];
  return !next
    ? "Finish"
    : next.need
      ? `Stage ${i + 1}, Speed ${short(next.need)}`
      : `Stage ${i + 1}`;
};
export const beamSign = (stage: Stage) =>
  stage.need ? "Speed " + short(stage.need) : "Run!";
/** The systems that run a plan. */
export const strideSystems = (plan: StridePlan) => [
  { id: "player/motion", config: {} },
  { id: "economy/currency", config: { cap: 1e15 } },
  {
    id: "player/training",
    config: {
      start: 0,
      seconds: 1,
      word: "Speed",
      motion: "run",
      tiers: plan.machines,
    },
  },
  { id: "player/rebirth", config: plan.rebirth },
  {
    id: "player/stride",
    config: {
      soft: curve.soft,
      curve: curve.power,
      top: curve.top,
      stages: plan.stages.map(({ route, need, gain, coins }) => ({
        route,
        need,
        gain,
        coins,
      })),
    },
  },
];
