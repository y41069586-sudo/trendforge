import * as THREE from "three";
import type { Mood } from "./scene";
import { clamp, mix, smooth, Spring } from "./motion";

const G = 46;
const FALL = 0.8;
/** The arms while he holds the picture, and the hands that then lie flat along its edges. */
const HOLD = { x: -0.78, z: 0.2, hand: -1.5 };
const flat = new THREE.Quaternion();
const grips = [1, -1].map((side) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(HOLD.x, 0, side * HOLD.z)).invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(HOLD.hand, 0, 0))),
);
/** Two jumps of joy: start and height. */
const JUMPS = [
  { at: 0.22, up: 0.95 },
  { at: 0.92, up: 1.75 },
].map((j) => ({ ...j, long: 2 * Math.sqrt((2 * j.up) / G) }));

/** The figure: gravity for the big movements, springs for each joint, so nothing starts or stops at once. */
export function createPlayer(rig: Record<string, THREE.Object3D>, group: THREE.Group, thud: (strength: number) => void) {
  const s = {
    turn: new Spring(-0.16, 30, 0.85), nod: new Spring(0, 120, 0.6), yaw: new Spring(0, 70, 0.75), tilt: new Spring(0, 40, 0.6),
    lean: new Spring(0, 70, 0.55), twist: new Spring(0, 36, 0.7), sway: new Spring(0, 24, 0.8),
    lx: new Spring(0, 95, 0.5), lz: new Spring(0.035, 80, 0.5), rx: new Spring(0, 95, 0.5), rz: new Spring(-0.035, 80, 0.5),
    legs: new Spring(0, 80, 0.6), squash: new Spring(0, 260, 0.42),
    grip: new Spring(0, 70, 0.8), open: new Spring(0, 90, 0.7),
  };
  let landed = 1e9;
  let glad = -9;
  let mood: Mood = "idle";
  let since = 0;
  let blink = 2.5;
  let nextAct = 6;
  let act = { kind: "", from: -9 };

  return {
    drop: (time: number) => void (landed = time + FALL),
    stand: (time: number) => void (landed = time - 9),
    down: (time: number) => time - landed,
    set(next: Mood, time: number) {
      if (next === mood) return;
      if (next === "done") glad = time + 0.1;
      mood = next;
      since = time;
      act = { kind: "", from: -9 };
      nextAct = time + 5;
    },
    step(time: number, dt: number, look: { x: number; y: number }, typing: number, holds: number) {
      const down = time - landed;
      const air = down < 0;
      if (!air && down - dt < 0) {
        s.squash.v = 3.1;
        s.nod.v += 5;
        s.lx.v -= 5;
        s.rx.v -= 5;
        thud(1.3);
        if (!holds) act = { kind: "hi", from: time + 0.45 };
      }
      // Joy
      const g = time - glad;
      let hop = 0;
      let cheer = 0;
      if (mood === "done" && g > 0 && g < 2) {
        cheer = g < 1.75 ? 1 : 0;
        for (const j of JUMPS) {
          const t = g - j.at;
          if (t > -0.16 && t < 0) s.squash.to(0.13, dt, 400);
          if (t > 0 && t < j.long) hop = Math.sqrt(2 * G * j.up) * t - (G * t * t) / 2;
          if (t >= j.long && t - dt < j.long) {
            s.squash.v = 2.1 * j.up;
            thud(0.75 + j.up * 0.35);
          }
        }
      }
      const squash = s.squash.to(0, dt);
      group.position.y = (air ? 0.5 * G * down * down : 0) + Math.max(0, hop);
      group.scale.set(1 + squash * 0.45, 1 - squash, 1 + squash * 0.45);

      // Now and then he does something, he never just stands.
      if (!air && time > nextAct) {
        const kinds = mood === "build" ? ["glance"] : ["beat", "glance", "stretch", "beat"];
        act = { kind: kinds[Math.floor(Math.random() * kinds.length)], from: time };
        nextAct = time + 6 + Math.random() * 4;
      }
      const a = time - act.from;
      const during = (long: number) => (a > 0 && a < long ? smooth(a / 0.3) * smooth((long - a) / 0.3) : 0);
      const hi = act.kind === "hi" ? during(1.7) : 0;
      const beat = act.kind === "beat" ? during(4.2) : 0;
      const glance = act.kind === "glance" ? during(1.9) * (Math.floor(act.from) % 2 ? 1 : -1) : 0;
      const stretch = act.kind === "stretch" && !holds ? during(1.5) : 0;

      const breath = Math.sin(time * 1.9);
      const shift = Math.sin(time * 0.55);
      const key = mood === "idle" || mood === "ask" ? Math.exp(-Math.max(0, time - typing) * 1.3) : 0;
      const nod = beat * Math.max(0, Math.sin(a * 10.5)) * 0.17;
      const lift = mood === "build" ? 1 : 0;
      // At the start of the questions with a game in his hands: he throws it up.
      const toss = mood === "ask" && holds ? smooth(1 - (time - since - 0.1) / 0.7) : 0;
      const carry = mood === "idle" ? holds : 0;

      group.rotation.y = s.turn.to((mood === "ask" ? -0.4 : carry ? -0.2 : -0.16) + look.x * 0.16, dt);
      rig.torso.rotation.set(s.lean.to(carry * -0.05 + (air ? 0.12 : 0) - cheer * 0.06 + nod * 0.12, dt), s.twist.to(look.x * 0.1 + glance * 0.1 + lift * Math.sin(time * 1.6) * 0.07, dt), s.sway.to(shift * 0.016 + beat * Math.sin(a * 5.25) * 0.03, dt));
      rig.torso.scale.y = 1 + breath * 0.006;
      rig.head.rotation.set(
        s.nod.to(clamp(look.y * 0.28 + key * (carry ? 0.3 : 0.24) + nod - lift * 0.1 - toss * 0.3 - cheer * 0.12 + breath * 0.01, -0.4, 0.42), dt),
        s.yaw.to(look.x * 0.55 - group.rotation.y * 0.7 + glance * 0.5 + lift * Math.sin(time * 0.8) * 0.28, dt),
        s.tilt.to(-shift * 0.02 + beat * Math.sin(a * 5.25) * 0.05 + hi * 0.09, dt),
      );
      blink -= dt;
      if (blink < -0.14) blink = Math.random() < 0.2 ? 0.12 : 2 + Math.random() * 3.5;
      rig.eyes.scale.y = blink < 0 ? Math.max(0.1, Math.abs(blink + 0.07) / 0.07) : 1;

      const swing = Math.sin(time * 2.1);
      const lx = air ? -0.5 : cheer ? -2.9 : toss ? -2.6 * toss : carry ? HOLD.x : lift ? -0.5 - Math.max(0, -swing) * 0.85 : stretch * -2.7;
      const rx = air ? -0.5 : cheer ? -2.9 : toss ? -2.6 * toss : carry ? HOLD.x : lift ? -0.5 - Math.max(0, swing) * 0.85 : Math.min(hi * -2.75, stretch * -2.7);
      const holding = carry && !air;
      const wide = holding ? HOLD.z : 0.035 + breath * 0.012 + (air ? 1.05 : 0) + lift * 0.1 + stretch * 0.12;
      const fast = cheer ? 260 : 95;
      rig.armL.rotation.set(s.lx.to(lx, dt, fast), 0, s.lz.to(wide, dt));
      rig.armR.rotation.set(s.rx.to(rx, dt, fast), 0, s.rz.to(-wide - hi * (0.22 + Math.sin(a * 11) * 0.26), dt));
      // Hands: closed round the edges of the picture, open when he waves, cheers or builds, loose otherwise.
      const grip = clamp(s.grip.to(holding ? 1 : 0, dt), 0, 1.04);
      const open = s.open.to(air || cheer || toss || lift || stretch ? 1 : 0, dt);
      grips.forEach((q, i) => {
        const [name, side] = i ? ["R", -1] : ["L", 1];
        const wave = i ? Math.max(open, hi) : open;
        rig[`hand${name}`].quaternion.slerpQuaternions(flat, q, Math.min(1, grip));
        rig[`fingers${name}`].rotation.z = -side * mix(0.3 - wave * 0.26, 0.06, grip);
        rig[`tips${name}`].rotation.z = -side * mix(0.55 - wave * 0.45 + key * 0.12, 1.5, grip);
        rig[`thumb${name}`].rotation.set(-0.3 * wave * (1 - grip), 0, -side * mix(0.15, 1, grip));
      });
      const legs = s.legs.to(air ? 0.16 : hop > 0.05 ? -0.12 : 0, dt);
      rig.legL.rotation.x = legs;
      rig.legR.rotation.x = -legs;
    },
  };
}
