import { existsSync, readFileSync, readdirSync } from "node:fs";
import { z } from "zod";
import { forms, hull, materials, type Form, type Mount } from "./shapes.ts";

/**
 * A place design describes one kind of location the engine has no concept for:
 * what stands there, the original models it needs and how they are grouped.
 * Agents write it, `checkPlace` measures it, accepted designs are reused.
 */
const key = z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,39}$/);
const hex = z.string().regex(/^[0-9a-f]{6}$/);
const number = "-?(?:\\d+(?:\\.\\d+)?|\\.\\d+)";
const partLine = new RegExp(
  "^" +
    Array(6).fill(number).join(" ") +
    " [0-9a-f]{6}(?: (?:" +
    materials.join("|") +
    "))?(?: (?:" +
    forms.join("|") +
    "))?(?: @-?\\d{1,3},-?\\d{1,3},-?\\d{1,3})?$",
);
const entry = new RegExp(`^\\+?[A-Za-z][A-Za-z0-9_]{0,39}(?: ${number}){0,4}$`);
const area = z
  .string()
  .max(1200)
  .refine(
    (s) =>
      s
        .split(";")
        .map((e) => e.trim())
        .filter(Boolean)
        .every((e) => entry.test(e)),
    "Entries are: Model u v turn height, separated by semicolons",
  );
export const PlaceModel = z.strictObject({
  key,
  mount: z.enum(["floor", "wall", "ceiling", "surface", "decal"]),
  /** `x y z width height depth rrggbb [material] [form] [@x,y,z]`, y counts from the floor, @ tilts in degrees. */
  parts: z.array(z.string().regex(partLine, "Invalid part")).min(1).max(48),
});
export const Place = z.strictObject({
  id: key,
  /** Labels that mean this place, lower case, in any language. */
  words: z.array(z.string().trim().min(2).max(40)).min(1).max(16),
  purpose: z.string().trim().min(1).max(240),
  open: z.boolean().default(false),
  models: z.array(PlaceModel).max(24).default([]),
  /** Working areas of 12 by 12 studs. The first names the place. */
  zones: z.array(area).min(4).max(8),
  /** Finish for corners that already hold a hiding place, pickup or landmark. */
  edge: area,
  /** Alternatives for walls without a door. */
  focus: z.array(area).min(1).max(5),
  floor: z.strictObject({
    material: z.enum(materials),
    base: hex,
    aisle: hex,
    wall: hex,
    dado: hex,
  }),
});
export type Place = z.infer<typeof Place>;

export const rgb = (color: string) =>
  color.match(/../g)!.map((k) => parseInt(k, 16) / 255);
export function readPart(line: string) {
  const [x, y, z, w, h, d, color, ...rest] = line.split(" ");
  const form = rest.find((r) => (forms as readonly string[]).includes(r));
  const tilt = rest.find((r) => r.startsWith("@"));
  const material = rest.find((r) =>
    (materials as readonly string[]).includes(r),
  );
  return {
    offset: [x, y, z].map(Number) as [number, number, number],
    size: [w, h, d].map(Number) as [number, number, number],
    color: rgb(color) as [number, number, number],
    material: (material ?? "SmoothPlastic") as (typeof materials)[number],
    ...(form ? { form: form as Form } : {}),
    ...(tilt ? { tilt: tilt.slice(1).split(",").map(Number) } : {}),
  };
}
/** Manifest rows for the original models of a design. */
export function placeAssets(places: Place[] = []) {
  return places.flatMap((place) =>
    place.models.map((m) => {
      const parts = m.parts.map(readPart);
      return {
        key: m.key,
        id: "local:" + m.key.toLowerCase(),
        type: "model" as const,
        mount: m.mount as Mount,
        tags: [place.id],
        source: "Place design " + place.id,
        license: "Original generated geometry",
        verified: true,
        preview: "local:" + m.key,
        size: [0, 1, 2].map(
          (i) =>
            Math.max(...parts.map((p) => p.offset[i] + hull(p)[i] / 2)) -
            Math.min(...parts.map((p) => p.offset[i] - hull(p)[i] / 2)),
        ) as [number, number, number],
        parts: parts.map((p, i) => ({ ...p, name: "P" + i })),
      };
    }),
  );
}

const normal = (label: string) =>
  " " +
  label
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/[^\p{L}]+/gu, " ")
    .trim() +
  " ";
/** The design whose longest label occurs in the text as whole words. */
export function placeFor(label: string, places: Place[]) {
  const text = normal(label);
  let best: Place | undefined,
    length = 0;
  for (const place of places)
    for (const word of place.words) {
      const w = normal(word);
      if (w.length > length && text.includes(w)) {
        best = place;
        length = w.length;
      }
    }
  return best;
}
export const shelf = new URL("../places/", import.meta.url);
/** Designs that passed `checkPlace`: the reviewed shelf first, then local finds. */
export function loadPlaces(...folders: (string | URL)[]): Place[] {
  const found = new Map<string, Place>();
  for (const folder of [shelf, ...folders]) {
    if (!existsSync(folder)) continue;
    for (const file of readdirSync(folder).sort()) {
      if (!file.endsWith(".json")) continue;
      const base = folder instanceof URL ? folder : undefined;
      const place = Place.parse(
        JSON.parse(
          readFileSync(
            base ? new URL(file, base) : folder + "/" + file,
            "utf8",
          ),
        ),
      );
      if (!found.has(place.id)) found.set(place.id, place);
    }
  }
  return [...found.values()];
}
