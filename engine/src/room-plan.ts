import { type Place, loadPlaces, placeFor } from "./places.ts";
import { type clusters, furnish } from "./furnish.ts";
import { arrange } from "./layout.ts";
import { composedModels, conceptOf } from "./interiors.ts";
import { World, assetsFor, openings } from "./world.ts";

type Group = keyof typeof clusters;
type Room = World["rooms"][number];
const functions: [RegExp, Group][] = [
  [
    /operating (room|theatre)|operationssaal|intensive care|intensivstation|surgery|icu|sterile/,
    "sterile",
  ],
  [/pharmacy|dispensary|apotheke|laboratory|labor|lab|supplies/, "supplies"],
  [/patientenzimmer|ward|patient|clinic|recovery|care/, "care"],
  [/admissions|reception|empfang|lobby|waiting|wartezimmer/, "waiting"],
  [/workshop|werkstatt|industrial|factory|fabrik/, "industrial"],
  [/power|generator|maschinenraum|technikraum|notstrom/, "power"],
  [/archive|archiv|warehouse|lager|cargo|storage/, "storage"],
  [
    /office|büro|study|records|akten|library|control room|funkraum|bibliothek/,
    "study",
  ],
  [
    /lounge|staff (room|only)|personalraum|break room|kitchen|küche|cafeteria|kantine/,
    "lounge",
  ],
  [/rest|ruheraum/, "rest"],
  [/dispatch|airfield|flugfeld/, "dispatch"],
];
export function functionOf(label: string) {
  const text = label
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/[^a-zäöüß]+/g, " ")
    .trim();
  return functions.find(([pattern]) =>
    new RegExp("^(?:" + pattern.source + ")$").test(text),
  )?.[1];
}
/**
 * What a room is for: one of the built-in functions, or a place design. A sign
 * is the clearest statement, a sentence about the purpose the vaguest.
 */
export function meaning(
  room: Pick<Room, "id" | "sign" | "dressing">,
  places: Place[],
): { purpose: string; group?: string; place?: Place } {
  const purpose = room.dressing?.purpose ?? room.sign ?? room.id;
  const known = functionOf(purpose);
  if (known) return { purpose, group: known };
  for (const label of [room.sign, room.id, purpose]) {
    const place = label && placeFor(label, places);
    if (place) return { purpose, group: place.id, place };
  }
  return { purpose };
}
const furnishable = (world: World, room: Room) =>
  (room.kind === "room" ||
    (room.kind === "yard" && !world.outdoor && !room.openAir)) &&
  !room.dressing?.emptyReason;
/** Rooms nobody can furnish yet, one entry per kind of place. */
export function unknownPlaces(world: World, library = loadPlaces()) {
  const all = [...(world.places ?? []), ...library];
  const found = new Map<
    string,
    { label: string; purpose: string; open: boolean; rooms: string[] }
  >();
  for (const room of planRooms(world, library).world.rooms) {
    if (
      !furnishable(world, room) ||
      conceptOf(room, all) ||
      models(room, world.seed ?? 0, all).length >= minimumModels ||
      meaning(room, all).group
    )
      continue;
    const label = (room.sign ?? room.id).replace(/([a-z])([A-Z])/g, "$1 $2");
    const entry = found.get(label.toLowerCase()) ?? {
      label,
      purpose: room.dressing?.purpose ?? label,
      open: room.kind === "yard",
      rooms: [],
    };
    entry.rooms.push(room.id);
    found.set(label.toLowerCase(), entry);
  }
  return [...found.values()];
}
export const minimumModels = 3;
function models(room: Room, seed: number, places?: Place[]) {
  return [
    ...new Set([
      ...furnish(room, seed, places).map((i) => i.model),
      ...(room.prop ? [room.prop] : []),
    ]),
  ];
}
// One bounded composition pass. Never replace authored items or infer a purpose
// from a lower-priority identifier when the designer specified a different use.
export function planRooms(input: World, library = loadPlaces()) {
  const world = structuredClone(input);
  const seed = world.seed ?? 0;
  const changes = [];
  // Rooms name a design by its id. The world carries every design it uses, so
  // a stored spec still builds after the shelf has changed.
  const attach = (place: Place) => {
    if (world.places?.some((p) => p.id === place.id)) return true;
    if ((world.places?.length ?? 0) >= 12) return false;
    world.places = [...(world.places ?? []), place];
    return true;
  };
  for (const id of world.rooms.flatMap((r) => r.dressing?.groups ?? [])) {
    const place = library.find((p) => p.id === id);
    if (place) attach(place);
  }
  for (const room of world.rooms) {
    if (!furnishable(world, room) || conceptOf(room, world.places)) continue;
    const before = models(room, seed, world.places);
    if (before.length >= minimumModels) continue;
    const { purpose, group, place } = meaning(room, [
      ...(world.places ?? []),
      ...library,
    ]);
    if (!group) continue;
    if (place) {
      // Open designs need open ground. A room below another one keeps its roof.
      if (place.open && room.kind === "room") {
        if (
          world.rooms.some(
            (r) =>
              (r.floor ?? 0) > (room.floor ?? 0) &&
              r.x === room.x &&
              r.z === room.z,
          )
        )
          continue;
        room.kind = "yard";
        delete room.finish;
      }
      if (place.open !== (room.kind === "yard") || !attach(place)) continue;
    }
    const plan = room.dressing ?? { purpose, items: [] };
    const candidate = {
      ...room,
      // Complete working areas instead of a few scattered objects.
      dressing: {
        ...plan,
        scheme: "composed" as const,
        groups: [group, ...(plan.groups ?? []).filter((g) => g !== group)],
      },
    };
    const placement = arrange(
      candidate,
      assetsFor(
        [
          ...models(candidate, seed, world.places),
          ...composedModels(candidate, seed, world.places),
        ],
        world.places,
      ),
      seed,
      openings(world, room),
    );
    const after = [
      ...new Set([
        ...placement.map((p) => p.model),
        ...(room.prop ? [room.prop] : []),
      ]),
    ];
    changes.push({
      room: room.id,
      purpose,
      group,
      before,
      after,
      positions: placement.map(({ id, box, relocated }) => ({
        id,
        box,
        relocated,
      })),
    });
    room.dressing = candidate.dressing;
  }
  return { world, changes };
}
export function composeDraft(draft: unknown, library?: Place[]) {
  if (
    !draft ||
    typeof draft !== "object" ||
    !("version" in draft) ||
    draft.version !== 3 ||
    !("world" in draft)
  )
    return;
  const parsed = World.safeParse(draft.world);
  if (!parsed.success) return;
  const { world, changes } = planRooms(parsed.data, library);
  return {
    draft: { ...draft, world },
    changes,
    // Designs added for rooms that already named them.
    attached: (world.places?.length ?? 0) - (parsed.data.places?.length ?? 0),
  };
}
