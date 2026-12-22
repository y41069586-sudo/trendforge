// Original box-built scenery. Models face +Z. The layout solver measures actual
// bounds, so connectors and protruding handles are included in clearance.
type Mount = "floor" | "wall" | "ceiling" | "surface";
const palette = {
  steel: "758b91",
  black: "182633",
  oak: "9e6441",
  paper: "f5eacb",
  sea: "236563",
  red: "b04538",
  leaf: "427d53",
  lime: "95ae5a",
  rose: "eb9679",
  gold: "eda83f",
  glass: "5898a7",
  cloth: "627995",
  chalk: "c6ddd6",
  ice: "87f4ef",
  amber: "ffba54",
  signal: "fb503a",
};
type Tone = keyof typeof palette;
function b(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  t: Tone = "steel",
) {
  const color = palette[t].match(/../g)!.map((k) => parseInt(k, 16) / 255);
  const material =
    t === "oak"
      ? "Wood"
      : t === "cloth"
        ? "Fabric"
        : ["ice", "amber", "signal"].includes(t)
          ? "Neon"
          : ["steel", "black"].includes(t)
            ? "Metal"
            : "SmoothPlastic";
  return { offset: [x, y, z], size: [w, h, d], color, material };
}
type Parts = ReturnType<typeof b>[];
const shift = (p: Parts, x: number, y: number, z: number) =>
  p.map((a) => ({ ...a, offset: a.offset.map((v, i) => v + [x, y, z][i]) }));
const row = (p: Parts, count: number, dx: number, dy = 0, dz = 0) =>
  Array.from({ length: count }, (_, i) =>
    shift(p, dx * i, dy * i, dz * i),
  ).flat();
const legs = (x: number, z: number, h: number) =>
  [-x, x].flatMap((a) => [-z, z].map((c) => b(a, h / 2, c, 0.17, h, 0.17)));
const table = (w: number, h: number, d: number, color: Tone = "oak") => [
  ...legs(w / 2 - 0.2, d / 2 - 0.2, h),
  b(0, h, 0, w, 0.22, d, color),
];
const pole = (h: number) => [
  b(0, 0.1, 0, 1.3, 0.2, 1.3, "black"),
  b(0, h / 2, 0, 0.13, h, 0.13),
];
const cross = [
  b(0, 0, 0, 0.36, 1.3, 0.1, "paper"),
  b(0, 0, 0, 1.3, 0.36, 0.1, "paper"),
];
const book = [
  b(0, 0.42, 0, 0.26, 0.84, 0.64, "sea"),
  b(0, 0.68, 0.33, 0.2, 0.08, 0.04, "paper"),
];
const bottle = [
  b(0, 0.28, 0, 0.36, 0.56, 0.36, "red"),
  b(0, 0.6, 0, 0.32, 0.12, 0.32, "paper"),
  b(0, 0.3, 0.19, 0.3, 0.18, 0.04, "paper"),
];
const cabinet = (w: number, n: number) => [
  b(0, n * 0.55, 0, w, n * 1.1, 2, "sea"),
  ...row(
    [
      b(0, 0.54, 1, w - 0.2, 1, 0.16, "chalk"),
      b(0, 0.63, 1.15, 0.85, 0.14, 0.18, "black"),
    ],
    n,
    0,
    1.1,
  ),
];
const screen = [
  b(0, 0, 0, 2.4, 1.65, 0.42, "black"),
  b(0, 0, 0.22, 2.1, 1.35, 0.04, "sea"),
  ...row([b(-0.4, 0.33, 0.26, 0.85, 0.06, 0.04, "ice")], 3, 0, -0.25),
];
const pot = [
  b(0, 0.38, 0, 1, 0.76, 1, "oak"),
  b(0, 0.75, 0, 1.15, 0.16, 1.15, "red"),
  b(0, 0.85, 0, 0.92, 0.07, 0.92, "black"),
];
const bloom = [
  b(0, 0.56, 0, 0.065, 1.12, 0.065, "leaf"),
  b(0.14, 0.41, 0, 0.28, 0.14, 0.11, "lime"),
  b(0, 1.1, 0, 0.48, 0.23, 0.24, "rose"),
  b(0, 1.1, 0.03, 0.24, 0.46, 0.24, "rose"),
  b(0, 1.1, 0.17, 0.14, 0.15, 0.07, "gold"),
];
const pages = [
  b(0, 0.06, 0, 1.12, 0.12, 1.55, "paper"),
  ...row([b(-0.12, 0.13, -0.43, 0.68, 0.02, 0.055, "black")], 5, 0, 0, 0.16),
];
const chair = [
  ...table(2, 1.7, 2, "cloth"),
  b(0, 2.7, -0.9, 2, 2, 0.25, "cloth"),
];
const caseBox = [
  b(0, 0.7, 0, 2, 1.4, 1.3, "sea"),
  b(0, 0.95, 0, 2.08, 0.14, 1.38, "steel"),
  b(0, 1.48, 0, 0.84, 0.17, 0.3, "black"),
];
const models: { key: string; mount: Mount; parts: Parts; tags: string[] }[] =
  [];
function add(
  key: string,
  parts: Parts,
  mount: Mount = "floor",
  tag = "furniture",
) {
  models.push({
    key,
    parts,
    mount,
    tags: [
      tag,
      mount,
      key
        .replace(/[A-Z]/g, (m) => " " + m)
        .trim()
        .toLowerCase(),
    ],
  });
}
add(
  "InpatientBed",
  [
    ...legs(2, 3.54, 1.5),
    ...row(
      [
        b(-2, 0.28, -3.54, 0.46, 0.56, 0.6, "black"),
        b(2, 0.28, -3.54, 0.46, 0.56, 0.6, "black"),
      ],
      2,
      0,
      0,
      7.08,
    ),
    b(0, 1.51, 0, 5, 0.44, 9, "steel"),
    b(0, 2, 0, 4.76, 0.64, 8.52, "paper"),
    b(0, 2.51, -3.12, 3.6, 0.47, 1.5, "chalk"),
    b(0, 2.83, -3.24, 3.27, 0.23, 1.18, "paper"),
    b(0, 2.42, 0.84, 4.83, 0.24, 6.35, "cloth"),
    b(0, 2.58, -1.96, 4.84, 0.17, 0.64, "chalk"),
    ...row([b(-2.39, 1.88, 0.84, 0.14, 1.23, 6.35, "cloth")], 2, 4.78),
    ...row([b(0, 2.56, 2, 4.82, 0.1, 0.15, "paper")], 3, 0, 0, 0.26),
    ...row(
      [
        b(-2.35, 2.6, -4.33, 0.27, 2.8, 0.29, "steel"),
        b(-2.35, 2.19, 4.31, 0.27, 1.99, 0.29, "steel"),
      ],
      2,
      4.7,
    ),
    b(0, 2.62, -4.3, 4.62, 2.4, 0.22, "sea"),
    b(0, 2.37, 4.32, 4.63, 0.93, 0.2, "sea"),
    b(0.92, 2.5, 4.45, 1.4, 0.72, 0.08, "paper"),
    ...row([b(0.81, 2.68, 4.51, 0.86, 0.05, 0.04, "black")], 3, 0, -0.16),
  ],
  "floor",
  "care",
);
add("VisitorChair", chair);
add("WaitingBench", row(chair, 3, 2.2));
add("Sofa", [
  b(0, 1, 0, 6, 1.6, 2.9, "cloth"),
  b(0, 2.4, -1.23, 6, 2.3, 0.55, "sea"),
  ...row([b(-2.8, 1.7, 0, 0.48, 1.6, 3, "sea")], 2, 5.6),
  ...row([b(-1.24, 1.9, 0.2, 2.38, 0.35, 2.3, "chalk")], 2, 2.48),
]);
add("Stool", table(1.6, 1.4, 1.6, "sea"));
add("CoffeeTable", table(4, 1.4, 2.4));
add("WritingDesk", [
  ...table(5, 2.8, 2.8),
  b(-1.4, 2.33, 0, 1.7, 0.66, 2.3, "sea"),
  b(-1.4, 2.3, 1.2, 0.6, 0.1, 0.2),
]);
add("Bedside", cabinet(2.6, 2));
add("SupplyChest", cabinet(4.5, 3));
add("ToolTower", cabinet(3, 6));
add("LibraryShelf", [
  b(0, 3, -0.56, 4.6, 6, 0.2, "oak"),
  ...row([b(-2.2, 3, 0, 0.2, 6, 1.3, "oak")], 2, 4.4),
  ...row(
    [
      b(0, 0.2, 0, 4.4, 0.16, 1.3, "oak"),
      ...shift(row(book, 7, 0.34), -1.6, 0.3, 0.1),
    ],
    4,
    0,
    1.5,
  ),
]);
add("CoatTree", [
  ...pole(6),
  b(0, 5.8, 0, 2, 0.14, 0.15),
  b(0, 5, 0, 0.15, 0.15, 2),
  b(0.8, 4.35, 0, 0.64, 2.75, 0.34, "cloth"),
]);
add("WasteBin", [
  b(0, 1, 0, 1.55, 2, 1.55, "black"),
  b(0, 2, 0, 1.75, 0.2, 1.75),
  b(0, 2.12, 0, 1.4, 0.06, 1.4, "black"),
]);
add("StandingLamp", [
  ...pole(5),
  b(0, 5, 0, 1.6, 1.2, 1.6, "paper"),
  b(0, 4.4, 0, 1.2, 0.1, 1.2, "amber"),
]);
add("Ficus", [
  ...pot,
  b(0, 2.2, 0, 0.24, 3, 0.26, "oak"),
  b(-0.47, 3, 0, 1.5, 1.35, 1.5, "leaf"),
  b(0.62, 3.8, 0, 1.37, 1.6, 1.66, "lime"),
  b(-0.26, 4.7, 0.16, 1.44, 1.3, 1.5, "leaf"),
]);
add("FlowerBox", [
  b(0, 0.52, 0, 3.7, 1, 1, "oak"),
  ...shift(row(bloom, 5, 0.7), -1.4, 1, 0),
]);
add(
  "IVStand",
  [
    ...pole(6.7),
    b(0, 6.6, 0, 2, 0.12, 0.15),
    b(0.66, 5.74, 0, 0.86, 1.54, 0.48, "glass"),
    b(0.66, 5.8, 0.26, 0.6, 0.5, 0.04, "paper"),
    b(0.66, 3.8, 0, 0.06, 2.4, 0.06, "chalk"),
  ],
  "floor",
  "care",
);
add(
  "Curtain",
  [
    ...row(pole(7.5), 2, 5),
    b(2.5, 7.44, 0, 5, 0.14, 0.15),
    ...row(
      [
        b(0.42, 4.3, 0, 0.4, 6, 0.23, "cloth"),
        b(0.82, 4.3, 0.1, 0.4, 6, 0.3, "sea"),
      ],
      6,
      0.8,
    ),
  ],
  "floor",
  "care",
);
add(
  "Wheelchair",
  [
    ...chair,
    ...row(
      [
        b(-1.2, 1.4, 0, 0.28, 2.8, 2.8, "black"),
        b(-1.2, 2.8, 0, 0.34, 0.15, 1.7),
      ],
      2,
      2.4,
    ),
    b(0, 0.4, 1.65, 2, 0.18, 1, "black"),
  ],
  "floor",
  "care",
);
add(
  "DrugShelf",
  [
    b(0, 3, -0.6, 4, 6, 0.14, "chalk"),
    ...row(
      [
        b(0, 0.12, 0, 4, 0.2, 1.5),
        ...shift(row(bottle, 6, 0.55), -1.5, 0.23, 0),
      ],
      3,
      0,
      1.9,
    ),
  ],
  "floor",
  "care",
);
add(
  "Gurney",
  [
    ...table(3.4, 2.8, 7, "chalk"),
    b(0, 3.1, -2, 2.9, 0.38, 1.6, "paper"),
    b(0, 3, 0.8, 3.46, 0.24, 3.94, "cloth"),
    ...row([b(-1.65, 3.38, 0, 0.14, 0.9, 4)], 2, 3.3),
  ],
  "floor",
  "care",
);
add(
  "SurgicalTable",
  [
    b(0, 0.22, 0, 3, 0.44, 5),
    b(0, 1.8, 0, 1.42, 3.3, 2, "chalk"),
    b(0, 3.36, 0, 3.1, 0.2, 7, "steel"),
    ...row([b(0, 3.6, -2.5, 3.5, 0.5, 2.35, "sea")], 3, 0, 0, 2.5),
  ],
  "floor",
  "care",
);
add(
  "MedCart",
  [
    ...table(3, 3, 2, "steel"),
    b(0, 1, 0, 3, 0.18, 2),
    ...shift(row(bottle, 4, 0.6), -0.95, 3.1, 0),
    b(0, 1.5, 0, 2.3, 0.8, 1.4, "paper"),
  ],
  "floor",
  "care",
);
add(
  "OxygenRig",
  [
    b(0, 0.2, 0, 2.4, 0.4, 1.5, "black"),
    ...row(
      [
        b(-0.56, 2, 0, 0.85, 3.6, 1, "sea"),
        b(-0.56, 4, 0, 0.38, 0.55, 0.42, "gold"),
      ],
      2,
      1.12,
    ),
    b(0, 2.5, 0, 2.3, 0.27, 1.1),
  ],
  "floor",
  "care",
);
add("Sink", [
  b(0, 1.6, 0, 1, 3.2, 1, "chalk"),
  b(0, 3, 0, 3.4, 0.56, 2, "paper"),
  b(0, 3.3, 0, 2.9, 0.08, 1.42, "glass"),
  b(0, 3.7, -0.8, 0.16, 1, 0.16),
  b(0, 4.2, -0.55, 0.16, 0.17, 0.64),
]);
add("LaundryHamper", [
  b(0, 1.4, 0, 2.65, 2.8, 2, "steel"),
  ...row([b(0, 2.86, 0, 2.3, 0.22, 1.82, "cloth")], 3, 0, 0.24),
]);
const surface: Record<string, Parts> = {
  Bouquet: [
    ...pot,
    ...shift(bloom, 0, 0.9, 0),
    ...shift(bloom, 0.35, 0.76, -0.28),
    ...shift(bloom, -0.33, 1.14, -0.27),
  ],
  Portrait: [
    b(0, 0.71, 0, 1.24, 1.42, 0.15, "oak"),
    b(0, 0.71, 0.09, 1, 1.16, 0.06, "paper"),
    b(0, 0.9, 0.13, 0.38, 0.38, 0.05, "oak"),
    b(0, 0.43, 0.13, 0.72, 0.48, 0.06, "cloth"),
    b(0, 0.25, -0.28, 0.26, 0.45, 0.6),
  ],
  Journal: [...pages, b(-0.57, 0.1, 0, 0.12, 0.19, 1.56, "red")],
  Envelope: [
    b(0, 0.03, 0, 1.5, 0.06, 0.86, "paper"),
    b(0.48, 0.07, -0.2, 0.26, 0.03, 0.24, "red"),
  ],
  Ledger: [...row(book, 4, 0.28), b(0.72, 0.36, 0, 0.2, 0.72, 0.52, "red")],
  Medicine: bottle,
  TabletTray: [
    b(0, 0.06, 0, 1.4, 0.12, 1),
    ...row([b(0, 0.16, 0, 0.24, 0.1, 0.4, "paper")], 3, 0.36),
  ],
  Phone: [
    b(0, 0.2, 0, 1.34, 0.4, 1, "black"),
    b(0, 0.5, -0.25, 1.62, 0.24, 0.32, "sea"),
    ...row([b(-0.32, 0.42, 0.18, 0.16, 0.05, 0.22, "paper")], 3, 0.32),
  ],
  Mug: [
    b(0, 0.4, 0, 0.7, 0.8, 0.7, "paper"),
    b(0, 0.81, 0, 0.58, 0.04, 0.58, "oak"),
    b(0.5, 0.4, 0, 0.3, 0.38, 0.17, "paper"),
  ],
  Radio: [
    b(0, 0.5, 0, 1.8, 1, 0.6, "black"),
    b(-0.33, 0.5, 0.32, 0.88, 0.67, 0.06),
    b(0.48, 0.7, 0.34, 0.55, 0.13, 0.06, "amber"),
    b(0.68, 1.56, 0, 0.05, 1.14, 0.05),
  ],
  DeskLight: [
    b(0, 0.09, 0, 1, 0.18, 1, "black"),
    b(0, 0.96, 0, 0.09, 1.8, 0.1),
    b(0, 1.8, 0, 1, 0.68, 0.94, "sea"),
    b(0, 1.46, 0, 0.85, 0.08, 0.82, "amber"),
  ],
  Computer: [
    ...shift(screen, 0, 1.42, 0),
    b(0, 0.4, 0, 0.3, 0.8, 0.4),
    b(0, 0.08, 0, 1.2, 0.16, 0.76),
  ],
  Keyboard: [
    b(0, 0.08, 0, 2.4, 0.16, 0.86, "black"),
    ...row([b(0, 0.18, -0.22, 2.22, 0.05, 0.12)], 3, 0, 0, 0.22),
  ],
  CashRegister: [
    b(0, 0.38, 0, 2, 0.76, 1.65, "chalk"),
    b(0, 0.84, -0.51, 1.8, 0.65, 0.44, "black"),
    b(0, 0.9, -0.28, 1.3, 0.19, 0.04, "ice"),
  ],
  FirstAid: [...caseBox, ...shift(cross, 0, 0.72, 0.74)],
  Microscope: [
    b(0, 0.1, 0, 1.1, 0.2, 1.2),
    b(0, 1, -0.38, 0.36, 2, 0.35, "black"),
    b(0, 0.89, 0, 1, 0.1, 1),
    b(0, 1.85, 0, 0.54, 0.32, 1, "chalk"),
    b(0, 2, 0.32, 0.22, 0.76, 0.25),
  ],
  Flask: [
    b(0, 0.39, 0, 0.9, 0.78, 0.9, "glass"),
    b(0, 0.96, 0, 0.27, 0.54, 0.27, "chalk"),
  ],
  Toolbox: [
    b(0, 0.37, 0, 2, 0.74, 1, "red"),
    b(0, 0.77, 0, 2.08, 0.14, 1.08, "black"),
    b(0, 0.93, 0, 0.72, 0.17, 0.16),
  ],
  Parcel: [
    b(0, 0.52, 0, 1.5, 1.04, 1.3, "oak"),
    b(0, 0.52, 0, 0.24, 1.09, 1.36, "paper"),
  ],
  Candle: [
    b(0, 0.5, 0, 0.37, 1, 0.37, "paper"),
    b(0, 1.13, 0, 0.12, 0.27, 0.12, "amber"),
  ],
};
const wall: Record<string, Parts> = {
  Clock: [
    b(0, 0, 0, 2, 2, 0.24, "black"),
    b(0, 0, 0.15, 1.8, 1.8, 0.1, "paper"),
    b(0.28, 0, 0.22, 0.66, 0.08, 0.06, "red"),
    b(0, 0.34, 0.22, 0.09, 0.75, 0.05, "black"),
  ],
  VentGrille: [
    b(0, 0, 0, 4, 2, 0.16, "black"),
    ...row([b(0, -0.8, 0.1, 3.8, 0.08, 0.14)], 8, 0, 0.22),
  ],
  EmergencyCross: [b(0, 0, 0, 2, 2, 0.3, "red"), ...shift(cross, 0, 0, 0.18)],
  TwinWindow: [
    b(0, 0, 0, 7, 5, 0.25, "black"),
    ...row([b(-1.68, 0, 0.16, 3.17, 4.52, 0.12, "glass")], 2, 3.36),
    b(0, 0.1, 0.26, 6.75, 0.13, 0.09, "black"),
    ...row([b(-3.04, 1.92, 0.29, 0.12, 0.87, 0.13, "steel")], 10, 0.66),
    ...row([b(0, 1.76, 0.34, 6.88, 0.17, 0.09, "paper")], 3, 0, 0.28),
    b(0, -2.46, 0.3, 7.3, 0.18, 0.71, "chalk"),
  ],
  Blinds: [
    b(0, 0, 0, 6, 4, 0.14, "glass"),
    ...row([b(0, -1.82, 0.15, 6, 0.22, 0.15, "chalk")], 10, 0, 0.4),
  ],
  NoticeBoard: [
    b(0, 0, 0, 6, 3, 0.18, "oak"),
    ...row(
      [
        b(-2, 0.35, 0.14, 1.24, 1.86, 0.06, "paper"),
        b(-2, 1.14, 0.2, 0.13, 0.12, 0.08, "red"),
      ],
      3,
      1.9,
    ),
    b(0.8, -0.81, 0.2, 1.46, 0.84, 0.05, "gold"),
  ],
  FusePanel: [
    b(0, 0, 0, 2.8, 3, 0.32),
    b(0, 0, 0.18, 2.43, 2.5, 0.1, "black"),
    ...row(
      [
        b(-0.83, 0, 0.33, 0.32, 1.21, 0.26, "gold"),
        b(-0.83, 0.87, 0.31, 0.18, 0.22, 0.1, "signal"),
      ],
      4,
      0.55,
    ),
  ],
  TwinPipes: [
    ...row([b(-0.35, 0, 0, 0.37, 8, 0.37, "red")], 2, 0.7),
    ...row([b(0, -2.6, 0.15, 1.5, 0.28, 0.32)], 3, 0, 2.6),
  ],
  WallLight: [
    b(0, 0, 0, 4, 0.86, 0.27, "black"),
    b(0, 0, 0.24, 3.61, 0.48, 0.25, "ice"),
  ],
  Alarm: [
    b(0, 0, 0, 1.45, 1.62, 0.34, "red"),
    b(0, 0.2, 0.3, 1, 0.71, 0.42, "signal"),
  ],
  RecordsRack: [
    b(0, 0, 0, 2.8, 2.8, 0.16),
    ...row(
      [
        b(0, -1, 0.29, 2.5, 0.45, 0.57, "sea"),
        b(0, -0.64, 0.26, 2, 0.47, 0.12, "paper"),
      ],
      3,
      0,
      0.89,
    ),
  ],
  Mirror: [
    b(0, 0, 0, 2.54, 3.85, 0.21, "chalk"),
    b(0, 0, 0.13, 2.27, 3.58, 0.08, "glass"),
  ],
  VentFan: [
    b(0, 0, 0, 3, 3, 0.23, "black"),
    b(0, 0, 0.17, 0.37, 2.85, 0.14),
    b(0, 0, 0.17, 2.85, 0.37, 0.14),
  ],
  Telemetry: screen,
};
const ceiling: Record<string, Parts> = {
  TheatreLight: [
    b(0, 1, 0, 0.32, 2, 0.32),
    b(0, 0, 0, 3.8, 0.43, 3.8, "chalk"),
    ...row([b(-1, -0.28, 0, 0.67, 0.15, 3, "ice")], 3, 1),
  ],
  Pendant: [
    b(0, 1, 0, 0.1, 2, 0.1),
    b(0, 0, 0, 2, 0.51, 2, "black"),
    b(0, -0.42, 0, 0.81, 0.39, 0.81, "amber"),
  ],
  Duct: [
    b(0, 0, 0, 1.64, 0.9, 7),
    ...row([b(0, 0, -3, 1.8, 1, 0.13, "black")], 3, 0, 0, 3),
  ],
  Sprinkler: [
    b(0, 0, 0, 0.62, 0.18, 0.62),
    b(0, -0.32, 0, 0.2, 0.58, 0.2, "red"),
    b(0, -0.64, 0, 0.45, 0.08, 0.45),
  ],
  StripLight: [
    b(0, 0, 0, 4.8, 0.44, 1),
    ...row([b(0, -0.31, -0.23, 4.6, 0.2, 0.25, "ice")], 2, 0, 0, 0.46),
  ],
  CameraHousing: [
    b(0, 0, 0, 0.24, 1, 0.27),
    b(0, -0.7, 0, 0.95, 0.7, 1.66, "chalk"),
    b(0, -0.7, 0.91, 0.58, 0.5, 0.21, "black"),
  ],
};
for (const [k, v] of Object.entries(surface)) add(k, v, "surface", "personal");
for (const [k, v] of Object.entries(wall)) add(k, v, "wall", "architecture");
for (const [k, v] of Object.entries(ceiling)) add(k, v, "ceiling", "utility");
const crate = [
  b(0, 1.3, 0, 3, 2.6, 3, "oak"),
  ...row([b(-1, 1.3, 0, 0.22, 2.7, 3.1, "black")], 2, 2),
];
const wheel = [b(0, 0.62, 0, 0.6, 1.24, 1.24, "black")];
const pine = [
  b(0, 2, 0, 0.9, 4, 0.9, "oak"),
  b(0, 4, 0, 4.1, 2, 4.1, "leaf"),
  b(0, 6, 0, 2.85, 2.4, 2.85, "leaf"),
  b(0, 8, 0, 1.55, 2.54, 1.55, "lime"),
];
const rail = [
  b(0, 2.8, 0, 6, 0.18, 0.22, "gold"),
  b(0, 1.5, 0, 6, 0.16, 0.18, "gold"),
  ...row([b(-2.87, 1.43, 0, 0.22, 2.86, 0.22, "black")], 3, 2.87),
];
const van = [
  b(0, 1.73, 0, 4.6, 1.94, 8, "chalk"),
  b(0, 3.4, -1.45, 4.52, 2.5, 5.1, "paper"),
  b(0, 3.3, 1.79, 4.18, 1.29, 1.7, "glass"),
  b(0, 4, 1.79, 4.4, 0.22, 1.8, "paper"),
  b(0, 4.8, 0, 2.56, 0.36, 0.61, "signal"),
  ...shift(row(row(wheel, 2, 4.56), 2, 0, 0, 5), -2.28, 0, -2.5),
  ...row([b(-1.62, 1.88, 4, 0.84, 0.4, 0.18, "amber")], 2, 3.24),
  b(0, 1.52, 4, 2, 0.51, 0.17, "black"),
  b(0, 2.24, -4, 4.64, 0.68, 0.13, "red"),
];
const fixtures: Record<string, Parts> = {
  Ambulance: van,
  Pine: pine,
  Grove: [...pine, ...shift(pine, 3.6, 0, 2)],
  Boulder: [b(0, 1, 0, 3.4, 2, 3), b(0.5, 2, 0.2, 1.65, 1.5, 2, "black")],
  Hedge: [
    b(0, 1.36, 0, 5.8, 2.7, 1.7, "leaf"),
    b(0.8, 2.81, 0, 3, 0.44, 1.59, "lime"),
  ],
  Reeds: row(
    [
      b(0, 0.84, 0, 0.14, 1.68, 0.14, "leaf"),
      b(0.24, 0.56, 0, 0.11, 1.12, 0.13, "lime"),
    ],
    5,
    0.49,
  ),
  Planter: [
    ...pot,
    ...row([b(-0.44, 1.5, 0, 0.33, 1.8, 0.62, "leaf")], 3, 0.44),
  ],
  RoadBarrier: rail,
  BarrierGate: [
    b(0, 1.5, 0, 1, 3, 1, "gold"),
    b(3, 2.7, 0, 6, 0.44, 0.28, "paper"),
    ...row([b(1, 2.7, 0, 0.54, 0.45, 0.3, "red")], 5, 1),
  ],
  LampPost: [
    ...pole(9),
    b(0, 8.95, 1, 0.32, 0.32, 2.3, "black"),
    b(0, 8.68, 2, 1.5, 0.27, 1, "amber"),
  ],
  TrafficCone: [
    b(0, 0.12, 0, 1.65, 0.24, 1.65, "black"),
    b(0, 0.73, 0, 0.89, 1, 0.89, "red"),
    b(0, 1.4, 0, 0.64, 0.34, 0.64, "paper"),
    b(0, 1.98, 0, 0.43, 0.85, 0.43, "red"),
  ],
  Crate: crate,
  CrateStack: [...row(crate, 2, 3.2), ...shift(crate, 1.6, 2.71, 0)],
  Pallet: [
    ...row([b(-1.9, 0.37, 0, 0.44, 0.74, 3.5, "oak")], 3, 1.9),
    ...row([b(0, 0.81, -1.59, 4.6, 0.17, 0.5, "oak")], 5, 0, 0, 0.79),
  ],
  Generator: [
    b(0, 0.24, 0, 5, 0.48, 3, "black"),
    b(0, 1.94, 0, 4.7, 3, 2.7, "gold"),
    ...row([b(-1.31, 1.14, 1.38, 1.5, 0.11, 0.08, "black")], 6, 0, 0.32),
    b(0.98, 2, 1.38, 1.5, 1.38, 0.18, "black"),
    b(1, 2.23, 1.49, 0.89, 0.26, 0.08, "ice"),
    b(1.7, 4.15, -0.6, 0.42, 1.52, 0.42),
  ],
  FuelCell: [
    b(0, 2, 0, 2.1, 4, 2.1, "red"),
    ...row([b(0, 0.51, 0, 2.23, 0.22, 2.23, "black")], 3, 0, 1.45),
  ],
  Compressor: [
    b(0, 1.6, 0, 4, 2, 2, "glass"),
    ...legs(1.5, 0.7, 0.65),
    b(0, 3, 0, 2, 0.87, 1, "black"),
  ],
  Switchboard: [
    ...cabinet(3.2, 2),
    ...shift(screen, 0, 3.44, 0),
    b(0, 2.73, 0, 0.33, 1.55, 0.28),
  ],
  Workbench: [
    ...table(6, 3, 3),
    ...shift(surface.Toolbox, -1, 3.11, 0),
    b(0, 4.59, -1.33, 6, 3, 0.16, "steel"),
  ],
  SawnTimber: row([b(0, 0.21, 0, 6, 0.42, 1, "oak")], 5, 0, 0.44),
  RunwayBeacon: [...pole(2), b(0, 2.25, 0, 0.63, 0.64, 0.63, "ice")],
  Windsock: [
    ...pole(8),
    ...row(
      [
        b(0.63, 7.7, 0, 1.18, 0.92, 0.92, "red"),
        b(1.75, 7.7, 0, 1.06, 0.88, 0.88, "paper"),
      ],
      2,
      2.24,
    ),
  ],
  Luggage: caseBox,
  BaggageTrain: [
    ...table(5, 1.25, 2.5),
    ...shift(row(caseBox, 2, 2.25), -1.24, 1.36, 0),
    ...shift(row(wheel, 2, 4), -2, 0, 1.15),
  ],
  CheckIn: [...cabinet(5, 3), ...shift(surface.Computer, 0, 3.31, 0)],
  Radar: [
    ...pole(5),
    b(0, 5.3, 0, 6, 1, 0.56, "cloth"),
    ...row([b(-2.6, 5.3, 0.3, 0.08, 1.05, 0.08, "ice")], 9, 0.65),
  ],
  Stairs: row([b(0, 0.18, 0, 4, 0.36, 1, "steel")], 6, 0, 0.36, 1),
  Awning: [
    ...row([b(0, 4, 0, 0.3, 8, 0.3)], 2, 6),
    b(3, 8, 0, 7, 0.42, 4, "sea"),
  ],
  Scaffold: [
    ...legs(2, 1.5, 8),
    ...row([b(0, 2.5, 0, 4.4, 0.21, 3.4, "oak")], 3, 0, 2.5),
  ],
  WaterTank: [
    ...legs(1.8, 1.8, 4),
    b(0, 6, 0, 4, 4, 4, "sea"),
    b(0, 8, 0, 4.36, 0.41, 4.36),
  ],
  Pump: [
    b(0, 1.45, 0, 2, 2.9, 1.7, "red"),
    ...shift(screen, 0, 3.8, 0),
    b(1.3, 2.4, 0, 0.23, 3, 0.22),
  ],
  SafetyFence: [...rail, ...row([b(-2.6, 2.3, 0, 0.13, 4.6, 0.13)], 11, 0.52)],
  CableDrum: [
    b(0, 1, 0, 2, 2, 2, "black"),
    ...row([b(-1.12, 1.46, 0, 0.24, 2.9, 2.9, "oak")], 2, 2.24),
  ],
  VendingMachine: [
    b(0, 3.5, 0, 3.6, 7, 2.4, "red"),
    b(-0.42, 4.3, 1.22, 2.4, 4, 0.12, "black"),
    ...shift(row(row(bottle, 4, 0.53), 3, 0, 1.05), -1.23, 2.95, 1.42),
    b(0, 1.32, 1.24, 2.9, 0.62, 0.14, "black"),
  ],
  WashStation: [
    b(0, 1.6, 0, 4, 3.2, 2, "chalk"),
    ...shift(surface.Flask, -1, 3.22, 0.2),
    b(0.64, 3.23, 0, 2.21, 0.08, 1.54, "glass"),
  ],
  Trolley: [
    ...legs(1.5, 1, 3.5),
    ...row([b(0, 0.62, 0, 3.5, 0.16, 2.4)], 3, 0, 1.39),
  ],
};
for (const [k, v] of Object.entries(fixtures))
  add(k, v, "floor", "environment");
export const collection = models.map(({ key, mount, tags, parts }) => ({
  key,
  id: "local:" + key.toLowerCase(),
  mount,
  tags,
  source: "Risebrick src/collection.ts",
  type: "model",
  style: "stylized",
  license: "Original Risebrick geometry",
  verified: true,
  preview: "local:" + key,
  partCount: parts.length,
  size: [0, 1, 2].map(
    (i) =>
      Math.max(...parts.map((p) => p.offset[i] + p.size[i] / 2)) -
      Math.min(...parts.map((p) => p.offset[i] - p.size[i] / 2)),
  ),
  parts: parts.map((p, i) => ({ ...p, name: "P" + i })),
}));
