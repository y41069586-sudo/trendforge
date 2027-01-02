/**
 * Hand-made recipes for scripts/sculpt.py. They show what a recipe can do and
 * are the yardstick for the ones a model writes. Front is -z, ground is y = 0.
 */
type V = [number, number, number];
type Any = Record<string, unknown>;
export type Recipe = {
  bones: Record<string, { at: V; parent?: string }>;
  pieces: Any[];
};
const ball = (at: V, size: V, color: string | string[], more: Any = {}) => ({
  form: "ball",
  at,
  size,
  color,
  ...more,
});
const tube = (path: number[][], color: string | string[], more: Any = {}) => ({
  form: "tube",
  path,
  color,
  ...more,
});

const chick: Recipe = {
  bones: {
    Body: { at: [0, 0.9, 0] },
    Head: { at: [0, 2.5, 0], parent: "Body" },
    Crest: { at: [0, 5.1, 0.1], parent: "Head" },
    WingL: { at: [1.35, 2.2, 0.1], parent: "Body" },
    LegL: { at: [0.6, 1, 0.05] },
    Tail: { at: [0, 1.5, 1.2], parent: "Body" },
  },
  pieces: [
    {
      bone: "Body",
      kind: "soft",
      tris: 900,
      shapes: [
        ball([0, 1.75, 0.1], [2.9, 2.3, 2.6], ["ffb51f", "ffd43a"]),
        ball([0, 1.6, -0.45], [2.1, 1.9, 1.9], ["fff0b8", "fff7d6"], {
          melt: 0.35,
          edge: 3,
        }),
      ],
    },
    {
      bone: "Head",
      kind: "soft",
      cells: 80,
      tris: 2200,
      shapes: [
        ball([0, 3.65, -0.05], [3.7, 3.2, 3.3], ["ffc526", "ffd93f", "ffe662"]),
        // Fluffy cheeks that stick out in tufts.
        ...[-1, 1].flatMap((s) => [
          tube(
            [
              [s * 1.2, 3.1, 0, 1.4],
              [s * 1.95, 2.85, 0.1, 0.7],
              [s * 2.3, 2.95, 0.15, 0.06],
            ],
            ["ffcb2c", "ffe97a"],
            { melt: 0.4 },
          ),
          tube(
            [
              [s * 1.2, 2.7, 0, 1.2],
              [s * 1.75, 2.35, 0.1, 0.6],
              [s * 2.05, 2.3, 0.15, 0.06],
            ],
            ["ffc526", "ffe97a"],
            { melt: 0.4 },
          ),
        ]),
      ],
      paints: [
        {
          paint: "patch",
          at: [0, 3.15, -1.4],
          size: [2.7, 1.9, 1.6],
          color: "fff3c2",
          soft: 0.5,
        },
        ...[-1, 1].map((s) => ({
          paint: "patch",
          at: [s * 1.42, 3.02, -1.1],
          size: [0.8, 0.5, 0.9],
          color: "ff8f7a",
          soft: 0.25,
        })),
      ],
    },
    {
      bone: "Head",
      kind: "eye",
      mirror: true,
      at: [0.82, 3.72, -1.46],
      size: [1.06, 1.36, 0.1],
      tilt: [3, -27, 0],
      iris: "2f7bff",
    },
    {
      bone: "Head",
      kind: "soft",
      cells: 40,
      tris: 420,
      shapes: [
        ball([0, 3.18, -1.72], [0.9, 0.5, 0.9], ["ff8a1c", "ffab35"], {
          tilt: [-8, 0, 0],
        }),
        ball([0, 2.94, -1.62], [0.6, 0.34, 0.66], "e8661a", { melt: 0.08 }),
      ],
    },
    {
      bone: "Crest",
      kind: "soft",
      cells: 50,
      tris: 700,
      shapes: [
        tube(
          [
            [0, 4.9, 0.1, 0.7],
            [0, 5.5, -0.1, 0.62],
            [0, 6.15, -0.55, 0.05],
          ],
          ["ffd22e", "ff9e1f"],
        ),
        tube(
          [
            [0, 4.9, 0.3, 0.7],
            [0.35, 5.35, 0.35, 0.5],
            [0.85, 5.75, 0.1, 0.05],
          ],
          ["ffd22e", "ff9e1f"],
          { melt: 0.25 },
        ),
        tube(
          [
            [0, 4.9, 0.4, 0.7],
            [-0.3, 5.3, 0.6, 0.5],
            [-0.7, 5.75, 0.75, 0.05],
          ],
          ["ffd22e", "ff9e1f"],
          { melt: 0.25 },
        ),
      ],
    },
    {
      bone: "WingL",
      mirror: true,
      kind: "soft",
      cells: 56,
      tris: 700,
      shapes: [
        ball([1.55, 1.95, 0.15], [0.55, 1.5, 1.3], ["ffb51f", "ffd43a"], {
          tilt: [0, 0, 22],
        }),
        ...[0, 1, 2].map((i) =>
          tube(
            [
              [1.6, 1.7, -0.2 + i * 0.38, 0.55],
              [1.95, 1.15, -0.25 + i * 0.48, 0.42],
              [2.12, 0.8 + i * 0.12, -0.2 + i * 0.58, 0.08],
            ],
            ["ffc526", "fff0a8"],
            { melt: 0.16 },
          ),
        ),
      ],
    },
    {
      bone: "Tail",
      kind: "soft",
      cells: 44,
      tris: 400,
      shapes: [-0.35, 0, 0.35].map((x) =>
        tube(
          [
            [x * 0.6, 1.7, 1, 0.6],
            [x * 1.4, 2.05, 1.6, 0.45],
            [x * 2, 2.5 - Math.abs(x), 1.95, 0.06],
          ],
          ["ffb51f", "ffe97a"],
          { melt: 0.2 },
        ),
      ),
    },
    {
      bone: "LegL",
      mirror: true,
      kind: "soft",
      cells: 56,
      tris: 620,
      shapes: [
        tube(
          [
            [0.6, 1, 0.05, 0.34],
            [0.62, 0.25, 0, 0.3],
          ],
          "ff8a1c",
        ),
        ...[-0.42, 0, 0.42].map((x) =>
          tube(
            [
              [0.62, 0.2, 0, 0.34],
              [0.62 + x * 0.7, 0.18, -0.45, 0.36],
              [0.62 + x, 0.17, -0.8, 0.34],
            ],
            ["ff8a1c", "ffa733"],
            { melt: 0.14 },
          ),
        ),
        tube(
          [
            [0.62, 0.2, 0, 0.32],
            [0.62, 0.15, 0.45, 0.24],
          ],
          "ff8a1c",
          { melt: 0.14 },
        ),
      ],
    },
  ],
};

const rad = (d: number) => (d * Math.PI) / 180;
/** A pointed feather or flame along a path, thick in the first third. */
const quill = (
  from: V,
  to: V,
  wide: number,
  color: string | string[],
  more: Any = {},
) => {
  const bow = (more.bow as V) ?? [0, 0, 0];
  const at = (t: number) =>
    from.map(
      (v, i) => v + (to[i] - v) * t + bow[i] * Math.sin(t * Math.PI),
    ) as V;
  return tube(
    [
      [...at(0), wide * 0.7],
      [...at(0.35), wide],
      [...at(0.7), wide * 0.7],
      [...at(1), 0.06],
    ],
    color,
    { melt: 0.16, ...more, bow: undefined },
  );
};

const crab: Recipe = {
  bones: {
    Body: { at: [0, 1.7, 0] },
    Shell: { at: [0, 2.4, 0.2], parent: "Body" },
    EyeL: { at: [0.75, 2.6, -0.9], parent: "Body" },
    ClawL: { at: [2.1, 2, -0.7], parent: "Body" },
    LegsL: { at: [1.5, 1.4, 0.3], parent: "Body" },
  },
  pieces: [
    {
      bone: "Body",
      kind: "soft",
      cells: 80,
      tris: 1900,
      shapes: [
        ball([0, 1.75, 0], [4.4, 2.2, 3.4], ["ff5a2b", "ff7a35", "ff8d3f"]),
        ball([0, 1.35, -0.7], [3.4, 1.3, 2.4], "ffd29a", {
          melt: 0.3,
          edge: 4,
        }),
        // A wide smile, open.
        {
          form: "leaf",
          at: [0, 1.78, -1.8],
          cut: true,
          melt: 0.06,
          thick: 1.1,
          color: "7a1630",
          outline: [
            [-0.85, 0.12],
            [0, 0],
            [0.85, 0.12],
            [0.62, -0.38],
            [0, -0.62],
            [-0.62, -0.38],
          ],
        },
      ],
      paints: [-1, 1].map((k) => ({
        paint: "patch",
        at: [k * 1.35, 1.72, -1.4],
        size: [0.75, 0.45, 0.9],
        color: "ff9d8a",
        soft: 0.22,
      })),
    },
    {
      bone: "Body",
      kind: "soft",
      cells: 24,
      tris: 160,
      shapes: [ball([0, 1.34, -1.42], [0.8, 0.34, 0.6], "ff6f91")],
    },
    // The shell is a slice of toast with butter on it.
    {
      bone: "Shell",
      kind: "soft",
      cells: 84,
      tris: 2200,
      shapes: [
        {
          form: "leaf",
          at: [0, 3.25, 0.75],
          tilt: [28, 0, 0],
          thick: 0.95,
          puff: 0.16,
          color: ["c9782e", "b9641f"],
          outline: [
            [-1.75, -1.55],
            [0, -1.68],
            [1.75, -1.55],
            [1.85, 0.2],
            [2.1, 0.95],
            [1.5, 1.6],
            [0.55, 1.62],
            [0, 1.5],
            [-0.55, 1.62],
            [-1.5, 1.6],
            [-2.1, 0.95],
            [-1.85, 0.2],
          ],
        },
        {
          form: "leaf",
          at: [0, 3.28, 0.7],
          tilt: [28, 0, 0],
          thick: 1.18,
          puff: 0.05,
          melt: 0.05,
          edge: 6,
          color: ["ffd28a", "ffdfa3"],
          outline: [
            [-1.42, -1.22],
            [0, -1.34],
            [1.42, -1.22],
            [1.52, 0.2],
            [1.72, 0.85],
            [1.3, 1.28],
            [0.5, 1.3],
            [0, 1.18],
            [-0.5, 1.3],
            [-1.3, 1.28],
            [-1.72, 0.85],
            [-1.52, 0.2],
          ],
        },
      ],
      paints: [
        {
          paint: "dots",
          at: [0, 3.2, 0.7],
          size: [2.9, 3, 2.4],
          count: 46,
          wide: 0.2,
          color: "e0a04f",
        },
      ],
    },
    {
      bone: "Shell",
      kind: "soft",
      cells: 56,
      tris: 900,
      shapes: [
        {
          form: "box",
          at: [0.15, 3.72, -0.02],
          size: [1.35, 1.15, 0.5],
          tilt: [28, 0, 9],
          round: 0.16,
          color: ["ffe34f", "fff08a"],
        },
        // It is melting.
        tube(
          [
            [0.45, 3.3, -0.12, 0.5],
            [0.5, 2.85, -0.36, 0.42],
            [0.52, 2.55, -0.5, 0.5],
          ],
          "ffe85f",
          { melt: 0.2 },
        ),
        tube(
          [
            [-0.2, 3.3, -0.12, 0.44],
            [-0.25, 3, -0.3, 0.46],
          ],
          "ffe85f",
          { melt: 0.2 },
        ),
      ],
    },
    {
      bone: "EyeL",
      mirror: true,
      kind: "soft",
      cells: 48,
      tris: 700,
      shapes: [
        ball([0.85, 3.45, -1.15], [1.25, 1.35, 1.15], "ff8d3f"),
        tube(
          [
            [0.72, 2.3, -0.85, 0.62],
            [0.8, 3, -1.05, 0.5],
          ],
          "ff7a35",
          { melt: 0.3 },
        ),
      ],
    },
    {
      bone: "EyeL",
      mirror: true,
      kind: "eye",
      at: [0.87, 3.46, -1.5],
      size: [1.02, 1.12, 0.08],
      tilt: [0, -8, 0],
      iris: "21c58a",
      gaze: [-0.16, 0],
    },
    {
      bone: "ClawL",
      mirror: true,
      kind: "soft",
      cells: 84,
      tris: 1900,
      shapes: [
        tube(
          [
            [1.7, 1.9, -0.5, 0.7],
            [2.6, 2, -0.95, 0.62],
            [3, 2.4, -1.35, 0.8],
          ],
          "ff6a30",
        ),
        ball([3.05, 3, -1.5], [1.75, 1.9, 1.35], ["ff5a2b", "ff7a35"], {
          melt: 0.35,
        }),
        tube(
          [
            [3.45, 3.3, -1.5, 1.1],
            [3.95, 4.15, -1.6, 0.85],
            [3.55, 4.95, -1.65, 0.12],
          ],
          ["ff6a30", "ffb16a"],
          { melt: 0.3 },
        ),
        tube(
          [
            [2.65, 3.3, -1.5, 0.9],
            [2.25, 4, -1.6, 0.65],
            [2.7, 4.65, -1.65, 0.1],
          ],
          ["ff6a30", "ffb16a"],
          { melt: 0.3 },
        ),
        ball([3.12, 4.35, -1.62], [0.75, 1.6, 2.4], "d63f1c", {
          cut: true,
          melt: 0.12,
        }),
      ],
      paints: [
        {
          paint: "patch",
          at: [3.05, 2.85, -2.1],
          size: [0.95, 0.95, 0.9],
          color: "ffd29a",
          soft: 0.3,
        },
      ],
    },
    {
      bone: "LegsL",
      mirror: true,
      kind: "soft",
      cells: 84,
      tris: 1300,
      shapes: [-0.55, 0.35, 1.2].map((z, i) =>
        tube(
          [
            [1.5, 1.45, z * 0.8, 0.6],
            [2.5 - i * 0.12, 1.5, z * 1.1, 0.52],
            [3.1 - i * 0.2, 0.75, z * 1.3, 0.38],
            [3.2 - i * 0.2, 0.06, z * 1.35, 0.1],
          ],
          ["ff6a30", "ff7a35", "c23a1a"],
          { melt: 0.05 },
        ),
      ),
    },
  ],
};

const wing = (
  outline: number[][],
  scale: number,
  shift: [number, number] = [0, 0],
) => outline.map(([x, y]) => [x * scale + shift[0], y * scale + shift[1]]);
const upper = [
  [0, -0.5],
  [0.2, 0.5],
  [1.2, 2],
  [2.8, 3.3],
  [4.5, 3.9],
  [4.9, 3.1],
  [4.6, 1.9],
  [4.75, 0.9],
  [3.9, 0.2],
  [2.4, -0.6],
  [1, -0.9],
];
const lower = [
  [0, 0.3],
  [1.2, 0.35],
  [2.6, 0],
  [3.3, -0.9],
  [3, -1.9],
  [2.3, -2.3],
  [2.05, -3.4],
  [1.6, -4],
  [1.4, -2.9],
  [0.9, -1.9],
  [0.2, -0.9],
];
/** Three sheets, one on the other: rim, field and heart of a wing. */
const wingOf = (
  bone: string,
  at: V,
  outline: number[][],
  tilt: V,
  eye: [number, number, number],
): Any[] => {
  const sheet = (
    k: number,
    shift: [number, number],
    thick: number,
    color: string[],
    tris: number,
    more: Any = {},
  ) => ({
    bone,
    mirror: true,
    kind: "soft",
    cells: 90,
    tris,
    fold: 0.25,
    shapes: [
      {
        form: "leaf",
        at,
        tilt,
        outline: wing(outline, k, shift),
        thick,
        bend: 0.012,
        color,
      },
    ],
    ...more,
  });
  const mid: [number, number] = [eye[0] * 0.14, eye[1] * 0.14];
  return [
    sheet(1, [0, 0], 0.22, ["2b1266", "4a1fb0", "6b35ff"], 1200),
    sheet(0.86, mid, 0.34, ["7a2bff", "b04dff", "ff6bd8"], 1100),
    sheet(0.42, [eye[0] * 0.6, eye[1] * 0.6], 0.44, ["ff5fc4", "ffb0ea"], 500),
    {
      bone,
      mirror: true,
      kind: "soft",
      material: "Neon",
      cells: 84,
      tris: 640,
      shapes: [
        {
          form: "leaf",
          at,
          tilt,
          thick: 0.54,
          bend: 0.012,
          color: ["39e6ff", "b8fbff"],
          outline: Array.from({ length: 10 }, (_, i) => [
            eye[0] + Math.cos(rad(i * 36)) * eye[2],
            eye[1] + Math.sin(rad(i * 36)) * eye[2],
          ]),
        },
        {
          form: "leaf",
          at,
          tilt,
          thick: 0.7,
          bend: 0.012,
          cut: true,
          melt: 0.02,
          color: "2b1266",
          outline: Array.from({ length: 10 }, (_, i) => [
            eye[0] + Math.cos(rad(i * 36)) * eye[2] * 0.58,
            eye[1] + Math.sin(rad(i * 36)) * eye[2] * 0.58,
          ]),
        },
      ],
    },
  ];
};
const moth: Recipe = {
  bones: {
    Body: { at: [0, 3.2, 0] },
    Head: { at: [0, 4, -0.2], parent: "Body" },
    UpL: { at: [0.7, 3.7, 0.45], parent: "Body" },
    LowL: { at: [0.7, 3.1, 0.45], parent: "Body" },
    HornL: { at: [0.6, 5.7, -0.5], parent: "Head" },
  },
  pieces: [
    {
      bone: "Body",
      kind: "soft",
      cells: 80,
      tris: 1500,
      shapes: [
        ball([0, 2.2, 0.15], [1.7, 2.9, 1.6], ["5b2be0", "7c3dff"]),
        // A thick collar of fur.
        ...Array.from({ length: 11 }, (_, i) => {
          const a = rad(i * 32.7);
          return quill(
            [Math.sin(a) * 0.4, 3.45, -Math.cos(a) * 0.4],
            [Math.sin(a) * 1.55, 2.75 + (i % 2) * 0.22, -Math.cos(a) * 1.4],
            0.85,
            ["e9dcff", "ffffff"],
            { melt: 0.2, bow: [0, 0.35, 0] },
          );
        }),
      ],
      paints: [
        {
          paint: "bands",
          from: 1.05,
          wide: 0.26,
          color: "39e6ff",
          teeth: 0,
        },
        { paint: "bands", from: 1.62, wide: 0.26, color: "39e6ff" },
      ],
    },
    {
      bone: "Head",
      kind: "soft",
      cells: 80,
      tris: 1900,
      shapes: [
        ball([0, 4.75, -0.35], [3.3, 2.75, 2.7], ["6a32f0", "8a4dff"]),
        ...[-1, 1].map((k) =>
          quill(
            [k * 1.2, 4.4, -0.2],
            [k * 2.05, 3.95, 0.05],
            0.9,
            ["8a4dff", "d9c2ff"],
            { melt: 0.3 },
          ),
        ),
      ],
      paints: [
        {
          paint: "patch",
          at: [0, 4.3, -1.6],
          size: [2.3, 1.5, 1.4],
          color: "cdb2ff",
          soft: 0.5,
        },
        ...[-1, 1].map((k) => ({
          paint: "patch",
          at: [k * 1.22, 4.2, -1.3],
          size: [0.6, 0.4, 0.8],
          color: "ff7ad9",
          soft: 0.2,
        })),
        {
          paint: "patch",
          at: [0, 4.15, -1.7],
          size: [0.42, 0.24, 0.8],
          color: "2b1266",
        },
      ],
    },
    {
      bone: "Head",
      kind: "eye",
      mirror: true,
      at: [0.8, 4.85, -1.5],
      size: [1.2, 1.45, 0.1],
      tilt: [2, -28, 0],
      iris: "ff4fd0",
      dark: "150a33",
      pupil: 0.72,
    },
    {
      bone: "HornL",
      mirror: true,
      kind: "soft",
      cells: 80,
      tris: 900,
      shapes: [
        tube(
          [
            [0.5, 5.7, -0.5, 0.24],
            [1, 6.6, -0.7, 0.2],
            [1.75, 7.2, -0.8, 0.16],
          ],
          ["4a1fb0", "8a4dff"],
        ),
        ...Array.from({ length: 6 }, (_, i) => {
          const t = i / 5;
          const x = 0.72 + t * 0.95;
          const y = 6.15 + t * 1;
          return [
            quill(
              [x, y, -0.65],
              [x + 0.55 - t * 0.2, y - 0.25, -0.65],
              0.2,
              ["8a4dff", "e9dcff"],
              { melt: 0.08 },
            ),
            quill(
              [x, y, -0.65],
              [x - 0.35 + t * 0.1, y + 0.45, -0.65],
              0.2,
              ["8a4dff", "e9dcff"],
              { melt: 0.08 },
            ),
          ];
        }).flat(),
      ],
    },
    {
      bone: "HornL",
      mirror: true,
      kind: "soft",
      material: "Neon",
      cells: 20,
      tris: 160,
      shapes: [ball([1.85, 7.28, -0.8], [0.5, 0.5, 0.5], "8ff6ff")],
    },
    ...wingOf("UpL", [0.6, 3.8, 0.55], upper, [0, 14, 0], [3.35, 2.35, 0.78]),
    ...wingOf("LowL", [0.6, 3, 0.75], lower, [0, 14, 0], [2.05, -0.85, 0.56]),
  ],
};

const whale: Recipe = {
  bones: {
    Body: { at: [0, 6, 0] },
    FinL: { at: [3, 4.7, -0.6], parent: "Body" },
    Tail: { at: [0, 6.3, 5.4], parent: "Body" },
    Fluke: { at: [0, 7.5, 8.2], parent: "Tail" },
    Prop: { at: [0, 2.35, 3.2], parent: "Body" },
    Flag: { at: [0, 9.3, 0.4], parent: "Body" },
  },
  pieces: [
    {
      bone: "Body",
      kind: "soft",
      cells: 110,
      tris: 4200,
      fold: 0.8,
      shapes: [
        ball([0, 6.1, -0.2], [7.6, 6.4, 9.6], ["2f7fe0", "3f9cff", "6fc4ff"]),
        ball([0, 6.2, 3.6], [5, 4.4, 6], ["2f7fe0", "4aa8ff"], { melt: 1.4 }),
        ball([0, 5.7, -2.6], [6.6, 4.8, 5.6], ["3089ee", "55b0ff"], {
          melt: 1,
        }),
        ball([0, 4.3, -1.4], [6, 3.4, 7.6], "fff3dc", { melt: 0.5, edge: 5 }),
        // A big open smile, the corners go up.
        tube(
          [
            [-2.75, 5.3, -3.5, 0.35],
            [-1.9, 4.45, -4.6, 1.1],
            [0, 4.05, -5.35, 1.75],
            [1.9, 4.45, -4.6, 1.1],
            [2.75, 5.3, -3.5, 0.35],
          ],
          ["a81f48", "8c1739", "a81f48"],
          { cut: true, melt: 0.14 },
        ),
      ],
      paints: [
        // Stripes of cloth like on an old airship.
        ...[-2.35, 2.35].map((x) => ({
          paint: "patch",
          form: "box",
          at: [x, 9, 1.2],
          size: [0.85, 6.2, 12],
          color: ["ffcf3a", "ffe06a"],
        })),
        {
          paint: "patch",
          form: "box",
          at: [0, 9, 1.2],
          size: [0.95, 5, 12],
          color: ["ff5a4d", "ff7a66"],
        },
        ...[-1, 1].map((k) => ({
          paint: "patch",
          at: [k * 2.95, 5.3, -3.5],
          size: [1.1, 0.8, 1.6],
          color: "ff9db5",
          soft: 0.35,
        })),
      ],
    },
    {
      bone: "Body",
      mirror: true,
      kind: "eye",
      at: [2.3, 6.6, -4.2],
      size: [1.75, 2.05, 0.16],
      tilt: [6, -38, 0],
      iris: "ffb52e",
    },
    // Leather goggles pushed up on the forehead.
    {
      bone: "Body",
      mirror: true,
      kind: "soft",
      material: "Metal",
      cells: 44,
      tris: 700,
      shapes: [
        {
          form: "ring",
          at: [1.12, 8.35, -3.45],
          size: [1.95, 0.44, 1],
          tilt: [38, -14, 0],
          color: ["d9952a", "ffd36b"],
        },
      ],
    },
    {
      bone: "Body",
      mirror: true,
      kind: "soft",
      material: "Glass",
      clear: 0.35,
      cells: 26,
      tris: 220,
      shapes: [
        ball([1.12, 8.33, -3.42], [1.5, 1.5, 0.5], "8ff0ff", {
          tilt: [38, -14, 0],
        }),
      ],
    },
    {
      bone: "Body",
      kind: "soft",
      cells: 90,
      tris: 700,
      shapes: [
        tube(
          Array.from({ length: 9 }, (_, i) => {
            const a = rad(-100 + i * 25);
            return [
              Math.sin(a) * 3.55,
              7.05 + Math.cos(a) * 1.75,
              -2.4 - Math.cos(a) * 0.55,
              0.42,
            ];
          }),
          "6b3b22",
        ),
      ],
    },
    ...[-1.05, -0.35, 0.35, 1.05].map((x) => ({
      bone: "Body",
      kind: "block",
      plain: true,
      at: [x, 4.82 + Math.abs(x) * 0.08, -4.98 + Math.abs(x) * 0.2],
      size: [0.62, 0.55, 0.3],
      round: 0.13,
      tilt: [-6, -x * 16, x * 5],
      color: "ffffff",
    })),
    {
      bone: "Body",
      kind: "soft",
      cells: 44,
      tris: 420,
      plain: true,
      shapes: [ball([0, 3.62, -4.5], [2, 0.8, 1.5], ["ff5f86", "ff8aa6"])],
    },
    {
      bone: "FinL",
      mirror: true,
      kind: "soft",
      cells: 70,
      tris: 900,
      shapes: [
        {
          form: "leaf",
          at: [2.9, 4.6, -0.6],
          tilt: [-70, 8, -22],
          thick: 0.42,
          puff: 0.35,
          bend: 0.03,
          color: ["2f7fe0", "4aa8ff"],
          outline: [
            [-0.2, 0.9],
            [1.6, 0.9],
            [3.6, 0.1],
            [4.5, -1.3],
            [3.4, -1.7],
            [1.8, -1.3],
            [0, -1],
          ],
        },
      ],
    },
    {
      bone: "Tail",
      kind: "soft",
      cells: 60,
      tris: 800,
      shapes: [
        tube(
          [
            [0, 6.3, 4.6, 3.9],
            [0, 6.6, 6.6, 2.2],
            [0, 7.5, 8.4, 1.2],
          ],
          ["3f95f5", "4aa8ff"],
        ),
      ],
    },
    {
      bone: "Fluke",
      kind: "soft",
      cells: 90,
      tris: 1100,
      shapes: [
        {
          form: "leaf",
          at: [0, 7.6, 8.3],
          tilt: [62, 0, 0],
          thick: 0.4,
          puff: 0.35,
          bend: 0.02,
          color: ["3f95f5", "8ad0ff"],
          outline: [
            [0, -0.8],
            [0.9, -0.1],
            [2.6, 0.5],
            [3.7, 1.9],
            [3.3, 2.5],
            [1.8, 2],
            [0.5, 1.5],
            [0, 1.1],
            [-0.5, 1.5],
            [-1.8, 2],
            [-3.3, 2.5],
            [-3.7, 1.9],
            [-2.6, 0.5],
            [-0.9, -0.1],
          ],
        },
      ],
    },
    // The basket below it, with windows that glow.
    {
      bone: "Body",
      kind: "block",
      at: [0, 1.65, 0.6],
      size: [2.7, 1.5, 4.4],
      round: 0.3,
      steps: 3,
      color: ["7d4524", "a8643a"],
    },
    {
      bone: "Body",
      kind: "block",
      at: [0, 2.42, 0.6],
      size: [3, 0.3, 4.75],
      round: 0.12,
      color: "ffcf3a",
    },
    {
      bone: "Body",
      kind: "block",
      at: [0, 0.92, 0.6],
      size: [2.9, 0.3, 4.6],
      round: 0.12,
      color: "5c3018",
    },
    ...[-1, 0, 1].flatMap((i) => [
      {
        bone: "Body",
        mirror: true,
        kind: "block",
        at: [1.36, 1.72, 0.6 + i * 1.3],
        size: [0.14, 0.86, 0.96],
        round: 0.05,
        color: "ffcf3a",
      },
      {
        bone: "Body",
        mirror: true,
        kind: "block",
        material: "Neon",
        at: [1.4, 1.72, 0.6 + i * 1.3],
        size: [0.14, 0.6, 0.7],
        round: 0.05,
        color: ["ffd76a", "fff2b0"],
      },
    ]),
    ...[-0.9, 1.9].map((z) => ({
      bone: "Body",
      mirror: true,
      kind: "soft",
      cells: 40,
      tris: 160,
      shapes: [
        tube(
          [
            [1.3, 2.4, z, 0.2],
            [1.8, 3.6, z, 0.2],
          ],
          "e8c48a",
        ),
      ],
    })),
    {
      bone: "Prop",
      kind: "soft",
      material: "Metal",
      cells: 80,
      tris: 700,
      shapes: [
        ball([0, 1.7, 3.35], [0.8, 0.8, 1], ["d9952a", "ffd36b"]),
        ...[0, 120, 240].map((a) =>
          ball(
            [Math.sin(rad(a)) * 0.95, 1.7 + Math.cos(rad(a)) * 0.95, 3.5],
            [0.62, 1.7, 0.18],
            ["ffd36b", "fff0b8"],
            { tilt: [0, 24, -a], melt: 0.1 },
          ),
        ),
      ],
    },
    {
      bone: "Flag",
      kind: "soft",
      cells: 70,
      tris: 500,
      shapes: [
        tube(
          [
            [0, 8.9, 0.4, 0.24],
            [0, 11.3, 0.4, 0.18],
          ],
          "8a4b2a",
        ),
        {
          form: "leaf",
          at: [0, 10.75, 1.3],
          tilt: [0, 90, 0],
          thick: 0.14,
          sharp: true,
          melt: 0.02,
          edge: 9,
          color: ["ff5a4d", "ff7a66"],
          outline: [
            [0.9, -0.55],
            [0.9, 0.55],
            [-1.1, 0.4],
            [-0.6, 0],
            [-1.1, -0.4],
          ],
        },
      ],
    },
  ],
};

const night = ["1a0f4a", "2a1a78", "3d2ab0"];
const flame = ["ff3d8b", "ff8a2b", "ffd84a"];
const first: Recipe = {
  bones: {
    Body: { at: [0, 3, 0] },
    Head: { at: [0, 5.6, -0.3], parent: "Body" },
    Crown: { at: [0, 9.1, 0], parent: "Head" },
    Halo: { at: [0, 6.6, 2.1], parent: "Body" },
    WingL: { at: [1.9, 4.6, 0.5], parent: "Body" },
    TipL: { at: [4.6, 5.9, 0.6], parent: "WingL" },
    Tail: { at: [0, 3.2, 1.8], parent: "Body" },
    LegL: { at: [0.95, 1.9, 0.1] },
  },
  pieces: [
    {
      bone: "Body",
      kind: "soft",
      cells: 80,
      tris: 1700,
      shapes: [
        ball([0, 3.4, 0.15], [4.6, 4.3, 4.2], night),
        // Breast feathers in three rows, gold at the ends.
        ...[0, 1, 2].flatMap((row) =>
          Array.from({ length: 7 - row }, (_, i) => {
            const a = rad((i - (6 - row) / 2) * 25);
            const y = 4.35 - row * 0.62;
            const r = 1.85 + row * 0.14;
            return quill(
              [Math.sin(a) * r * 0.86, y, -Math.cos(a) * r * 0.86],
              [Math.sin(a) * r * 1.22, y - 0.95, -Math.cos(a) * r * 1.18],
              0.72,
              ["5a3bff", "8a5bff", "ffd84a"],
              { melt: 0.09, edge: 3 },
            );
          }),
        ),
      ],
    },
    {
      bone: "Head",
      kind: "soft",
      cells: 90,
      tris: 2600,
      shapes: [
        ball([0, 7, -0.2], [5, 4.3, 4.4], night),
        ...[-1, 1].flatMap((k) =>
          [0, 1, 2].map((i) =>
            quill(
              [k * 1.7, 6.7 - i * 0.6, 0.1],
              [k * (3.5 - i * 0.25), 7.3 - i * 0.95, 0.75],
              1.15 - i * 0.15,
              ["2a1a78", "5a3bff", "ff6bd8", "ffd84a"],
              { melt: 0.3 },
            ),
          ),
        ),
      ],
      paints: [
        {
          paint: "patch",
          at: [0, 6.4, -2],
          size: [3.4, 2.3, 2],
          color: "7a5bff",
          soft: 0.7,
        },
        ...[-1, 1].map((k) => ({
          paint: "patch",
          at: [k * 1.95, 6.25, -1.5],
          size: [0.95, 0.6, 1.1],
          color: "ff6bd8",
          soft: 0.3,
        })),
      ],
    },
    // Stars that shine through the dark.
    {
      bone: "Head",
      kind: "soft",
      material: "Neon",
      cells: 90,
      tris: 700,
      shapes: Array.from({ length: 16 }, (_, i) => {
        const a = rad(150 + i * 137.5);
        const h = 0.15 + ((i * 0.618) % 1) * 0.75;
        const r = Math.sqrt(1 - h * h);
        const w = 0.16 + (i % 3) * 0.07;
        return ball(
          [
            Math.sin(a) * 2.5 * r,
            7 + 2.15 * h,
            -0.2 + Math.abs(Math.cos(a)) * 2.2 * r,
          ],
          [w, w, w],
          i % 4 === 0 ? "ffd84a" : "bff4ff",
          { melt: 0.01 },
        );
      }),
    },
    {
      bone: "Head",
      kind: "eye",
      mirror: true,
      at: [1.12, 7.05, -2.1],
      size: [1.5, 1.86, 0.14],
      tilt: [2, -27, 0],
      iris: "ffb01f",
      dark: "120a30",
      pupil: 0.7,
    },
    {
      bone: "Head",
      kind: "soft",
      material: "Metal",
      cells: 44,
      tris: 520,
      shapes: [
        ball([0, 6.36, -2.4], [1.2, 0.74, 1.3], ["f0a01f", "ffd84a"], {
          tilt: [-10, 0, 0],
        }),
        ball([0, 6.02, -2.25], [0.82, 0.48, 0.95], "c9760f", { melt: 0.08 }),
      ],
    },
    // The crown floats a little above the head.
    {
      bone: "Crown",
      kind: "soft",
      material: "Metal",
      cells: 96,
      tris: 1700,
      shapes: [
        {
          form: "ring",
          at: [0, 9.35, 0],
          size: [2.7, 0.44, 1],
          tilt: [90, 0, 0],
          color: "ffc12e",
        },
        ...Array.from({ length: 7 }, (_, i) => {
          const a = rad(i * (360 / 7) + 180);
          const x = Math.sin(a) * 1.14;
          const z = Math.cos(a) * 1.14;
          const up = i === 0 ? 1.75 : 1.15;
          return tube(
            [
              [x, 9.3, z, 0.5],
              [x * 1.12, 9.3 + up * 0.55, z * 1.12, 0.36],
              [x * 1.24, 9.3 + up, z * 1.24, 0.08],
            ],
            ["ffb01f", "ffe794"],
            { melt: 0.14 },
          );
        }),
      ],
    },
    {
      bone: "Crown",
      kind: "gem",
      material: "Neon",
      at: [0, 9.12, -1.42],
      size: [0.62, 0.8, 0.4],
      cut: true,
      sides: 6,
      color: ["ff3d8b", "ff9ad0"],
    },
    // A wheel of light behind it.
    {
      bone: "Halo",
      kind: "soft",
      material: "Neon",
      cells: 110,
      tris: 1900,
      shapes: [
        {
          form: "ring",
          at: [0, 6.6, 2.1],
          size: [7.4, 0.26, 1],
          color: "ffd84a",
        },
        {
          form: "ring",
          at: [0, 6.6, 2.1],
          size: [8.6, 0.12, 1],
          color: "fff2b0",
          melt: 0.01,
        },
        ...Array.from({ length: 16 }, (_, i) => {
          const a = rad(i * 22.5);
          const far = i % 2 ? 4.95 : 5.9;
          return tube(
            [
              [Math.sin(a) * 3.75, 6.6 + Math.cos(a) * 3.75, 2.1, 0.34],
              [Math.sin(a) * far, 6.6 + Math.cos(a) * far, 2.1, 0.05],
            ],
            ["ffb01f", "fff2b0"],
            { melt: 0.05 },
          );
        }),
      ],
    },
    ...[
      { bone: "WingL", n: 5, x: 0, y: 0 },
      { bone: "TipL", n: 5, x: 1, y: 1 },
    ].flatMap(({ bone, n, x }) => {
      const feathers = (k: number, tones: string[], back: number) =>
        Array.from({ length: n }, (_, i) => {
          const t = (i + x * n) / (n * 2 - 1);
          const root: V = [1.7 + t * 3.6, 4.7 + t * 1.75, 0.55 + back];
          const a = rad(196 - t * 118);
          const long = (2.5 + t * 3.1) * k;
          return quill(
            root,
            [
              root[0] + Math.sin(a) * long,
              root[1] + Math.cos(a) * long,
              root[2] + 0.35,
            ],
            (0.95 + t * 0.15) * (0.6 + k * 0.4),
            tones,
            { melt: 0.1, bow: [0.25, 0.15, 0], steps: 9 },
          );
        });
      return [
        {
          bone,
          mirror: true,
          kind: "soft",
          material: "Neon",
          cells: 96,
          tris: 1300,
          shapes: feathers(1, [...flame, "7dfcff"], 0.32),
        },
        {
          bone,
          mirror: true,
          kind: "soft",
          cells: 96,
          tris: 1300,
          shapes: [
            ...feathers(0.66, ["2a1a78", "5a3bff", "c86bff"], 0),
            tube(
              x
                ? [
                    [3.4, 5.6, 0.5, 1],
                    [4.6, 6.15, 0.5, 0.85],
                    [5.6, 6.6, 0.5, 0.5],
                  ]
                : [
                    [1.4, 4.4, 0.4, 1.3],
                    [2.5, 5.1, 0.5, 1.15],
                    [3.6, 5.7, 0.5, 0.95],
                  ],
              ["2a1a78", "3d2ab0"],
              { melt: 0.3 },
            ),
          ],
        },
      ];
    }),
    // Long tail feathers with a burning eye at the end of each.
    {
      bone: "Tail",
      kind: "soft",
      cells: 110,
      tris: 1600,
      shapes: [-2, -1, 0, 1, 2].map((i) =>
        tube(
          [
            [i * 0.2, 3.2, 1.6, 0.9],
            [i * 0.9, 2.5, 3.2, 0.62],
            [i * 1.5, 2.9, 4.7, 0.5],
            [i * 1.85, 4.2 - Math.abs(i) * 0.3, 5.7, 0.36],
          ],
          ["2a1a78", "5a3bff", "ff6bd8"],
          { melt: 0.12 },
        ),
      ),
    },
    {
      bone: "Tail",
      kind: "soft",
      material: "Neon",
      cells: 96,
      tris: 900,
      shapes: [-2, -1, 0, 1, 2].map((i) =>
        ball([i * 1.92, 4.75 - Math.abs(i) * 0.3, 5.9], [1, 1.5, 0.55], flame, {
          tilt: [20, 0, -i * 11],
          melt: 0.02,
        }),
      ),
    },
    {
      bone: "LegL",
      mirror: true,
      kind: "soft",
      material: "Metal",
      cells: 60,
      tris: 700,
      shapes: [
        tube(
          [
            [0.95, 1.9, 0.1, 0.62],
            [1, 0.42, 0, 0.5],
          ],
          ["ffc12e", "f0a01f"],
        ),
        ...[-0.7, 0, 0.7].map((x) =>
          tube(
            [
              [1, 0.32, 0, 0.55],
              [1 + x * 0.7, 0.3, -0.75, 0.56],
              [1 + x, 0.16, -1.5, 0.1],
            ],
            ["f0a01f", "ffd84a", "fff2b0"],
            { melt: 0.2 },
          ),
        ),
        tube(
          [
            [1, 0.32, 0, 0.5],
            [1, 0.16, 0.85, 0.1],
          ],
          ["f0a01f", "fff2b0"],
          { melt: 0.2 },
        ),
      ],
    },
  ],
};

/** Eggs share one form: a shell that breaks, light inside, things on the shell. */
const eggOf = (shell: Any, light: string[], rest: Any[] = []): Recipe => ({
  bones: {
    Egg: { at: [0, 0, 0] },
    Core: { at: [0, 2.5, 0], parent: "Egg" },
  },
  pieces: [
    {
      bone: "Egg",
      kind: "shell",
      at: [0, 2.6, 0],
      size: [4.2, 5.2, 4.2],
      ...shell,
    },
    {
      bone: "Core",
      kind: "soft",
      material: "Neon",
      cells: 30,
      tris: 500,
      shapes: [
        {
          form: "egg",
          at: [0, 2.55, 0],
          size: [3.6, 4.6, 3.6],
          color: light,
        },
      ],
    },
    ...rest,
  ],
});
/** Points on the shell, h from -1 (below) to 1 (top), pushed out by far. */
const onEgg = (angle: number, h: number, far = 0): V => {
  const w = (1 - 0.2 * h - 0.05 * h * h) * Math.sqrt(1 - h * h) * 2.1 + far;
  return [Math.sin(rad(angle)) * w, 2.6 + h * 2.6, -Math.cos(rad(angle)) * w];
};
const hoop = (h: number, thick: number, color: string | string[]): Any => ({
  form: "ring",
  at: [0, 2.6 + h * 2.6, 0],
  size: [
    (1 - 0.2 * h - 0.05 * h * h) * Math.sqrt(1 - h * h) * 4.2 + thick * 1.1,
    thick,
    1,
  ],
  tilt: [90, 0, 0],
  color,
});

const eggCommon = eggOf(
  {
    color: ["f3dcae", "fff3d3", "fffaf0"],
    paints: [
      {
        paint: "dots",
        at: [0, 2.6, 0],
        size: [4.1, 5.1, 4.1],
        count: 26,
        wide: 0.86,
        color: ["ffb43a", "ffcf5c"],
      },
      {
        paint: "bands",
        from: 2.75,
        wide: 0.62,
        teeth: 9,
        tooth: 0.22,
        sharp: true,
        color: "7ddc4a",
      },
    ],
  },
  ["ffe27a", "fff6cf"],
);
const eggRare = eggOf(
  {
    color: ["c25a1c", "ff8a35", "ffb45c"],
    inside: "ffe3b0",
    paints: [
      {
        paint: "bands",
        from: 1.55,
        wide: 0.5,
        teeth: 10,
        tooth: 0.3,
        color: ["ffe1a3", "fff0c9"],
      },
      {
        paint: "bands",
        from: 0.75,
        wide: 0.3,
        color: ["ffe1a3", "fff0c9"],
      },
    ],
  },
  ["ffb53a", "fff0a8"],
  [
    // Butter runs down from the top.
    {
      bone: "Shell",
      kind: "soft",
      cells: 84,
      tris: 1500,
      shapes: [
        ball([0, 4.7, 0], [2.6, 1.3, 2.6], ["ffe24a", "fff39a"]),
        ...Array.from({ length: 7 }, (_, i) => {
          const a = i * 51.4 + 12;
          const end = 0.42 - ((i * 0.618) % 1) * 0.62;
          return tube(
            [
              [...onEgg(a, 0.86, 0.02), 0.62],
              [...onEgg(a, (0.86 + end) / 2, 0.05), 0.5],
              [...onEgg(a, end, 0.1), 0.62],
            ],
            ["fff39a", "ffe24a"],
            { melt: 0.3 },
          );
        }),
      ],
    },
  ],
);
const star = (x: number, y: number) =>
  Array.from({ length: 8 }, (_, i) => {
    const r = i % 2 ? x * 0.34 : x;
    return [Math.sin(rad(i * 45)) * r, Math.cos(rad(i * 45)) * r * y];
  });
const eggEpic = eggOf(
  {
    color: ["2b1266", "5b2be0", "a04dff"],
    inside: "ffb0ea",
    paints: [
      {
        paint: "bands",
        from: 2.6,
        wide: 0.9,
        teeth: 6,
        tooth: 0.26,
        color: ["ff5fc4", "ff8fe0"],
      },
      {
        paint: "dots",
        at: [0, 2.6, 0],
        size: [4.1, 5.1, 4.1],
        count: 44,
        wide: 0.3,
        color: "d9c2ff",
      },
    ],
  },
  ["39e6ff", "d8fdff"],
  [
    ...[0, 72, 144, 216, 288].map((a) => ({
      bone: "Shell",
      kind: "soft",
      material: "Neon",
      cells: 44,
      tris: 220,
      shapes: [
        {
          form: "leaf",
          at: onEgg(a, 0.03, 0.02),
          tilt: [0, -a, 0],
          thick: 0.24,
          sharp: true,
          color: ["39e6ff", "d8fdff"],
          outline: star(0.62, 1.25),
        },
      ],
    })),
    // Crystals grow out of the foot.
    ...Array.from({ length: 12 }, (_, i) => {
      const a = i * 30 + (i % 3) * 7;
      const long = 1.1 + ((i * 0.618) % 1) * 1.2;
      return {
        bone: "Shell",
        kind: "gem",
        at: onEgg(a, -0.86, 0.1),
        tilt: [
          -Math.cos(rad(a)) * (34 + (i % 2) * 16),
          0,
          -Math.sin(rad(a)) * (34 + (i % 2) * 16),
        ],
        size: [0.66, long, 0.66],
        sides: 5,
        color: i % 3 ? ["7a2bff", "ff8fe0"] : ["2b7bff", "9ff6ff"],
      };
    }),
  ],
);
const eggLegend = eggOf(
  {
    color: ["2468d0", "3f9cff", "7accff"],
    inside: "ffe9a8",
    paints: Array.from({ length: 6 }, (_, i) => ({
      paint: "patch",
      form: "box",
      at: [
        Math.sin(rad(i * 60 + 30)) * 2.4,
        2.6,
        -Math.cos(rad(i * 60 + 30)) * 2.4,
      ],
      tilt: [0, -(i * 60 + 30), 0],
      size: [0.95, 9, 3.6],
      color: i % 2 ? ["ff5a4d", "ff7a66"] : ["ffcf3a", "ffe58a"],
    })),
  },
  ["ffd23f", "fff6c4"],
  [
    {
      bone: "Shell",
      kind: "soft",
      material: "Metal",
      cells: 96,
      tris: 1600,
      shapes: [hoop(-0.62, 0.42, ["d9952a", "ffd36b"])],
    },
    {
      bone: "Shell",
      kind: "soft",
      material: "Metal",
      cells: 60,
      tris: 700,
      shapes: [
        ball([0, 5, 0], [2, 1, 2], ["d9952a", "ffd36b"]),
        tube(
          [
            [0, 5.2, 0, 0.7],
            [0, 5.9, 0, 0.3],
            [0, 6.5, 0, 0.08],
          ],
          ["ffc12e", "fff0b8"],
          { melt: 0.25 },
        ),
      ],
    },
    ...Array.from({ length: 10 }, (_, i) => ({
      bone: "Shell",
      kind: "soft",
      material: "Metal",
      cells: 12,
      tris: 60,
      shapes: [ball(onEgg(i * 36, -0.62, 0.42), [0.4, 0.4, 0.4], "fff0b8")],
    })),
    // Small wings of brass, it wants to fly before it hatches.
    ...[-1, 1].map((k) => ({
      bone: "Shell",
      kind: "soft",
      material: "Metal",
      cells: 90,
      tris: 1200,
      shapes: [0, 1, 2, 3].map((i) =>
        quill(
          [k * (1.75 - i * 0.02), 2.35 - i * 0.28, 0.3],
          [k * (4.1 - i * 0.5), 4.3 - i * 1, 0.9],
          0.62 - i * 0.05,
          ["d9952a", "ffc12e", "fff0b8"],
          { bow: [0, 0.45, 0], melt: 0.1 },
        ),
      ),
    })),
  ],
);
const eggSecret = eggOf(
  {
    color: ["0b0720", "1a0f4a", "3a1f8c"],
    inside: "ffd84a",
    paints: [
      {
        paint: "dots",
        at: [0, 2.6, 0],
        size: [4.1, 5.1, 4.1],
        count: 70,
        wide: 0.17,
        color: "ffe794",
      },
      {
        paint: "patch",
        at: [0.9, 3.4, -1.4],
        size: [2.6, 1.7, 2.6],
        color: "ff4fb0",
        soft: 1.3,
      },
      {
        paint: "patch",
        at: [-1.2, 1.7, -1],
        size: [2.6, 1.9, 2.8],
        color: "2fd6ff",
        soft: 1.4,
      },
    ],
  },
  ["fff2b0", "ffffff"],
  [
    // Gold grows around it like roots and holds it closed.
    ...Array.from({ length: 5 }, (_, i) => ({
      bone: "Shell",
      kind: "soft",
      material: "Metal",
      cells: 90,
      tris: 700,
      shapes: [
        tube(
          Array.from({ length: 7 }, (_, j) => {
            const t = j / 6;
            return [
              ...onEgg(
                i * 72 + Math.sin(t * 4.2 + i) * 20,
                -0.95 + t * 0.9,
                0.05,
              ),
              0.46 * (1 - t) + 0.1,
            ];
          }),
          ["c9760f", "ffc12e", "ffe794"],
        ),
        tube(
          Array.from({ length: 4 }, (_, j) => {
            const t = j / 3;
            return [
              ...onEgg(
                i * 72 + 12 + t * 24 + Math.sin(i) * 14,
                -0.42 + t * 0.32,
                0.05,
              ),
              0.26 * (1 - t) + 0.07,
            ];
          }),
          ["ffc12e", "ffe794"],
          { melt: 0.12 },
        ),
      ],
    })),
    {
      bone: "Shell",
      kind: "soft",
      material: "Metal",
      cells: 90,
      tris: 1300,
      shapes: [
        hoop(0.8, 0.3, "ffc12e"),
        ...Array.from({ length: 7 }, (_, i) => {
          const [x, y, z] = onEgg(i * 51.43, 0.8, 0.1);
          const up = i ? 1.15 : 1.7;
          return tube(
            [
              [x, y, z, 0.42],
              [x * 1.1, y + up * 0.55, z * 1.1, 0.32],
              [x * 1.22, y + up, z * 1.22, 0.07],
            ],
            ["ffb01f", "ffe794"],
            { melt: 0.12 },
          );
        }),
      ],
    },
  ],
);

/** The place for the film: grass with studs, a stage, trees of stacked blocks. */
const place: Recipe = {
  bones: { Root: { at: [0, 0, 0] } },
  pieces: [
    ...[
      [9.5, 0, 1, "ffffff"],
      [8.2, 1, 0.9, "ffcf3a"],
      [6.6, 1.9, 0.9, "ff5a4d"],
    ].map(([r, y, h, color]) => ({
      bone: "Root",
      kind: "lathe",
      sides: 40,
      color,
      profile: [
        [0, y],
        [r, y],
        [r, (y as number) + (h as number) - 0.2],
        [(r as number) - 0.2, (y as number) + (h as number)],
        [0, (y as number) + (h as number)],
      ],
    })),
    ...Array.from({ length: 20 }, (_, i) => ({
      bone: "Root",
      kind: "soft",
      material: "Neon",
      cells: 10,
      tris: 80,
      shapes: [
        ball(
          [Math.sin(rad(i * 18)) * 7.5, 1.95, Math.cos(rad(i * 18)) * 7.5],
          [0.6, 0.5, 0.6],
          "fff2b0",
        ),
      ],
    })),
    ...[
      [-19, 12, 1.2],
      [20, 15, 1.4],
      [-27, 27, 1.7],
      [9, 31, 1.5],
      [-7, 36, 1.8],
      [31, 32, 1.9],
      [-38, 14, 1.4],
      [39, 14, 1.5],
    ].flatMap(([x, z, k], i) => [
      {
        bone: "Root",
        kind: "block",
        at: [x, 2.5 * k, z],
        size: [1.6 * k, 5 * k, 1.6 * k],
        round: 0.15,
        color: ["7a4a25", "a86a38"],
      },
      ...[
        [0, 6, 6.4, 2.6],
        [0.4, 8.3, 4.8, 2.2],
        [-0.2, 10.2, 3, 1.8],
      ].map(([dx, y, w, h]) => ({
        bone: "Root",
        kind: "block",
        at: [x + dx, y * k, z],
        size: [w * k, h * k, w * k],
        round: 0.3,
        color: i % 3 === 1 ? ["ff7ab8", "ffa8d4"] : ["2fae3a", "6fe04a"],
      })),
    ]),
    ...Array.from({ length: 26 }, (_, i) => ({
      bone: "Root",
      kind: "block",
      at: [-50 + i * 4, 1.3, 21],
      size: [1.2, 2.6, 0.6],
      round: 0.15,
      color: "ffffff",
    })),
    {
      bone: "Root",
      kind: "block",
      at: [0, 1.7, 21.1],
      size: [104, 0.5, 0.4],
      round: 0.1,
      color: "ffffff",
    },
  ],
};
const stud: Recipe = {
  bones: { Root: { at: [0, 0, 0] } },
  pieces: [
    {
      bone: "Root",
      kind: "lathe",
      sides: 14,
      color: "58d63e",
      profile: [
        [0.62, 0],
        [0.62, 0.2],
        [0.56, 0.26],
        [0, 0.26],
      ],
    },
  ],
};
export const sculptures: Record<string, Recipe> = {
  Chick: chick,
  Crab: crab,
  Moth: moth,
  Whale: whale,
  First: first,
  Egg1: eggCommon,
  Egg2: eggRare,
  Egg3: eggEpic,
  Egg4: eggLegend,
  Egg5: eggSecret,
  Place: place,
  Stud: stud,
};
