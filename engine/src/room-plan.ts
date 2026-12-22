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
export const minimumModels = 3;
function models(room: Room, seed: number) {
  return [
    ...new Set([
      ...furnish(room, seed).map((i) => i.model),
      ...(room.prop ? [room.prop] : []),
    ]),
  ];
}
// One bounded composition pass. Never replace authored items or infer a purpose
// from a lower-priority identifier when the designer specified a different use.
export function planRooms(input: World) {
  const world = structuredClone(input);
  const seed = world.seed ?? 0;
  const changes = [];
  for (const room of world.rooms) {
    if (room.kind !== "room" || room.dressing?.emptyReason || conceptOf(room))
      continue;
    const before = models(room, seed);
    if (before.length >= minimumModels) continue;
    const purpose = room.dressing?.purpose ?? room.sign ?? room.id;
    const group = functionOf(purpose);
    if (!group) continue;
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
      assetsFor([
        ...models(candidate, seed),
        ...composedModels(candidate, seed),
      ]),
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
export function composeDraft(draft: unknown) {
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
  const { world, changes } = planRooms(parsed.data);
  return { draft: { ...draft, world }, changes };
}
