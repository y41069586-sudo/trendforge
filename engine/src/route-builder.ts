import { z } from "zod";
import { collection } from "./collection.ts";
import { goodsModel, goodsShapes } from "./decor.ts";
import { line, sizeOfModel } from "./models.ts";
import { specOf, written, type Files } from "./project.ts";
import { storyProblems } from "./story.ts";

const furniture = collection.filter(
  (m) => m.mount === "floor" && Math.max(...m.size) <= 10,
);
const words = (n: number) => z.string().trim().min(1).max(n);
const short = words(28);
const model = z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,39}$/);
const set = z.array(model).min(2).max(6);
const color = z.string().regex(/^[0-9a-fA-F]{6}$/);
const goal = { at: z.int().min(1).max(12), text: words(60) };
export const RoutePlan = z.strictObject({
  part: words(40)
    .optional()
    .describe(
      "Existing environment part that owns the new files, still needs review",
    ),
  departure: short,
  lobby: set.describe(
    "Furniture here and in places: your own model names up to 10 studs across or " +
      furniture.map((m) => m.key).join(" "),
  ),
  title: words(40),
  intro: words(200),
  places: z
    .array(
      z.strictObject({
        name: words(24),
        set,
        floor: color,
        wall: color,
        surface: z
          .enum([
            "Ice",
            "Snow",
            "Concrete",
            "WoodPlanks",
            "Metal",
            "Marble",
            "Slate",
            "Grass",
          ])
          .optional(),
        turn: z
          .enum(["east", "west", "north", "south"])
          .optional()
          .describe(
            "Optional direction from previous room. Omit all for automatic layout.",
          ),
      }),
    )
    .min(2)
    .max(12),
  goals: z
    .array(
      z.discriminatedUnion("kind", [
        z.strictObject({
          ...goal,
          kind: z.enum(["gather", "use"]),
          label: short,
          model: model.describe("Your model or " + goodsShapes.join(" ")),
          placed: model.optional().describe("Replaces model after use"),
          count: z.int().min(1).max(6).optional(),
        }),
        z.strictObject({
          ...goal,
          kind: z.literal("wait"),
          module: model.describe(
            "An existing server module. Its signal must fire on completion. Spot names P<place>S<slot> start at 1.",
          ),
          signal: model,
          only: words(40).optional(),
        }),
        z.strictObject({
          ...goal,
          kind: z.literal("code"),
          notes: z.array(words(160).includes("#")).min(2).max(5),
          order: words(80),
        }),
        z.strictObject({
          ...goal,
          kind: z.literal("choose"),
          options: z
            .array(z.strictObject({ label: short, model }))
            .min(2)
            .max(4),
          right: z.int().min(1).max(4),
        }),
      ]),
    )
    .min(2)
    .max(40)
    .describe(
      "at is place number from 1. Visit in order, going back allowed. Up to 6 positions per place including code pad. right starts at 1.",
    ),
  ending: words(40),
  payoff: words(200),
});

type Plan = z.infer<typeof RoutePlan>;
type Point = [number, number];
type Placement = { model: string; at: Point; turn: number };
const moves = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] };

function layout(places: Plan["places"]) {
  const cols = Math.ceil(Math.sqrt(places.length));
  const grid: Point[] = [];
  for (const [i, p] of places.entries()) {
    const row = Math.floor(i / cols);
    const auto = i % cols === 0 ? "south" : row % 2 ? "west" : "east";
    if (!i && p.turn) throw Error("The first place has no previous direction");
    const [dx, dz] = moves[p.turn ?? auto];
    const [x, z] = grid[i - 1] ?? [0, 0];
    const cell: Point = i ? [x + dx, z + dz] : [0, 0];
    if (grid.some(([a, b]) => cell[0] === a && cell[1] === b))
      throw Error(
        "Overlapping places at " + p.name + "; omit turns for automatic layout",
      );
    grid.push(cell);
  }
  const axes = [0, 1].map((k) => {
    const v = grid.map((c) => c[k]);
    const lo = Math.min(...v),
      hi = Math.max(...v);
    if (hi - lo >= 5)
      throw Error(
        "Route exceeds five places on an axis. Turn or use automatic layout.",
      );
    return { mid: (hi + lo) / 2, size: (hi - lo + 1) * 40 + 8 };
  });
  return {
    width: axes[0].size,
    depth: axes[1].size,
    centres: grid.map(
      ([x, z]): Point => [(x - axes[0].mid) * 40, (z - axes[1].mid) * 40],
    ),
  };
}

// Compile one compact creative decision into ordinary, independently editable
// game files. Never apply a partial route, replace a world or claim play evidence.
export function routeFiles(original: Files, plan: Plan) {
  const files = new Map(original);
  if (files.has("world.json"))
    throw Error("world.json already exists. Edit the existing game.");
  const put = (path: string, data: unknown) => {
    if (files.has(path))
      throw Error(path + " already exists. Edit the existing game.");
    files.set(path, written(data));
  };
  const names = new Set(plan.places.map((p) => p.name.toLowerCase()));
  if (names.size !== plan.places.length)
    throw Error("Give each place a distinct name");
  const { width, depth, centres } = layout(plan.places);
  const modelFor = (key: string, prop = false) => {
    const own = original.get("models/" + key + ".txt");
    if (own !== undefined) {
      const { wide, deep, high, middle } = sizeOfModel(
        own.split("\n").filter(Boolean),
      );
      if (
        wide + 2 * Math.abs(middle[0]) > 10 ||
        deep + 2 * Math.abs(middle[2]) > 10 ||
        high > 12
      )
        throw Error(key + " is too big or off centre for these spaces");
      return key;
    }
    const name = "Route" + key;
    const path = "models/" + name + ".txt";
    if (original.has(path)) throw Error("Model name already taken: " + name);
    if (!files.has(path)) {
      const m = furniture.find((a) => a.key === key);
      if (!m && (!prop || !goodsShapes.includes(key)))
        throw Error(
          "Supply models/" + key + ".txt first or use a listed model",
        );
      const lines = m
        ? m.parts.map((p) =>
            line(
              p.form ?? "box",
              p.offset,
              p.size,
              p.color
                .map((c) =>
                  Math.round(c * 255)
                    .toString(16)
                    .padStart(2, "0"),
                )
                .join(""),
              p.material,
            ),
          )
        : goodsModel(key);
      files.set(path, lines.join("\n"));
    }
    return name;
  };
  // Keep the central cross free for arrivals and doors. Extra furniture
  // belongs on walls without a door, away from interaction spots.
  function furnish(keys: string[], [x, z]: Point, lobby = false): Placement[] {
    const slots = lobby
      ? [
          [-20, 18],
          [20, 18],
          [-20, -18],
          [20, -18],
          [-20, 0],
          [20, 0],
        ]
      : [
          [-13, -13],
          [13, 13],
          [13, -13],
          [-13, 13],
          ...[
            [0, -14],
            [0, 14],
            [-14, 0],
            [14, 0],
          ].filter(([a, b]) => {
            const index = centres.findIndex(([cx, cz]) => cx === x && cz === z);
            return ![centres[index - 1], centres[index + 1]].some(
              (other) =>
                other &&
                other[0] === x + Math.sign(a) * 40 &&
                other[1] === z + Math.sign(b) * 40,
            );
          }),
        ];
    return keys.map((k, i) => {
      const [a, b] = slots[i];
      return {
        model: modelFor(k),
        at: [x + a, z + b],
        turn: b === 0 ? (a < 0 ? 90 : 270) : b < 0 ? 0 : 180,
      };
    });
  }
  const decorations: Placement[] = [];
  const rooms = plan.places.map((p, i) => {
    const [x, z] = centres[i];
    decorations.push(...furnish(p.set, centres[i]));
    return {
      id: "R" + (i + 1),
      sign: p.name,
      box: [x - 20, z - 20, x + 20, z + 20],
      floor: p.floor,
      wall: p.wall,
      material: p.surface ?? "Concrete",
      power: "Main",
    };
  });
  const doors = centres.slice(1).map(([x, z], i) => {
    const [a] = centres[i];
    return {
      id: "Gate" + (i + 1),
      between: [rooms[i].id, rooms[i + 1].id],
      at: x === a ? x : z,
      high: 10,
      locked: plan.places[i + 1].name + " • Finish the current task",
    };
  });
  const spots: Record<string, Point> = { Arrival: centres[0] };
  const used = centres.map(() => 0);
  let visited = 0;
  const steps = plan.goals.map((g, i) => {
    if (g.at > centres.length || g.at > visited + 1)
      throw Error("Visit each new place in order at task " + (i + 1));
    visited = Math.max(visited, g.at);
    const [x, z] = centres[g.at - 1];
    const reserve = () => {
      const slot = used[g.at - 1]++;
      if (slot >= 6)
        throw Error("Too many interactions at " + plan.places[g.at - 1].name);
      const n = "P" + g.at + "S" + (slot + 1);
      const [a, b] = [
        [-7, 6],
        [7, -6],
        [7, 6],
        [-7, -6],
        [-6, 0],
        [6, 0],
      ][slot];
      spots[n] = [x + a, z + b];
      return n;
    };
    const opens = plan.goals[i + 1]?.at > visited ? ["Gate" + visited] : [];
    const base = { kind: g.kind, text: g.text, opens };
    if (g.kind === "wait")
      return {
        ...base,
        spots: [reserve()],
        system: "custom/" + g.module,
        signal: g.signal,
        only: g.only ?? "",
      };
    if (g.kind === "code")
      return {
        ...base,
        spots: g.notes.map(reserve),
        at: reserve(),
        notes: g.notes,
        order: g.order,
        label: "Read",
        model: modelFor("page", true),
      };
    if (g.kind === "choose") {
      if (
        g.right > g.options.length ||
        new Set(g.options.map((o) => o.label)).size !== g.options.length
      )
        throw Error("Invalid choices at task " + (i + 1));
      const locations = g.options.map((o) => {
        const n = reserve();
        decorations.push({
          model: modelFor(o.model, true),
          at: spots[n],
          turn: 0,
        });
        return n;
      });
      return {
        ...base,
        spots: locations,
        choices: g.options.map((o) => o.label),
        right: g.right,
      };
    }
    return {
      ...base,
      label: g.label,
      hold: g.kind === "use" ? 0.6 : 0,
      spots: Array.from({ length: g.count ?? 1 }, reserve),
      model: modelFor(g.model, true),
      placed: g.placed ? modelFor(g.placed, true) : "",
    };
  });
  if (visited !== rooms.length)
    throw Error("Every place needs a task, including the last one");
  if (new Set(steps.map((s) => s.kind)).size < 2)
    throw Error("Vary what players do beyond repeating one action");
  // Spawn is 24 studs from the centre. Leave the boarding radius clear,
  // so a player who is reading the title cannot start a countdown.
  const pad = "models/RouteDeparture.txt";
  if (files.has(pad)) throw Error(pad + " already exists");
  files.set(
    pad,
    [
      line("box", [0, 0.12, 0], [14, 0.24, 12], plan.places[0].wall, "Metal"),
      ...[-1, 1].flatMap((side) => [
        line("box", [side * 6.8, 0.28, 0], [0.3, 0.12, 12], "9cefd8", "Neon"),
        line("box", [side * 6.8, 4, 5.8], [0.55, 8, 0.55], "303840", "Metal"),
      ]),
      line("box", [0, 8, 5.8], [14, 0.35, 0.6], "9cefd8", "Neon"),
    ].join("\n"),
  );
  put("world.json", {
    spawn: "Lobby",
    seed: 1,
    links: [],
    rooms: [
      {
        id: "Lobby",
        x: 0,
        z: -20,
        light: 1,
        kind: "yard",
        area: {
          role: "start",
          width: 64,
          depth: 64,
          turn: 0,
          color: plan.places[0].floor,
          material: "Slate",
          border: "none",
          spots: { Board: [0, 4], Invite: [-20, 18] },
          set: [
            ...furnish(plan.lobby, [0, 0], true),
            { model: "RouteDeparture", at: [0, 4] },
          ],
        },
      },
      {
        id: "Route",
        x: 0,
        z: 10 + Math.ceil(depth / 8),
        light: 1,
        kind: "yard",
        area: {
          role: "building",
          width,
          depth,
          turn: 0,
          color: plan.places[0].floor,
          material: "Concrete",
          building: { high: 14, trim: "403b39", rooms, doors, spots },
          set: decorations,
        },
      },
    ],
    site: {
      step: 4,
      ground: { material: "Slate", color: "39464c" },
      surround: "open",
      cover: [],
      density: 0,
    },
  });
  put("systems/core/departures.json", {
    places: [{ spot: "Board", name: plan.departure }],
    invite: "Invite",
    seconds: 20,
    soon: 3,
  });
  put("systems/story/chapters.json", {
    chapters: [
      {
        title: plan.title,
        text: plan.intro,
        seconds: 2,
        area: "Route",
        spot: "Arrival",
        on: ["Main"],
        steps,
      },
    ],
    win: { title: plan.ending, text: plan.payoff, seconds: 5 },
  });
  for (const id of ["style", "hud", "menu"])
    if (!files.has("systems/ui/" + id + ".json"))
      put("systems/ui/" + id + ".json", {});
  // Fill the default title card only. The developer may already have written
  // a different title, premise or loop for the game around this route.
  const game = JSON.parse(files.get("game.json")!);
  if (
    game.meta?.title === "Untitled" &&
    game.meta?.pitch === "Not decided yet"
  ) {
    game.meta.title = plan.title;
    game.meta.pitch = plan.intro;
    if (game.design?.coreLoop === "Not decided yet") {
      game.design.coreLoop = plan.goals.map((g) => g.text).join(" → ");
      if (!game.design.progression?.length)
        game.design.progression = plan.places.map((p) => p.name);
    }
    files.set("game.json", written(game));
  }
  const problems = storyProblems(specOf(files));
  if (problems.length) throw Error(problems.slice(0, 4).join("\n"));
  return files;
}
