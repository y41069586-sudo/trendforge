import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { checkPlace } from "./place-check.ts";
import { type unknownPlaces } from "./room-plan.ts";
import { Place, type Place as PlaceType } from "./places.ts";
import { rank } from "./skills.ts";
import { manifest } from "./world.ts";

export const maxDesigns = 4;
export const maxAttempts = 3;
type Task = ReturnType<typeof unknownPlaces>[number];

const rules = [
  "Name what people do here, then give each of 4 to 6 zones one complete activity: main object, what serves it, light above it, something on the wall.",
  "A zone is 12 x 12 studs. u runs along the wall, v away from it, both 0 to 11.8. Entries are: Model u v turn height. Turn 0 faces into the room, 1, 2 and 3 are quarter turns, 3 also suits the side wall at u 0. Height only for wall objects.",
  "An entry starting with + stands on the entry before it, u and v are then offsets from its center.",
  "Write 5 to 9 original models that no other kind of place has. Use library models for the ordinary rest.",
  "Parts are: x y z width height depth rrggbb material form. y is the center height above the model base. The front faces +z. Every part touches another one. Overlapping faces of different colors need 0.05 studs offset.",
  "Forms: round (upright cylinder), roundX, roundZ (lying cylinder along that axis), ball, slope0 to slope3 (wedge). Leave out for a block.",
  "A player is 5 studs tall and needs 3 studs to pass. Seats are at 1.6, tables at 2.8.",
  "Words are the labels a designer would write on the door, in English and German, never general ones such as room or hall.",
  "Never use names, logos or designs of existing games, brands or people.",
];

/** Everything a designer needs for one kind of place. */
export function designRequest(
  task: Task,
  theme: string,
  library: PlaceType[],
  last?: { design: unknown; findings: string[] },
) {
  const [closest] = rank(
    [task.label, task.purpose, theme].join(" "),
    library.map((p) => [...p.words, p.purpose].join(" ")),
  );
  return {
    task: last
      ? "Correct the design. Change only what the findings name and return the complete design."
      : "Design this kind of place so that a player recognizes it at first sight.",
    place: { label: task.label, purpose: task.purpose, open: task.open },
    theme,
    rules,
    ...(last ?? {}),
    example: last ? undefined : library[closest?.index ?? 0],
    taken: library.map((p) => p.id),
    models: manifest
      .filter((a) => a.type === "model" && a.parts?.length && a.mount)
      .map((a) =>
        [a.key, a.mount, ...(a.size ?? []).map((n) => +n.toFixed(1))].join(" "),
      ),
    schema: z.toJSONSchema(Place, { io: "input" }),
  };
}
/** Measures an answer against the library and against the request. */
export function reviewDesign(task: Task, answer: unknown, taken: PlaceType[]) {
  const result = checkPlace(answer);
  const findings = [...result.findings];
  const place = "place" in result ? result.place : undefined;
  if (place) {
    if (taken.some((p) => p.id === place.id))
      findings.push("Id " + place.id + " is taken");
    for (const m of place.models)
      if (taken.some((p) => p.models.some((o) => o.key === m.key)))
        findings.push("Model " + m.key + ": name is taken by another place");
    if (place.open !== task.open)
      findings.push("open must be " + task.open + " for this request");
    if (!place.models.length)
      findings.push("Add original models that only this place has");
  }
  if (!place || findings.length) return { findings };
  // The label itself always leads back to this design.
  const label = task.label.toLowerCase();
  const words = place.words.includes(label)
    ? place.words
    : [label, ...place.words].slice(0, 16);
  return {
    findings,
    place: { ...place, words },
    measured: "measured" in result ? result.measured : undefined,
  };
}
/** Stores an accepted design for later games, with a line about its origin. */
export function keepPlace(
  folder: string,
  place: PlaceType,
  origin: { build: string; attempts: number; measured?: unknown },
) {
  mkdirSync(folder, { recursive: true });
  const text = JSON.stringify(place, null, 1) + "\n";
  writeFileSync(join(folder, place.id + ".json"), text, { flag: "wx" });
  appendFileSync(
    join(folder, "origins.jsonl"),
    JSON.stringify({
      id: place.id,
      digest: createHash("sha256").update(text).digest("hex"),
      date: new Date().toISOString(),
      ...origin,
      status: "Measured geometry. Not seen in Roblox Studio.",
    }) + "\n",
  );
}
