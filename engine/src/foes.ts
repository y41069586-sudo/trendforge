import { sculptor } from "./creatures.ts";
import { blend, type Line } from "./models.ts";

/**
 * Enemies, their weapons and the ladder between both. No genre and no named
 * game: a body plan, colours of the world and a strength. The names in the
 * sentence decide who is fought, the place decides when nobody is named.
 */
type V = [number, number, number];
type T = ReturnType<typeof sculptor>;
type Tones = { main: string; second: string; glow: string };
/** 0 plain, 1 with something on, 2 heavy, 3 the boss. */
type Rank = 0 | 1 | 2 | 3;
type Rig = T & { limb2: (name: string, at: V, draw: () => void) => void };
const ink = "191c24";
const dark = (c: string, k = 0.3) => blend(c, "12101c", k);
const pale = (c: string, k = 0.35) => blend(c, "ffffff", k);
const sin = (d: number) => Math.sin((d * Math.PI) / 180);
const cos = (d: number) => Math.cos((d * Math.PI) / 180);

const metal = "aeb8c4";
/** What boxy people wear and carry. Every blocky enemy starts from this. */
type Outfit = {
  skin: string;
  shirt: string;
  trousers: string;
  eyes?: string;
  /** Glowing eyes read from afar, dark ones look alive. */
  bright?: boolean;
  thin?: boolean;
  broad?: number;
  hold?: "club" | "sword" | "axe" | "none";
  face?: (r: Rig) => void;
  chest?: (r: Rig) => void;
  arm?: (r: Rig, s: 1 | -1) => void;
};
function figure(r: Rig, rank: Rank, o: Outfit, c: Tones) {
  const w = o.broad ?? 1;
  const limb = o.thin ? 0.55 : 1.1;
  r.both((s) =>
    r.limb2(s < 0 ? "LegL" : "LegR", [s * 0.66 * w, 2.2, 0], () => {
      r.part("box", [s * 0.66 * w, 1.3, 0], [limb, 1.8, limb], o.trousers);
      r.part(
        "box",
        [s * 0.66 * w, 0.28, -0.14],
        [Math.max(0.9, limb * 1.08), 0.56, 1.5],
        dark(o.trousers, 0.35),
      );
    }),
  );
  r.limb2("Body", [0, 2.2, 0], () => {
    r.part("box", [0, 3.25, 0], [2.4 * w, 2.1, 1.35], o.shirt);
    r.part("box", [0, 2.3, 0], [2.46 * w, 0.36, 1.42], dark(o.shirt, 0.45));
    o.chest?.(r);
    if (rank > 0) {
      r.part("box", [0, 3.55, -0.12], [2 * w, 1.3, 1.36], metal);
      r.part(
        "box",
        [0, 3.55, -0.84],
        [0.6, 0.6, 0.12],
        c.glow,
        [0, 0, 45],
        "Neon",
      );
    }
    if (rank === 3)
      r.part(
        "box",
        [0, 2.7, 0.95],
        [2.5 * w, 3.6, 0.16],
        c.second,
        [-8, 0, 0],
        "Fabric",
      );
  });
  r.both((s) =>
    r.limb2(s < 0 ? "ArmL" : "ArmR", [s * 1.72 * w, 4.1, 0], () => {
      const x = s * 1.74 * w;
      const thick = o.thin ? 0.5 : 0.95;
      r.part("box", [x, 3.35, 0], [thick, 1.7, thick], o.shirt);
      r.part("box", [x, 2.25, 0], [thick * 0.98, 0.7, thick * 0.98], o.skin);
      o.arm?.(r, s);
      if (rank > 0)
        r.part(
          "box",
          [x, 4.25, 0],
          [1.25, 0.55, 1.35],
          rank > 1 ? c.second : metal,
        );
      if (rank > 1)
        r.limb([x, 4.3, 0], [x + s * 0.7, 5.3, 0], 0.5, pale(c.second, 0.5));
      if (s > 0 && o.hold !== "none")
        weapon(r, [x, 2.1, -0.2], o.hold ?? "club", rank, c);
      if (s < 0 && rank === 2) {
        r.part(
          "round",
          [x - 0.62, 2.7, -0.1],
          [2.5, 0.3, 2.5],
          c.main,
          [0, 0, 90],
        );
        r.part("round", [x - 0.8, 2.7, -0.1], [1, 0.3, 1], c.glow, [0, 0, 90]);
      }
    }),
  );
  r.limb2("Head", [0, 4.35, 0], () => {
    r.part("box", [0, 5.15, -0.05], [1.7, 1.55, 1.6], o.skin);
    const eye = o.eyes ?? ink;
    r.both((s) => {
      r.part(
        "box",
        [s * 0.4, 5.25, -0.88],
        [0.36, 0.44, 0.1],
        eye,
        undefined,
        o.bright ? "Neon" : undefined,
      );
      // Angry brows, so nobody takes it for a friend.
      r.part(
        "box",
        [s * 0.42, 5.6, -0.89],
        [0.62, 0.16, 0.14],
        dark(o.skin, 0.6),
        [0, 0, s * 18],
      );
    });
    o.face?.(r);
    if (rank === 3) crown(r, 5.95, 1.75, c);
  });
}
function crown(r: Rig, y: number, wide: number, c: Tones) {
  r.part(
    "round",
    [0, y + 0.18, 0],
    [wide * 1.08, 0.46, wide * 1.08],
    "f7b928",
    undefined,
    "Metal",
  );
  for (let i = 0; i < 6; i++) {
    const a = i * 60;
    const [x, z] = [sin(a) * wide * 0.44, -cos(a) * wide * 0.44];
    r.part(
      "box",
      [x, y + 0.7, z],
      [wide * 0.2, 0.7, wide * 0.12],
      "ffd257",
      [0, -a, 0],
      "Metal",
    );
    r.ball(
      [x, y + 1.16, z],
      wide * 0.17,
      i % 2 ? "ffd257" : c.glow,
      i % 2 === 0,
    );
  }
}
function weapon(r: Rig, [x, y, z]: V, kind: string, rank: Rank, c: Tones) {
  const long = 2.6 + rank * 0.4;
  if (kind === "sword") {
    r.part("box", [x, y, z - 0.3], [0.3, 0.3, 1], "6a4630");
    r.part(
      "box",
      [x, y, z - 0.9],
      [1.2, 0.3, 0.3],
      "f0b93a",
      undefined,
      "Metal",
    );
    r.part(
      "box",
      [x, y, z - 1 - long / 2],
      [0.2, 0.6, long],
      "d5dde6",
      undefined,
      "Metal",
    );
    return;
  }
  r.part(
    "roundZ",
    [x, y, z - long / 2 + 0.4],
    [0.36, 0.36, long],
    "7a5233",
    undefined,
    "Wood",
  );
  if (kind === "axe") {
    r.part(
      "box",
      [x, y + 0.5, z - long + 0.7],
      [0.24, 1.6, 1.1],
      metal,
      undefined,
      "Metal",
    );
    r.part(
      "box",
      [x, y + 1.3, z - long + 0.7],
      [0.18, 0.3, 1.5],
      "eef3f7",
      undefined,
      "Metal",
    );
  } else {
    r.part(
      "box",
      [x, y, z - long + 0.3],
      [1, 1, 1.4],
      rank > 1 ? metal : "8d6242",
    );
    r.both((s) =>
      r.limb(
        [x + s * 0.4, y, z - long + 0.3],
        [x + s * 0.95, y, z - long + 0.3],
        0.34,
        pale(c.second, 0.6),
      ),
    );
  }
}
const teeth = (r: Rig, y: number, z: number, wide: number) => {
  r.part("box", [0, y, z], [wide, 0.3, 0.08], ink);
  r.both((s) =>
    r.part(
      "box",
      [s * wide * 0.25, y + 0.06, z - 0.03],
      [wide * 0.2, 0.18, 0.08],
      "ffffff",
    ),
  );
};

const plans = {
  slime(r: Rig, rank: Rank, c: Tones) {
    r.limb2("Body", [0, 0, 0], () => {
      r.part("box", [0, 1.45, 0], [3.9, 2.7, 3.7], c.main);
      r.part("box", [0, 0.35, 0], [4.7, 0.7, 4.5], dark(c.main, 0.16));
      r.part("box", [0, 2.95, 0], [3.1, 0.5, 2.9], pale(c.main, 0.22));
      r.part("box", [-1.1, 3.3, 0.5], [1.1, 0.4, 1.1], pale(c.main, 0.4));
      r.both((s) => {
        r.part("box", [s * 0.95, 1.9, -1.88], [0.85, 0.95, 0.12], "ffffff");
        r.part("box", [s * 0.85, 1.82, -1.95], [0.44, 0.6, 0.12], ink);
        r.part(
          "box",
          [s * 0.95, 2.55, -1.95],
          [1.1, 0.24, 0.16],
          dark(c.main, 0.55),
          [0, 0, s * 16],
        );
      });
      teeth(r, 0.95, -1.9, 1.5);
      if (rank > 0) {
        r.both((s) =>
          r.limb(
            [s * 1.3, 2.9, 0],
            [s * 2, 4.4, 0.1],
            0.7,
            pale(c.second, 0.5),
          ),
        );
        r.part("box", [0, 0.8, 0], [4.8, 0.5, 4.6], c.second);
      }
      if (rank > 1)
        for (const [x, z] of [
          [-1.9, -1.2],
          [1.95, 0.6],
          [0.4, 1.85],
          [-1, 1.8],
        ])
          r.part(
            "box",
            [x, 1.7, z],
            [0.8, 0.8, 0.8],
            c.glow,
            [20, 30, 40],
            "Neon",
          );
      if (rank === 3) crown(r, 3.2, 2.6, c);
    });
  },
  zombie(r: Rig, rank: Rank, c: Tones) {
    figure(
      r,
      rank,
      {
        skin: "7fb069",
        shirt: c.main,
        trousers: "46507a",
        eyes: "f4f0d0",
        hold: rank > 1 ? "club" : "none",
        face: () => {
          teeth(r, 4.72, -0.88, 0.95);
          r.part("box", [-0.5, 5.98, 0.1], [0.7, 0.24, 1.2], "4d3b2f");
          r.part("box", [0.35, 5.94, 0.3], [0.9, 0.16, 0.8], "4d3b2f");
        },
        chest: () => {
          r.part("box", [0.5, 2.9, -0.7], [0.7, 0.8, 0.08], "7fb069");
          r.part(
            "box",
            [-0.6, 3.8, -0.7],
            [0.5, 0.36, 0.08],
            dark(c.main, 0.4),
          );
        },
      },
      c,
    );
  },
  skeleton(r: Rig, rank: Rank, c: Tones) {
    const bone = "ece6d2";
    figure(
      r,
      rank,
      {
        skin: bone,
        shirt: bone,
        trousers: bone,
        thin: true,
        eyes: c.glow,
        bright: true,
        hold: rank ? "axe" : "sword",
        face: () => {
          r.part("box", [0, 4.58, -0.3], [1.1, 0.5, 1.1], pale(bone, 0.3));
          for (const x of [-0.35, 0, 0.35])
            r.part("box", [x, 4.7, -0.88], [0.1, 0.36, 0.08], ink);
        },
        chest: () => {
          for (const y of [2.75, 3.2, 3.65])
            r.part("box", [0, y, -0.66], [2, 0.2, 0.14], ink);
          r.part("box", [0, 3.25, -0.72], [0.3, 1.6, 0.14], pale(bone, 0.3));
        },
      },
      c,
    );
  },
  knight(r: Rig, rank: Rank, c: Tones) {
    const steel = blend("7d8796", c.main, 0.25);
    figure(
      r,
      rank,
      {
        skin: steel,
        shirt: dark(steel, 0.12),
        trousers: dark(steel, 0.3),
        eyes: c.glow,
        bright: true,
        hold: "sword",
        broad: 1.06,
        face: () => {
          r.part(
            "box",
            [0, 5.95, 0],
            [1.9, 0.3, 1.8],
            pale(steel, 0.2),
            undefined,
            "Metal",
          );
          r.part(
            "box",
            [0, 4.75, -0.86],
            [1.3, 0.7, 0.14],
            dark(steel, 0.3),
            undefined,
            "Metal",
          );
          r.part(
            "box",
            [0, 6.4, 0.2],
            [0.3, 0.9, 1.6],
            c.main,
            undefined,
            "Fabric",
          );
        },
        chest: () =>
          r.part(
            "box",
            [0, 3.1, -0.7],
            [1.1, 1.8, 0.1],
            c.main,
            undefined,
            "Fabric",
          ),
      },
      c,
    );
  },
  /** An angry grown-up: thin hair, a moustache, braces over the shirt. */
  person(r: Rig, rank: Rank, c: Tones) {
    figure(
      r,
      rank,
      {
        skin: "e8b48c",
        shirt: c.main,
        trousers: "4a4f63",
        hold: "none",
        broad: 1.1,
        face: () => {
          r.both((s) =>
            r.part("box", [s * 0.88, 5.35, 0.2], [0.3, 0.7, 1.2], "c9c4bb"),
          );
          r.part("box", [0, 4.95, -0.98], [0.42, 0.34, 0.3], "d99c74");
          r.part("box", [0, 4.72, -0.92], [1.1, 0.28, 0.2], "c9c4bb");
          r.part("box", [0, 4.45, -0.86], [0.6, 0.14, 0.1], "7a2f2a");
        },
        chest: () =>
          r.both((s) =>
            r.part("box", [s * 0.62, 3.3, -0.7], [0.26, 2.1, 0.1], c.second),
          ),
        arm: (_, s) =>
          s > 0
            ? r.part("box", [1.9, 1.85, -0.2], [1, 0.6, 1.1], "e8b48c")
            : undefined,
      },
      c,
    );
  },
  /** The same temper with a bun, glasses and an apron. */
  lady(r: Rig, rank: Rank, c: Tones) {
    figure(
      r,
      rank,
      {
        skin: "e8b48c",
        shirt: c.main,
        trousers: dark(c.main, 0.25),
        hold: "none",
        face: () => {
          r.part("box", [0, 5.95, 0.15], [1.9, 0.5, 1.7], "d8d4cc");
          r.part("box", [0, 5.2, 0.75], [1.9, 1.4, 0.4], "d8d4cc");
          r.part("ball", [0, 6.55, 0.3], [1.1, 1.1, 1.1], "d8d4cc");
          r.both((s) =>
            r.part(
              "roundZ",
              [s * 0.42, 5.2, -0.93],
              [0.72, 0.72, 0.08],
              c.second,
            ),
          );
          r.part("box", [0, 4.6, -0.86], [0.6, 0.14, 0.1], "8e2f3a");
        },
        chest: () => {
          r.part("box", [0, 2.95, -0.72], [1.5, 1.9, 0.12], "f4efe4");
          r.part("box", [0, 1.75, 0], [2.5, 1.1, 1.6], c.main);
        },
      },
      c,
    );
  },
  clown(r: Rig, rank: Rank, c: Tones) {
    figure(
      r,
      rank,
      {
        skin: "f6f1ea",
        shirt: c.main,
        trousers: c.second,
        hold: "none",
        broad: 1.1,
        face: () => {
          r.both((s) =>
            r.part("ball", [s * 1.05, 5.55, 0.1], [1.1, 1.3, 1.2], c.second),
          );
          r.part("ball", [0, 5, -1.02], [0.6, 0.6, 0.6], "e8362e");
          r.part("box", [0, 4.55, -0.88], [1.2, 0.3, 0.12], "e8362e");
          teeth(r, 4.55, -0.96, 0.8);
        },
        chest: () => {
          r.part("round", [0, 4.35, 0], [2.6, 0.3, 2.2], "ffffff");
          for (const y of [2.8, 3.6])
            r.part("ball", [0, y, -0.78], [0.5, 0.5, 0.5], "ffd23f");
        },
      },
      c,
    );
  },
  pirate(r: Rig, rank: Rank, c: Tones) {
    figure(
      r,
      rank,
      {
        skin: "b9c7a0",
        shirt: "f1ead8",
        trousers: dark(c.main, 0.45),
        hold: "sword",
        eyes: "ffdf6b",
        bright: true,
        face: () => {
          r.part("box", [0, 6.05, 0], [2.7, 0.3, 1.9], ink);
          r.part("box", [0, 6.4, 0.1], [1.8, 0.7, 1.2], ink);
          r.part("box", [0, 6.4, -0.54], [0.5, 0.5, 0.1], "f4f0e2", [0, 0, 45]);
          teeth(r, 4.7, -0.88, 0.9);
        },
        chest: () => {
          for (const y of [2.8, 3.5])
            r.part("box", [0, y, 0], [2.44, 0.3, 1.4], c.main);
          r.part(
            "box",
            [0, 3.3, -0.72],
            [0.4, 2.2, 0.08],
            "7a4e2d",
            [0, 0, 32],
          );
        },
      },
      c,
    );
  },
  goblin(r: Rig, rank: Rank, c: Tones) {
    figure(
      r,
      rank,
      {
        skin: "79b54a",
        shirt: "8a5f3c",
        trousers: "5d452f",
        eyes: "ffe15a",
        bright: true,
        broad: 0.92,
        face: () => {
          r.both((s) =>
            r.limb(
              [s * 0.8, 5.3, 0],
              [s * 1.9, 5.8, 0.2],
              [0.7, 0.35],
              "79b54a",
            ),
          );
          r.part("box", [0, 5, -1.05], [0.4, 0.4, 0.5], dark("79b54a", 0.12));
          teeth(r, 4.66, -0.88, 1);
        },
        chest: () =>
          r.part("box", [0, 3.4, -0.72], [0.4, 2.2, 0.08], c.main, [0, 0, -35]),
      },
      c,
    );
  },
  mummy(r: Rig, rank: Rank, c: Tones) {
    const wrap = "e2d6b4";
    figure(
      r,
      rank,
      {
        skin: wrap,
        shirt: wrap,
        trousers: dark(wrap, 0.12),
        eyes: c.glow,
        bright: true,
        hold: "none",
        face: () => {
          for (const [y, t] of [
            [4.75, 6],
            [5.7, -7],
          ])
            r.part("box", [0, y, -0.05], [1.78, 0.2, 1.68], dark(wrap, 0.22), [
              0,
              0,
              t,
            ]);
          r.part(
            "box",
            [0.9, 4.4, 0.6],
            [0.3, 1.6, 0.1],
            pale(wrap, 0.3),
            [16, 0, 14],
          );
        },
        chest: () => {
          for (const [y, t] of [
            [2.8, 8],
            [3.4, -6],
            [3.95, 7],
          ])
            r.part("box", [0, y, 0], [2.5, 0.22, 1.44], dark(wrap, 0.22), [
              0,
              0,
              t,
            ]);
        },
        arm: (_, s) =>
          r.part(
            "box",
            [s * 1.74, 2.9, 0],
            [1.03, 0.22, 1.03],
            dark(wrap, 0.22),
            [0, 0, 12],
          ),
      },
      c,
    );
  },
  cookie(r: Rig, rank: Rank, c: Tones) {
    const dough = "b5753e",
      icing = "fff4ec";
    figure(
      r,
      rank,
      {
        skin: dough,
        shirt: dough,
        trousers: dough,
        hold: rank ? "club" : "none",
        broad: 1.08,
        face: () => {
          r.part("box", [0, 5.98, -0.05], [1.74, 0.22, 1.64], icing);
          r.part("box", [0, 4.72, -0.88], [1, 0.22, 0.1], icing);
          r.both((s) =>
            r.part("box", [s * 0.55, 4.9, -0.88], [0.2, 0.36, 0.1], icing),
          );
        },
        chest: () => {
          for (const [y, tone] of [
            [2.75, c.main],
            [3.35, c.second],
            [3.95, c.glow],
          ] as const)
            r.ball([0, y, -0.72], 0.5, tone);
          r.part("box", [0, 4.28, 0], [2.46, 0.2, 1.42], icing);
        },
        arm: (_, s) =>
          r.part("box", [s * 1.74, 2.7, 0], [1.02, 0.22, 1.02], icing),
      },
      c,
    );
  },
  robot(r: Rig, rank: Rank, c: Tones) {
    const hull = blend("c3ccd8", c.main, 0.3);
    figure(
      r,
      rank,
      {
        skin: hull,
        shirt: c.main,
        trousers: "4b5364",
        eyes: c.glow,
        bright: true,
        hold: "none",
        broad: 1.12,
        face: () => {
          r.part("box", [0, 5.25, -0.84], [1.44, 0.66, 0.08], ink);
          r.part("round", [0, 6.3, 0], [0.22, 0.9, 0.22], "4b5364");
          r.ball([0, 6.85, 0], 0.5, c.glow, true);
          r.both((s) =>
            r.part("roundX", [s * 0.95, 5.15, 0], [0.3, 0.9, 0.9], "4b5364"),
          );
          for (const x of [-0.4, 0, 0.4])
            r.part("box", [x, 4.62, -0.86], [0.22, 0.24, 0.08], "4b5364");
        },
        chest: () => {
          r.part("box", [0, 3.3, -0.7], [1.5, 1.1, 0.12], hull);
          r.ball([0, 3.35, -0.78], 0.62, c.glow, true);
        },
        arm: (_, s) => {
          r.part("box", [s * 1.95, 1.9, -0.2], [1.3, 1, 1.5], "4b5364");
          r.both((k) =>
            r.part(
              "box",
              [s * 1.95 + k * 0.42, 1.8, -1.2],
              [0.3, 0.6, 0.8],
              hull,
            ),
          );
        },
      },
      c,
    );
  },
  alien(r: Rig, rank: Rank, c: Tones) {
    const skin = blend("8be07a", c.main, 0.35);
    figure(
      r,
      rank,
      {
        skin,
        shirt: "eef2f8",
        trousers: "c9d2de",
        hold: "none",
        broad: 0.95,
        eyes: skin,
        face: () => {
          r.part("box", [0, 6.1, 0.1], [2.1, 0.7, 1.9], pale(skin, 0.12));
          r.both((s) => {
            r.part("box", [s * 0.46, 5.3, -0.92], [0.66, 0.8, 0.12], ink, [
              0,
              0,
              s * 14,
            ]);
            r.part("box", [s * 0.56, 5.46, -0.99], [0.2, 0.24, 0.08], "ffffff");
            r.limb([s * 0.5, 6.3, 0], [s * 1, 7.5, 0], 0.22, skin);
            r.ball([s * 1, 7.6, 0], 0.5, c.glow, true);
          });
        },
        chest: () => r.part("box", [0, 3.3, -0.72], [1.2, 0.9, 0.1], c.main),
      },
      c,
    );
  },
  /** Broad and shaggy, long arms, small face deep in the fur. */
  yeti(r: Rig, rank: Rank, c: Tones) {
    const fur = "eef4fb";
    const shade = "cfdeee";
    const hide = blend("6fa3d8", c.main, 0.2);
    // Locks that hang over the edge below break up every block.
    const fringe = (
      x: number,
      y: number,
      z: number,
      wide: number,
      n: number,
    ) => {
      for (let i = 0; i < n; i++)
        r.part(
          "box",
          [x + (i - (n - 1) / 2) * (wide / n), y - (i % 2) * 0.16, z],
          [(wide / n) * 0.86, 0.9, 0.3],
          i % 2 ? shade : fur,
          [8, 0, (i - (n - 1) / 2) * 5],
          "Fabric",
        );
    };
    r.both((s) =>
      r.limb2(s < 0 ? "LegL" : "LegR", [s * 0.95, 2.1, 0], () => {
        r.part(
          "box",
          [s * 0.95, 1.25, 0],
          [1.5, 1.9, 1.6],
          shade,
          undefined,
          "Fabric",
        );
        r.part("box", [s * 0.95, 0.3, -0.35], [1.6, 0.6, 2.2], hide);
      }),
    );
    r.limb2("Body", [0, 2.1, 0], () => {
      r.part("box", [0, 3.7, 0.1], [4, 3.2, 2.5], fur, [5, 0, 0], "Fabric");
      r.part(
        "box",
        [0, 3.2, -1.16],
        [1.9, 1.9, 0.3],
        shade,
        [5, 0, 0],
        "Fabric",
      );
      fringe(0, 2.1, -1.1, 3.8, 5);
      fringe(0, 2.1, 1.25, 3.8, 5);
      if (rank > 0) {
        r.part("box", [0, 4, -1.32], [2.6, 1.7, 0.3], metal, [5, 0, 0]);
        r.part(
          "box",
          [0, 4, -1.52],
          [0.8, 0.8, 0.14],
          c.glow,
          [0, 0, 45],
          "Neon",
        );
      }
    });
    r.both((s) =>
      r.limb2(s < 0 ? "ArmL" : "ArmR", [s * 2.4, 4.8, 0], () => {
        r.part(
          "box",
          [s * 2.55, 3.6, 0],
          [1.4, 3, 1.6],
          fur,
          [0, 0, s * 6],
          "Fabric",
        );
        fringe(s * 2.6, 2.1, -0.75, 1.4, 2);
        r.part("box", [s * 2.7, 1.5, -0.1], [1.35, 1.2, 1.5], hide);
        r.part("box", [s * 2.7, 1, -0.95], [1.1, 0.3, 0.4], ink);
        if (rank > 0)
          r.part(
            "box",
            [s * 2.5, 5.05, 0],
            [1.8, 0.6, 1.9],
            rank > 1 ? c.second : metal,
          );
      }),
    );
    r.limb2("Head", [0, 5.2, -0.3], () => {
      r.part("box", [0, 6.1, -0.4], [2.5, 2.1, 2], fur, undefined, "Fabric");
      r.part("box", [0, 5.95, -1.42], [1.8, 1.35, 0.2], hide);
      r.both((s) => {
        r.part(
          "box",
          [s * 0.45, 6.2, -1.55],
          [0.42, 0.42, 0.1],
          c.glow,
          undefined,
          "Neon",
        );
        r.part("box", [s * 0.5, 6.58, -1.6], [0.9, 0.3, 0.3], fur, [
          0,
          0,
          s * 18,
        ]);
        r.limb([s * 1.15, 6.7, -0.3], [s * 1.95, 7.7, -0.3], 0.5, "e6d9bd");
        r.part("box", [s * 0.4, 5.3, -1.6], [0.24, 0.5, 0.16], "ffffff");
      });
      r.part("box", [0, 5.55, -1.55], [1.2, 0.22, 0.1], ink);
      fringe(0, 7.1, -1.2, 2.3, 3);
      if (rank === 3) crown(r, 7.35, 2.1, c);
    });
  },
  golem(r: Rig, rank: Rank, c: Tones) {
    const rock = blend("8a8f98", c.main, 0.42);
    const crack = (x: number, y: number, z: number, h: number, t: number) =>
      r.part("box", [x, y, z], [0.24, h, 0.14], c.glow, [0, 0, t], "Neon");
    r.both((s) =>
      r.limb2(s < 0 ? "LegL" : "LegR", [s * 1.1, 2, 0], () => {
        r.part(
          "box",
          [s * 1.1, 1, 0],
          [1.6, 2, 1.7],
          dark(rock, 0.2),
          [0, s * 6, 0],
          "Slate",
        );
      }),
    );
    r.limb2("Body", [0, 2, 0], () => {
      r.part(
        "box",
        [0, 2.6, 0],
        [3, 1.4, 2.1],
        dark(rock, 0.1),
        [0, 5, 0],
        "Slate",
      );
      r.part("box", [0, 4.2, 0.1], [4.6, 2.4, 2.9], rock, [4, 0, 0], "Slate");
      r.part(
        "box",
        [0.9, 5.5, 0.5],
        [2, 0.7, 1.9],
        pale(rock, 0.15),
        [0, 20, 6],
        "Slate",
      );
      crack(-0.7, 4.3, -1.42, 1.6, 28);
      crack(0.6, 4.1, -1.42, 1.3, -34);
      crack(0, 3.5, -1.36, 0.9, 80);
      if (rank > 0)
        for (const [x, z, h] of [
          [-1.3, 1, 2],
          [0.2, 1.3, 2.8],
          [1.5, 1, 1.8],
        ])
          r.part(
            "box",
            [x, 5.6 + h / 3, z],
            [0.8, h, 0.8],
            c.glow,
            [18, 30, x * -8],
            "Neon",
          );
    });
    r.both((s) =>
      r.limb2(s < 0 ? "ArmL" : "ArmR", [s * 2.7, 5, 0], () => {
        r.part(
          "box",
          [s * 2.9, 4.5, 0],
          [1.7, 1.9, 1.9],
          pale(rock, 0.1),
          [0, 0, s * 8],
          "Slate",
        );
        r.part(
          "box",
          [s * 3.1, 2.8, -0.1],
          [1.4, 1.9, 1.5],
          rock,
          undefined,
          "Slate",
        );
        r.part(
          "box",
          [s * 3.1, 1.4, -0.3],
          [2, 1.5, 2.1],
          dark(rock, 0.18),
          undefined,
          "Slate",
        );
        if (rank > 1)
          r.part(
            "box",
            [s * 3.1, 1.4, -1.4],
            [1.2, 0.5, 0.2],
            c.glow,
            undefined,
            "Neon",
          );
      }),
    );
    r.limb2("Head", [0, 5.2, -0.6], () => {
      r.part(
        "box",
        [0, 5.6, -1],
        [1.8, 1.4, 1.5],
        pale(rock, 0.08),
        undefined,
        "Slate",
      );
      r.both((s) => {
        r.part(
          "box",
          [s * 0.42, 5.65, -1.78],
          [0.46, 0.34, 0.1],
          c.glow,
          [0, 0, s * 12],
          "Neon",
        );
        r.part(
          "box",
          [s * 0.44, 6, -1.78],
          [0.8, 0.26, 0.2],
          dark(rock, 0.4),
          [0, 0, s * 16],
          "Slate",
        );
      });
      if (rank === 3) crown(r, 6.3, 1.9, c);
    });
  },
  spider(r: Rig, rank: Rank, c: Tones) {
    const hide = dark(c.main, 0.35);
    for (const name of ["LegL", "LegR"] as const) {
      const s = name === "LegL" ? -1 : 1;
      r.limb2(name, [s * 1.1, 2, 0], () => {
        for (const z of [-1.4, -0.4, 0.6, 1.6]) {
          r.limb([s * 1, 2, z * 0.6], [s * 2.7, 3.5, z * 1.2], 0.5, hide);
          r.limb(
            [s * 2.7, 3.5, z * 1.2],
            [s * 3.9, 0.2, z * 1.7],
            0.42,
            dark(hide, 0.25),
          );
        }
      });
    }
    r.limb2("Body", [0, 2, 0], () => {
      r.part("box", [0, 2.1, -0.2], [2.4, 1.6, 2.2], hide);
      r.part("box", [0, 2.7, 2.2], [3.2, 2.6, 3], c.main);
      r.part("box", [0, 4.05, 2.2], [1.2, 0.2, 2.2], c.second);
      for (const z of [1.5, 2.8])
        r.part("box", [0, 4.1, z], [2.4, 0.2, 0.5], c.second);
      if (rank > 0)
        for (const z of [1.2, 2.3, 3.3])
          r.limb([0, 4, z], [0, 5.5, z + 0.3], 0.55, pale(c.second, 0.5));
    });
    r.limb2("Head", [0, 2.1, -1.2], () => {
      r.part("box", [0, 2.1, -1.8], [1.9, 1.4, 1.2], dark(hide, 0.1));
      r.both((s) => {
        r.part(
          "box",
          [s * 0.42, 2.45, -2.42],
          [0.44, 0.44, 0.1],
          c.glow,
          undefined,
          "Neon",
        );
        r.part(
          "box",
          [s * 0.82, 2.2, -2.42],
          [0.26, 0.26, 0.1],
          c.glow,
          undefined,
          "Neon",
        );
        r.limb([s * 0.4, 1.6, -2.4], [s * 0.3, 0.8, -2.7], 0.36, "f4efe0");
      });
      if (rank === 3) crown(r, 2.8, 1.8, c);
    });
  },
  ghost(r: Rig, rank: Rank, c: Tones) {
    const veil = blend("e8f2ff", c.main, 0.28);
    r.limb2("Body", [0, 1, 0], () => {
      r.part("box", [0, 3.9, 0], [2.7, 2.6, 2.3], veil);
      r.part("box", [0, 5.35, 0], [2.1, 0.5, 1.8], pale(veil, 0.4));
      r.part("box", [0, 2.3, 0.1], [2.5, 0.9, 2.1], blend(veil, c.main, 0.2));
      for (const [x, z, h] of [
        [-0.8, -0.5, 1.1],
        [0.1, 0.5, 1.5],
        [0.9, -0.3, 0.9],
      ])
        r.part(
          "box",
          [x, 1.9 - h / 2, z],
          [0.8, h, 0.9],
          blend(veil, c.main, 0.35),
        );
      r.both((s) => {
        r.part("box", [s * 0.6, 4.3, -1.17], [0.62, 0.86, 0.1], ink, [
          0,
          0,
          s * 8,
        ]);
        r.part(
          "box",
          [s * 0.6, 4.3, -1.22],
          [0.24, 0.34, 0.08],
          c.glow,
          undefined,
          "Neon",
        );
      });
      r.part("box", [0, 3.3, -1.17], [0.8, 0.6, 0.1], ink);
      if (rank > 0)
        r.part(
          "round",
          [0, 2.8, 0],
          [3.4, 0.3, 3.2],
          "6d7684",
          undefined,
          "Metal",
        );
      if (rank === 3) crown(r, 5.6, 2, c);
    });
    r.both((s) =>
      r.limb2(s < 0 ? "ArmL" : "ArmR", [s * 1.4, 4, 0], () => {
        r.limb([s * 1.4, 4, -0.2], [s * 2.4, 3.1, -1.2], 0.8, veil);
        if (rank > 0)
          r.part(
            "box",
            [s * 2.4, 3, -1.3],
            [1, 0.4, 1],
            "6d7684",
            undefined,
            "Metal",
          );
        if (rank > 1)
          r.limb([s * 2.5, 3, -1.6], [s * 2.6, 2.2, -2.4], 0.4, c.glow);
      }),
    );
  },
  mushroom(r: Rig, rank: Rank, c: Tones) {
    const stem = "f0e2c4";
    r.both((s) =>
      r.limb2(s < 0 ? "LegL" : "LegR", [s * 0.7, 1, 0], () =>
        r.part("box", [s * 0.75, 0.45, -0.1], [1.1, 0.9, 1.5], dark(stem, 0.3)),
      ),
    );
    r.limb2("Body", [0, 1, 0], () => {
      r.part("box", [0, 2, 0], [2.4, 2.4, 2.2], stem);
      r.both((s) => {
        r.part("box", [s * 0.55, 2.3, -1.13], [0.44, 0.6, 0.1], ink);
        r.part(
          "box",
          [s * 0.58, 2.78, -1.15],
          [0.74, 0.18, 0.14],
          dark(stem, 0.55),
          [0, 0, s * 18],
        );
      });
      teeth(r, 1.55, -1.13, 1);
    });
    r.both((s) =>
      r.limb2(s < 0 ? "ArmL" : "ArmR", [s * 1.3, 2.4, 0], () =>
        r.part("box", [s * 1.6, 1.9, -0.1], [0.7, 1.2, 0.8], dark(stem, 0.12)),
      ),
    );
    r.limb2("Head", [0, 3.2, 0], () => {
      r.part("box", [0, 3.7, 0], [5, 1.1, 4.7], c.main);
      r.part("box", [0, 4.55, 0], [3.9, 0.8, 3.6], pale(c.main, 0.08));
      r.part("box", [0, 5.1, 0], [2.4, 0.5, 2.2], pale(c.main, 0.16));
      for (const [x, y, z] of [
        [-1.6, 3.9, -2.35],
        [1.2, 3.6, -2.35],
        [2.5, 3.8, 0.6],
        [-2.5, 3.6, 0.9],
      ])
        r.part(
          "box",
          [x, y, z],
          [Math.abs(z) > 2 ? 0.9 : 0.12, 0.7, Math.abs(z) > 2 ? 0.12 : 0.9],
          "fff6e6",
        );
      r.part("box", [0.6, 5.4, 0.3], [0.9, 0.12, 0.9], "fff6e6");
      if (rank > 0)
        for (const [x, z] of [
          [-1.7, -1],
          [1.7, -1],
          [0, 1.6],
        ])
          r.limb([x, 4.7, z], [x * 1.3, 6, z * 1.3], 0.6, c.glow);
      if (rank === 3) crown(r, 5.4, 2.2, c);
    });
  },
  imp(r: Rig, rank: Rank, c: Tones) {
    const hide = blend("c93a2f", c.main, 0.25);
    figure(
      r,
      rank,
      {
        skin: hide,
        shirt: dark(hide, 0.12),
        trousers: dark(hide, 0.4),
        eyes: "ffd84a",
        bright: true,
        broad: 0.92,
        hold: rank ? "axe" : "none",
        face: () => {
          r.both((s) => {
            r.limb([s * 0.6, 5.8, 0], [s * 1.1, 6.9, 0.1], 0.5, "f4e4c4");
            r.limb([s * 1.1, 6.9, 0.1], [s * 0.8, 7.6, -0.1], 0.32, "f4e4c4");
          });
          teeth(r, 4.68, -0.88, 1);
        },
      },
      c,
    );
    r.both((s) =>
      r.limb2(s < 0 ? "WingL" : "WingR", [s * 0.5, 3.9, 0.8], () => {
        r.part("box", [s * 2, 4.7, 1], [3, 0.3, 0.3], dark(hide, 0.45), [
          0,
          0,
          s * 26,
        ]);
        r.part("box", [s * 1.6, 4, 1], [2, 1.5, 0.12], c.main, [0, 0, s * 22]);
        r.part("box", [s * 2.7, 4.4, 1], [1.2, 1.1, 0.12], c.main, [
          0,
          0,
          s * 34,
        ]);
      }),
    );
  },
  dragon(r: Rig, rank: Rank, c: Tones) {
    const scale = c.main,
      belly = pale(c.second, 0.55);
    r.both((s) =>
      r.limb2(s < 0 ? "LegL" : "LegR", [s * 1.4, 2, 0.4], () => {
        r.part("box", [s * 1.5, 1.4, 0.9], [1.4, 2.2, 1.9], dark(scale, 0.12));
        r.part("box", [s * 1.5, 0.35, 0.4], [1.5, 0.7, 2.4], dark(scale, 0.3));
        for (const x of [-0.45, 0, 0.45])
          r.part("box", [s * 1.5 + x, 0.25, -0.95], [0.3, 0.44, 0.5], "f4efe0");
      }),
    );
    r.limb2("Body", [0, 2, 0.4], () => {
      r.part("box", [0, 3.2, 0.7], [3, 2.8, 3.8], scale);
      r.part("box", [0, 2.9, -0.4], [2.3, 2.5, 2.4], belly);
      r.part("box", [0, 4.5, -1], [1.7, 2, 1.6], scale, [-22, 0, 0]);
      for (const z of [-0.6, 0.6, 1.8])
        r.part("box", [0, 4.8, z], [0.4, 1, 1], c.glow, [45, 0, 0]);
    });
    r.both((s) =>
      r.limb2(s < 0 ? "ArmL" : "ArmR", [s * 1.4, 3.4, -0.9], () => {
        r.part("box", [s * 1.55, 2.6, -1.3], [0.8, 1.7, 0.9], dark(scale, 0.1));
        r.part("box", [s * 1.55, 1.7, -1.7], [0.9, 0.5, 1], "f4efe0");
      }),
    );
    r.limb2("Head", [0, 5.2, -1.4], () => {
      r.part("box", [0, 5.9, -1.9], [2.1, 1.7, 2], scale);
      r.part("box", [0, 5.6, -3.3], [1.6, 0.9, 1.4], pale(scale, 0.12));
      r.part("box", [0, 5, -3], [1.4, 0.36, 1.8], belly);
      r.both((s) => {
        r.part(
          "box",
          [s * 1.06, 6.2, -2.3],
          [0.12, 0.5, 0.6],
          "ffd84a",
          [s * 12, 0, 0],
          "Neon",
        );
        r.part("box", [s * 0.4, 6.1, -3.9], [0.3, 0.24, 0.3], ink);
        r.part("box", [s * 0.6, 5.2, -3.85], [0.24, 0.5, 0.24], "ffffff");
        r.limb([s * 0.7, 6.6, -1.4], [s * 1.2, 8, -0.3], 0.55, "f4efe0");
      });
      if (rank === 3) crown(r, 6.7, 1.6, c);
    });
    r.both((s) =>
      r.limb2(s < 0 ? "WingL" : "WingR", [s * 1.2, 4.5, 0.6], () => {
        r.part(
          "box",
          [s * 3.2, 5.8, 0.6],
          [4.4, 0.45, 0.45],
          dark(scale, 0.25),
          [0, 0, s * 26],
        );
        r.part("box", [s * 2.4, 4.7, 0.7], [2.2, 2, 0.14], c.second, [
          0,
          0,
          s * 20,
        ]);
        r.part("box", [s * 4.2, 5.6, 0.7], [2, 1.7, 0.14], c.second, [
          0,
          0,
          s * 30,
        ]);
      }),
    );
    r.limb2("Tail", [0, 2.6, 2.4], () => {
      r.part("box", [0, 2.4, 3.4], [1.8, 1.6, 2.2], scale);
      r.part("box", [0, 1.8, 5.1], [1.1, 1, 2], dark(scale, 0.1));
      r.part("box", [0, 1.7, 6.5], [1.7, 0.4, 1.4], c.glow, [0, 45, 0]);
    });
  },
  snowman(r: Rig, rank: Rank, c: Tones) {
    const snow = "f4f9ff";
    r.limb2("Body", [0, 0, 0], () => {
      r.ball([0, 1.5, 0], 3.6, snow);
      r.ball([0, 3.7, 0], 2.7, pale(snow, 0.2));
      for (const y of [3.3, 3.9]) r.ball([0, y, -1.32], 0.4, ink);
      r.part(
        "round",
        [0, 4.75, 0],
        [2.4, 0.5, 2.4],
        c.main,
        undefined,
        "Fabric",
      );
      r.part(
        "box",
        [0.9, 4, -1.1],
        [0.6, 1.6, 0.24],
        c.main,
        [14, 0, -8],
        "Fabric",
      );
      if (rank > 0)
        for (const a of [60, 120, 180, 240, 300])
          r.limb(
            [sin(a) * 1.5, 1.8, -cos(a) * 1.5],
            [sin(a) * 2.8, 2.6, -cos(a) * 2.8],
            0.6,
            "9fe4ff",
          );
    });
    r.both((s) =>
      r.limb2(s < 0 ? "ArmL" : "ArmR", [s * 1.2, 4, 0], () => {
        r.limb([s * 1.2, 4, 0], [s * 2.8, 3.2, -0.8], 0.36, "6a4630");
        r.ball([s * 2.9, 3, -1], rank > 1 ? 1.6 : 1, "bfe6ff");
      }),
    );
    r.limb2("Head", [0, 4.9, 0], () => {
      r.ball([0, 5.8, 0], 2.2, snow);
      r.limb([0, 5.8, -0.9], [0, 5.7, -2.2], 0.44, "ff8a2b");
      r.both((s) => {
        r.ball([s * 0.42, 6.15, -0.96], 0.36, ink);
        r.part("box", [s * 0.48, 6.5, -0.92], [0.6, 0.14, 0.2], ink, [
          0,
          0,
          s * 20,
        ]);
      });
      if (rank === 3) crown(r, 6.7, 1.8, c);
      else {
        r.part("round", [0, 6.8, 0], [2.4, 0.24, 2.4], ink);
        r.part("round", [0, 7.4, 0], [1.6, 1.1, 1.6], ink);
      }
    });
  },
} satisfies Record<string, (r: Rig, rank: Rank, c: Tones) => void>;
export type Family = keyof typeof plans;
export const families = Object.keys(plans) as Family[];

/** Lines of a body and which of them belong to which limb. */
export function drawFoe(
  family: Family,
  rank: Rank,
  tones: Tones,
): { lines: Line[]; limbs: string } {
  const t = sculptor();
  const limbs: string[] = [];
  const rig: Rig = {
    ...t,
    limb2: (name, at, draw) => {
      const from = t.out.length + 1;
      draw();
      limbs.push(
        `${name} ${from}-${t.out.length} ${at.map((v) => Number(v.toFixed(2))).join(",")}`,
      );
    },
  };
  plans[family](rig, rank, tones);
  return { lines: t.out, limbs: limbs.join(";") };
}

// ------------------------------------------------------------------ weapons

const metals: [string, string, string][] = [
  // blade, trim, glow
  ["b98a5a", "7a5233", ""],
  ["9aa0a8", "6a4630", ""],
  ["d5dde6", "4f6fb0", ""],
  ["ffcf4a", "b0522f", ""],
  ["7fe3ff", "3f62c9", "Glass"],
  ["ff7a35", "4a2f33", "Neon"],
  ["b78bff", "2f2a58", "Neon"],
  ["fff3a6", "ff5fa8", "Neon"],
];
type Hand = "blade" | "heavy" | "ranged";
/** The grip lies at the origin, the rest points up. */
export function drawWeapon(style: Hand, step: number, future = false): Line[] {
  const t = sculptor();
  const [tone, trim, stuff] = metals[Math.min(step, metals.length - 1)];
  const mat = stuff || (step === 0 ? "Wood" : "Metal");
  const big = 1 + step * 0.06;
  t.part("round", [0, 0, 0], [0.34, 1.3, 0.34], trim, undefined, "Wood");
  if (style === "blade") {
    t.ball([0, -0.8, 0], 0.5, step > 2 ? tone : trim);
    t.part(
      "box",
      [0, 0.75, 0],
      [0.5, 0.3, 1.7 * big],
      step > 1 ? "f0b93a" : trim,
      undefined,
      step > 1 ? "Metal" : "Wood",
    );
    const long = 3.4 * big;
    t.part(
      "box",
      [0, 0.9 + long / 2, 0],
      [0.24, long, future ? 0.6 : 0.9],
      tone,
      undefined,
      mat,
    );
    t.part(
      "box",
      [0, 0.9 + long, 0],
      [0.22, 0.62, 0.62],
      tone,
      [45, 0, 0],
      mat,
    );
    if (step > 1)
      t.part(
        "box",
        [0, 0.9 + long * 0.45, 0],
        [0.32, long * 0.8, 0.22],
        pale(tone, 0.6),
        undefined,
        mat,
      );
    if (step > 3)
      for (const s of [-1, 1])
        t.part(
          "box",
          [0, 1.5 + (s > 0 ? 0.9 : 0), s * 0.55],
          [0.22, 0.7, 0.7],
          tone,
          [45, 0, 0],
          mat,
        );
    if (step > 5)
      for (const s of [-1, 1])
        t.limb([0, 0.75, s * 0.8], [0, 1.6, s * 1.3], 0.3, "f0b93a");
  } else if (style === "heavy") {
    const long = 3.2 * big;
    t.part(
      "round",
      [0, long / 2, 0],
      [0.36, long, 0.36],
      trim,
      undefined,
      "Wood",
    );
    t.part(
      "box",
      [0, long, 0],
      [1.3 * big, 1.3 * big, 2.2 * big],
      tone,
      undefined,
      mat,
    );
    for (const s of [-1, 1])
      t.part(
        "box",
        [0, long, s * 1.15 * big],
        [1.5 * big, 1.5 * big, 0.3],
        step > 1 ? "f0b93a" : dark(tone, 0.25),
        undefined,
        step > 1 ? "Metal" : mat,
      );
    if (step > 2)
      t.part(
        "box",
        [0, long + 0.8 * big, 0],
        [0.6, 0.6, 0.6],
        pale(tone, 0.4),
        [45, 0, 45],
        mat,
      );
    if (step > 4)
      for (const s of [-1, 1])
        t.limb([0, long, s * 1.3 * big], [0, long, s * 2.1 * big], 0.8, tone);
  } else if (future) {
    t.part("box", [0, 0.9, -0.1], [0.6, 1.4, 1.1], trim, undefined, "Metal");
    t.part("box", [0, 2.2, 0.1], [0.5, 1.8, 0.7], "3a4150", undefined, "Metal");
    t.part(
      "round",
      [0, 3.4 * big, 0.1],
      [0.44, 1.2, 0.44],
      tone,
      undefined,
      mat,
    );
    t.part("round", [0, 1.4, 0.5], [0.5, 1, 0.5], tone, undefined, "Neon");
    for (let i = 0; i < Math.min(4, step); i++)
      t.part(
        "round",
        [0, 2 + i * 0.45, 0.1],
        [0.9, 0.16, 0.9],
        tone,
        undefined,
        "Neon",
      );
  } else {
    // A bow is held upright in the fist, so it lies across the arm.
    const bend: [number, number][] = [
      [0.5, 0],
      [0.42, 1.1],
      [-0.1, 2.15],
      [-0.9, 2.9],
    ];
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const [y1, z1] = bend[i],
          [y2, z2] = bend[i + 1];
        const long = Math.hypot(y2 - y1, z2 - z1) * big + 0.14;
        const tilt = (Math.atan2(y2 - y1, z2 - z1) * 180) / Math.PI;
        const thick = 0.56 - i * 0.1;
        t.part(
          "box",
          [0, (y1 + y2) / 2, (s * (z1 + z2) * big) / 2],
          [thick, thick, long],
          i === 2 && step > 1 ? "f0b93a" : tone,
          [-s * tilt, 0, 0],
          mat,
        );
      }
      t.part(
        "box",
        [0, -0.9, s * 1.45 * big],
        [0.08, 0.08, 2.9 * big],
        "f4f0e2",
      );
      if (step > 3)
        t.part(
          "box",
          [0, 0.5, s * 1.1 * big],
          [0.6, 0.6, 0.6],
          pale(tone, 0.4),
          [45, 0, 45],
          "Neon",
        );
    }
    t.part("round", [0, 0.9, 0], [0.2, 3.6, 0.2], "d8b27a");
    t.part(
      "box",
      [0, 2.8, 0],
      [0.5, 0.5, 0.5],
      step > 1 ? tone : "9aa0a8",
      [45, 0, 45],
      mat,
    );
  }
  return t.out;
}

/** Where weapons are made: a roof, a fire, an anvil and what is for sale. */
export function drawSmithy(main: string, future = false): Line[] {
  const t = sculptor();
  const beam = future ? "5a6478" : "7a4e2d";
  const plank = future ? "8b95a8" : "a8713f";
  t.part("box", [0, 0.3, 0], [22, 0.6, 14], future ? "6d7688" : "8b8478");
  for (const x of [-10, 10])
    for (const z of [-6, 6]) t.part("box", [x, 5.5, z], [1.3, 10.4, 1.3], beam);
  for (const s of [-1, 1])
    t.part(
      "box",
      [0, 11.6, s * 3.9],
      [24, 0.8, 8.8],
      s < 0 ? main : blend(main, "ffffff", 0.12),
      [s * 18, 0, 0],
    );
  t.part("box", [0, 13, 0], [24.4, 0.9, 1.6], dark(main, 0.25));
  t.part("box", [0, 5.6, 6], [19, 8.4, 0.8], plank);
  for (const y of [3.4, 6.4, 9])
    t.part("box", [0, y, 5.5], [19, 0.3, 0.3], beam);
  // On the wall hangs what one can get here.
  for (const [i, step] of [2, 3, 4, 6].entries()) {
    const x = -7.2 + i * 4.8;
    const [tone, trim] = metals[step];
    t.part(
      "box",
      [x, 7.4, 5.3],
      [0.9, 4, 0.24],
      tone,
      undefined,
      step > 4 ? "Neon" : "Metal",
    );
    t.part(
      "box",
      [x, 9.5, 5.3],
      [0.62, 0.62, 0.22],
      tone,
      [0, 0, 45],
      step > 4 ? "Neon" : "Metal",
    );
    t.part("box", [x, 5.3, 5.3], [2, 0.34, 0.34], "f0b93a", undefined, "Metal");
    t.part("box", [x, 4.6, 5.3], [0.36, 1.2, 0.3], trim);
  }
  t.part("box", [-7, 2, 1], [5, 3.4, 5], "4a4452");
  t.part("box", [-7, 3.8, 0.6], [3.8, 0.5, 3.8], "ff8a2b", undefined, "Neon");
  t.part("box", [-7, 4.2, 0.6], [2, 0.7, 2], "ffd257", [0, 45, 0], "Neon");
  t.part("box", [-7, 8.6, 3.2], [3, 7, 3], "57505f");
  t.part("box", [3.4, 1.5, 0], [2, 2.2, 1.6], beam);
  t.part("box", [3.4, 3.1, 0], [4.4, 1.1, 1.8], "565d6b", undefined, "Metal");
  t.part("box", [5.9, 3.3, 0], [1.4, 0.6, 1], "565d6b", undefined, "Metal");
  t.part("box", [3.2, 3.9, 0], [3, 0.3, 0.7], "ff8a2b", [0, 20, 0], "Neon");
  t.part("round", [8, 1.8, 3], [2.8, 3, 2.8], plank);
  t.part("round", [8, 3.4, 3], [2.4, 0.2, 2.4], "5fb8e8");
  return t.out;
}

/** What shows that somebody lives here: flags of their colour and their camp. */
export function drawCamp(main: string, second: string, future = false) {
  const flag = sculptor();
  flag.part("box", [0, 0.6, 0], [2.4, 1.2, 2.4], "7d7f8a");
  flag.part("box", [0, 6.6, 0], [0.7, 12, 0.7], future ? "5a6478" : "6a4630");
  flag.part(
    "box",
    [0, 12.2, -0.3],
    [5.4, 0.6, 0.6],
    future ? "5a6478" : "6a4630",
  );
  flag.part("box", [0, 9, -0.4], [4.6, 6, 0.24], main);
  for (const x of [-1.5, 1.5])
    flag.part("box", [x, 5.6, -0.4], [1.6, 1.4, 0.24], main);
  flag.part("box", [0, 9.4, -0.6], [2.2, 2.2, 0.2], second, [0, 0, 45]);
  flag.part("box", [0, 9.4, -0.72], [1, 1, 0.2], "ffffff", [0, 0, 45]);
  flag.ball([0, 12.9, 0], 1.3, "f0b93a");
  const camp = sculptor();
  const crate = (x: number, y: number, z: number, s: number, a: number) => {
    camp.part(
      "box",
      [x, y + s / 2, z],
      [s, s, s],
      future ? "8b95a8" : "b07a44",
      [0, a, 0],
    );
    camp.part(
      "box",
      [x, y + s * 0.5, z],
      [s * 1.06, s * 0.2, s * 1.06],
      future ? "5a6478" : "7a4e2d",
      [0, a, 0],
    );
  };
  crate(-4.4, 0, 1.4, 3, 12);
  crate(-1.4, 0, 2.2, 2.6, -8);
  crate(-3.2, 3, 1.7, 2.2, 28);
  for (const s of [-1, 1])
    camp.part(
      "box",
      [4.2 + s * 1.9, 2.6, 1],
      [0.5, 6.8, 7],
      s < 0 ? main : blend(main, "ffffff", 0.14),
      [0, 0, s * 38],
    );
  camp.part(
    "box",
    [4.2, 5.3, 1],
    [0.7, 0.7, 7.6],
    future ? "5a6478" : "6a4630",
  );
  camp.part("box", [4.2, 0.2, 1], [5.4, 0.4, 6.4], dark(main, 0.45));
  for (let i = 0; i < 6; i++)
    camp.part(
      "box",
      [sin(i * 60) * 1.7 - 0.6, 0.4, -cos(i * 60) * 1.7 - 3.6],
      [1.1, 0.8, 1.1],
      "8b8f98",
      [0, i * 60, 0],
    );
  camp.part("box", [-0.6, 0.7, -3.6], [2.2, 0.5, 0.5], "6a4630", [0, 40, 0]);
  camp.part("box", [-0.6, 0.8, -3.6], [2.2, 0.5, 0.5], "6a4630", [0, -40, 0]);
  camp.part(
    "box",
    [-0.6, 1.5, -3.6],
    [1, 1.5, 1],
    "ff8a2b",
    [0, 20, 0],
    "Neon",
  );
  camp.part(
    "box",
    [-0.6, 2.3, -3.6],
    [0.6, 1, 0.6],
    "ffd257",
    [0, 50, 0],
    "Neon",
  );
  return { flag: flag.out, camp: camp.out };
}
/** Trodden ground, so a field is no empty lawn. Lies flat, stops nobody. */
export function drawWorn(ground: string, roll: () => number): Line[] {
  const t = sculptor();
  const soil = [
    blend(ground, "7a5a3a", 0.5),
    blend(ground, "7a5a3a", 0.34),
    blend(ground, "ffffff", 0.14),
  ];
  for (let i = 0; i < 9; i++) {
    const a = i * 40 + roll() * 20;
    const far = i ? 7 + roll() * 8 : 0;
    const w = 7 + Math.round(roll() * 5);
    t.part(
      "round",
      [sin(a) * far, 0.07 + i * 0.006, -cos(a) * far],
      [w * 1.3, 0.14 + i * 0.012, w],
      soil[i % 2],
      [0, Math.round(roll() * 5) * 18, 0],
      "Ground",
    );
  }
  for (let i = 0; i < 7; i++)
    t.part(
      "box",
      [roll() * 26 - 13, 0.12, roll() * 26 - 13],
      [1.4, 0.24, 1.1],
      soil[2],
      [0, roll() * 180, 0],
      "Plastic",
    );
  return t.out;
}

// -------------------------------------------------------------------- plans

/** Whom a sentence names. The first group is the plain name, then its plural. */
const named: [RegExp, Family, string, string][] = [
  [/zombies?|untote|undead/, "zombie", "Zombie", "Zombies"],
  [
    /skelet(?:t|on)\w*|knochen(?:krieger|männer)/,
    "skeleton",
    "Skeleton",
    "Skeletons",
  ],
  [/schleim\w*|slimes?|blobs?/, "slime", "Slime", "Slimes"],
  [/robot\w*|\bbots?\b|drohnen?|drones?|androids?/, "robot", "Robot", "Robots"],
  [/aliens?|außerirdisch\w*|ufo\w*/, "alien", "Alien", "Aliens"],
  [
    /golems?|steinriesen?|trolls?|ogers?|ogres?|riesen?\b|giants?/,
    "golem",
    "Golem",
    "Golems",
  ],
  [/spinnen?|spiders?|insekten|bugs\b|käfer/, "spider", "Spider", "Spiders"],
  [
    /geister\w*|gespenst\w*|ghosts?|spirits?|phantom\w*/,
    "ghost",
    "Ghost",
    "Ghosts",
  ],
  [/pilz\w*|mushrooms?/, "mushroom", "Mushroom", "Mushrooms"],
  [/dämonen?|demons?|teufel\w*|devils?|\bimps?\b/, "imp", "Imp", "Imps"],
  [/drachen?|dragons?/, "dragon", "Dragon", "Dragons"],
  [/schnee(?:mann|männer\w*)|snowm[ae]n/, "snowman", "Snowman", "Snowmen"],
  [
    /yetis?|schneemonster|snow ?(?:beast|monster)s?|big ?foots?|sasquatch/,
    "yeti",
    "Yeti",
    "Yetis",
  ],
  [/pirat\w*|pirates?/, "pirate", "Pirate", "Pirates"],
  [
    /goblins?|kobold\w*|orks?|orcs?|räuber|bandit\w*/,
    "goblin",
    "Goblin",
    "Goblins",
  ],
  [/mumien?|mumm(?:y|ies)/, "mummy", "Mummy", "Mummies"],
  [
    /dunkle ritter|dark knights?|ritter\w*|knights?|krieger|warriors?|soldaten|soldiers?/,
    "knight",
    "Dark knight",
    "Dark knights",
  ],
  [
    /lebkuchen\w*|gingerbread\w*|kekse?|cookies?/,
    "cookie",
    "Cookie",
    "Cookies",
  ],
];
/** People count only as those who chase, "a chef" alone is somebody's job. */
const people: [RegExp, Family, string, string][] = [
  [
    /grand(?:pa|father|dad)|gramps|\bopas?\b|großvater/,
    "person",
    "Grandpa",
    "Grandpas",
  ],
  [/\bdad(?:dy)?\b|father|\bpapa\b|\bvater\b/, "person", "Dad", "Dads"],
  [/neighbou?r|nachbar/, "person", "Neighbor", "Neighbors"],
  [/teacher|lehrer/, "person", "Teacher", "Teachers"],
  [/principal|schulleiter|direktor/, "person", "Principal", "Principals"],
  [/\bchef|\bcook\b|\bkoch\b/, "person", "Chef", "Chefs"],
  [/janitor|hausmeister/, "person", "Janitor", "Janitors"],
  [/butcher|metzger/, "person", "Butcher", "Butchers"],
  [
    /doctor|doktor|\barzt\b|scientist|wissenschaftler/,
    "person",
    "Doctor",
    "Doctors",
  ],
  [/killer|mörder|murderer|psychopath?/, "person", "Killer", "Killers"],
  [
    /burglar|einbrecher|\bthie(?:f|ves)\b|\bdieb/,
    "person",
    "Burglar",
    "Burglars",
  ],
  [/farmer|bauern?\b/, "person", "Farmer", "Farmers"],
  [
    /grand(?:ma|mother)|grann(?:y|ies)|\bomas?\b|großmutter/,
    "lady",
    "Grandma",
    "Grandmas",
  ],
  [/\bmom(?:my)?\b|\bmum\b|mother|\bmama\b|\bmutter\b/, "lady", "Mom", "Moms"],
  [/nurse|krankenschwester/, "lady", "Nurse", "Nurses"],
  [/nanny|babysitter/, "lady", "Nanny", "Nannies"],
  [/clowns?|jokers?|jesters?|harlekin/, "clown", "Clown", "Clowns"],
];
const hunts =
  "chas(?:e|es|ed|ing)|hunt(?:s|ed|ing)?|catch(?:es)?|escap\\w+|run(?:s|ning)? away|flee\\w*|get away|verfolg\\w*|gejagt|jag(?:t|en)|entkomm\\w*|flieh\\w*|flücht\\w*|entwisch\\w*|weglauf\\w*|\\bweg\\b";
const near = (w: RegExp) =>
  new RegExp(
    `(?:${hunts})[^.!?]{0,36}(?:${w.source})|(?:${w.source})[^.!?]{0,36}(?:${hunts})`,
    "u",
  );
const anybody =
  /monster|ungeheuer|creatures?|kreatur\w*|beasts?|bestie|biest|enem(?:y|ies)|gegner|feind\w*|hunters?|jäger|verfolger|chasers?|villains?|bösewicht\w*|some(?:one|body|thing)|jemand|etwas|\bthem\b|\bit\b|\bhim\b|\bher\b|ihm|ihnen|\bothers?\b|anderen?|players?|spieler\w*|boss|entity|wesen/;
/** Escaping from a place names nobody. */
const rooms =
  /prison|gefängnis\w*|jail|\bcell\b|zelle|school|schule|maze|labyrinth\w*|hospital|krankenhaus|asylum|island|insel|house|haus|home|building|gebäude|facility|\blab\w*|castle|burg|schloss|city|stadt|mansion|villa|hotel|backrooms?|dungeon|kerker|verlies|rooms?|raum|räume|world|welt|museum|bank|ship|schiff|station|tower|turm|basement|keller|forest|wald|cave|höhle|temple|tempel|tomb|grab|planet|space|weltraum|factory|fabrik|mall|store|shop|laden|supermarkt|zoo|park|farm|bunker|base|dimension|nightmare|alptraum|albtraum/;
/** The noun of somebody who hunts and has no body here, or nothing. */
export function strangerIn(text: string): string | undefined {
  const t = text.normalize("NFKC").toLowerCase();
  const the =
    "(?:(?:an?|the|your|my|some|this|eine?[mnrs]?|de[mnr]|d(?:er|ie|as)|deine?[mnr]?) )";
  const who = "((?:[\\p{L}-]+ ){0,2}?[\\p{L}-]+)";
  const shapes = [
    `(?:chased|hunted|followed) by ${the}?${who}(?=$|[ .,!?])`,
    `(?:run(?:s|ning)? away|flee\\w*|get away|escap\\w+) from ${the}?((?:[\\p{L}-]+ ){0,2}[\\p{L}-]+)`,
    `escape (?:from )?${the}?(?:giant|evil|angry|scary|crazy|creepy|mad|huge|hungry) ((?:[\\p{L}-]+ ){0,1}?[\\p{L}-]+)(?=$|[ .,!?])`,
    `(?:${the}|with |by )${who} (?:(?:that|who|which) )?(?:(?:is|are) )?(?:chas(?:es|ing|e)|hunts?|hunting)\\b`,
    `(?:von|vor) ${the}?${who} (?:gejagt|verfolgt|weg|flieh\\w*|flücht\\w*|davon\\w*)`,
    `(?:entkomm\\w*|entwisch\\w*|flieh\\w* vor|flücht\\w* vor) ${the}((?:[\\p{L}-]+ ){0,2}[\\p{L}-]+)`,
    `(?:dich|euch|uns|sie|spieler) ${the}?${who} (?:verfolg\\w*|jag(?:t|en))`,
    `(?:verfolgt|jagt|jagen) (?:dich|euch|uns|sie|die spieler) ${the}${who}(?=$|[ .,!?])`,
    `${the}${who} (?:dich|euch|uns|sie|alle|die spieler|spieler) (?:verfolg\\w*|jag(?:t|en))`,
  ];
  const known = [...named, ...people].map(([w]) => w);
  for (const shape of shapes)
    for (const m of t.matchAll(new RegExp(shape, "gu"))) {
      const said = m[1];
      if ([...known, guards, anybody, rooms].some((w) => w.test(said))) return;
      if (/^(?:while|and|und|when|wenn|who|that|to|dass?)$/.test(said))
        continue;
      return said.split(" ").at(-1);
    }
}
/** One figure can go by several names, the one that was said wins. */
const label = (f: Family, text = "") => {
  const rows = [...named, ...people].filter((n) => n[1] === f);
  const row = rows.find(([w]) => w.test(text)) ?? rows[0];
  return [row[2], row[3]] as const;
};
/** Who lives where when nobody is named, weak ones first. */
const locals: Record<string, Family[]> = {
  Space: ["alien", "robot", "golem"],
  Candy: ["slime", "cookie", "golem"],
  Lava: ["slime", "imp", "golem"],
  Magic: ["mushroom", "ghost", "knight"],
  City: ["slime", "robot", "golem"],
  Desert: ["mummy", "spider", "golem"],
  Farm: ["mushroom", "goblin", "golem"],
  Jungle: ["mushroom", "spider", "golem"],
  Valley: ["slime", "mushroom", "golem"],
  Gloom: ["zombie", "ghost", "skeleton"],
  Island: ["slime", "pirate", "golem"],
  Snow: ["slime", "snowman", "yeti"],
};
const usual: Family[] = ["slime", "goblin", "golem"];
const attacks: Record<Family, "leap" | "slam" | "spit" | "charge"> = {
  slime: "leap",
  zombie: "slam",
  skeleton: "spit",
  knight: "charge",
  pirate: "charge",
  goblin: "leap",
  mummy: "slam",
  cookie: "charge",
  robot: "spit",
  alien: "spit",
  golem: "slam",
  spider: "leap",
  ghost: "charge",
  mushroom: "spit",
  imp: "leap",
  dragon: "spit",
  snowman: "spit",
  person: "charge",
  lady: "charge",
  clown: "leap",
  yeti: "slam",
};
const others = ["leap", "charge", "slam", "spit"] as const;
/** Quicker or slower than a person walks, who does 16. */
const pace: Partial<Record<Family, number>> = {
  golem: 7,
  zombie: 8,
  mummy: 7.5,
  mushroom: 9,
  spider: 12.5,
  ghost: 11,
  imp: 12,
  dragon: 10,
  yeti: 8.5,
};
const homes: Record<Family, string> = {
  slime: "Slime meadow",
  zombie: "Zombie yard",
  skeleton: "Bone field",
  knight: "Knight camp",
  pirate: "Pirate landing",
  goblin: "Goblin camp",
  mummy: "Old tombs",
  cookie: "Cookie square",
  robot: "Robot depot",
  alien: "Landing site",
  golem: "Golem quarry",
  spider: "Spider nest",
  ghost: "Ghost garden",
  mushroom: "Mushroom hollow",
  imp: "Ember pit",
  dragon: "Dragon ridge",
  snowman: "Snow fort",
  person: "Back yard",
  lady: "Back garden",
  clown: "Fairground",
  yeti: "Ice cave",
};
const bossTitle: Partial<Record<Family, string>> = {
  knight: "Dark king",
  dragon: "Dragon king",
  robot: "Robot overlord",
  ghost: "Ghost king",
  pirate: "Pirate king",
};

/** Enough others for every field, whoever is taken already. */
const nativeOf = (place: string, fear: boolean): Family[] => [
  ...new Set([
    ...(fear ? locals.Gloom : (locals[place] ?? usual)),
    ...usual,
    ...(fear
      ? (["mummy", "knight"] as const)
      : (["mushroom", "spider"] as const)),
  ]),
];
const guards =
  /wächter\w*|wärter\w*|aufseher\w*|guards?\b|wardens?\b|polizist\w*|polizei|police\w*|\bcops?\b/;
/** Grown-ups come back angrier and larger, never in armour. */
export const grown = (f: Family) => people.some(([, p]) => p === f);
/** Who is named in a sentence, who lives there otherwise and what to call them. */
export function foeWords(
  text: string,
  place: string,
  more: { future: boolean; fear: boolean },
) {
  // "A giant guard" is a guard, "giants" are giants.
  const t = text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\bgiant (?=\p{L})|\briesen-?(?=\p{L})/gu, "");
  const asked = [
    ...new Set(
      [
        ...people.filter(([w]) => near(w).test(t)),
        ...named.filter(([w]) => w.test(t)),
      ].map((n) => n[1]),
    ),
  ];
  // Somebody on guard is built like a knight, or like a robot in the future.
  const guard: Family | undefined = guards.test(t)
    ? more.future
      ? "robot"
      : "knight"
    : undefined;
  return {
    asked: guard && !asked.includes(guard) ? [guard, ...asked] : asked,
    native: nativeOf(place, more.fear),
    called: (f: Family) => (f === guard ? "Guard" : label(f, t)[0]),
  };
}
export type FoePlan = ReturnType<typeof planFoes>;
export function planFoes(
  text: string,
  place: string,
  accents: string[],
  more: { future: boolean; fear: boolean },
  roll: () => number,
) {
  const { future, fear } = more;
  const said = text.normalize("NFKC").toLowerCase();
  let t = said;
  // "Zombies and a zombie boss" has zombies too, "a dragon boss" has none.
  let asBoss: Family | undefined;
  for (const [w, family] of named) {
    const boss = new RegExp(
      `boss\\w*[^.,!?]{0,24}(?:${w.source})|(?:${w.source})[^.,!?]{0,12}boss\\w*`,
      "gu",
    );
    if (!boss.test(t)) continue;
    asBoss = family;
    t = t.replace(boss, " ");
    break;
  }
  const asked = [...new Set(named.filter(([w]) => w.test(t)).map((n) => n[1]))];
  // In the dark they have to be seen.
  accents = accents.map((c) => (fear ? blend(c, "ffffff", 0.18) : c));
  const native = nativeOf(place, fear).filter(
    (f) => !asked.includes(f) && f !== asBoss,
  );
  const giant = (f: Family) => (["golem", "dragon"].includes(f) ? 1 : 0);
  // One who is named fills all fields, in three forms. Several share them.
  const cast: { family: Family; rank: Rank }[] =
    asked.length === 1
      ? [0, 1, 2].map((rank) => ({ family: asked[0], rank: rank as Rank }))
      : [...asked, ...native]
          .slice(0, 3)
          .sort((a, b) => giant(a) - giant(b))
          .map((family, i) => ({
            family,
            rank: (i === 2 && !giant(family) ? 1 : 0) as Rank,
          }));
  const form = ["", "Armored ", "Giant "];
  const look = (i: number): Tones => ({
    main: accents[i % accents.length],
    second: accents[(i + 1) % accents.length],
    glow: fear
      ? ["ff5a3c", "ffd84a"][i % 2]
      : ["ffd84a", "7dfcff", "ff6bd0", "ff5a3c"][
          (i + Math.floor(roll() * 2)) % 4
        ],
  });
  const models: Record<string, Line[]> = {};
  const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
  const kinds = cast.map(({ family, rank }, i) => {
    const model = "Foe" + (i + 1);
    const tones = look(i);
    const { lines, limbs } = drawFoe(family, rank, tones);
    models[model] = lines;
    const [one, many] = label(family, said);
    const add = asked.length === 1 ? form[i] : "";
    return {
      name: add ? add + low(one) : one,
      many: add ? add + low(many) : many,
      area: "Den" + (i + 1),
      model,
      limbs,
      color: tones.main,
      scale: [0.95, 1.05, 1.3][i],
      size: Number(
        ([1.7, 1.9, 2.3][i] * (giant(family) ? 1.25 : 1)).toFixed(1),
      ),
      count: [6, 6, 5][i],
      health: [40, 120, 330][i],
      power: [12, 17, 24][i],
      speed: Number(((pace[family] ?? 10) * [0.9, 1, 0.95][i]).toFixed(1)),
      pause: [2.8, 2.6, 2.6][i],
      // The same body in all fields still has to feel different.
      attack:
        asked.length === 1 && i
          ? others[(others.indexOf(attacks[family]) + i) % 4]
          : attacks[family],
      coins: [5, 13, 34][i],
      need: [8, 10, 12][i],
      boss: false,
    };
  });
  const leader = asBoss ?? cast.at(-1)!.family;
  const tones = look(3);
  const { lines, limbs } = drawFoe(leader, 3, tones);
  models.FoeBoss = lines;
  const boss = {
    ...kinds[2],
    name: bossTitle[leader] ?? `${label(leader, said)[0]} king`,
    many: "Bosses",
    area: "Lair",
    model: "FoeBoss",
    limbs,
    color: tones.main,
    scale: 3.1,
    size: 6,
    count: 1,
    health: 4200,
    power: 34,
    speed: 9,
    coins: 480,
    need: 1000000,
    boss: true,
  };
  const names = future
    ? ["Training", "Steel", "Chrome", "Gold", "Ion", "Plasma", "Laser", "Nova"]
    : [
        "Wooden",
        "Stone",
        "Iron",
        "Golden",
        "Crystal",
        "Ember",
        "Storm",
        "Star",
      ];
  const weapons = names.map((name, i) => ({
    name,
    power: Math.round(10 * 1.5 ** i),
    price: [0, 30, 120, 380, 800, 1900, 4600, 11000][i],
  }));
  const classes = [
    {
      name: future ? "Vanguard" : "Duelist",
      about: "Quick blows to the front",
      style: "blade" as const,
      weapon: future ? "blade" : "sword",
      model: "Blade",
      special: "Whirl",
      power: 1,
      health: 1,
      from: 1,
    },
    {
      name: future ? "Breaker" : "Smasher",
      about: "Slow and strong, hits all around",
      style: "heavy" as const,
      weapon: "hammer",
      model: "Hammer",
      special: "Quake",
      power: 1,
      health: 1.35,
      from: 2,
    },
    {
      name: future ? "Gunner" : "Archer",
      about: "Strikes from afar, less health",
      style: "ranged" as const,
      weapon: future ? "blaster" : "bow",
      model: "Bow",
      special: "Volley",
      power: 1,
      health: 0.8,
      from: 3,
    },
  ];
  for (const c of classes)
    names.forEach(
      (_, i) => (models[c.model + (i + 1)] = drawWeapon(c.style, i, future)),
    );
  models.Smithy = drawSmithy(accents[0], future);
  return {
    future,
    kinds: [...kinds, boss],
    weapons,
    classes,
    models,
    signs: [
      ...cast.map((c, i) =>
        asked.length === 1 && i
          ? ["", "Old fortress", "Deep valley"][i]
          : homes[c.family],
      ),
      "The lair",
    ],
  };
}
