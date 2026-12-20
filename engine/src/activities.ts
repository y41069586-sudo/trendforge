import type { assetsFor } from "./world.ts";

export const activities = [
  "care",
  "repair",
  "research",
  "travel",
  "rest",
] as const;
type Activity = (typeof activities)[number];
const programs = {
  care: ["DrugShelf", "MedCart", "Sink", "Gurney", "SupplyChest", "Curtain"],
  repair: [
    "ToolTower",
    "Generator",
    "Workbench",
    "Compressor",
    "CrateStack",
    "SupplyChest",
  ],
  research: [
    "LibraryShelf",
    "WritingDesk",
    "ToolTower",
    "WritingDesk",
    "SupplyChest",
    "StandingLamp",
  ],
  travel: [
    "CheckIn",
    "Luggage",
    "BaggageTrain",
    "WaitingBench",
    "SupplyChest",
    "Ficus",
  ],
  rest: [
    "Sofa",
    "CoffeeTable",
    "WaitingBench",
    "CoffeeTable",
    "Ficus",
    "VendingMachine",
  ],
};
const walls = {
  care: ["Telemetry", "NoticeBoard", "Clock"],
  repair: ["FusePanel", "VentFan", "VentGrille"],
  travel: ["Clock", "NoticeBoard", "VentGrille"],
  research: ["RecordsRack", "NoticeBoard", "Clock"],
  rest: ["WallLight", "Clock", "NoticeBoard"],
};
const tops: Record<string, string> = {
  WritingDesk: "Computer",
  CoffeeTable: "Mug",
};
export function activityAssets(a: Activity) {
  return [
    ...programs[a].flatMap((k) => (tops[k] ? [k, tops[k]] : [k])),
    ...walls[a],
  ];
}
const intent = [
  [
    "care",
    /klinik|krank(enhaus|enstation)|apotheke|clinic|hospital|infirmary/gi,
    "studio",
  ],
  [
    "repair",
    /werkstatt|reparatur|werkzeug|garage|workshop|repair/gi,
    "workshop",
  ],
  [
    "research",
    /labor|bibliothek|forschung|library|research|\blab\b/gi,
    "studio",
  ],
  ["travel", /flughafen|terminal|airport|bahnhof|check-in/gi, "pavilion"],
  ["rest", /caf[eé]|lounge|rastplatz|wartezimmer/gi, "pavilion"],
] as const;
export function interpretBrief(text: string) {
  const matches = intent
    .flatMap(([activity, pattern, building]) =>
      Array.from(text.matchAll(pattern), (m) => ({
        activity,
        building,
        index: m.index,
      })),
    )
    .sort((a, b) => a.index - b.index);
  if (!matches.length)
    throw Error(
      "No recognized activity. Try clinic, workshop, library, terminal or cafe.",
    );
  return matches.filter(
    (m, i) => matches.findIndex((t) => t.activity === m.activity) === i,
  );
}

// Use actual bounds because procedural assets need not have centered pivots.
export function interior(
  activity: Activity,
  wide: number,
  depth: number,
  seed: number,
  assets: ReturnType<typeof assetsFor>,
  emit: (
    name: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number[],
    material?: string,
  ) => unknown,
) {
  const occupied: number[][] = [];
  const place = (name: string, index: number, x: number, z: number, y = 0) => {
    const parts = assets[name].parts!;
    const bounds = [0, 1, 2].map((i) => {
      const low = Math.min(...parts.map((p) => p.offset[i] - p.size[i] / 2));
      const high = Math.max(...parts.map((p) => p.offset[i] + p.size[i] / 2));
      return { low, mid: (low + high) / 2, span: high - low };
    });
    const [w, h, d] = bounds.map((b) => b.span);
    if (!y) {
      if (
        Math.abs(x) - w / 2 < 4 ||
        Math.abs(x) + w / 2 > wide - 1 ||
        z - d / 2 < 2 ||
        z + d / 2 > depth - 1 ||
        occupied.some(
          ([a, b, c, e]) =>
            Math.abs(x - a) < (w + c) / 2 + 1 &&
            Math.abs(z - b) < (d + e) / 2 + 1,
        )
      )
        throw Error("Unsafe furnishing " + name);
      occupied.push([x, z, w, d]);
    }
    // Front-row seats face the room, rear screens and wall details face the door.
    const facing = z > depth / 2 ? -1 : 1;
    if (assets[name].mount === "wall") z = depth - 0.5 - d / 2;
    for (const p of parts)
      emit(
        "Use_" + index + "_" + name + "_" + p.name,
        x + facing * (p.offset[0] - bounds[0].mid),
        y + p.offset[1] - bounds[1].low,
        z + facing * (p.offset[2] - bounds[2].mid),
        ...p.size,
        p.color,
        p.material,
      );
    return h;
  };
  walls[activity].forEach((name, i) =>
    place(name, 10 + i, (i - 1) * wide * 0.62, depth, i === 1 ? 6 : 7.7),
  );
  const mirror = seed % 2 ? 1 : -1;
  const cells = [
    [wide - 5, depth - 4],
    [wide - 5, depth - 5],
    [8, depth - 5],
    [8, 7],
    [wide - 5, 6],
    [wide - 5, 6],
  ];
  if (depth >= 30) cells.push([wide - 5, depth / 2], [wide - 5, depth / 2]);
  const items = [...programs[activity], "StandingLamp", "Ficus"];
  cells.forEach(([offset, z], i) => {
    const x = (i % 2 ? 1 : -1) * offset * mirror;
    const name = items[i],
      top = place(name, i, x, z);
    if (tops[name]) place(tops[name], i, x, z, top);
  });
}
