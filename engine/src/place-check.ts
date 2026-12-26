import { arrange } from "./layout.ts";
import { compose } from "./interiors.ts";
import { Place, placeAssets, readPart } from "./places.ts";
import { type Form, pose, shapeOf, type Tilt } from "./shapes.ts";
import { Scene, type Part } from "./scene.ts";
import { flicker, floating } from "./world-review.ts";
import { World, assetsFor, manifest } from "./world.ts";

/** Everything needed to look at one model on its own. */
export function modelScene(
  parts: ReturnType<typeof placeAssets>[number]["parts"],
) {
  const base = Math.min(...parts.map((p) => p.offset[1] - p.size[1] / 2));
  return new Scene({
    parts: parts.map((p) =>
      solid(
        "Item_Model_" + p.name,
        [p.offset[0], p.offset[1] - base, p.offset[2]],
        p,
      ),
    ),
  });
}
function solid(
  name: string,
  at: number[],
  p: {
    size: number[];
    color: number[];
    material: string;
    form?: Form;
    tilt?: Tilt;
  },
): Part {
  const { shape: kind, size, rotation } = pose(p.form, p.size, p.tilt);
  const shape = shapeOf(p.form, kind);
  return {
    room: "",
    name,
    size: size as Part["size"],
    cframe: [...at, ...rotation],
    color: p.color as Part["color"],
    material: p.material,
    collide: true,
    ...(shape ? { shape: shape as Part["shape"] } : {}),
  };
}
const shell = (name: string, at: number[], size: number[]) =>
  solid(name, at, { size, color: [0.5, 0.5, 0.5], material: "Concrete" });
/** One room with this design and doors in the given directions. */
export function trial(place: Place, seed = 0, doors = [0, 1]) {
  const steps = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  const world = World.parse({
    seed,
    spawn: "Main",
    places: [place],
    rooms: [
      {
        id: "Main",
        kind: place.open ? "yard" : "room",
        x: 0,
        z: 0,
        light: 3,
        finish: place.open ? undefined : "utility",
        dressing: {
          purpose: place.purpose,
          scheme: "composed",
          groups: [place.id],
        },
      },
      ...doors.map((d) => ({
        id: "Next" + d,
        kind: "hall",
        x: steps[d][0],
        z: steps[d][1],
        light: 2,
      })),
    ],
    links: doors.map((d) => ({ from: "Main", to: "Next" + d })),
  });
  return world;
}
const limits = { floor: 11, wall: 11.5, ceiling: 6, surface: 5, decal: 1 };
/**
 * Measures a design before any game uses it. Every finding names the entry and
 * what to change, so it can go straight back to the agent that wrote it.
 */
export function checkPlace(input: unknown) {
  const parsed = Place.safeParse(input);
  if (!parsed.success)
    return {
      findings: parsed.error.issues.map(
        (i) => i.path.join(".") + ": " + i.message,
      ),
    };
  const place = parsed.data;
  // A word like "room" would claim every unknown room of every later game.
  const vague = place.words.filter((w) =>
    /^(the |a |an |der |die |das )?(room|hall|place|area|zone|map|game|building|house|floor|world|start|end|main|raum|halle|ort|platz|haus|gebäude|welt|spiel|ziel)$/i.test(
      w,
    ),
  );
  const findings: string[] = vague.map(
    (w) => 'Word "' + w + '" is too general to name this place',
  );
  const rows = placeAssets([place]);
  const known = new Map(
    [...manifest, ...rows]
      .filter((a) => a.type === "model" && a.parts?.length)
      .map((a) => [a.key, a]),
  );
  for (const row of rows) {
    if (manifest.some((a) => a.key === row.key))
      findings.push("Model " + row.key + ": name is taken by the library");
    const [w, h, d] = row.size;
    if (w > 11.8 || d > 11.8 || h > limits[row.mount])
      findings.push(
        `Model ${row.key}: ${[w, h, d].map((n) => n.toFixed(1)).join(" x ")} is too large for a ${row.mount} object (11.8 x ${limits[row.mount]} x 11.8)`,
      );
    if (row.mount === "wall" && d > 3)
      findings.push("Model " + row.key + ": wall objects are 3 studs deep");
    // Fused parts read as one object. Loose ones hang in the air.
    const loose = loosePart(
      row.parts,
      ["floor", "surface", "decal"].includes(row.mount),
    );
    if (loose)
      findings.push(
        "Model " + row.key + ": part " + loose + " touches no other part",
      );
    for (const { a, b } of flicker(modelScene(row.parts)).values())
      findings.push(
        `Model ${row.key}: parts ${a.name.slice(11)} and ${b.name.slice(11)} share a face with different colors, move one by 0.05`,
      );
  }
  const texts = [...place.zones, place.edge, ...place.focus];
  const names = texts.flatMap((t) =>
    t
      .split(";")
      .map((e) => e.trim())
      .filter(Boolean)
      .map((e) => ({
        on: e.startsWith("+"),
        key: e.split(" ")[0].replace("+", ""),
      })),
  );
  for (const { key, on } of names) {
    const asset = known.get(key);
    if (!asset) findings.push("Unknown model " + key);
    else if (on && !["surface", "floor", undefined].includes(asset.mount))
      findings.push(key + " cannot stand on another object");
    else if (!on && asset.mount === "surface")
      findings.push(key + " needs a plus sign and an object to stand on");
  }
  for (const m of place.models)
    if (!names.some((n) => n.key === m.key))
      findings.push("Model " + m.key + " is never placed");
  for (const [i, zone] of place.zones.entries())
    if (/^\s*\+/.test(zone))
      findings.push("Zone " + (i + 1) + " starts with an object on nothing");
  if (new Set(place.zones.map((z) => z.replace(/\s+/g, " "))).size < 4)
    findings.push("Four different areas are needed");
  if (findings.length) return { findings: [...new Set(findings)] };

  // Try every area alone in an empty room, then the whole room from all sides.
  for (const [i, zone] of place.zones.entries()) {
    const solo = { ...place, zones: [zone, zone, zone, zone] };
    const w = trial(solo, 0);
    const placed = arrange(
      w.rooms[0],
      assetsFor(
        names.map((n) => n.key),
        [place],
      ),
      0,
      { closed: [], sights: [], places: w.places },
    ).filter((p) => p.group === place.id + 0);
    const wanted = compose(w.rooms[0], 0, w.places)!.zones[0].entries;
    if (!placed.length) {
      findings.push(
        `Zone ${i + 1}: ${wanted[0].model} does not fit at ${wanted[0].u} ${wanted[0].v}. Keep its whole footprint between 0 and 11.8`,
      );
      continue;
    }
    const left = placed.map((p) => p.model);
    const missing = wanted.filter((e) => {
      const at = left.indexOf(e.model);
      if (at < 0) return true;
      left.splice(at, 1);
      return false;
    });
    // One tight companion may yield to a neighbor. More means a wrong plan.
    if (missing.length > Math.max(1, wanted.length * 0.15))
      findings.push(
        `Zone ${i + 1}: no room for ${missing.map((e) => `${e.model} at ${e.u} ${e.v}`).join(", ")}. They overlap other entries or leave the area`,
      );
  }
  const rooms = [0, 1, 2, 3].map((seed) => {
    const w = trial(place, seed, [seed, (seed + 1) % 4]);
    const placed = arrange(
      w.rooms[0],
      assetsFor([...names.map((n) => n.key), "GuideStripe"], [place]),
      seed,
      {
        closed: [(seed + 2) % 4, (seed + 3) % 4],
        sights: [],
        places: w.places,
      },
    );
    // The arrangement as a player sees it, without building a place file.
    const scene = new Scene({
      parts: [
        shell("Floor", [0, -0.5, 0], [32, 1, 32]),
        shell("Ceiling", [0, 12.5, 0], [32, 1, 32]),
        ...[-1, 1].flatMap((s) => [
          shell("WallX", [s * 15.35, 6, 0], [1, 12, 32]),
          shell("WallZ", [0, 6, s * 15.35], [32, 12, 1]),
        ]),
        ...placed.flatMap((p) =>
          p.parts.map((part) => solid(part.name, part.position, part)),
        ),
      ],
    });
    const model = (name: string) =>
      placed.find((p) => name.startsWith("Item_" + p.id + "_"))?.model ?? name;
    for (const part of floating(scene).values())
      findings.push(model(part.name) + " hangs in the air in a full room");
    for (const { a, b } of flicker(scene).values())
      findings.push(
        `${model(a.name)} and ${model(b.name)} share a face with different colors in a full room`,
      );
    return {
      objects: placed.length,
      kinds: new Set(placed.map((p) => p.model)).size,
      parts: placed.reduce((n, p) => n + p.parts.length, 0),
    };
  });
  const least = (k: keyof (typeof rooms)[number]) =>
    Math.min(...rooms.map((r) => r[k]));
  if (least("objects") < 20 || least("kinds") < 10)
    findings.push(
      `The room holds ${least("objects")} objects of ${least("kinds")} kinds. It needs 20 objects of 10 kinds to read as this place`,
    );
  const parts = Math.max(...rooms.map((r) => r.parts));
  if (parts > 900)
    findings.push(parts + " parts in one room. Keep it under 900");
  return findings.length
    ? { findings }
    : {
        findings,
        place,
        measured: { objects: least("objects"), kinds: least("kinds"), parts },
      };
}
/** First part that is connected neither to the main body nor to the ground. */
function loosePart(parts: ReturnType<typeof readPart>[], stands: boolean) {
  const low = (p: (typeof parts)[number]) => p.offset[1] - p.size[1] / 2;
  const base = Math.min(...parts.map(low));
  const seen = new Set(
    parts.flatMap((p, i) =>
      (stands ? low(p) < base + 0.2 : i === 0) ? [i] : [],
    ),
  );
  for (const i of seen)
    parts.forEach((p, j) => {
      const q = parts[i];
      if (
        [0, 1, 2].every(
          (k) =>
            Math.abs(p.offset[k] - q.offset[k]) <=
            (p.size[k] + q.size[k]) / 2 + 0.06,
        )
      )
        seen.add(j);
    });
  return parts.length === seen.size
    ? undefined
    : parts.findIndex((_, i) => !seen.has(i)) + 1;
}
