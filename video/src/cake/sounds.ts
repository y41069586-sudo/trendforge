/** Every sound of the video: [file, film time, volume]. scripts/cake-sound.mjs prints it, the mix happens in mascot-free Python (see README). */
import type { Shot } from "./kit";
import { H, N3, O, R, Y, Z, ONE } from "./partOne";
import { A, B, D, E, I, TWO } from "./partTwo";
import { F, S, T, THREE } from "./partThree";
import { FOUR, G, K, POPS, U, X } from "./partFour";

type Ev = [string, number, number];
const type = (a: number, b: number, n: number): Ev[] => Array.from({ length: n }, (_, i) => [`key-${1 + ((i * 7) % 4)}`, a + ((b - a) * (i + 0.35 * ((i * 3) % 2))) / n, 0.2]);
const SHOTS: Shot[] = [...ONE, ...TWO, ...THREE, ...FOUR];
const cuts: Ev[] = SHOTS.slice(1).map((s) => [s.tr === "zoom" ? "whoosh-long" : "whoosh", s.a - (s.tr === "zoom" ? 0.45 : 0.28), s.tr === "zoom" ? 0.13 : 0.1]);
const at = (f: string, v: number, ...ts: number[]): Ev[] => ts.map((t) => [f, t, v]);
export const EVENTS: Ev[] = [
  ...cuts,
  ...at("whoosh", 0.12, H.egg - 0.35, H.wing - 0.35, H.none - 0.3),
  ...at("coin", 0.1, O.one + 0.35, R.sur, Z.g, Z.g2, G.bake + 0.65, K.on + 0.4),
  ...at("impact", 0.16, A.a - 0.1, B.a - 0.1, D.a - 0.1, S.a - 0.1, F.a - 0.1, K.r + 0.15, K.no + 0.12, Z.d, Z.r + 0.05),
  ...at("tick", 0.16, N3.c, N3.s, N3.k, N3.free, Y.look, R.eq, R.plus, Z.n, Z.n2, I.r1, I.r2, I.r3, E.r1, E.r2, E.r3 + 0.15, S.st + 1, S.ov + 0.9, S.ck + 0.9, S.ho + 0.7, S.mv + 1.05, S.chk, F.find + 0.4, F.fix + 0.15, F.play + 0.35, F.q1, F.q2, F.q3, T.sh, T.cht, T.wc, T.o, G.one, G.two, G.thr, G.n1, G.n2, G.n3, K.plan + 0.35, K.map + 0.35, K.scr + 0.35, K.tst + 0.35, K.list + 0.2, X.first + 0.3, A.bl),
  ...at("click", 0.3, A.type - 0.38, A.file - 0.42, A.file + 0.02, A.cu + 0.12, A.sk + 0.1, A.up + 0.55, B.as + 0.2, B.dots + 0.12, B.man + 0.62, B.on + 0.38, B.pick + 0.2, D.end + 0.5, S.bi + 0.7, S.pl + 0.2, F.own - 0.28, F.spot + 0.62, F.q3 + 0.4, U.file + 0.12, U.pub + 0.55, U.pb + 0.3, K.plan - 0.3),
  ...at("coin", 0.2, B.gr, S.co + 0.55, F.sm + 0.05, ...POPS),
  ...type(Z.s + 0.1, Z.s + 1.3, 15), ...type(A.type + 0.15, A.type + 1.05, 10), ...type(D.mk - 0.1, D.end + 0.3, 14), ...type(S.bi, S.bi + 0.45, 6),
  ...type(F.h - 0.1, F.h + 1.1, 13), ...type(F.own, F.spot + 0.35, 14), ...type(G.when, G.snd + 0.5, 26), ...type(K.ty, K.ty + 1.1, 16), ...type(X.into + 0.5, X.into + 1.4, 10),
];
