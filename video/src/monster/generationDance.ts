/**
 * The hero's dance in "The Giant": moves of the trio trend "This Generation
 * Rules the Nation" (hand rolls, claps, arm swing, chest crosses with steps,
 * finger points, shoulder bounces), rebuilt by hand on our own beat grid.
 * One phrase = 16 beats; `s` is seconds since the hero starts (DANCE_FROM).
 */
import { REST, bounce, crossPose, mirror, mixRig, smooth, withKnees, type Arm, type Rig } from "../dance/DanceStage";
import { DANCE_BEAT } from "./timing";

/** Seconds from DANCE_FROM to the first downbeat (ORIGIN in MonsterStage). */
const PHASE = 0.33;

const roll = (bp: number): Rig => {
  const om = 2 * Math.PI * bp * 2; // two rolls per beat
  const arm = (o: number): Arm => ({ sx: -0.85 + 0.18 * Math.sin(om + o), out: 0.3, tw: 1.4, e: -1.85 + 0.32 * Math.cos(om + o) });
  return withKnees({ ...REST, l: arm(0), r: arm(Math.PI), hZ: 0.05 * Math.sin(Math.PI * bp), tilt: 0.04 * Math.sin(Math.PI * bp) }, bounce(bp, 0.2));
};

const clap = (bp: number): Rig => {
  const f = bp - Math.floor(bp);
  const close = Math.exp(-f * 9); // hands meet on the beat
  const arm: Arm = { sx: -1.05, out: 0.42 - 0.36 * close, tw: 1.3, e: -1.35 - 0.2 * close };
  return withKnees({ ...REST, l: arm, r: arm, hX: -0.08 * close }, bounce(bp, 0.24));
};

const swing = (bp: number): Rig => {
  const ph = Math.sin(Math.PI * (bp - 0.5)); // back on the off-beat, forward on the beat
  const arm: Arm = { sx: -0.55 - 0.95 * ph, out: 0.16, tw: 0.2, e: -0.3 };
  return withKnees({ ...REST, l: arm, r: arm, lean: -0.05 * ph, hX: -0.06 * ph }, bounce(bp, 0.3));
};

/** Chest crosses, stepping side to side: the step reads as twist + hip. */
const crossStep = (bp: number): Rig => {
  const k = Math.floor(bp);
  const side = k % 2 === 0 ? 1 : -1;
  const base = crossPose(bp);
  const step = smooth(Math.min(1, (bp - k) / 0.35));
  const hip = 0.22 * step * side;
  return { ...base, lHip: base.lHip - Math.max(0, hip), rHip: base.rHip - Math.max(0, -hip), twist: base.twist + 0.12 * side, tilt: base.tilt + 0.05 * side };
};

const point = (bp: number): Rig => {
  const k = Math.floor(bp);
  const f = smooth(Math.min(1, (bp - k) / 0.25));
  const p: Rig = { ...REST, r: { sx: -1.55, out: 0.55, tw: 0, e: -0.08 }, l: { sx: -0.7, out: 0.2, tw: 1.3, e: -1.9 }, twist: -0.2, tilt: 0.06, hY: -0.22 };
  const pose = k % 2 === 0 ? p : mirror(p);
  const prev = k % 2 === 0 ? mirror(p) : p;
  return withKnees(mixRig(prev, pose, f), bounce(bp, 0.22));
};

const shoulders = (bp: number): Rig => {
  const up = Math.abs(Math.sin(Math.PI * bp * 2)); // two bounces per beat
  const arm: Arm = { sx: -0.1, out: 0.14 + 0.12 * up, tw: 0, e: -0.55 - 0.2 * up };
  return withKnees({ ...REST, l: arm, r: arm, hX: -0.08 * up, hZ: 0.05 * Math.sin(Math.PI * bp), bob: 0.08 * up }, bounce(bp, 0.14));
};

const PARTS: [number, (bp: number) => Rig][] = [
  [0, roll],
  [4, clap],
  [6, swing],
  [8, crossStep],
  [12, point],
  [14, shoulders],
];

export function generationDance(s: number): Rig {
  const bp = (s - PHASE) / DANCE_BEAT;
  const inPhrase = ((bp % 16) + 16) % 16;
  let i = PARTS.length - 1;
  while (i > 0 && inPhrase < PARTS[i][0]) i--;
  const cur = PARTS[i][1](bp);
  // blend from the previous part over a fifth of a beat
  const into = inPhrase - PARTS[i][0];
  if (into >= 0.2) return cur;
  const prev = PARTS[(i + PARTS.length - 1) % PARTS.length][1](bp);
  return mixRig(prev, cur, smooth(into / 0.2));
}
